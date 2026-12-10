import { chmodSync, existsSync, mkdtempSync, mkdirSync, readFileSync, realpathSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { spawn, spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { commitCanonicalWorkItem, workWriteDatabase, workWriteWorkspace } from '../lib/work/atomic-write.js';
import matter from 'gray-matter';
import { afterEach, expect, it } from 'vitest';

const cli = path.resolve('dist/cli/doc-vader.js');
const roots: string[] = [];
const file = 'backlog/123-metadata.md';
const body = '\r\n## Goal\r\n\r\nPreserve this body.  \r\n';
const RACE_SIGNAL_TIMEOUT_MS = 5_000;

function project() {
  const root = mkdtempSync(path.join(tmpdir(), 'dv-patch-'));
  roots.push(root);
  mkdirSync(path.join(root, 'backlog'));
  writeFileSync(path.join(root, file), `---\r\nid: wi-123\r\ntype: work-item\r\nsubtype: task\r\ntitle: Example\r\npriority: medium\r\nlifecycle: draft\r\nstatus: draft\r\nstatus_reason: awaiting-approval\r\ntags: [keep, afk]\r\n---\r\n${body}`);
  return root;
}

function run(root: string, args: string[], preload?: string) {
  return spawnSync(process.execPath, [...(preload ? ['--require', preload] : []), cli, ...args], { cwd: root, encoding: 'utf8' });
}

function runAsync(root: string, args: string[], preload?: string) {
  return runNode(root, [...(preload ? ['--require', preload] : []), cli, ...args]);
}

function runNode(root: string, args: string[]) {
  return new Promise<{ status: number | null; stdout: string; stderr: string }>((resolve, reject) => {
    const child = spawn(process.execPath, args, { cwd: root });
    let stdout = '', stderr = '';
    child.stdout.on('data', data => { stdout += data; });
    child.stderr.on('data', data => { stderr += data; });
    child.once('error', reject).once('close', status => resolve({ status, stdout, stderr }));
  });
}

async function waitFor(filePath: string, timeoutMs = 1_000) {
  const deadline = Date.now() + timeoutMs;
  while (!existsSync(filePath)) {
    if (Date.now() >= deadline) throw new Error(`Timed out waiting for ${filePath}`);
    await new Promise(resolve => setTimeout(resolve, 10));
  }
}

it('waits for an explicitly budgeted race signal', { timeout: 3_000 }, async () => {
  const signal = path.join(project(), 'signal');
  setTimeout(() => writeFileSync(signal, 'ready'), 1_500);

  await waitFor(signal, 2_000);
});

function activeClaim(root: string) {
  expect(run(root, ['work', 'set', 'wi-123', '--status', 'ready', '--reason', 'prioritized']).status).toBe(0);
  const claim = JSON.parse(run(root, ['work', 'claim', 'wi-123', '--json']).stdout).claimToken;
  expect(run(root, ['work', 'set', 'wi-123', '--status', 'running', '--reason', 'implementation', '--claim', claim]).status).toBe(0);
  return claim as string;
}

afterEach(() => roots.splice(0).forEach(root => rmSync(root, { recursive: true, force: true })));

it('patches allowlisted metadata with a same-item claim and an opaque receipt', () => {
  const root = project();
  const claim = activeClaim(root);
  const target = path.join(root, file);
  const document = matter(readFileSync(target, 'utf8'));
  document.data.links = { evidence: ['[[record-original]]'] };
  writeFileSync(target, matter.stringify(document.content, document.data));
  const operations = [
    { op: 'add', path: '/tags/-', value: 'metadata' },
    { op: 'add', path: '/tags/-', value: 'receipt' },
    { op: 'replace', path: '/links/evidence', value: ['[[record-evidence]]'] },
    { op: 'add', path: '/links/pull_requests', value: ['https://example.test/pr/123'] },
  ];
  const input = path.join(root, 'patch.json');
  writeFileSync(input, JSON.stringify(operations));
  const before = readFileSync(path.join(root, file), 'utf8');

  const result = run(root, ['work', 'patch', 'wi-123', '--claim', claim, '--operations', input]);

  expect(result.status, result.stderr).toBe(0);
  const output = JSON.parse(result.stdout);
  expect(output).toMatchObject({ id: 'wi-123', path: file, outcome: 'verified' });
  expect(output.metadataReceipt).toMatchObject({ item: 'wi:123', claim_sha256: expect.stringMatching(/^[a-f0-9]{64}$/), paths: ['/tags/-', '/links/evidence', '/links/pull_requests'] });
  expect(JSON.stringify(output)).not.toContain(claim);
  const after = readFileSync(path.join(root, file), 'utf8');
  expect(after.endsWith(body)).toBe(true);
  expect(matter(after).data).toMatchObject({ tags: ['keep', 'afk', 'metadata', 'receipt'], links: { evidence: ['[[record-evidence]]'], pull_requests: ['https://example.test/pr/123'] }, metadata_receipts: [output.metadataReceipt] });
  expect(after).not.toBe(before);
  const canonicalRoot = realpathSync(root);
  expect(existsSync(workWriteDatabase(canonicalRoot, path.join(canonicalRoot, file)))).toBe(false);
});

it('lets independent Work Item writers proceed concurrently', async () => {
  const root = realpathSync(project());
  const files = ['backlog/a.md', 'backlog/b.md'].map(relative => path.join(root, relative));
  for (const target of files) writeFileSync(target, 'before');
  const started = Date.now();
  await Promise.all(files.map(async (target, index) => {
    const temp = path.join(root, `writer-${index}.tmp`);
    writeFileSync(temp, `after-${index}`);
    await commitCanonicalWorkItem({
      root, file: target, expected: Buffer.from('before'), temp,
      beforeRename: () => new Promise(resolve => setTimeout(resolve, 100)),
      stale: () => new Error('stale'),
    });
  }));

  expect(Date.now() - started).toBeLessThan(180);
  expect(files.map(target => readFileSync(target, 'utf8'))).toEqual(['after-0', 'after-1']);
});

it('retains the workspace while another item has passed its safety check', async () => {
  const root = realpathSync(project());
  const first = path.join(root, 'backlog/first.md');
  const second = path.join(root, 'backlog/second.md');
  writeFileSync(first, 'before');
  writeFileSync(second, 'before');
  writeFileSync(`${first}.tmp`, 'after-first');
  writeFileSync(`${second}.tmp`, 'after-second');
  let checked!: () => void;
  let continueFirst!: () => void;
  const firstChecked = new Promise<void>(resolve => { checked = resolve; });
  const releaseFirst = new Promise<void>(resolve => { continueFirst = resolve; });
  const firstWrite = commitCanonicalWorkItem({
    root, file: first, expected: Buffer.from('before'), temp: `${first}.tmp`,
    beforeDatabaseOpen: async () => { checked(); await releaseFirst; },
    stale: () => new Error('stale'),
  });

  await firstChecked;
  await commitCanonicalWorkItem({
    root, file: second, expected: Buffer.from('before'), temp: `${second}.tmp`,
    stale: () => new Error('stale'),
  });
  continueFirst();
  await firstWrite;

  expect(readFileSync(first, 'utf8')).toBe('after-first');
  expect(readFileSync(second, 'utf8')).toBe('after-second');
});

it.each(['/status', '/id', '/transition_receipts', '/completed_date'])('rejects protected path %s without changing canonical bytes', protectedPath => {
  const root = project();
  const claim = activeClaim(root);
  const input = path.join(root, 'patch.json');
  writeFileSync(input, JSON.stringify([{ op: 'replace', path: protectedPath, value: 'completed' }]));
  const before = readFileSync(path.join(root, file));

  const result = run(root, ['work', 'patch', 'wi-123', '--claim', claim, '--operations', input]);

  expect(result.status).toBe(1);
  expect(JSON.parse(result.stderr).error.code).toBe('WORK_PATCH_PATH_FORBIDDEN');
  expect(readFileSync(path.join(root, file))).toEqual(before);
});

it.each(['/links', '/links/depends_on'])('rejects removal of non-allowlisted links at %s without changing canonical bytes', patchPath => {
  const root = project();
  const claim = activeClaim(root);
  const target = path.join(root, file);
  writeFileSync(target, readFileSync(target, 'utf8').replace('tags: [keep, afk]', "tags: [keep, afk]\r\nlinks:\r\n  depends_on: ['[[wi-999]]']"));
  const input = path.join(root, 'patch.json');
  writeFileSync(input, JSON.stringify([{ op: 'remove', path: patchPath }]));
  const before = readFileSync(target);

  const result = run(root, ['work', 'patch', 'wi-123', '--claim', claim, '--operations', input]);

  expect(result.status).toBe(1);
  expect(JSON.parse(result.stderr).error.code).toBe('WORK_PATCH_PATH_FORBIDDEN');
  expect(readFileSync(target)).toEqual(before);
});

it('rejects whole links replacement that would omit depends_on', () => {
  const root = project();
  const claim = activeClaim(root);
  const target = path.join(root, file);
  writeFileSync(target, readFileSync(target, 'utf8').replace('tags: [keep, afk]', "tags: [keep, afk]\r\nlinks:\r\n  evidence: []\r\n  depends_on: ['[[wi-999]]']"));
  const input = path.join(root, 'patch.json');
  writeFileSync(input, JSON.stringify([{ op: 'replace', path: '/links', value: { evidence: ['[[record-evidence]]'] } }]));
  const before = readFileSync(target);

  const result = run(root, ['work', 'patch', 'wi-123', '--claim', claim, '--operations', input]);

  expect(result.status).toBe(1);
  expect(JSON.parse(result.stderr).error.code).toBe('WORK_PATCH_PATH_FORBIDDEN');
  expect(readFileSync(target)).toEqual(before);
});

it('rejects terminal Work Items before changing canonical bytes', () => {
  const root = project();
  const claim = activeClaim(root);
  const target = path.join(root, file);
  writeFileSync(target, readFileSync(target, 'utf8').replace('status: running', 'status: closed').replace('status_reason: implementation', 'status_reason: completed'));
  const before = readFileSync(target);
  const input = path.join(root, 'patch.json');
  writeFileSync(input, JSON.stringify([{ op: 'add', path: '/tags/-', value: 'metadata' }]));

  const result = run(root, ['work', 'patch', 'wi-123', '--claim', claim, '--operations', input]);

  expect(result.status).toBe(1);
  expect(JSON.parse(result.stderr).error.code).toBe('WORK_PATCH_TERMINAL');
  expect(readFileSync(target)).toEqual(before);
});

// The preload deliberately holds rename for 1.5s so the competing terminal transition reaches CAS.
it('does not overwrite an equivalent terminal transition that races after patch CAS', { timeout: 12_000 }, async () => {
  const root = project();
  const claim = activeClaim(root);
  const input = path.join(root, 'patch.json');
  const signal = path.join(root, 'rename-started');
  const fault = path.join(root, 'delay-rename.cjs');
  writeFileSync(input, JSON.stringify([{ op: 'add', path: '/tags/-', value: 'metadata' }]));
  writeFileSync(fault, `const fs = require('node:fs/promises'), { syncBuiltinESMExports } = require('node:module');
    const rename = fs.rename;
    fs.rename = async (from, to) => { if (String(from).includes('.work-patch-')) { require('node:fs').writeFileSync(${JSON.stringify(signal)}, 'ready'); await new Promise(resolve => setTimeout(resolve, 1500)); } return rename(from, to); };
    syncBuiltinESMExports();`);

  const patch = runAsync(root, ['work', 'patch', 'wi-123', '--claim', claim, '--operations', input], fault);
  await waitFor(signal, RACE_SIGNAL_TIMEOUT_MS);
  const terminal = runNode(root, ['-e', `import(${JSON.stringify(path.resolve('dist/lib/work-management/index.js'))}).then(({ transitionWorkItem }) => transitionWorkItem({ rootDir: process.cwd(), id: 'wi-123', status: 'completed', statusReason: 'completed' })).then(() => process.exit(0), error => { console.error(error.message); process.exit(1); });`]);
  const patched = await patch;
  const transitioned = await terminal;

  expect(patched.status, patched.stderr).toBe(0);
  expect(transitioned.status).toBe(1);
  expect(transitioned.stderr).toContain('Work Item changed before transition commit');
  expect(matter(readFileSync(path.join(root, file), 'utf8')).data).toMatchObject({ status: 'running', tags: ['keep', 'afk', 'metadata'] });
});

it('rejects a precreated writer artifact without changing canonical bytes', () => {
  const root = project();
  const claim = activeClaim(root);
  const canonicalRoot = realpathSync(root);
  const workspace = workWriteWorkspace(canonicalRoot);
  mkdirSync(workspace, { recursive: true, mode: 0o700 });
  chmodSync(workspace, 0o755);
  const input = path.join(root, 'patch.json');
  writeFileSync(input, JSON.stringify([{ op: 'add', path: '/tags/-', value: 'metadata' }]));
  const before = readFileSync(path.join(root, file));

  const result = run(root, ['work', 'patch', 'wi-123', '--claim', claim, '--operations', input]);

  expect(result.status).toBe(1);
  expect(JSON.parse(result.stderr).error.code).toBe('WORK_WRITE_UNSAFE_WORKSPACE');
  expect(readFileSync(path.join(root, file))).toEqual(before);
});

it('does not let a crash-left path file deny a patch', () => {
  const root = project();
  const claim = activeClaim(root);
  const runtime = path.join(root, '.doc-vader', 'runtime');
  mkdirSync(runtime, { recursive: true });
  writeFileSync(path.join(runtime, `.work-item-write-${createHash('sha256').update('wi:123').digest('hex')}.lock`), 'stale');
  const input = path.join(root, 'patch.json');
  writeFileSync(input, JSON.stringify([{ op: 'add', path: '/tags/-', value: 'metadata' }]));

  const result = run(root, ['work', 'patch', 'wi-123', '--claim', claim, '--operations', input]);

  expect(result.status, result.stderr).toBe(0);
});

it('never exposes an invalid claim token in errors', () => {
  const root = project();
  const token = 'raw-claim-token-must-not-leak';
  const input = path.join(root, 'patch.json');
  writeFileSync(input, JSON.stringify([{ op: 'add', path: '/tags/-', value: 'metadata' }]));

  const result = run(root, ['work', 'patch', 'wi-123', '--claim', token, '--operations', input]);

  expect(result.status).toBe(1);
  expect(result.stderr).not.toContain(token);
  expect(JSON.parse(result.stderr).error.details.claim_sha256).toMatch(/^[a-f0-9]{64}$/);
});

it('redacts a claim token from schema failures', () => {
  const root = project();
  const claim = activeClaim(root);
  const target = path.join(root, file);
  const document = matter(readFileSync(target, 'utf8'));
  document.data.links = { evidence: ['[[record-original]]'] };
  writeFileSync(target, matter.stringify(document.content, document.data));
  const input = path.join(root, 'patch.json');
  writeFileSync(input, JSON.stringify([{ op: 'replace', path: '/links/evidence', value: { token: claim } }]));

  const result = run(root, ['work', 'patch', 'wi-123', '--claim', claim, '--operations', input]);

  expect(result.status).toBe(1);
  expect(JSON.parse(result.stderr).error.code).toBe('WORK_PATCH_SCHEMA_INVALID');
  expect(result.stderr).not.toContain(claim);
});

it('keeps atomic-write failure stderr parseable JSON without exposing the claim token', () => {
  const root = project();
  const claim = activeClaim(root);
  const input = path.join(root, 'patch.json');
  writeFileSync(input, JSON.stringify([{ op: 'add', path: '/tags/-', value: 'metadata' }]));
  const fault = path.join(root, 'fault.cjs');
  writeFileSync(fault, `const fs = require('node:fs/promises'), { syncBuiltinESMExports } = require('node:module');
    const rename = fs.rename, read = fs.readFile; let committed = false;
    fs.rename = async (from, to) => { await rename(from, to); committed = true; };
    fs.readFile = async (target, ...args) => { if (committed && String(target).endsWith('123-metadata.md')) throw Error('verification fault'); return read(target, ...args); };
    syncBuiltinESMExports();`);

  const result = run(root, ['work', 'patch', 'wi-123', '--claim', claim, '--operations', input], fault);

  expect(result.status).toBe(1);
  let error!: { error: { code: string } };
  expect(() => { error = JSON.parse(result.stderr); }).not.toThrow();
  expect(error.error.code).toBe('WORK_PATCH_COMMITTED_UNVERIFIED');
  expect(result.stderr).not.toContain(claim);
  expect(matter(readFileSync(path.join(root, file), 'utf8')).data.tags).toContain('metadata');
});
