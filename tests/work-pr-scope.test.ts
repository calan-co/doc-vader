import { execFileSync, spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, readFileSync, existsSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { tmpdir } from 'node:os';
import { afterEach, expect, it } from 'vitest';

const cli = path.resolve('dist/cli/doc-vader.js');
const roots: string[] = [];
const wi = 'backlog/123-test.md', record = 'backlog/records/record-ci.md';
const payload = { id: 'record:ci', summary: 'Test results', observation: 'Tests passed' };
function project(pr?: string, fault = '') {
  const root = mkdtempSync(path.join(tmpdir(), 'pr-scope-')); roots.push(root);
  const git = (...args: string[]) => execFileSync('git', args, { cwd: root, encoding: 'utf8', stdio: ['ignore','pipe','pipe'] }).trim();
  // Substitute only provider metadata and the Git transport. Local Git reads real commits.
  const hook = path.join(root,'.git','transport.cjs');
  const run = (...args: string[]) => spawnSync(process.execPath, ['--require',hook,cli, ...args], { cwd: root, encoding: 'utf8', input: JSON.stringify(payload) });
  git('init','-b','staging'); git('config','user.name','Fixture'); git('config','user.email','fixture@example.org');
  const subjects = fault === 'notes-complete' ? '## Subject References\n\n- wi-other\n\n## Notes\n\n- wi-123' :
    fault === 'example-complete' ? '## Subject References\n\n```text\n- wi-123\n```' : '## Subject References\n\n- wi-123';
  const evidence = `---\ntype: record\nid: record:ci\n---\n${subjects}\n`;
  writeFileSync(path.join(root,'.gitignore'), '.doc-vader/runtime/\n' + (fault === 'ignored-complete' ? `${record}\n` : ''));
  if (fault.startsWith('config-')) {
    const cfg = '.doc-vader/backlog-consumer.json';
    mkdirSync(path.join(root,'.doc-vader'));
    const config = JSON.stringify({roots:{records:'published-evidence'}});
    if (fault === 'config-symlink-complete') {
      writeFileSync(path.join(root,'alternate.json'),config); git('add','alternate.json');
      symlinkSync('../alternate.json',path.join(root,cfg)); git('add',cfg);
    } else {
      writeFileSync(path.join(root,cfg),config);
      if (fault === 'config-local-complete') writeFileSync(path.join(root,'.git/info/exclude'),`${cfg}\n`);
      else git('add',cfg);
    }
    mkdirSync(path.join(root,'published-evidence'));
    writeFileSync(path.join(root,'published-evidence/record-ci.md'),evidence); git('add','published-evidence');
  }
  if (fault === 'base-complete') {
    mkdirSync(path.join(root,'backlog/records'),{recursive:true});
    writeFileSync(path.join(root,record),evidence); git('add',record);
  }
  git('add','.gitignore'); git('commit','-m','base');
  git('switch','-c','feature/123'); mkdirSync(path.join(root,'backlog/records'),{recursive:true});
  writeFileSync(path.join(root,wi),'---\nid: wi-123\ntitle: Example\ntype: work-item\nsubtype: task\npriority: medium\nlifecycle: active\nstatus: ready\nstatus_reason: auto\ntags: [afk]\n---\n\nExample\n');
  if (pr) writeFileSync(path.join(root,wi),readFileSync(path.join(root,wi),'utf8').replace('tags: [afk]',`tags: [afk]\nlinks:\n  pull_requests: ['${pr}']`));
  if (fault.endsWith('complete')) {
    if (fault === 'symlink-complete') {
      writeFileSync(path.join(root,'.git','fixture-record'),evidence);
      symlinkSync('../../.git/fixture-record',path.join(root,record));
    } else if (!fault.startsWith('config-')) writeFileSync(path.join(root,record),evidence);
    writeFileSync(path.join(root,wi),readFileSync(path.join(root,wi),'utf8').replace('  pull_requests:',"  evidence: ['[[record-ci]]']\n  pull_requests:"));
    if (fault !== 'ignored-complete' && !fault.startsWith('config-')) git('add',record);
  }
  const collision = fault.startsWith('duplicate') || fault.startsWith('non-wi');
  if (collision) {
    const decoy = 'backlog/001-other.md';
    const original = readFileSync(path.join(root,wi),'utf8');
    writeFileSync(path.join(root,decoy), fault.startsWith('duplicate') ? original.replace('wi-123','work-item:123') : original.replace('type: work-item','type: record'));
    git('add',decoy);
  }
  git('remote','add','origin','https://github.com/example/repo.git');
  if (fault === 'local-wi') {
    writeFileSync(path.join(root,'.git/info/exclude'),`${wi}\n`);
    writeFileSync(path.join(root,'feature.txt'),'Fixture change\n'); git('add','feature.txt');
  } else git('add',wi);
  git('commit','-m','feature');
  const repo = { id: 19, full_name: 'example/repo' }, url = 'https://github.com/example/repo/pull/91';
  const meta = {id:77,number:91,state:'open',html_url:url,head:{ref:'feature/123',sha:git('rev-parse','HEAD'),repo},base:{ref:'staging',sha:git('rev-parse','staging'),repo}};
  const remote = path.join(root,'.git','fixture.git'); git('clone','--bare',root,remote);
  writeFileSync(hook, `const cp=require('node:child_process'), exec=cp.execFileSync, meta=${JSON.stringify(meta)}; let calls=0;
    cp.execFileSync=(bin,args,opts)=>{ if(bin==='gh') {
      if(!args.includes('repos/example/repo/pulls/91')) throw Error('Unexpected provider request');
      calls++; if(${JSON.stringify(fault)}==='fork') meta.head.repo={id:30,full_name:'other/repo'};
      if(${JSON.stringify(fault)}==='stale') meta.head.sha='0'.repeat(40);
      if(${JSON.stringify(fault)}==='offline') throw Error('offline');
      if(${JSON.stringify(fault)}.startsWith('retarget') && calls>1) meta.base.ref='main';
      return JSON.stringify(meta);
    } if(bin==='git' && (args.includes('fetch') || args.includes('ls-remote'))) args=args.map(a=>a==='origin'?${JSON.stringify(remote)}:a);
    return exec(bin,args,opts); };require('node:module').syncBuiltinESMExports();`);
  const claim = run('work','claim','wi-123','--json'); expect(claim.status,claim.stderr).toBe(0);
  const token = JSON.parse(claim.stdout).claimToken;
  const locks = run('lock','create','--claim',token,wi,record,...(fault === 'local-wi' ? ['feature.txt'] : []),...(collision ? ['backlog/001-other.md'] : []),'--json'); expect(locks.status,locks.stderr).toBe(0);
  return {root,git,run,token};
}
it('fails closed before evidence writes if local edits drift from the provider head', { timeout: 30_000 }, () => {
  const { root,run,token } = project('https://github.com/example/repo/pull/91');
  const target = path.join(root,wi), dirty = readFileSync(target,'utf8')+'uncommitted\n'; writeFileSync(target,dirty);
  const result = run('work','record','--claim',token,'--type','test-result','--payload','-','--json');
  expect(result.status,result.stderr).toBe(1); expect(JSON.parse(result.stderr).error.code).toBe('WORK_PR_SCOPE_DIRTY');
  expect(readFileSync(target,'utf8')).toBe(dirty); expect(existsSync(path.join(root,record))).toBe(false);
});
it('requires the existing Work Item, but not the new Record, in the pinned head', {timeout:30_000}, () => {
  const {root,run,token}=project('https://github.com/example/repo/pull/91','local-wi');
  const before=readFileSync(path.join(root,wi));
  const result=run('work','record','--claim',token,'--type','test-result','--payload','-','--json');
  expect(result.status,result.stderr).toBe(1); expect(JSON.parse(result.stderr).error.code).toBe('WORK_PR_SCOPE_INVALID');
  expect(readFileSync(path.join(root,wi))).toEqual(before); expect(existsSync(path.join(root,record))).toBe(false);
});
it('uses Git three-dot paths as inputs and separately locks generated record and WI outputs', {timeout:30_000}, () => {
  const {root,git,run,token}=project('https://github.com/example/repo/pull/91');
  const result=run('work','record','--claim',token,'--type','test-result','--payload','-','--json');
  expect(result.status,result.stderr).toBe(0); const {scope}=JSON.parse(result.stdout);
  expect(scope).toMatchObject({pr:'https://github.com/example/repo/pull/91',head:git('rev-parse','HEAD'),base:git('rev-parse','staging'),inputs:[wi],outputs:[wi,record]});
  expect(readFileSync(path.join(root,record),'utf8')).toContain(scope.digest);
  expect(readFileSync(path.join(root,record),'utf8')).not.toContain(token);
});
it.each(['fork','stale','offline','unlocked-wi','unlocked-record'])('refuses %s without writing either output', {timeout:30_000}, fault => {
  const {root,run,token}=project('https://github.com/example/repo/pull/91',fault);
  if (fault.startsWith('unlocked')) expect(run('lock','rm','--claim',token,fault==='unlocked-wi'?wi:record,'--json').status).toBe(0);
  const before=readFileSync(path.join(root,wi)); const result=run('work','record','--claim',token,'--type','test-result','--payload','-','--json');
  expect(result.status).toBe(1); expect(readFileSync(path.join(root,wi))).toEqual(before); expect(existsSync(path.join(root,record))).toBe(false);
});
it.each(['duplicate','non-wi'])('rejects %s identity before creating or linking ordinary evidence', {timeout:30_000}, fault => {
  const {root,run,token}=project('https://github.com/example/repo/pull/91', fault);
  const files = [wi, 'backlog/001-other.md'].map(name => path.join(root,name));
  const before = files.map(name => readFileSync(name));
  const result = run('work','record','--claim',token,'--type','test-result','--payload','-','--json');
  expect(result.status,result.stderr).toBe(1);
  expect(files.map(name => readFileSync(name))).toEqual(before);
  expect(existsSync(path.join(root,record))).toBe(false);
});
it('commits the pinned input/output scope with a completed transition', { timeout: 30_000 }, () => {
  const {root,run,token}=project('https://github.com/example/repo/pull/91','complete');
  const result=run('work','set','wi-123','--status','completed','--reason','completed','--claim',token);
  expect(result.status,result.stderr).toBe(0);
  const scope=JSON.parse(result.stdout).receipt.pr_scope;
  expect(scope).toMatchObject({inputs:[wi,record],outputs:[wi]}); expect(readFileSync(path.join(root,wi),'utf8')).toContain(scope.digest);
});
it.each(['ignored-complete','symlink-complete','base-complete'])('validates %s evidence in the pinned head, not just the diff', {timeout:30_000}, fault => {
  const {root,run,token}=project('https://github.com/example/repo/pull/91',fault);
  const before = readFileSync(path.join(root,wi));
  const result=run('work','set','wi-123','--status','completed','--reason','completed','--claim',token);
  if (fault === 'base-complete') {
    expect(result.status,result.stderr).toBe(0);
    expect(JSON.parse(result.stdout).receipt.pr_scope.inputs).toEqual([wi]);
  } else {
    expect(result.status).toBe(1); expect(JSON.parse(result.stderr).error.code).toBe('TASK_TRANSITION_INVALID_EVIDENCE');
    expect(readFileSync(path.join(root,wi))).toEqual(before);
  }
});
it.each(['notes-complete','example-complete'])('requires a formal Subject References item for %s', {timeout:30_000}, fault => {
  const {root,run,token}=project('https://github.com/example/repo/pull/91',fault);
  const before = readFileSync(path.join(root,wi));
  const result=run('work','set','wi-123','--status','completed','--reason','completed','--claim',token);
  expect(result.status,result.stderr).toBe(1);
  expect(JSON.parse(result.stderr).error.code).toBe('TASK_TRANSITION_INVALID_EVIDENCE');
  expect(readFileSync(path.join(root,wi))).toEqual(before);
});
it.each(['config-local-complete','config-symlink-complete','config-pinned-complete'])('uses only the pinned canonical consumer config: %s', {timeout:30_000}, fault => {
  const {root,run,token}=project('https://github.com/example/repo/pull/91',fault);
  const before = readFileSync(path.join(root,wi));
  const result=run('work','complete','wi-123','--claim',token,'--dry-run','--json');
  if (fault === 'config-pinned-complete') expect(result.status,result.stderr).toBe(0);
  else {
    expect(result.status,result.stderr).toBe(1);
    expect(JSON.parse(result.stderr).error.code).toBe('TASK_TRANSITION_INVALID_EVIDENCE');
  }
  expect(readFileSync(path.join(root,wi))).toEqual(before);
});
it('work complete validates the same pinned scope, including on dry run', {timeout:30_000}, () => {
  const {root,git,run,token}=project('https://github.com/example/repo/pull/91','complete');
  const args = ['work','complete','wi-123','--claim',token,'--evidence','record:ci','--actual','3','--completed-date','2026-10-24','--json'];
  const before = readFileSync(path.join(root,wi));
  for (const dry of [true,false]) {
    const result = run(...args,...(dry ? ['--dry-run'] : []));
    expect(result.status,result.stderr).toBe(0);
    expect(JSON.parse(result.stdout)).toMatchObject({prScope:{head:git('rev-parse','HEAD'),base:git('rev-parse','staging'),inputs:[wi,record],outputs:[wi]},workItem:{dryRun:dry,frontmatter:{status:'completed',actual:3,completed_date:'2026-10-24',links:{evidence:['[[record-ci]]']}}}});
    if (dry) expect(readFileSync(path.join(root,wi))).toEqual(before);
    else expect(readFileSync(path.join(root,wi),'utf8')).toContain('status: completed');
  }
});
it.each(['duplicate-complete','non-wi-complete'])('work complete rejects ambiguous canonical identity: %s', {timeout:30_000}, fault => {
  const {root,run,token}=project('https://github.com/example/repo/pull/91',fault);
  const files = [wi,'backlog/001-other.md'].map(file=>path.join(root,file));
  const before = files.map(file=>readFileSync(file));
  for (const extra of [['--dry-run'],[]]) {
    const result=run('work','complete','wi-123','--claim',token,'--json',...extra);
    expect(result.status,result.stderr).toBe(1); expect(JSON.parse(result.stderr).error.code).toBe('WORK_SET_TARGET');
    expect(files.map(file=>readFileSync(file))).toEqual(before);
  }
});
it('work complete rejects a retarget before writing final metadata', {timeout:30_000}, () => {
  const {root,run,token}=project('https://github.com/example/repo/pull/91','retarget-complete');
  const before = readFileSync(path.join(root,wi));
  const result=run('work','complete','wi-123','--claim',token,'--json');
  expect(result.status).toBe(1);
  expect(JSON.parse(result.stderr).error.code).toBe('WORK_PR_SCOPE_INVALID');
  expect(readFileSync(path.join(root,wi))).toEqual(before);
});
it('rejects provider retargeting between preflight and write', {timeout:30_000}, () => {
  const {root,run,token}=project('https://github.com/example/repo/pull/91','retarget');
  const before=readFileSync(path.join(root,wi)); const result=run('work','record','--claim',token,'--type','test-result','--payload','-','--json');
  expect(result.status).toBe(1); expect(existsSync(path.join(root,record))).toBe(false); expect(readFileSync(path.join(root,wi))).toEqual(before);
});
afterEach(() => roots.splice(0).forEach(root => rmSync(root,{recursive:true,force:true})));
it('refuses a claim-backed evidence write with no linked provider PR, even with every path locked', { timeout: 30_000 }, () => {
  const {root,run,token} = project(), before = readFileSync(path.join(root,wi));
  const result = run('work','record','--claim',token,'--type','test-result','--payload','-','--json');
  expect(result.status,result.stderr).toBe(1);
  expect(JSON.parse(result.stderr).error.code).toBe('WORK_PR_SCOPE_REQUIRED');
  expect(existsSync(path.join(root,record))).toBe(false); expect(readFileSync(path.join(root,wi))).toEqual(before);
});
