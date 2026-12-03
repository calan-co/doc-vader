import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { existsSync, lstatSync, realpathSync } from 'node:fs';
import path from 'node:path';
import { TaskCommandError } from '../task/errors.js';
import { openRuntimeSqliteStore, type RuntimeClaimRecord } from '../runtime/sqlite-store.js';

export interface PullRequestScope {
  pr: string; prId: number; repoId: number; source: string; head: string; target: string; base: string;
  inputs: string[]; outputs: string[]; digest: string;
}
function fail(message: string): never { throw new TaskCommandError('WORK_PR_SCOPE_INVALID', message); }

export function isActiveRuntimeTaskClaim(claim: RuntimeClaimRecord | undefined | null, taskId: string): boolean {
  return claim?.target_type === 'task' && claim.target_id === taskId && claim.state === 'active' && Date.parse(claim.expires_at) > Date.now();
}

// No caller ref, base override, provider file inventory, or implicit remote tracking update.
export function auditPullRequestScope(options: {
  root: string; links: unknown; taskId: string; claimId: string; workItem: string; newRecord?: string;
}, expected?: PullRequestScope): PullRequestScope {
  const { links, claimId, taskId } = options;
  const root = realpathSync(options.root);
  if (!existsSync(path.join(root,'.doc-vader/runtime/runtime.sqlite'))) throw new TaskCommandError('TASK_RUNTIME_CLAIM_MISSING','An active runtime claim is required.');
  const urls = (links as { pull_requests?: unknown } | undefined)?.pull_requests;
  const match = Array.isArray(urls) && urls.length === 1 && typeof urls[0] === 'string' && /^https:\/\/github\.com\/([\w.-]+\/[\w.-]+)\/pull\/([1-9]\d*)$/.exec(urls[0]);
  if (!match) throw new TaskCommandError('WORK_PR_SCOPE_REQUIRED', 'Exactly one linked GitHub pull request is required.');
  const [pr, repo, number] = match;
  const exec = (bin: string, args: string[]) => {
    try { return execFileSync(bin, args, { cwd: root, encoding: 'utf8', stdio: ['ignore','pipe','pipe'], timeout: 30_000 }); }
    catch { return fail(`Cannot verify ${bin} ${args[0]}`); }
  };
  const git = (...args: string[]) => exec('git', args);
  const clean = () => {
    if (git('status','--porcelain=v1','-z','--untracked-files=all','--ignore-submodules=none')) throw new TaskCommandError('WORK_PR_SCOPE_DIRTY','Index, worktree and untracked paths must match the published head.');
  };
  clean();
  const origin = git('remote','get-url','origin').trim().replace(/\.git$/, '');
  if (![ `https://github.com/${repo}`, `git@github.com:${repo}`, `ssh://git@github.com/${repo}` ].includes(origin)) fail('PR repository differs from origin');
  const m = JSON.parse(exec('gh',['api','--hostname','github.com',`repos/${repo}/pulls/${number}`]));
  if (m.state !== 'open' || m.html_url !== pr || String(m.number) !== number || !Number.isSafeInteger(m.id) || !Number.isSafeInteger(m.base?.repo?.id) || m.head?.repo?.id !== m.base.repo.id || m.head.repo.full_name !== repo || m.base.repo.full_name !== repo) fail('Expected the linked open, same-repository PR');
  for (const end of [m.head,m.base]) {
    if (!/^[a-f0-9]{40}$/.test(end.sha) || typeof end.ref !== 'string') fail('Invalid PR ref identity');
    git('check-ref-format', `refs/heads/${end.ref}`);
  }
  if (m.head.ref === m.base.ref || git('symbolic-ref','HEAD').trim() !== `refs/heads/${m.head.ref}` || git('rev-parse','HEAD').trim() !== m.head.sha) fail('PR source differs from local branch or HEAD');
  const refs = [m.head.ref,m.base.ref].map(ref => `refs/heads/${ref}`);
  git('fetch','--no-tags','--no-prune','--no-write-fetch-head','--no-recurse-submodules','--refmap=','origin', ...refs);
  const remote = git('ls-remote','--refs','origin', ...refs).trim().split('\n').sort();
  if (JSON.stringify(remote) !== JSON.stringify([`${m.head.sha}\t${refs[0]}`,`${m.base.sha}\t${refs[1]}`].sort())) fail('Remote ref OIDs differ from PR metadata');
  if (!/^[a-f0-9]{40}$/.test(git('merge-base','--all',m.base.sha,m.head.sha).trim())) fail('No unique merge base');
  const inputs = git('diff','--no-ext-diff','--no-renames','--name-only','-z',`${m.base.sha}...${m.head.sha}`,'--').split('\0').filter(Boolean).sort();
  if (!inputs.length || inputs.some(p => /[\\\x00-\x1f\uFFFD]/.test(p))) fail('Empty or unsupported Git changeset');
  const outputs = [options.workItem,...(options.newRecord ? [options.newRecord] : [])].map((file,i) => {
    const abs = path.resolve(root,file), rel = path.relative(root,abs).split(path.sep).join('/');
    if (!(i === 0 ? /^backlog\/[^./\\][^/\\]*\.md$/ : /^backlog\/records\/record-[\w-]+\.md$/).test(rel)) fail('Output outside canonical Work Item/Record namespace');
    const parent = path.dirname(abs);
    if (i === 0 ? realpathSync(abs) !== abs : realpathSync(path.join(root,'backlog')) !== path.join(root,'backlog') || (lstatSync(parent,{throwIfNoEntry:false}) && realpathSync(parent) !== parent) || lstatSync(abs,{throwIfNoEntry:false})) fail('Unsafe, noncanonical or occupied output');
    return rel;
  });
  const fields = {pr,prId:m.id,repoId:m.base.repo.id,source:m.head.ref,head:m.head.sha,target:m.base.ref,base:m.base.sha,inputs,outputs};
  const receipt = {...fields,digest:createHash('sha256').update(JSON.stringify(fields)).digest('hex')};
  if (expected && receipt.digest !== expected.digest) fail('Pinned PR identity or scope changed');
  const store = openRuntimeSqliteStore({rootDir:root});
  try {
    const claim = store.getClaimByToken(claimId);
    if (!isActiveRuntimeTaskClaim(claim, taskId)) fail('No active matching runtime claim');
    const base = {mergeTargetRef:receipt.base};
    // Preserve freshness, mergeability and rename policy; additionally require *all* input
    // locks without historical exemptions. Output locks never enlarge the input changeset.
    const changes = store.auditChangedFiles(claimId,base);
    for (const audit of [changes,store.auditClaimedPaths(claimId,inputs,base),store.auditClaimedPaths(claimId,outputs,base)]) {
      if (!audit.passed) throw new TaskCommandError('WORK_PR_SCOPE_UNCOVERED','PR scope or mandatory output lacks valid claim coverage.',{paths:audit.diagnostics.map(d=>d.path),fresh:audit.fresh,mergeable:audit.mergeable});
    }
    if (JSON.stringify(changes.changedPaths.slice().sort()) !== JSON.stringify(inputs)) fail('Runtime changed paths differ from pinned Git scope');
  } finally { store.close(); }
  clean();
  return receipt;
}
