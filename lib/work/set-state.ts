import { createHash, randomUUID } from 'node:crypto';
import { constants, existsSync } from 'node:fs';
import { access, lstat, mkdir, open, readFile, realpath, rename, unlink } from 'node:fs/promises';
import path from 'node:path';
import yaml from 'js-yaml';
import { loadSqliteForJsonCommand } from '../runtime/sqlite-json.js';
import { transitionTask } from '../task/transition.js';
import { openRuntimeSqliteStore } from '../runtime/sqlite-store.js';
import { isActiveRuntimeTaskClaim } from './pull-request-scope.js';
import { TaskCommandError } from '../task/errors.js';
import { loadSchemas } from '../work-management/frontmatter-lint.js';
import { resolveStateVector } from '../work-management/transition-profile.js';
import { evaluateTransition } from '../work-management/state-transition-evaluator.js';
import { resolveCanonicalItem } from './canonical-item.js';
import { parseDocumentFrontmatter, projectedDocumentIdentity } from './projection.js';
import { type PullRequestScope, verifyPullRequestScope } from './pull-request-scope.js';
import { canonicalizeWorkItemScopeRef } from './scope-ref.js';

const digest = (value: string) => createHash('sha256').update(value).digest('hex');
const schema = 'schemas/work-management/frontmatter/work-item.json';

export async function setWorkState(root: string, workId: string, opts: { status: string; reason: string; claim?: string }) {
  root = await realpath(root);
  const id = canonicalizeWorkItemScopeRef(workId);
  const backlog = path.join(root, 'backlog');
  if (await realpath(backlog) !== backlog) throw new Error('Unexpected backlog symlink');
  let runtime = root;
  for (const name of ['.doc-vader', 'runtime']) {
    runtime = path.join(runtime, name);
    await mkdir(runtime).catch(error => { if (error.code !== 'EEXIST') throw error; });
    if (await realpath(runtime) !== runtime) throw new Error(`Unexpected runtime symlink: ${name}`);
  }
  const lock = path.join(runtime, `.work-set-${digest(id)}.lock`);
  const lease = await open(lock, 'wx', 0o600).catch(error => {
    if (error.code === 'EEXIST') throw new TaskCommandError('WORK_SET_BUSY', 'Another writer owns the Work Item lock.', { id });
    throw error;
  });
  let committed = false;
  let relative: string | undefined;
  try {
    try {
      const file = await resolveCanonicalItem(root, id);
      relative = path.relative(root, file).split(path.sep).join('/');
      const bytes = await readFile(file);
      const old = new TextDecoder('utf-8', { fatal: true, ignoreBOM: true }).decode(bytes);
      const { data } = parseDocumentFrontmatter(old, true);
      const header = /^(\uFEFF?---(?:ya?ml)?[ \t]*(\r?\n))[\s\S]*?\r?\n(---[ \t]*(?:\r?\n|$))/i.exec(old);
      if (!header || data.type !== 'work-item' || projectedDocumentIdentity(data)?.nodeId !== id || (data.$schema !== undefined && data.$schema !== schema)) throw new Error('Not a canonical YAML Work Item');
      const { validators, transitionProfile: profile } = loadSchemas(root);
      const validate = validators.get('work-item')!;
      const check = async (value: unknown) => {
        if (await validate(value) === false) throw new Error(`Invalid Work Item: ${JSON.stringify(validate.errors)}`);
      };
      await check(data);
      const from = { lifecycle: data.lifecycle, status: data.status, status_reason: data.status_reason };
      const admission = from.lifecycle === 'draft' && from.status === 'draft' && opts.status === 'ready';
      const terminal = ['completed', 'aborted'].includes(opts.status);
      const to = { lifecycle: admission || terminal ? 'active' : opts.status === 'draft' ? 'draft' : from.lifecycle, status: opts.status, status_reason: opts.reason };
      const result = evaluateTransition(resolveStateVector(profile, data), resolveStateVector(profile, { ...data, ...to }), profile.transitions);
      const rule = profile.transitions.rules.find(entry => entry.id === result.matchedRuleId);
      const expectedCategory = admission ? 'admission' : terminal ? 'terminal' : 'execution';
      if (!rule || rule.edgeCategory !== expectedCategory) {
        throw new TaskCommandError('WORK_SET_DISALLOWED', 'No authorized transition edge');
      }
      const authorize = () => {
        if (admission) {
          if (opts.claim !== undefined) throw new Error('Admission does not consume a claim');
          return;
        }
        if (!opts.claim) throw new TaskCommandError('WORK_SET_CLAIM_REQUIRED', 'Provide an active claim for this Work Item.');
        loadSqliteForJsonCommand();
        if (existsSync(path.join(runtime, 'runtime.sqlite'))) {
          const store = openRuntimeSqliteStore({ rootDir: root });
          try { if (isActiveRuntimeTaskClaim(store.getClaimByToken(opts.claim), data.id)) return; }
          finally { store.close(); }
        }
        throw new TaskCommandError('WORK_SET_INVALID_CLAIM', 'Claim is not active for this Work Item.');
      };
      authorize();
      let scope: PullRequestScope | undefined;
      const transition = { item: id, at: new Date().toISOString(), before_sha256: digest(old), category: rule.edgeCategory, rule: rule.id, from, to, ...(opts.claim ? { claim_sha256: digest(opts.claim) } : {}) };
      // The existing terminal preflight owns evidence, changed-file coverage and checklist policy.
      // It must never perform the actual write: state and receipt have one commit point below.
      if (terminal) {
        const checked = await transitionTask({ taskId: data.id, claimId: opts.claim!, status: opts.status, statusReason: opts.reason, rootDir: root, dryRun: true });
        scope = checked.prScope;
        if (path.resolve(root, checked.workItem.filePath) !== file) throw new Error('Terminal preflight resolved a different Work Item');
      }
      const receipt = { ...transition, ...(scope ? {pr_scope: scope} : {}) };
      const { completed_date: _completedDate, ...nonterminalData } = data;
      const candidate = { ...(terminal ? data : nonterminalData), ...to, ...(terminal ? { completed_date: data.completed_date ?? receipt.at.slice(0, 10) } : {}), transition_receipts: [...(data.transition_receipts ?? []), receipt] };
      await check(candidate);
      const serialized = header[1] + yaml.dump(candidate, { noRefs: true, lineWidth: -1 }).replaceAll('\n', header[2]) + header[3] + old.slice(header[0].length);
      const temp = path.join(scope ? runtime : backlog, `.work-set-${randomUUID()}.tmp`);
      await access(file, constants.W_OK);
      const handle = await open(temp, 'wx', (await lstat(file)).mode & 0o777);
      try {
        try { await handle.writeFile(serialized); await handle.sync(); } finally { await handle.close(); }
        if (await realpath(file) !== file || !(await readFile(file)).equals(bytes)) throw new Error('Work Item changed before commit');
        if (scope) verifyPullRequestScope({root,taskId:data.id,claimId:opts.claim!,workItem:file}, scope);
        authorize();
        await rename(temp, file);
        committed = true;
      } finally { if (!committed) await unlink(temp); }
      if (process.platform !== 'win32') {
        const dir = await open(backlog, 'r');
        try { await dir.sync(); } finally { await dir.close(); }
      }
      if (!(await readFile(file)).equals(Buffer.from(serialized))) throw new Error('Canonical bytes differ after rename');
      return { id: data.id, path: relative, outcome: 'verified', receipt };
    } finally {
      try { await lease.close(); } finally { await unlink(lock); }
    }
  } catch (error) {
    if (committed) throw new TaskCommandError('WORK_SET_COMMITTED_UNVERIFIED', 'Rename committed; inspect the canonical item before retrying.', { id, path: relative, committed: true, cause: String(error) });
    throw error;
  }
}
