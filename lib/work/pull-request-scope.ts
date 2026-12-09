import { execFileSync, spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { existsSync, lstatSync, readFileSync, readlinkSync, realpathSync, type Stats } from 'node:fs';
import path from 'node:path';
import { DEFAULT_WORKSPACE_DIRS, parseDocumentFrontmatter } from './projection.js';
import { matchesItemIdentity } from './canonical-item.js';
import { canonicalizeWorkItemScopeRef } from './scope-ref.js';
import { TaskCommandError } from '../task/errors.js';
import { openRuntimeSqliteStore, type RuntimeClaimRecord } from '../runtime/sqlite-store.js';

export interface PullRequestScope {
  pr: string; prId: number; repoId: number; source: string; head: string; target: string; base: string;
  inputs: string[]; outputs: string[]; digest: string;
}
function fail(message: string): never { throw new TaskCommandError('WORK_PR_SCOPE_INVALID', message); }

export function supportedDiffPaths(paths: readonly string[]): boolean {
  return paths.length > 0 && paths.every(p => !/[\\\x00-\x1f\uFFFD]/.test(p));
}

function readPinnedObject(root: string, ...args: string[]): Buffer {
  return execFileSync('git', ['--no-replace-objects', ...args], {
    cwd: root, stdio: ['ignore', 'pipe', 'pipe'], timeout: 30_000,
  });
}

// An absent entry is distinct from a tree, symlink or gitlink at that path.
export function pinnedBlob(root: string, head: string, relative: string): Buffer | undefined {
  const entry = readPinnedObject(root,'--literal-pathspecs','ls-tree','-z',head,'--',relative).toString();
  if (!entry) return undefined;
  const blob = /^(?:100644|100755) blob ([0-9a-f]{40})\t/.exec(entry);
  if (!blob || entry !== `${blob[0]}${relative}\0`) fail('Expected a regular pinned blob');
  return readPinnedObject(root,'cat-file','blob',blob[1]);
}

// Inventory the published namespace, including documents inherited from the base.
// These paths prove identity; they are not claim inputs or receipt fields.
function* pinnedWorkspaceDocuments(root: string, head: string, record?: string) {
  const utf8 = new TextDecoder('utf-8', { fatal: true, ignoreBOM: true });
  try {
    const listing = readPinnedObject(root, 'ls-tree', '-r', '-t', '-z', head, '--', ...DEFAULT_WORKSPACE_DIRS);
    const entries = utf8.decode(listing).split('\0');
    if (entries.pop() !== '') fail('Incomplete pinned listing');
    for (const entry of entries) {
      const match = /^(\d{6}) (blob|tree|commit) ([0-9a-f]{40})\t([\s\S]+)$/.exec(entry);
      if (!match) fail('Malformed pinned tree entry');
      const [, mode, , oid, file] = match;
      if (file === record || (record?.startsWith(file + '/') && mode !== '040000')) fail('Unsafe or occupied pinned Record output');
      if (DEFAULT_WORKSPACE_DIRS.includes(file) && mode !== '040000') fail('Expected pinned workspace directory');
      if (!['100644', '100755'].includes(mode) || !file.toLowerCase().endsWith('.md')) continue;
      if (file.startsWith('backlog/audit/') || file.split('/').some(part => part.startsWith('.'))) continue;
      const bytes = readPinnedObject(root, 'cat-file', 'blob', oid);
      const { data } = parseDocumentFrontmatter(utf8.decode(bytes));
      yield {file, data};
    }
  } catch (error) {
    if (error instanceof TaskCommandError) throw error;
    fail('Could not inventory the pinned tree');
  }
}

function verifyPinnedTargets(root: string, head: string, selected: string, taskId: string, record?: string) {
  const id = canonicalizeWorkItemScopeRef(taskId);
  let matches = 0;
  for (const {file, data} of pinnedWorkspaceDocuments(root, head, record)) {
    if (!matchesItemIdentity(data.id, id)) continue;
    if (file !== selected || data.type !== 'work-item' || data.lifecycle === 'archived') fail('Unexpected pinned Work Item candidate');
    matches++;
  }
  if (matches !== 1) fail('Expected one selected Work Item in the pinned tree');
}

export function matchingPinnedBlob(root: string, head: string, relative: string): Buffer | undefined {
  const file = path.resolve(realpathSync(root), relative);
  const bytes = pinnedBlob(root, head, relative);
  const local = lstatSync(file, {throwIfNoEntry:false});
  if (!bytes && !local) return undefined;
  if (!bytes || !local?.isFile() || realpathSync(file) !== file || !readFileSync(file).equals(bytes)) {
    fail('Worktree file differs from the regular pinned blob');
  }
  return bytes;
}

// Policy documents inherited from the base are not necessarily in the PR diff or checkout.
// Inventory them from the audited tree; only these blob bytes can supply workspace policy.
export function verifiedPolicyBlobs(root: string, head: string): Map<string, Buffer> {
  const namespace = 'schemas/work-management';
  const roots = readPinnedObject(root, 'ls-tree', '--name-only', '-z', head).toString().split('\0');
  if (roots.some(name => name.toLowerCase() === 'schemas' && name !== 'schemas')) fail('Ambiguous schema root');
  const listing = readPinnedObject(root, 'ls-tree', '-r', '-t', '-z', head, '--', 'schemas');
  const documents = new Map<string, Buffer>();
  for (const entry of new TextDecoder('utf-8', {fatal:true}).decode(listing).split('\0').filter(Boolean)) {
    const tab = entry.indexOf('\t'), file = entry.slice(tab + 1), lower = file.toLowerCase();
    if (lower !== 'schemas' && lower !== namespace && !lower.startsWith(namespace + '/')) continue;
    if (file !== 'schemas' && file !== namespace && !file.startsWith(namespace + '/')) fail('Ambiguous policy namespace spelling');
    if (entry.startsWith('040000 tree ') && !lower.endsWith('.json')) continue;
    if (file === 'schemas' || file === namespace || !/^100(?:644|755) blob /.test(entry)) fail('Unsafe pinned policy path');
    if (!lower.endsWith('.json')) continue;
    const bytes = matchingPinnedBlob(root, head, file);
    if (!bytes) fail('Missing pinned policy document');
    documents.set(file, bytes);
  }
  return documents;
}

export function isActiveRuntimeTaskClaim(claim: RuntimeClaimRecord | undefined | null, taskId: string): boolean {
  return claim?.target_type === 'task' && claim.target_id === taskId && claim.state === 'active' && Date.parse(claim.expires_at) > Date.now();
}

type ScopeTarget = { root: string; taskId: string; workItem: string; newRecord?: string; candidateBytes?: Buffer };

function worktreeStatus(root: string) {
  return readPinnedObject(root,'status','--porcelain=v1','-z','--untracked-files=all','--ignore-submodules=none');
}

function assertClean(root: string) {
  if (worktreeStatus(root).length) throw new TaskCommandError('WORK_PR_SCOPE_DIRTY','Index, worktree and untracked paths must match the published head.');
}

// A dirty edit removing the published link must not downgrade recovery to the legacy path.
export function hasRecoveryPrLink(target: ScopeTarget & {candidateBytes: Buffer}): boolean {
  const linked = (urls: unknown) => urls !== undefined && !(Array.isArray(urls) && !urls.length);
  if (linked(parseDocumentFrontmatter(target.candidateBytes.toString()).data.links?.pull_requests)) return true;
  const head = spawnSync('git',['--no-replace-objects','rev-parse','--verify','--quiet','HEAD'],{cwd:target.root,encoding:'utf8',env:{...process.env,LC_ALL:'C'}});
  if (head.error) throw head.error;
  if (head.status === 1 || (head.status === 128 && head.stderr.includes('not a git repository'))) return false;
  if (head.status !== 0) fail('Could not inspect the published Work Item');
  const oid = head.stdout.trim();
  const selected = pinnedBlob(target.root, oid, target.workItem);
  if (selected && linked(parseDocumentFrontmatter(selected.toString()).data.links?.pull_requests)) return true;
  // Neither checkout paths nor a diff can establish the absence of a published link.
  for (const {data} of pinnedWorkspaceDocuments(target.root, oid)) {
    if (data.type === 'work-item' && linked(data.links?.pull_requests) &&
        matchesItemIdentity(data.id, canonicalizeWorkItemScopeRef(target.taskId))) return true;
  }
  return false;
}

// No caller ref, base override, provider file inventory, or claim needed to identify the PR.
function pinPullRequestScope(options: ScopeTarget, expected?: PullRequestScope) {
  const { taskId } = options;
  const root = realpathSync(options.root);
  const exec = (bin: string, args: string[]) => {
    try { return execFileSync(bin, args, { cwd: root, encoding: 'utf8', stdio: ['ignore','pipe','pipe'], timeout: 30_000 }); }
    catch { return fail(`Cannot verify ${bin} ${args[0]}`); }
  };
  const git = (...args: string[]) => exec('git', ['--no-replace-objects', ...args]);
  assertClean(root);
  // Bootstrap from this commit's Work Item; the provider and remote must confirm the same head.
  const head = git('rev-parse','HEAD').trim();
  const relative = path.relative(root, path.resolve(root,options.workItem)).split(path.sep).join('/');
  if (!/^backlog\/[^./\\][^/\\]*\.md$/.test(relative)) fail('Expected a canonical Work Item path');
  const blob = matchingPinnedBlob(root, head, relative);
  if (!blob || (options.candidateBytes && !blob.equals(options.candidateBytes))) fail('Expected the selected Work Item in the pinned head');
  const {data} = parseDocumentFrontmatter(blob.toString());
  if (data.type !== 'work-item' || data.id !== taskId || data.lifecycle === 'archived') fail('Unexpected pinned Work Item identity');
  const urls = data.links?.pull_requests;
  const match = Array.isArray(urls) && urls.length === 1 && typeof urls[0] === 'string' && /^https:\/\/github\.com\/([\w.-]+\/[\w.-]+)\/pull\/([1-9]\d*)$/.exec(urls[0]);
  if (!match) throw new TaskCommandError('WORK_PR_SCOPE_REQUIRED', 'Exactly one linked GitHub pull request is required.');
  const [pr, repo, number] = match;
  const origin = git('remote','get-url','origin').trim().replace(/\.git$/, '');
  if (![ `https://github.com/${repo}`, `git@github.com:${repo}`, `ssh://git@github.com/${repo}` ].includes(origin)) fail('PR repository differs from origin');
  const m = JSON.parse(exec('gh',['api','--hostname','github.com',`repos/${repo}/pulls/${number}`]));
  if (m.state !== 'open' || m.html_url !== pr || String(m.number) !== number || !Number.isSafeInteger(m.id) || !Number.isSafeInteger(m.base?.repo?.id) || m.head?.repo?.id !== m.base.repo.id || m.head.repo.full_name !== repo || m.base.repo.full_name !== repo) fail('Expected the linked open, same-repository PR');
  for (const end of [m.head,m.base]) {
    if (!/^[a-f0-9]{40}$/.test(end.sha) || typeof end.ref !== 'string') fail('Invalid PR ref identity');
    git('check-ref-format', `refs/heads/${end.ref}`);
  }
  if (m.head.ref === m.base.ref || git('symbolic-ref','HEAD').trim() !== `refs/heads/${m.head.ref}` || head !== m.head.sha || git('rev-parse','HEAD').trim() !== head) fail('PR source differs from local branch or HEAD');
  const refs = [m.head.ref,m.base.ref].map(ref => `refs/heads/${ref}`);
  git('fetch','--no-tags','--no-prune','--no-write-fetch-head','--no-recurse-submodules','--refmap=','origin', ...refs);
  const remote = git('ls-remote','--refs','origin', ...refs).trim().split('\n').sort();
  if (JSON.stringify(remote) !== JSON.stringify([`${m.head.sha}\t${refs[0]}`,`${m.base.sha}\t${refs[1]}`].sort())) fail('Remote ref OIDs differ from PR metadata');
  const mergeBase = git('merge-base','--all',m.base.sha,m.head.sha).trim();
  if (!/^[a-f0-9]{40}$/.test(mergeBase)) fail('No unique merge base');
  const inputs = git('diff','--no-ext-diff','--no-renames','--ignore-submodules=none','--name-only','-z',mergeBase,m.head.sha,'--').split('\0').filter(Boolean).sort();
  if (!supportedDiffPaths(inputs)) fail('Empty or unsupported Git changeset');
  const outputs = [options.workItem,...(options.newRecord ? [options.newRecord] : [])].map((file,i) => {
    const abs = path.resolve(root,file), rel = path.relative(root,abs).split(path.sep).join('/');
    if (!(i === 0 ? /^backlog\/[^./\\][^/\\]*\.md$/ : /^backlog\/records\/record-[\w-]+\.md$/).test(rel)) fail('Output outside canonical Work Item/Record namespace');
    if (i === 0) {
      if (realpathSync(abs) !== abs) fail('Unsafe Work Item output');
    } else {
      // The selected regular Work Item already establishes its real backlog parent.
      const parent = lstatSync(path.dirname(abs), { throwIfNoEntry: false });
      if ((parent && !parent.isDirectory()) || lstatSync(abs, { throwIfNoEntry: false })) fail('Unsafe or occupied Record output');
    }
    return rel;
  });
  verifyPinnedTargets(root, m.head.sha, relative, taskId, outputs[1]);
  const fields = {pr,prId:m.id,repoId:m.base.repo.id,source:m.head.ref,head:m.head.sha,target:m.base.ref,base:m.base.sha,inputs,outputs};
  const receipt = {...fields,digest:createHash('sha256').update(JSON.stringify(fields)).digest('hex')};
  if (expected && receipt.digest !== expected.digest) fail('Pinned PR identity or scope changed');
  if (git('symbolic-ref','HEAD').trim() !== refs[0] || git('rev-parse','HEAD').trim() !== receipt.head) fail('Local PR source changed');
  return {receipt, mergeBase};
}

// Status alone hides skip-worktree/assume-unchanged entries and ignored recreations of deleted inputs.
function observableRecoveryPaths(root: string, scope: PullRequestScope): boolean {
  const missing = new Set([...scope.inputs, ...scope.outputs]);
  for (const entry of readPinnedObject(root, 'ls-files', '-v', '-z').toString().split('\0')) {
    if (missing.delete(entry.slice(2)) && !entry.startsWith('H ')) return false;
  }
  for (const file of missing) {
    const entry = lstatSync(path.join(root,file), {throwIfNoEntry:false});
    if (entry && !entry.isDirectory()) return false;
  }
  return true;
}

type RecoveryScope = PullRequestScope & { rawInputs: string };

// Sample raw checkout bytes, not Git's cleaned/normalized blobs. The WI is the
// one intended write: its original and resulting bytes have independent checks.
function rawInputDigest(root: string, scope: PullRequestScope): string {
  const hash = createHash('sha256');
  const base = realpathSync(root);
  for (const input of scope.inputs) {
    if (input === scope.outputs[0]) continue;
    const file = path.join(base,input);
    const entry = lstatSync(file,{throwIfNoEntry:false});
    hash.update(input).update('\0');
    if (!entry) { hash.update('absent\0'); continue; }
    if (realpathSync(path.dirname(file)) !== path.dirname(file)) fail('Indirect recovery input path');
    if (entry.isDirectory()) {
      // A file replaced by a tree has no bytes of its own; the diff pins its children.
      const published = readPinnedObject(root,'--literal-pathspecs','ls-tree','-z',scope.head,'--',input);
      if (!published.toString().startsWith('040000 tree ')) fail('Cannot pin raw bytes of a non-file recovery input');
      hash.update('tree\0'); continue;
    }
    const bytes = entry.isFile() ? readFileSync(file) : entry.isSymbolicLink() ? readlinkSync(file,{encoding:'buffer'}) : fail('Unsupported recovery input type');
    hash.update(`${entry.isFile() ? 'file' : 'link'}:${bytes.length}:`).update(bytes);
  }
  return hash.digest('hex');
}

// Supported writers serialize via the active claim/path locks. This terminal
// observation checks the result; it does not provide CAS against out-of-band writers.
export function matchesRecoveryOutput(root: string, scope: RecoveryScope, bytes: Buffer, before: Stats): boolean {
  if (!observableRecoveryPaths(root,scope) || rawInputDigest(root,scope) !== scope.rawInputs) return false;
  const [relative] = scope.outputs;
  const status = worktreeStatus(root);
  if (status.length && !status.equals(Buffer.from(` M ${relative}\0`))) return false;
  const file = path.join(realpathSync(root),relative);
  const current = lstatSync(file,{throwIfNoEntry:false});
  return !!current?.isFile() && realpathSync(file) === file && current.dev === before.dev &&
    current.ino === before.ino && current.mode === before.mode && readFileSync(file).equals(bytes);
}

export function pinRecoveryPullRequest(target: ScopeTarget, expected?: RecoveryScope): RecoveryScope {
  const {receipt, mergeBase} = pinPullRequestScope(target, expected);
  if (mergeBase !== receipt.base) fail('Published head is not fresh against the PR base');
  if (!observableRecoveryPaths(target.root,receipt)) fail('Cannot verify the recovery paths against the published tree');
  const rawInputs = rawInputDigest(target.root,receipt);
  if (expected && rawInputs !== expected.rawInputs) fail('Raw recovery input bytes changed during planning');
  assertClean(target.root);
  return {...receipt, rawInputs};
}

export function verifyPullRequestScope(options: ScopeTarget & {claimId: string}, expected?: PullRequestScope): PullRequestScope {
  const {root, claimId, taskId} = options;
  if (!existsSync(path.join(root,'.doc-vader/runtime/runtime.sqlite'))) throw new TaskCommandError('TASK_RUNTIME_CLAIM_MISSING','An active runtime claim is required.');
  const {receipt} = pinPullRequestScope(options, expected);
  const store = openRuntimeSqliteStore({rootDir:root});
  try {
    if (!isActiveRuntimeTaskClaim(store.getClaimByToken(claimId), taskId)) fail('No active matching runtime claim');
  } finally { store.close(); }
  assertClean(root);
  return receipt;
}

export function auditPullRequestScope(options: ScopeTarget & {claimId: string}, expected?: PullRequestScope): PullRequestScope {
  const {root, claimId} = options;
  const receipt = verifyPullRequestScope(options, expected);
  const {inputs, outputs} = receipt;
  const store = openRuntimeSqliteStore({rootDir:root});
  try {
    const base = {mergeTargetRef:receipt.base};
    // Legacy callers retain full path-lock coverage until the C3/C4 migration cuts.
    const changes = store.auditChangedFiles(claimId,base);
    for (const audit of [changes,store.auditClaimedPaths(claimId,inputs,base),store.auditClaimedPaths(claimId,outputs,base)]) {
      if (!audit.passed) throw new TaskCommandError('WORK_PR_SCOPE_UNCOVERED','PR scope or mandatory output lacks valid claim coverage.',{paths:audit.diagnostics.map(d=>d.path),fresh:audit.fresh,mergeable:audit.mergeable});
    }
    if (JSON.stringify(changes.changedPaths.slice().sort()) !== JSON.stringify(inputs)) fail('Runtime changed paths differ from pinned Git scope');
  } finally { store.close(); }
  return receipt;
}
