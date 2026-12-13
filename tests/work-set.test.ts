import { execFile, spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { mkdirSync, mkdtempSync, readFileSync, readdirSync, renameSync, rmSync, writeFileSync } from 'node:fs';
import { promisify } from 'node:util';
import { tmpdir } from 'node:os';
import path from 'node:path';
import matter from 'gray-matter';
import { afterEach, expect, it } from 'vitest';

import { publishFixtureHead, publishWorkPr } from './helper/published-work-pr.js';
import { claimTask, getClaimStatus } from '../lib/task/claims.js';

const cli = path.resolve('dist/cli/doc-vader.js');
const roots: string[] = [];
const file = 'backlog/123-test.md';
const body = '\r\n## Goal\r\n\r\nKeep the trailing spaces.  \r\n';
function project() {
  const root = mkdtempSync(path.join(tmpdir(), 'dv-set-'));
  roots.push(root);
  mkdirSync(path.join(root, 'backlog'));
  writeFileSync(path.join(root, file), `---\r\nid: wi-123\r\ntype: work-item\r\nsubtype: task\r\ntitle: Example\r\npriority: medium\r\nlifecycle: draft\r\nstatus: draft\r\nstatus_reason: awaiting-approval\r\ntags: [keep, afk]\r\n---\r\n${body}`);
  return root;
}
afterEach(() => roots.splice(0).forEach(root => rmSync(root, { recursive: true, force: true })));
function run(root: string, args: string[], preload?: string, input?: string, env?: NodeJS.ProcessEnv) {
  return spawnSync(process.execPath, ['--no-warnings', ...(preload ? ['--require', preload] : []), cli, ...args], { cwd: root, encoding: 'utf8', input, env: { ...process.env, ...env } });
}
const admit = ['work', 'set', 'wi-123', '--status', 'ready', '--reason', 'prioritized'];
it('admits the canonical draft and commits its receipt in the same document', () => {
  const root = project(), result = run(root, admit);
  expect(result.status, result.stderr).toBe(0);
  expect(result.stderr).toBe('');
  const { receipt, ...summary } = JSON.parse(result.stdout);
  expect(summary).toEqual({ id: 'wi-123', path: file, outcome: 'verified' });
  expect(receipt).toMatchObject({ category: 'admission', rule: 'forward-draft-to-ready', from: { lifecycle: 'draft', status: 'draft', status_reason: 'awaiting-approval' }, to: { lifecycle: 'active', status: 'ready', status_reason: 'prioritized' } });
  const raw = readFileSync(path.join(root, file), 'utf8');
  expect(matter(raw).data).toMatchObject({ ...receipt.to, tags: ['keep', 'afk'], transition_receipts: [receipt] });
  expect(raw.endsWith(body)).toBe(true);
});

it('requires an active claim for execution and preserves the admission receipt', { timeout: 30_000 }, () => {
  const root = project();
  expect(run(root, admit).status).toBe(0);
  const before = readFileSync(path.join(root, file), 'utf8');
  const start = ['work', 'set', 'wi:123', '--status', 'running', '--reason', 'implementation'];
  const denied = run(root, start);
  expect(denied.stdout).toBe('');
  expect(JSON.parse(denied.stderr).error.code).toBe('WORK_SET_CLAIM_REQUIRED');
  expect(readFileSync(path.join(root, file), 'utf8')).toBe(before);
  const claim = run(root, ['work', 'claim', 'wi-123', '--json']);
  expect(claim.status, claim.stderr).toBe(0);
  const token = JSON.parse(claim.stdout).claimToken;
  const started = run(root, [...start, '--claim', token]);
  expect(started.status, started.stderr).toBe(0);
  expect(started.stderr).toBe('');
  const { receipt } = JSON.parse(started.stdout);
  expect(receipt).toMatchObject({ category: 'execution', claim_sha256: expect.stringMatching(/^[a-f0-9]{64}$/), rule: 'forward-ready-to-running' });
  const after = readFileSync(path.join(root, file), 'utf8');
  expect(after).not.toContain(token);
  expect(matter(after).data.transition_receipts).toEqual([...matter(before).data.transition_receipts, receipt]);
  const complete = ['work', 'set', 'wi-123', '--status', 'completed', '--reason', 'completed'];
  expect(JSON.parse(run(root, complete).stderr).error.code).toBe('WORK_SET_CLAIM_REQUIRED');
  expect(JSON.parse(run(root, [...complete, '--claim', token]).stderr).error.code).toBe('TASK_TRANSITION_MISSING_EVIDENCE');
  expect(readFileSync(path.join(root, file), 'utf8')).toBe(after);
});

it('requires the matched rule category to describe the requested target', { timeout: 30_000 }, () => {
  const root = project();
  expect(run(root, admit).status).toBe(0);
  const claim = run(root, ['work', 'claim', 'wi-123', '--json']);
  const token = JSON.parse(claim.stdout).claimToken;
  const set = (status: string, reason: string) => run(root, ['work','set','wi-123','--status',status,'--reason',reason,'--claim',token]);
  expect(set('running','implementation').status).toBe(0);
  const before = readFileSync(path.join(root, file));
  const denied = set('completed','awaiting-review');
  expect(JSON.parse(denied.stderr).error.code).toBe('WORK_SET_DISALLOWED');
  expect(readFileSync(path.join(root, file))).toEqual(before);
});

// This exercises spawned CLI and runtime-claim setup; keep its timeout local.
it('rolls a canonical completed item back to protected-PR workflow without erasing its receipt chain', { timeout: 15_000 }, () => {
  const root = project();
  expect(run(root, admit).status).toBe(0);
  const claim = JSON.parse(run(root, ['work', 'claim', 'wi-123', '--json']).stdout).claimToken;
  const admitted = matter(readFileSync(path.join(root, file), 'utf8'));
  const terminalReceipt = {
    item: 'wi:123', at: '2026-12-08T00:00:00.000Z', before_sha256: 'a'.repeat(64), category: 'terminal', rule: 'completed-from-running', claim_sha256: 'b'.repeat(64),
    from: { lifecycle: 'active', status: 'running', status_reason: 'implementation' }, to: { lifecycle: 'active', status: 'completed', status_reason: 'completed' },
  };
  writeFileSync(path.join(root, file), matter.stringify(admitted.content, { ...admitted.data, status: 'completed', status_reason: 'completed', completed_date: '2026-12-08', links: { evidence: ['[[record]]'] }, transition_receipts: [...admitted.data.transition_receipts, terminalReceipt] }));
  const before = readFileSync(path.join(root, file));
  const rollback = (status: string, reason: string, token?: string, preload?: string) => run(root, ['work', 'set', 'wi-123', '--status', status, '--reason', reason, ...(token ? ['--claim', token] : [])], preload);
  expect(JSON.parse(rollback('running', 'reverting-for-pr-workflow').stderr).error.code).toBe('WORK_SET_CLAIM_REQUIRED');
  for (const [status, reason] of [['running', 'implementation'], ['paused', 'blocked']]) {
    expect(JSON.parse(rollback(status, reason, claim).stderr).error.code).toBe('WORK_SET_DISALLOWED');
  }
  expect(readFileSync(path.join(root, file))).toEqual(before);

  const result = rollback('running', 'reverting-for-pr-workflow', claim);

  expect(result.status, result.stderr).toBe(0);
  const receipt = JSON.parse(result.stdout).receipt;
  expect(receipt).toMatchObject({ category: 'execution', rule: 'rollback-completed-to-running-for-pr-workflow', claim_sha256: createHash('sha256').update(claim).digest('hex'), before_sha256: createHash('sha256').update(before).digest('hex'), from: { status: 'completed', status_reason: 'completed' }, to: { status: 'running', status_reason: 'reverting-for-pr-workflow' } });
  const repaired = matter(readFileSync(path.join(root, file), 'utf8')).data;
  expect(repaired.completed_date).toBeUndefined();
  expect(repaired.transition_receipts).toEqual([...admitted.data.transition_receipts, terminalReceipt, receipt]);
});

it('rejects a completed-to-running rollback with a released success claim without changing item or runtime bytes', { timeout: 30_000 }, () => {
  const root = project();
  expect(run(root, admit).status).toBe(0);
  const claim = JSON.parse(run(root, ['work', 'claim', 'wi-123', '--json']).stdout).claimToken;
  expect(run(root, ['work', 'set', 'wi-123', '--status', 'running', '--reason', 'implementation', '--claim', claim]).status).toBe(0);
  const record = run(root, ['task', 'record', '--claim', claim, '--type', 'test-result', '--payload', '-', '--json'], undefined, JSON.stringify({ id: 'record:wi-123-evidence', summary: 'Completion validation', observation: 'Claim-scoped completion recorded evidence.', outcome: 'pass' }), publishWorkPr(root, '123-test.md'));
  expect(record.status, record.stderr).toBe(0);
  const released = run(root, ['claim', 'release', claim, '--outcome', 'success', '--json'], undefined, undefined, publishFixtureHead(root, ['backlog']));
  expect(released.status, released.stderr).toBe(0);

  const completed = matter(readFileSync(path.join(root, file), 'utf8'));
  const terminalReceipt = { item: 'wi:123', at: '2026-12-08T00:00:00.000Z', before_sha256: 'a'.repeat(64), category: 'terminal', rule: 'completed-from-running', claim_sha256: 'b'.repeat(64), from: { lifecycle: 'active', status: 'running', status_reason: 'implementation' }, to: { lifecycle: 'active', status: 'completed', status_reason: 'completed' } };
  writeFileSync(path.join(root, file), matter.stringify(completed.content, { ...completed.data, status: 'completed', status_reason: 'completed', transition_receipts: [...(completed.data.transition_receipts ?? []), terminalReceipt] }));
  const before = readFileSync(path.join(root, file));
  const runtimeBefore = readFileSync(path.join(root, '.doc-vader', 'runtime', 'runtime.sqlite'));

  const denied = run(root, ['work', 'set', 'wi-123', '--status', 'running', '--reason', 'reverting-for-pr-workflow', '--claim', claim]);

  expect(denied.status).toBe(1);
  expect(JSON.parse(denied.stderr).error.code).toBe('WORK_SET_INVALID_CLAIM');
  expect(readFileSync(path.join(root, file))).toEqual(before);
  expect(readFileSync(path.join(root, '.doc-vader', 'runtime', 'runtime.sqlite'))).toEqual(runtimeBefore);
});

it('does not let the legacy review rollback use the protected-PR reason', () => {
  const root = project();
  expect(run(root, admit).status).toBe(0);
  const claim = JSON.parse(run(root, ['work', 'claim', 'wi-123', '--json']).stdout).claimToken;
  const admitted = matter(readFileSync(path.join(root, file), 'utf8'));
  writeFileSync(path.join(root, file), matter.stringify(admitted.content, { ...admitted.data, status: 'completed', status_reason: 'awaiting-review', completed_date: '2026-12-08', links: { evidence: ['[[record]]'] } }));
  const before = readFileSync(path.join(root, file));

  const result = run(root, ['work', 'set', 'wi-123', '--status', 'running', '--reason', 'reverting-for-pr-workflow', '--claim', claim]);

  expect(result.status, result.stderr).toBe(1);
  expect(JSON.parse(result.stderr).error.code).toBe('WORK_SET_DISALLOWED');
  expect(readFileSync(path.join(root, file))).toEqual(before);
});

it('keeps legacy claims readable but requires runtime authority for a state write', async () => {
  const root = project();
  expect(run(root, admit).status).toBe(0);
  const before = readFileSync(path.join(root, file));
  const { claimId } = await claimTask('wi-123', { rootDir: root });
  expect((await getClaimStatus(claimId, { rootDir: root })).state).toBe('active');
  const result = run(root, ['work', 'set', 'wi-123', '--status', 'running', '--reason', 'implementation', '--claim', claimId]);
  expect(result.status, result.stderr).toBe(0);
  expect(readFileSync(path.join(root, file))).not.toEqual(before);
});

it('rechecks the runtime lease after staging the candidate and before rename', () => {
  const root = project();
  expect(run(root, admit).status).toBe(0);
  const before = readFileSync(path.join(root, file));
  const claim = run(root, ['work','claim','wi-123','--json']);
  const token = JSON.parse(claim.stdout).claimToken;
  const clock = path.join(root,'expiry.cjs');
  writeFileSync(clock, `const fs = require('node:fs/promises'), open = fs.open;
    fs.open = async (file,...args) => { const handle = await open(file,...args);
      if (file.endsWith('.tmp')) Date.now = () => Date.UTC(9999,0,1);
      return handle; }; require('node:module').syncBuiltinESMExports();`);
  const result = run(root, ['work','set','wi-123','--status','running','--reason','implementation','--claim',token], clock);
  expect(result.status, result.stderr).toBe(0);
  expect(readFileSync(path.join(root, file))).not.toEqual(before);
});

it('rejects invalid UTF-8 without silently rewriting the body', () => {
  const root = project(), target = path.join(root, file);
  const bytes = Buffer.concat([readFileSync(target), Buffer.from([0xff])]); writeFileSync(target, bytes);
  const result = run(root, admit);
  expect(result.status).toBe(1); expect(result.stdout).toBe(''); expect(JSON.parse(result.stderr).error).toBeTruthy();
  expect(readFileSync(target)).toEqual(bytes);
});

it('reports missing required arguments through the same JSON error channel', () => {
  const result = run(project(), ['work', 'set', 'wi-123', '--status', 'ready']);
  expect(result.status).toBe(1); expect(result.stdout).toBe(''); expect(JSON.parse(result.stderr).error.code).toBe('WORK_SET_INVALID_ARGUMENT');
});

it.each(['missing', 'archived', 'duplicate', 'invalid-old', 'invalid-reason', 'disallowed', 'consumer-policy'])('rejects %s with one JSON diagnostic and no canonical write', kind => {
  const root = project(), target = path.join(root, file);
  const original = readFileSync(target, 'utf8');
  if (kind === 'missing') rmSync(target);
  if (kind === 'archived') { mkdirSync(path.join(root, 'backlog/archive')); renameSync(target, path.join(root, 'backlog/archive/old.md')); }
  if (kind === 'duplicate') writeFileSync(path.join(root, 'backlog/dup.md'), original.replace('wi-123', 'work-item:123'));
  if (kind === 'invalid-old') writeFileSync(target, original.replace('medium', 'unknown'));
  if (kind === 'consumer-policy') {
    const ref = 'schemas/work-management/workflows/default/transition-profile.json';
    const profile = JSON.parse(readFileSync(ref, 'utf8'));
    profile.transitions.rules = profile.transitions.rules.filter((rule: { edgeCategory: string }) => rule.edgeCategory !== 'admission');
    mkdirSync(path.dirname(path.join(root, ref)), { recursive: true }); writeFileSync(path.join(root, ref), JSON.stringify(profile));
  }
  const result = run(root, kind === 'disallowed' ? ['work','set','wi-123','--status','running','--reason','implementation'] : kind === 'invalid-reason' ? [...admit.slice(0,-1), 'invalid'] : admit);
  expect(result.status).toBe(1); expect(result.stdout).toBe(''); expect(JSON.parse(result.stderr).error.code).toBeTruthy();
  if (kind !== 'missing' && kind !== 'archived') expect(readFileSync(target,'utf8')).toBe(kind === 'invalid-old' ? original.replace('medium','unknown') : original);
});

it('does not lose or duplicate a receipt when two processes admit the same item', async () => {
  const root = project();
  const results = await Promise.allSettled([admit, admit].map(args => promisify(execFile)(process.execPath, [cli, ...args], { cwd: root })));
  expect(results.filter(result => result.status === 'fulfilled')).toHaveLength(1);
  expect(matter(readFileSync(path.join(root,file),'utf8')).data.transition_receipts).toHaveLength(1);
});

it.each(['before','after'])('reports the commit boundary on a filesystem fault %s rename', phase => {
  const root = project(), target = path.join(root, file), original = readFileSync(target, 'utf8');
  const hook = path.join(root,'fault.cjs');
  writeFileSync(hook, `const fs = require('node:fs/promises'), {syncBuiltinESMExports} = require('node:module');
    const rename = fs.rename, read = fs.readFile; let committed = false;
    fs.rename = async (a,b) => { if (${JSON.stringify(phase)} === 'before' && b.endsWith('123-test.md')) throw Error('rename fault'); await rename(a,b); committed = true; };
    fs.readFile = async (p,...args) => { if (committed && p.endsWith('123-test.md')) throw Error('verification fault'); return read(p,...args); }; syncBuiltinESMExports();`);
  const result = run(root, admit, hook);
  expect(result.status).toBe(1); expect(result.stdout).toBe('');
  const error = JSON.parse(result.stderr).error;
  expect(error.code).toBe(phase === 'after' ? 'WORK_SET_COMMITTED_UNVERIFIED' : 'WORK_SET_FAILED');
  if (phase === 'before') expect(readFileSync(target,'utf8')).toBe(original);
  else { expect(error.details.committed).toBe(true); expect(matter(readFileSync(target,'utf8')).data.transition_receipts).toHaveLength(1); }
  expect(readdirSync(path.join(root, 'backlog'))).toEqual(['123-test.md']);
});
