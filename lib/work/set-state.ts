import { createHash, randomUUID } from 'node:crypto';
import { constants } from 'node:fs';
import { access, lstat, mkdir, open, readFile, realpath, rename, unlink } from 'node:fs/promises';
import path from 'node:path';
import yaml from 'js-yaml';
import { transitionTask } from '../task/transition.js';
import { getClaimStatus } from '../task/claims.js';
import { TaskCommandError } from '../task/errors.js';
import { loadSchemas } from '../work-management/frontmatter-lint.js';
import { resolveStateVector } from '../work-management/transition-profile.js';
import { evaluateTransition } from '../work-management/state-transition-evaluator.js';
import { collectMarkdownFiles, DEFAULT_WORKSPACE_DIRS, parseDocumentFrontmatter, projectedDocumentIdentity } from './projection.js';
import { canonicalizeWorkItemScopeRef } from './scope-ref.js';

const digest = (value: string) => createHash('sha256').update(value).digest('hex');
const schema = 'schemas/work-management/frontmatter/work-item.json';

// Node 22 announces node:sqlite on first load. Keep this command's JSON channel clean,
// without suppressing other diagnostics or changing the process-wide warning mode.
function loadSqliteForJsonCommand() {
  const emit = process.emitWarning;
  try {
    process.emitWarning = function (warning, ...args) {
      if (warning === 'SQLite is an experimental feature and might change at any time' && args[0] === 'ExperimentalWarning') return;
      return Reflect.apply(emit, process, [warning, ...args]);
    } as typeof emit;
    process.getBuiltinModule('node:sqlite');
  } finally { process.emitWarning = emit; }
}

async function resolveItem(root: string, id: string) {
  const matches: string[] = [];
  for (const name of DEFAULT_WORKSPACE_DIRS) {
    const dir = path.join(root, name);
    if (await realpath(dir).catch(error => { if (error.code !== 'ENOENT') throw error; }) === undefined) continue;
    if (await realpath(dir) !== dir) throw new Error(`Unexpected symlink: ${name}`);
    for (const file of await collectMarkdownFiles(dir)) {
      if (file.startsWith(path.join(root, 'backlog', 'audit') + path.sep)) continue;
      const { data } = parseDocumentFrontmatter(await readFile(file, 'utf8'));
      if (projectedDocumentIdentity({ type: 'work-item', id: data.id })?.nodeId === id) matches.push(file);
    }
  }
  if (matches.length !== 1 || path.dirname(matches[0]) !== path.join(root, 'backlog')) {
    throw new TaskCommandError('WORK_SET_TARGET', 'Expected one canonical non-archived Work Item in backlog.', { id, matches: matches.map(file => path.relative(root, file)) });
  }
  return matches[0];
}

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
      const file = await resolveItem(root, id);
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
      if (!rule || !['terminal', 'execution', 'admission'].includes(rule.edgeCategory ?? '') || (rule.edgeCategory === 'admission') !== admission) {
        throw new TaskCommandError('WORK_SET_DISALLOWED', 'No authorized transition edge');
      }
      const authorize = async () => {
        if (admission) {
          if (opts.claim !== undefined) throw new Error('Admission does not consume a claim');
          return;
        }
        if (!opts.claim) throw new TaskCommandError('WORK_SET_CLAIM_REQUIRED', 'Provide an active claim for this Work Item.');
        loadSqliteForJsonCommand();
        const claim = await getClaimStatus(opts.claim, { rootDir: root });
        if (claim.state !== 'active' || claim.taskId !== data.id || !claim.claim || Date.parse(claim.claim.expiresAt) <= Date.now()) {
          throw new TaskCommandError('WORK_SET_INVALID_CLAIM', 'Claim is not active for this Work Item.');
        }
      };
      await authorize();
      const receipt = { item: id, at: new Date().toISOString(), before_sha256: digest(old), category: rule.edgeCategory, rule: rule.id, from, to, ...(opts.claim ? { claim_sha256: digest(opts.claim) } : {}) };
      // The existing terminal preflight owns evidence, changed-file coverage and checklist policy.
      // It must never perform the actual write: state and receipt have one commit point below.
      if (terminal) {
        const checked = await transitionTask({ taskId: data.id, claimId: opts.claim!, status: opts.status, statusReason: opts.reason, rootDir: root, dryRun: true });
        if (path.resolve(root, checked.workItem.filePath) !== file) throw new Error('Terminal preflight resolved a different Work Item');
      }
      const candidate = { ...data, ...to, ...(terminal ? { completed_date: data.completed_date ?? receipt.at.slice(0, 10) } : {}), transition_receipts: [...(data.transition_receipts ?? []), receipt] };
      await check(candidate);
      const serialized = header[1] + yaml.dump(candidate, { noRefs: true, lineWidth: -1 }).replaceAll('\n', header[2]) + header[3] + old.slice(header[0].length);
      const temp = path.join(backlog, `.work-set-${randomUUID()}.tmp`);
      await access(file, constants.W_OK);
      const handle = await open(temp, 'wx', (await lstat(file)).mode & 0o777);
      try {
        try { await handle.writeFile(serialized); await handle.sync(); } finally { await handle.close(); }
        if (await realpath(file) !== file || !(await readFile(file)).equals(bytes)) throw new Error('Work Item changed before commit');
        await authorize();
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
