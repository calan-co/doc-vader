import { execFileSync, spawn, spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, readFileSync, existsSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { tmpdir } from 'node:os';
import { afterEach, expect, it } from 'vitest';
import matter from 'gray-matter';
import yaml from 'js-yaml';
import { createHash } from 'node:crypto';

import { openRuntimeSqliteStore } from '../lib/runtime/sqlite-store.js';

const cli = path.resolve('dist/cli/doc-vader.js');
const roots: string[] = [];
const wi = 'backlog/123-test.md', record = 'backlog/records/record-ci.md';
const profilePath = 'schemas/work-management/workflows/default/transition-profile.json';
const shapePath = 'schemas/work-management/support/transition-profile.schema.json';
const defsPath = path.join(path.dirname(profilePath),'status-definitions.json');
const payload = { id: 'record:ci', summary: 'Test results', observation: 'Tests passed' };
function project(pr?: string, fault = '', publishedInput?: string, withoutPathLocks = false) {
  const root = mkdtempSync(path.join(tmpdir(), 'pr-scope-')); roots.push(root);
  const git = (...args: string[]) => execFileSync('git', args, { cwd: root, encoding: 'utf8', stdio: ['ignore','pipe','pipe'] }).trim();
  // Substitute only provider metadata and the Git transport. Local Git reads real commits.
  const hook = path.join(root,'.git','transport.cjs');
  const run = (...args: string[]) => spawnSync(process.execPath, ['--no-warnings','--require',hook,cli, ...args], { cwd: root, encoding: 'utf8', input: JSON.stringify(payload) });
  git('init','-b','staging'); git('config','user.name','Fixture'); git('config','user.email','fixture@example.org');
  const subjects = fault === 'notes-complete' ? '## Subject References\n\n- wi-other\n\n## Notes\n\n- wi-123' :
    fault === 'example-complete' ? '## Subject References\n\n```text\n- wi-123\n```' : '## Subject References\n\n- wi-123';
  const lintFixture = ['lint-complete','lint-policy-complete','failed-complete','fenced-complete','scan-complete'].includes(fault);
  if (fault === 'lint-policy-complete') {
    mkdirSync(path.join(root,path.dirname(profilePath)),{recursive:true});
    writeFileSync(path.join(root,profilePath),readFileSync(profilePath)); git('add',profilePath);
  }
  const outcome = fault === 'failed-complete' ? 'fail' : fault === 'fenced-complete' ? '```\npass\n```' : 'pass';
  const evidence = `---\ntype: record\nid: record:ci\n${lintFixture ? `subtype: ${fault === 'scan-complete' ? 'scan' : 'test-result'}\n` : ''}---\n${subjects}\n${lintFixture ? `\n## Outcome\n\n${outcome}\n` : ''}`;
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
  if (fault === 'wrong-category-complete' || fault.startsWith('priority-')) {
    const profile = JSON.parse(readFileSync(profilePath,'utf8'));
    mkdirSync(path.join(root,path.dirname(profilePath)),{recursive:true});
    if (fault === 'wrong-category-complete') {
      profile.transitions.rules.push({id:'ready-completed-override',edgeCategory:'execution',decision:'allow',
        from:{status:'ready',reason:'auto'},to:{status:'completed',reason:'completed'}});
    } else {
      mkdirSync(path.join(root,path.dirname(shapePath)),{recursive:true});
      writeFileSync(path.join(root,shapePath),readFileSync(shapePath)); git('add',shapePath);
      const defs = JSON.parse(readFileSync(defsPath,'utf8'));
      defs.$defs.priority = {type:'string',enum:['low','medium','high']};
      writeFileSync(path.join(root,defsPath),JSON.stringify(defs)); git('add',defsPath);
      profile.sourceDimensions.priority = {path:'/priority',domain:'/work-management/workflows/default/status-definitions#/$defs/priority'};
      profile.transitions.precedence.unshift('priority');
      profile.transitions.rules.push({id:'medium-completion',edgeCategory:fault === 'priority-terminal-complete' ? 'terminal' : 'execution',decision:'allow',
        from:{status:'ready',priority:'medium'},to:{status:'completed',priority:'medium'}});
    }
    writeFileSync(path.join(root,profilePath),JSON.stringify(profile)); git('add',profilePath);
  }
  const inherited = 'docs/legacy/other.MD';
  if (fault.startsWith('omitted-alias')) {
    mkdirSync(path.join(root,'docs/legacy'),{recursive:true});
    writeFileSync(path.join(root,inherited),'---\nid: work-item:123\ntype: record\n---\n'); git('add',inherited);
  }
  if (fault === 'omitted-parent') {
    mkdirSync(path.join(root,'backlog')); writeFileSync(path.join(root,'backlog/records'),'Not a directory\n'); git('add','backlog/records');
  }
  if (fault === 'base-complete' || fault === 'omitted-record') {
    mkdirSync(path.join(root,'backlog/records'),{recursive:true});
    writeFileSync(path.join(root,record),evidence); git('add',record);
  }
  git('add','.gitignore');
  if (fault === 'gitlink') {
    const moduleCommit = git('commit-tree',git('write-tree'),'-m','module');
    git('update-index','--add','--cacheinfo',`160000,${moduleCommit},module`);
  }
  git('commit','-m','base');
  git('switch','-c','feature/123');
  if (fault === 'omitted-parent') git('sparse-checkout','set','--no-cone','/*','!/backlog/records');
  mkdirSync(path.join(root,fault === 'omitted-parent' ? 'backlog' : 'backlog/records'),{recursive:true});
  writeFileSync(path.join(root,wi),'---\nid: wi-123\ntitle: Example\ntype: work-item\nsubtype: task\npriority: medium\nlifecycle: active\nstatus: ready\nstatus_reason: auto\ntags: [afk]\n---\n\nExample\n');
  if (lintFixture) writeFileSync(path.join(root,wi),readFileSync(path.join(root,wi),'utf8').replace('id: wi-123','$schema: schemas/work-management/frontmatter/work-item.json\nid: wi-123'));
  if (pr) writeFileSync(path.join(root,wi),readFileSync(path.join(root,wi),'utf8').replace('tags: [afk]',`tags: [afk]\nlinks:\n  pull_requests: ['${pr}']`));
  if (fault.endsWith('complete')) {
    if (fault === 'symlink-complete') {
      writeFileSync(path.join(root,'.git','fixture-record'),evidence);
      symlinkSync('../../.git/fixture-record',path.join(root,record));
    } else if (!fault.startsWith('config-')) writeFileSync(path.join(root,record),evidence);
    writeFileSync(path.join(root,wi),readFileSync(path.join(root,wi),'utf8').replace('  pull_requests:',"  evidence: ['[[record-ci]]']\n  pull_requests:"));
    if (fault !== 'ignored-complete' && !fault.startsWith('config-')) git('add',record);
  }
  const recovery = fault.startsWith('recover-');
  if (recovery) {
    // The linked WI is inherited from staging, not a PR input; main sees unrelated history.
    git('branch','main','staging');
    writeFileSync(path.join(root,'staging-only.txt'),'unrelated\n');
    if (fault !== 'recover-ready') writeFileSync(path.join(root,wi),readFileSync(path.join(root,wi),'utf8').replace('status: ready','status: paused'));
    if (fault === 'recover-ambiguous-link') writeFileSync(path.join(root,wi),readFileSync(path.join(root,wi),'utf8').replace("pull/91']","pull/91', 'https://github.com/example/repo/pull/92']"));
    git('add',wi,'staging-only.txt'); git('commit','-m','stage linked WI'); git('branch','-f','staging');
    git('branch','other-target','staging');
    if (fault === 'recover-rename') git('mv','staging-only.txt','renamed.txt');
    if (fault.includes('eol-')) writeFileSync(path.join(root,'.git/info/attributes'),`${record} text\n`);
    writeFileSync(path.join(root,record),fault.endsWith('crlf-to-lf') ? evidence.replaceAll('\n','\r\n') : evidence); git('add',record);
  }
  const extraInput = fault === 'gitlink' ? 'module' : 'dependency.txt';
  let replacement: string | undefined;
  if (fault === 'gitlink') {
    git('update-index','--force-remove',extraInput);
    git('config','diff.ignoreSubmodules','all');
  } else if (fault === 'replacement') {
    writeFileSync(path.join(root,extraInput),'dependency\n'); git('add',extraInput);
    replacement = git('commit-tree',git('write-tree'),'-m','alternate base');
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
  // Unsupported Git names need not be legal filenames on this host.
  const diffPlaceholder = 'ordinary input.txt';
  if (publishedInput) { writeFileSync(path.join(root,diffPlaceholder),'changed input\n'); git('add','--',diffPlaceholder); }
  git('commit','-m','feature');
  if (fault.startsWith('omitted-alias')) git('sparse-checkout','set','--no-cone','/*',`!/${inherited}`);
  if (fault === 'omitted-record') git('sparse-checkout','set','--no-cone','/*',`!/${record}`);
  if (fault === 'recover-stale-base') git('branch','-f','staging',git('commit-tree','staging^{tree}','-p','staging','-m','advance target'));
  if (fault === 'recover-ambiguous-base') {
    const sibling = git('commit-tree','HEAD^{tree}','-p','staging','-m','sibling');
    const target = git('commit-tree','staging^{tree}','-p','HEAD','-p',sibling,'-m','target merge');
    git('reset','--soft',git('commit-tree','HEAD^{tree}','-p',sibling,'-p','HEAD','-m','source merge'));
    git('branch','-f','staging',target);
  }
  const repo = { id: 19, full_name: 'example/repo' }, url = 'https://github.com/example/repo/pull/91';
  const meta = {id:77,number:91,state:'open',html_url:url,head:{ref:'feature/123',sha:git('rev-parse','HEAD'),repo},base:{ref:'staging',sha:git('rev-parse','staging'),repo}};
  const remote = path.join(root,'.git','fixture.git'); git('clone','--bare',root,remote);
  if (replacement) git('replace',meta.base.sha,replacement);
  writeFileSync(hook, `const cp=require('node:child_process'), exec=cp.execFileSync, meta=${JSON.stringify(meta)}; let calls=0;
    const fs=require('node:fs'), write=fs.promises.writeFile, fault=${JSON.stringify(fault)};
    fs.promises.writeFile=async (file,...args)=>{
      await write(file,...args);
      if(fault.startsWith('recover-terminal-') && file===require('node:path').resolve(${JSON.stringify(wi)})) {
        const victim = fault.includes('input') ? ${JSON.stringify(record)} : file;
        if(fault.endsWith('extra-edit')) fs.writeFileSync('unexpected.txt','concurrent work');
        if(fault.endsWith('hidden-edit')) exec('git',['update-index','--assume-unchanged',victim]);
        if(fault.includes('eol-')) {
          fs.writeFileSync(victim,fs.readFileSync(victim,'utf8').replace(/\\r?\\n/g,fault.endsWith('to-crlf')?'\\r\\n':'\\n'));
          exec('git',['add','--',victim],{stdio:'ignore'}); // Same normalized blob, refreshed index stat.
        }
        else if(fault.endsWith('delete')) fs.unlinkSync(victim);
        else fs.appendFileSync(victim,'concurrent edit\\n');
      }
      if(file===require('node:path').resolve(${JSON.stringify(record)}) && args[1]?.flag==='wx') {
        if(fault==='link-move') fs.renameSync(${JSON.stringify(wi)},'backlog/moved.md');
        if(fault==='link-edit') fs.appendFileSync(${JSON.stringify(wi)},'concurrent edit\\n');
        if(fault==='link-symlink') { fs.renameSync(${JSON.stringify(wi)},'.git/original.md'); fs.symlinkSync('../.git/original.md',${JSON.stringify(wi)}); }
      }
    };
    const rename=fs.promises.rename;
    fs.promises.rename=async(from,to)=>{ await rename(from,to); if(fault.startsWith('recover-terminal-') && to===require('node:path').resolve(${JSON.stringify(wi)})) await fs.promises.writeFile(to,fs.readFileSync(to)); };
    cp.execFileSync=(bin,args,opts)=>{ if(bin==='gh') {
      if(!args.includes('repos/example/repo/pulls/91')) throw Error('Unexpected provider request');
      calls++; if(${JSON.stringify(fault)}==='fork') meta.head.repo={id:30,full_name:'other/repo'};
      if(${JSON.stringify(fault)}==='stale') meta.head.sha='0'.repeat(40);
      if(fault==='offline' || fault==='recover-missing') throw Error('offline');
      if(fault==='recover-retarget' && calls>1) meta.base.ref='other-target';
      if(fault==='recover-moved-base' && calls>1) {
        meta.base.sha=exec('git',['rev-parse','main'],opts).trim();
        exec('git',['--git-dir',${JSON.stringify(remote)},'update-ref','refs/heads/staging',meta.base.sha],opts);
      }
      if(${JSON.stringify(fault)}.startsWith('retarget') && calls>1) meta.base.ref='main';
      return JSON.stringify(meta);
    } if(bin==='git' && (args.includes('fetch') || args.includes('ls-remote'))) args=args.map(a=>a==='origin'?${JSON.stringify(remote)}:a);
    const result=exec(bin,args,opts);
    if (${JSON.stringify(publishedInput)} && bin==='git' && args.includes('diff') && args.includes('--name-only') && args.includes('-z')) {
      return result.split('\\0').map(p=>p===${JSON.stringify(diffPlaceholder)}?${JSON.stringify(publishedInput)}:p).join('\\0');
    }
    // Schedule a competing publication (or a config refresh) after the final clean check.
    if(calls===2 && bin==='git' && args.includes('status') && args.includes('--ignore-submodules=none')) {
      const fs=require('node:fs');
      if(${JSON.stringify(fault)}==='contention') fs.writeFileSync(${JSON.stringify(path.join(root,record))}, 'winning evidence', {flag:'wx'});
      if(${JSON.stringify(fault)}==='record-root-change') fs.writeFileSync('.doc-vader/backlog-consumer.json', JSON.stringify({roots:{records:'elsewhere'}}));
    }
    return result; };require('node:module').syncBuiltinESMExports();`);
  if (recovery) {
    const store = openRuntimeSqliteStore({rootDir:root});
    try {
      const created_at = '2020-01-01T00:00:00.000Z';
      store.insertClaim({schema_version:'runtime-entity/v1',claim_token:'fixture',target_type:'task',target_id:'wi-123',holder:'interrupted',created_at,expires_at:'2020-01-02T00:00:00.000Z'});
      store.insertExecutionLogEntry({schema_version:'runtime-entity/v1',claim_token:'fixture',target_type:'task',target_id:'wi-123',state:'halted',reason:'blocked',created_at:new Date().toISOString(),detail:{code:'x-fixture-halted'}});
    } finally { store.close(); }
    return {root,git,run,token:'fixture'};
  }
  const claim = run('work','claim','wi-123','--json'); expect(claim.status,claim.stderr).toBe(0);
  const token = JSON.parse(claim.stdout).claimToken;
  return {root,git,run,token,hook};
}
it.each(['staging','ready'])('recovers using only published staging inputs and the mandatory inherited WI: %s', {timeout:30_000}, mode => {
  const {run}=project('https://github.com/example/repo/pull/91',`recover-${mode}`);
  const args=['work','recover','wi-123','--branch','feature/123','--json'];
  const dry=run(...args,'--dry-run'); expect(dry.status,dry.stderr).toBe(0);
  const real=run(...args); expect(real.status,real.stderr).toBe(0);
  expect(JSON.parse(real.stdout)).toMatchObject({executionLogEntry:{state:'completed'},transition:{frontmatter:{status:'ready'}}});
});
it.each(['wi-edit','wi-delete','input-edit','input-delete','input-hidden-edit','extra-edit'])('halts on terminal content drift: %s', {timeout:30_000}, fault => {
  const {run,root}=project('https://github.com/example/repo/pull/91',`recover-terminal-${fault}`);
  const result=run('work','recover','wi-123','--json');
  expect(result.status,result.stderr).toBe(1);
  expect(JSON.parse(result.stderr).error.code).toBe('TASK_RECOVERY_CHANGED_FILE_LOCK_AUDIT_FAILED');
  const victim = path.join(root,fault.startsWith('input-') ? record : wi);
  if (fault.endsWith('delete')) expect(existsSync(victim)).toBe(false);
  else expect(readFileSync(victim,'utf8').match(/concurrent edit/g)).toHaveLength(1);
  const store = openRuntimeSqliteStore({rootDir:root});
  try { expect(store.listExecutionLogEntries().map(entry => entry.state)).not.toContain('completed'); }
  finally { store.close(); }
});
it('accepts an unchanged CRLF checkout of an LF input blob', {timeout:30_000}, () => {
  const {root,run,git}=project('https://github.com/example/repo/pull/91','recover-eol-crlf-to-lf');
  const before = readFileSync(path.join(root,record));
  expect(before.includes('\r\n')).toBe(true); expect(git('show',`HEAD:${record}`).includes('\r\n')).toBe(false);
  const result = run('work','recover','wi-123','--json'); expect(result.status,result.stderr).toBe(0);
  expect(readFileSync(path.join(root,record))).toEqual(before);
});
it.each(['lf-to-crlf','crlf-to-lf'])('refuses a Git-clean change in covered input bytes: %s', {timeout:30_000}, conversion => {
  const {root,run,git}=project('https://github.com/example/repo/pull/91',`recover-terminal-input-eol-${conversion}`);
  const victim = path.join(root,record), before = readFileSync(victim);
  const result = run('work','recover','wi-123','--json');
  expect(readFileSync(victim)).not.toEqual(before);
  expect(git('status','--porcelain','--',record)).toBe('');
  expect(git('diff','--exit-code','HEAD','--',record)).toBe('');
  expect(result.status,result.stderr).toBe(1);
  expect(JSON.parse(result.stderr).error.code).toBe('TASK_RECOVERY_CHANGED_FILE_LOCK_AUDIT_FAILED');
  const store = openRuntimeSqliteStore({rootDir:root});
  try { expect(store.listExecutionLogEntries().map(entry => entry.state)).not.toContain('completed'); }
  finally { store.close(); }
});
it('recovers a published rename without path locks while retaining pinned input checks', {timeout:30_000}, () => {
  const {run}=project('https://github.com/example/repo/pull/91','recover-rename');
  const args=['work','recover','wi-123','--json'];
  const preview=run(...args,'--dry-run'); expect(preview.status,preview.stderr).toBe(0);
  const write=run(...args); expect(write.status,write.stderr).toBe(0);
  expect(JSON.parse(write.stdout)).toMatchObject({transition:{frontmatter:{status:'ready'}}});
});
it.each(['wrong-branch','requested-branch','moved-base','retarget','stale-base','missing','ambiguous-link','ambiguous-base','dirty','removed-link','moved-wi','type-change','sparse-relocation'])('linked recovery refuses %s before force, reclaim or writes', {timeout:30_000}, fault => {
  const {root,git,run}=project('https://github.com/example/repo/pull/91',`recover-${fault}`);
  const relocated = ['moved-wi','type-change','sparse-relocation'].includes(fault);
  const selected = relocated ? 'backlog/123-moved.md' : wi;
  if (fault === 'moved-wi') git('mv',wi,selected);
  if (fault === 'type-change' || fault === 'sparse-relocation') {
    writeFileSync(path.join(root,selected),readFileSync(path.join(root,wi)));
    writeFileSync(path.join(root,'.git/info/exclude'),`${selected}\n`);
    if (fault === 'type-change') {
      rmSync(path.join(root,wi)); symlinkSync(path.basename(selected),path.join(root,wi));
      expect(git('diff','--name-status','HEAD')).toBe(`T\t${wi}`);
    } else {
      git('sparse-checkout','set','--no-cone','/*',`!/${wi}`);
      expect(existsSync(path.join(root,wi))).toBe(false); expect(git('status','--porcelain')).toBe('');
    }
  }
  const target = path.join(root,selected);
  if (fault === 'wrong-branch') git('switch','-c','same-commit-different-source');
  if (fault === 'dirty') { writeFileSync(path.join(root,record),'local'); git('add',record); }
  if (fault === 'removed-link' || relocated) writeFileSync(target,readFileSync(target,'utf8').replace(/  pull_requests:.+\n/,''));
  const state = () => {
    const store=openRuntimeSqliteStore({rootDir:root});
    try { return [store.listClaims(),store.listExecutionLogEntries(),readFileSync(target),readFileSync(path.join(root,record)),git('status','--porcelain'),existsSync(path.join(root,'.doc-vader/runtime/recovery-checkpoints'))]; }
    finally { store.close(); }
  };
  const before=state();
  for (const extra of [['--dry-run'],[]]) {
    const result=run('work','recover','wi-123','--force','reconcile','--json',...(fault==='requested-branch'?['--branch','not-published']:[]),...extra);
    expect(result.status,result.stderr).toBe(1); expect(state()).toEqual(before);
    if (fault === 'moved-base') git('--git-dir=.git/fixture.git','update-ref','refs/heads/staging',git('rev-parse','staging'));
  }
});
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
it.each(['omitted-record','omitted-parent'])('refuses a new Record over a pinned entry: %s', {timeout:30_000}, fault => {
  const {root,run,token,git}=project('https://github.com/example/repo/pull/91',fault);
  expect(existsSync(path.join(root,record))).toBe(false);
  expect(git('status','--porcelain')).toBe('');
  const before=readFileSync(path.join(root,wi));
  const result=run('work','record','--claim',token,'--type','test-result','--payload','-','--json');
  expect(result.status,result.stderr).toBe(1); expect(JSON.parse(result.stderr).error.code).toBe('WORK_PR_SCOPE_INVALID');
  expect(readFileSync(path.join(root,wi))).toEqual(before); expect(existsSync(path.join(root,record))).toBe(false);
});
it.each(['contention','record-root-change'])('does not replace or redirect the audited Record: %s', {timeout:30_000}, fault => {
  const {root,run,token}=project('https://github.com/example/repo/pull/91',fault);
  const before=readFileSync(path.join(root,wi));
  const result=run('work','record','--claim',token,'--type','test-result','--payload','-','--json');
  expect(result.status,result.stderr).toBe(1);
  expect(readFileSync(path.join(root,wi))).toEqual(before);
  if (fault === 'contention') expect(readFileSync(path.join(root,record),'utf8')).toBe('winning evidence');
  else expect(existsSync(path.join(root,record))).toBe(false);
  expect(existsSync(path.join(root,'elsewhere/record-ci.md'))).toBe(false);
});
it.each(['link-move','link-edit','link-symlink'])('retains the created Record without linking a drifted Work Item: %s', {timeout:30_000}, fault => {
  const {root,run,token}=project('https://github.com/example/repo/pull/91',fault);
  const before = readFileSync(path.join(root,wi),'utf8');
  const result = run('work','record','--claim',token,'--type','test-result','--payload','-','--json');
  expect(result.status,result.stderr).toBe(1); expect(result.stdout).toBe('');
  expect(JSON.parse(result.stderr).error).toMatchObject({code:'TASK_RECORD_LINK_FAILED',details:{record,workItem:wi}});
  expect(readFileSync(path.join(root,record),'utf8')).toContain('Verified PR scope:');
  const surviving = fault === 'link-move' ? 'backlog/moved.md' : fault === 'link-symlink' ? '.git/original.md' : wi;
  expect(readFileSync(path.join(root,surviving),'utf8')).toBe(before + (fault === 'link-edit' ? 'concurrent edit\n' : ''));
  if (fault === 'link-move') expect(existsSync(path.join(root,wi))).toBe(false);
});
it.each([['gitlink','module'],['replacement','dependency.txt']])('records against the original published input despite local %s settings without lock coverage', {timeout:30_000}, (fault,extraInput) => {
  const {run,git,token}=project('https://github.com/example/repo/pull/91',fault);
  const result = run('work','record','--claim',token,'--type','test-result','--payload','-','--json');
  expect(result.status,result.stderr).toBe(0);
  expect(JSON.parse(result.stdout).scope).toMatchObject({inputs:[wi,extraInput],outputs:[wi,record],base:git('rev-parse','staging')});
});
it('records evidence with an active protected-PR claim but no legacy path locks', {timeout:30_000}, () => {
  const {root,run,token}=project('https://github.com/example/repo/pull/91', '', undefined, true);
  const result=run('work','record','--claim',token,'--type','test-result','--payload','-','--json');
  expect(result.status,result.stderr).toBe(0);
  expect(readFileSync(path.join(root,wi),'utf8')).toContain('[[record-ci]]');
});

it('uses Git three-dot paths as inputs and separately locks generated record and WI outputs', {timeout:30_000}, () => {
  const {root,git,run,token}=project('https://github.com/example/repo/pull/91');
  const result=run('work','record','--claim',token,'--type','test-result','--payload','-','--json');
  expect(result.status,result.stderr).toBe(0); const {scope}=JSON.parse(result.stdout);
  expect(scope).toMatchObject({pr:'https://github.com/example/repo/pull/91',head:git('rev-parse','HEAD'),base:git('rev-parse','staging'),inputs:[wi],outputs:[wi,record]});
  expect(readFileSync(path.join(root,wi),'utf8')).toContain('[[record-ci]]');
  expect(readFileSync(path.join(root,record),'utf8')).toContain(scope.digest);
  expect(readFileSync(path.join(root,record),'utf8')).not.toContain(token);
});
it.each(['fork','stale','offline'])('refuses %s without writing either output', {timeout:30_000}, fault => {
  const {root,run,token}=project('https://github.com/example/repo/pull/91',fault);
  const before=readFileSync(path.join(root,wi)); const result=run('work','record','--claim',token,'--type','test-result','--payload','-','--json');
  expect(result.status).toBe(1); expect(readFileSync(path.join(root,wi))).toEqual(before); expect(existsSync(path.join(root,record))).toBe(false);
});
it('records without retired path locks', {timeout:30_000}, () => {
  const {root,run,token}=project('https://github.com/example/repo/pull/91');
  const result=run('work','record','--claim',token,'--type','test-result','--payload','-','--json');
  expect(result.status,result.stderr).toBe(0); expect(readFileSync(path.join(root,wi),'utf8')).toContain('[[record-ci]]');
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
it.each(['complete dry-run','complete write','set','record'])('rejects an inherited identity omitted from the checkout: %s', {timeout:30_000}, command => {
  const {root,run,git,token} = project('https://github.com/example/repo/pull/91',command === 'record' ? 'omitted-alias' : 'omitted-alias-complete');
  const before = readFileSync(path.join(root,wi));
  expect(existsSync(path.join(root,'docs/legacy/other.MD'))).toBe(false);
  expect(git('status','--porcelain')).toBe('');
  const result = command === 'record' ? run('work','record','--type','test-result','--payload','-','--claim',token,'--json') :
    command === 'set' ? run('work','set','wi-123','--status','completed','--reason','completed','--claim',token) :
    run('work','complete','wi-123','--claim',token,'--json',...(command === 'complete dry-run' ? ['--dry-run'] : []));
  expect(result.status,result.stderr).toBe(1);
  expect(JSON.parse(result.stderr).error.code).toBe('WORK_PR_SCOPE_INVALID');
  expect(readFileSync(path.join(root,wi))).toEqual(before);
  expect(git('status','--porcelain')).toBe('');
});
it.each(['lint-complete','failed-complete','fenced-complete','scan-complete'])('lints completed evidence against the published Record, not workspace prose or edits: %s', {timeout:30_000}, fault => {
  const {root,git,run,token}=project('https://github.com/example/repo/pull/91',fault);
  git('update-ref','refs/remotes/origin/feature/123','HEAD');
  git('update-ref','refs/remotes/origin/staging','staging');
  const done=run('work','set','wi-123','--status','completed','--reason','completed','--claim',token);
  expect(done.status,done.stderr).toBe(0);
  const file=path.join(root,wi), terminal=readFileSync(file,'utf8');
  const lint=(text: string, valid: boolean) => {
    writeFileSync(file,text);
    const result=run('work-management','lint-frontmatter',wi);
    expect(result.status,result.stdout+result.stderr).toBe(valid ? 0 : 1);
    if (!valid) expect(result.stderr).toContain('[error] /body: Work item is terminal');
  };
  const auditNote='- 2026-12-06: Closed as completed with evidence in backlog/audit/auditing-backlog-report.json.';
  if (fault!=='lint-complete') {
    writeFileSync(path.join(root,record),readFileSync(path.join(root,record),'utf8').replace(/\n(fail|```\npass\n```)\n/,'\npass\n'));
    lint(terminal,false);
    if (fault!=='failed-complete') return;
    lint(terminal+'\n'+auditNote+'\n',true);
    const {data,content}=matter(terminal);
    delete data.transition_receipts;
    delete data.links.evidence;
    const noEvidence=matter.stringify(content,data);
    lint(noEvidence,false);
    lint(noEvidence+'\n'+auditNote+'\n',true);
    const definition='[report]: backlog/audit/auditing-backlog-report.json';
    for (const indent of ['', '  ', '    ']) lint(`${noEvidence}\n${auditNote}\n\n${indent}${definition}\n`,true);
    lint(`${noEvidence}\n- ${definition}\n\n  ${auditNote.slice(2)}\n`,true);
    lint(`${noEvidence}\n${auditNote}\n\n  ${definition}\n\n## Evidence\n\n[See report][report]\n`,false);
    lint(`${noEvidence}\n${auditNote.replace('- ', '* ')}\n\n  ${definition}\n`,false);
    lint(noEvidence+'\n```\n'+auditNote+'\n```\n',false);
  } else {
    lint(terminal,true);
    git('add',wi); git('commit','-m','completed transition');
    lint(terminal,true);
    lint(terminal.replace('  evidence:', '  reference:'),false);
    lint(terminal.replace(/before_sha256: [a-f0-9]{64}/,'before_sha256: '+ 'a'.repeat(64)),false);
    lint(terminal+'\n- Closed with evidence in backlog/audit/auditing-backlog-report.json.\n',false);
    lint(terminal+'\nEvidence: backlog/audit/auditing-backlog-report.json\n',false);
    git('update-ref','refs/remotes/origin/feature/123','staging');
    lint(terminal,false);
  }
});

it('completes canonically with an active protected-PR claim but no legacy path locks', {timeout:30_000}, () => {
  const {root,git,run,token}=project('https://github.com/example/repo/pull/91','lint-complete',undefined,true);
  git('update-ref','refs/remotes/origin/feature/123','HEAD'); git('update-ref','refs/remotes/origin/staging','staging');
  const result=run('work','set','wi-123','--status','completed','--reason','completed','--claim',token);
  expect(result.status,result.stderr).toBe(0);
  expect(readFileSync(path.join(root,wi),'utf8')).toContain('rule: completed-from-ready');
});

it('does not authorize a terminal receipt using a later local-only policy rule', {timeout:30_000}, () => {
  const {root,git,run,token}=project('https://github.com/example/repo/pull/91','lint-policy-complete');
  git('update-ref','refs/remotes/origin/feature/123','HEAD'); git('update-ref','refs/remotes/origin/staging','staging');
  const done=run('work','set','wi-123','--status','completed','--reason','completed','--claim',token);
  expect(done.status,done.stderr).toBe(0);
  const lint=()=>run('work-management','lint-frontmatter',wi);
  expect(lint().status).toBe(0);
  const file=path.join(root,wi), original=readFileSync(file,'utf8'), rule=JSON.parse(done.stdout).receipt.rule;
  const policy=path.join(root,profilePath), modified=JSON.parse(readFileSync(policy,'utf8'));
  modified.transitions.rules.find((r: {id:string}) => r.id===rule).id='local-only-terminal';
  writeFileSync(policy,JSON.stringify(modified));
  writeFileSync(file,original.replace(`rule: ${rule}`, 'rule: local-only-terminal'));
  const refused=lint();
  expect(refused.status,refused.stdout).toBe(1);
  expect(refused.stderr).toContain('[error] /body: Work item is terminal');
});

function checkMarkdownClaims(cases: readonly (readonly [string,boolean])[]) {
  const {root,git,run,token}=project('https://github.com/example/repo/pull/91','lint-complete');
  git('update-ref','refs/remotes/origin/feature/123','HEAD'); git('update-ref','refs/remotes/origin/staging','staging');
  const done=run('work','set','wi-123','--status','completed','--reason','completed','--claim',token);
  expect(done.status,done.stderr).toBe(0);
  const file=path.join(root,wi), terminal=readFileSync(file,'utf8');
  git('add',wi); git('commit','-m','canonical terminal write');
  for (const [claim,valid] of cases) {
    writeFileSync(file,terminal+'\n'+claim+'\n');
    const result=run('work-management','lint-frontmatter',wi);
    expect.soft(result.status,claim).toBe(valid ? 0 : 1);
    if (!valid) expect.soft(result.stderr,claim).toContain('[error] /body: Work item is terminal');
  }
}

const audit='backlog/audit/auditing-backlog-report.json';

it('checks Markdown audit claims in evidence headings, lists and quotes', {timeout:30_000}, () => {
  checkMarkdownClaims([
    [`## Evidence: ${audit}`,false],
    [`> - Evidence: ${audit}`,false],
    [`## Evidence\n\n- ${audit}`,false],
    [`- Evidence:\n  - ${audit}`,false],
    [`- Completion evidence:\n  - ${audit}`,false],
    [`> Completion evidence:\n>\n> ${audit}`,false],
    [`> **Completion evidence:**\n>\n> - ${audit}`,false],
    [`## Evidence\n\n[Audit report][audit]\n\n## Links\n\n[audit]: ${audit}`,false],
    [`[audit]: ${audit}\n\n> Completion evidence:\n>\n> - [Audit][]`,false],
    [`## Completion evidence\n\n[Audit report][audit]\n\n## Links\n\n[audit]: ${audit.replace('auditing-', 'auditing\\-')}`,false],
    [`## Evidence\n\n[Audit report][audit]\n\n## Links\n\n[audit]: record-ci.md\n[audit]: ${audit}`,true],
    [`## Evidence\n\n${audit.replace('auditing-', 'auditing\\-')}`,false],
  ]);
});

it('checks Markdown audit claims in links and reference images', {timeout:30_000}, () => {
  checkMarkdownClaims([
    [`## Evidence\n\n[Audit report](${audit.replace('auditing-', 'auditing\\-')})`,false],
    [`## Evidence\n\n[Audit report][audit]\n\n[audit]: record-ci.md\n[audit]: ${audit}`,true],
    [`## Evidence\n\n[Audit report][audit]\n\n[audit]: ${audit}\n[audit]: record-ci.md`,false],
    [`## Evidence\n\n[Record][${audit}]\n\n[${audit}]: record-ci.md`,true],
    [`## Resources\n\n[Audit report][audit]\n\n[audit]: ${audit}`,true],
    [`![Completion evidence][report]\n\n[report]: ${audit}`,false],
  ]);
});

it('checks Markdown audit claims in images and historical examples', {timeout:30_000}, () => {
  checkMarkdownClaims([
    [`![Completion evidence](${audit})`,false],
    [`![Overview][report]\n\n[report]: ${audit}`,true],
    [`![Completion evidence][report]\n\n[report]: chart.png`,true],
    [`> We discussed completion evidence.\n>\n> ${audit}`,true],
    [`Completion evidence:\n\n- See the linked Record.\n\n> Historical location: ${audit}`,true],
    [`\`\`\`md\n## Evidence: ${audit}\n\`\`\``,true],
  ]);
});

it('detects contiguous rendered audit paths without joining across links, images or breaks', {timeout:30_000}, () => {
  checkMarkdownClaims([
    ['## Evidence\n\nbacklog/*audit*/auditing-backlog-report.json',false],
    ['## Evidence\n\n`backlog/`**audit**/auditing-backlog-report.json',false],
    ['## Evidence\n\nbacklog/[audit](record-ci.md)/auditing-backlog-report.json',true],
    ['## Evidence\n\nbacklog/[other][ref]audit/auditing-backlog-report.json\n\n[ref]: record-ci.md',true],
    ['## Evidence\n\nbacklog/![plot](chart.png)audit/auditing-backlog-report.json',true],
    ['Details  \nEvidence: backlog/audit/auditing-backlog-report.json',false],
    ['## Evidence\n\nbacklog/  \naudit/auditing-backlog-report.json',true],
  ]);
});

it.each(['ordinary input.txt','bad\\name','bad\tname','bad\uFFFDname'])('applies the writer’s published diff-path grammar during receipt replay: %j', {timeout:30_000}, input => {
  const pr='https://github.com/example/repo/pull/91', valid=input==='ordinary input.txt';
  const {root,git,run,token}=project(pr,'lint-complete',input);
  const head=git('rev-parse','HEAD'), base=git('rev-parse','staging'), file=path.join(root,wi), raw=readFileSync(file,'utf8');
  git('update-ref','refs/remotes/origin/feature/123',head); git('update-ref','refs/remotes/origin/staging',base);
  const write=run('work','set','wi-123','--status','completed','--reason','completed','--claim',token);
  expect(write.status,write.stderr).toBe(valid ? 0 : 1);
  if (!valid) expect(JSON.parse(write.stderr).error.message).toBe('Empty or unsupported Git changeset');

  // Supply a self-consistent receipt even for paths the writer would never sign off on.
  const hash=(s: string)=>createHash('sha256').update(s).digest('hex');
  const scope={pr,prId:77,repoId:19,source:'feature/123',head,target:'staging',base,inputs:[wi,record,input].sort(),outputs:[wi]};
  const {data,content}=matter(raw), from={lifecycle:data.lifecycle,status:data.status,status_reason:data.status_reason};
  const to={lifecycle:'active',status:'completed',status_reason:'completed'}, at='2026-12-06T05:00:00.000Z';
  const receipt={item:'wi:123',at,before_sha256:hash(raw),category:'terminal',rule:'completed-from-ready',from,to,claim_sha256:hash(token),pr_scope:{...scope,digest:hash(JSON.stringify(scope))}};
  const terminal={...data,...to,completed_date:at.slice(0,10),transition_receipts:[receipt]};
  writeFileSync(file,'---\n'+yaml.dump(terminal,{noRefs:true,lineWidth:-1})+'---\n'+content);
  const lint=run('work-management','lint-frontmatter',wi);
  expect(lint.status,lint.stdout+lint.stderr).toBe(valid ? 0 : 1);
  if (!valid) expect(lint.stderr).toContain('[error] /body: Work item is terminal');
});

it.each(['unrelated','edited','reverted','merge-reverted','wrong-output','reordered-receipt'])('requires the first WI change since the pinned preimage to be the canonical write: %s', {timeout:30_000}, history => {
  const {root,git,run,token}=project('https://github.com/example/repo/pull/91','lint-complete');
  const file=path.join(root,wi), ready=readFileSync(file,'utf8');
  git('update-ref','refs/remotes/origin/feature/123','HEAD'); git('update-ref','refs/remotes/origin/staging','staging');
  const done=run('work','set','wi-123','--status','completed','--reason','completed','--claim',token);
  expect(done.status,done.stderr).toBe(0);
  const terminal=readFileSync(file,'utf8');
  const edit=['edited','reverted','merge-reverted'].includes(history);
  if (history==='merge-reverted') git('switch','-c','side');
  writeFileSync(file,edit ? ready+'\nintervening edit\n' : ready);
  git('add',wi); git('commit','--allow-empty','-m','intervening commit');
  if (history.endsWith('reverted')) { writeFileSync(file,ready); git('add',wi); git('commit','-m','restore ready bytes'); }
  if (history==='merge-reverted') { git('switch','feature/123'); git('merge','--no-ff','-m','merge side','side'); }
  writeFileSync(file,history==='wrong-output' ? terminal+'\nextra bytes\n' : history==='reordered-receipt' ?
    terminal.replace(/  - item: (wi:123)\n    at: ([^\n]+)/,'  - at: $2\n    item: $1') : terminal);
  for (const committed of [false,true]) {
    if (committed) { git('add',wi); git('commit','-m','terminal write'); }
    const result=run('work-management','lint-frontmatter',wi);
    expect.soft(result.status,result.stdout+result.stderr).toBe(history==='unrelated' ? 0 : 1);
    if (history!=='unrelated') expect.soft(result.stderr).toContain('[error] /body: Work item is terminal');
  }
  if (history==='unrelated') {
    git('switch','-c','ci-merge','staging'); git('merge','--no-ff','-m','check PR merge','feature/123');
    const result=run('work-management','lint-frontmatter',wi);
    expect(result.status,result.stdout+result.stderr).toBe(0);
  }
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
it.each([
  ['omitted', profilePath], ['mismatched', profilePath], ['workspace-only', profilePath],
  ['mismatched', defsPath], ['omitted', shapePath], ['workspace-only', 'schemas/work-management/..extra.json'],
])('requires matching policy inputs: %s %s', {timeout:30_000}, (fault, file) => {
  const fixture = fault === 'workspace-only' ? 'complete' : file === profilePath ? 'wrong-category-complete' : 'priority-terminal-complete';
  const {root,run,git,token} = project('https://github.com/example/repo/pull/91',fixture);
  if (fault === 'omitted') git('sparse-checkout','set','--no-cone','/*',`!/${file}`);
  else if (fault === 'workspace-only') {
    writeFileSync(path.join(root,'.git/info/exclude'),`${file}\n`);
    mkdirSync(path.join(root,path.dirname(file)),{recursive:true});
    writeFileSync(path.join(root,file),file === profilePath ? readFileSync(file) : '{"$id":"/extra"}');
  } else {
    git('update-index','--skip-worktree',file);
    writeFileSync(path.join(root,file),file === profilePath ? readFileSync(profilePath) : readFileSync(path.join(root,file),'utf8')+'\n');
  }
  expect(git('status','--porcelain')).toBe('');
  const before = readFileSync(path.join(root,wi));
  for (const extra of [['--dry-run'],[]]) {
    const result = run('work','complete','wi-123','--claim',token,'--json',...extra);
    expect(result.status,result.stderr).toBe(1); expect(result.stdout).toBe('');
    expect(JSON.parse(result.stderr).error.code).toBe(fault === 'workspace-only' ? 'TASK_TRANSITION_INVALID_TARGET' : 'WORK_PR_SCOPE_INVALID');
    expect(readFileSync(path.join(root,wi))).toEqual(before); expect(git('status','--porcelain')).toBe('');
  }
});
it.each(['dry-run','write'])('work complete rejects a winning nonterminal rule: %s', {timeout:30_000}, mode => {
  const {root,run,git,token}=project('https://github.com/example/repo/pull/91','wrong-category-complete');
  const before = readFileSync(path.join(root,wi));
  const result = run('work','complete','wi-123','--claim',token,'--json',...(mode === 'dry-run' ? ['--dry-run'] : []));
  expect(result.status,result.stderr).toBe(1); expect(result.stdout).toBe(''); expect(JSON.parse(result.stderr).error.code).toBe('TASK_TRANSITION_DISALLOWED');
  expect(readFileSync(path.join(root,wi))).toEqual(before); expect(git('status','--porcelain')).toBe('');
});
it.each(['terminal','execution'])('selects the %s rule using source and proposed priority', {timeout:30_000}, category => {
  const {root,run,git,token}=project('https://github.com/example/repo/pull/91',`priority-${category}-complete`);
  const before=readFileSync(path.join(root,wi));
  for (const dry of [true,false]) {
    const result=run('work','complete','wi-123','--claim',token,'--json',...(dry ? ['--dry-run'] : []));
    if (category === 'terminal') {
      expect(result.status,result.stderr).toBe(0); expect(JSON.parse(result.stdout).matchedRuleId).toBe('medium-completion');
    } else {
      expect(result.status,result.stderr).toBe(1); expect(result.stdout).toBe(''); expect(JSON.parse(result.stderr).error.code).toBe('TASK_TRANSITION_DISALLOWED');
    }
    if (dry || category === 'execution') {
      expect(readFileSync(path.join(root,wi))).toEqual(before); expect(git('status','--porcelain')).toBe('');
    } else expect(readFileSync(path.join(root,wi),'utf8')).toContain('status: completed');
  }
});
it('rechecks an expired claim immediately before terminal set-state rename', {timeout:30_000}, () => {
  const {root,token,hook}=project('https://github.com/example/repo/pull/91','complete');
  const expiry=path.join(root,'.git','expire.cjs');
  writeFileSync(expiry,`const fs=require('node:fs/promises'),open=fs.open;fs.open=async(file,...args)=>{const handle=await open(file,...args);if(String(file).includes('.work-set-')){const p='.doc-vader/runtime/task-claims',native=require('node:fs');if(native.existsSync(p)){const store=JSON.parse(native.readFileSync(p));store.claims.find(claim=>claim.id===${JSON.stringify(token)}).expiresAt='1970-01-01T00:00:00.000Z';native.writeFileSync(p,JSON.stringify(store));}else{const db=new (process.getBuiltinModule('node:sqlite').DatabaseSync)('.doc-vader/runtime/runtime.sqlite');db.prepare('UPDATE claims SET expires_at = ? WHERE claim_token = ?').run('1970-01-01T00:00:00.000Z',${JSON.stringify(token)});db.close();}}return handle};require('node:module').syncBuiltinESMExports();`);
  const result=spawnSync(process.execPath,['--no-warnings','--require',hook,'--require',expiry,cli,'work','set','wi-123','--status','completed','--reason','completed','--claim',token],{cwd:root,encoding:'utf8'});

  expect(result.status,result.stderr).toBe(1);
  expect(JSON.parse(result.stderr).error.code).toBe('WORK_SET_INVALID_CLAIM');
  expect(matter(readFileSync(path.join(root,wi),'utf8')).data.status).toBe('ready');
});

it('does not let metadata patch clobber a pinned C4 completion', {timeout:30_000}, async () => {
  const {root,run,token,hook}=project('https://github.com/example/repo/pull/91','complete');
  const operations=path.join(root,'patch.json'), signal=path.join(root,'patch-rename'), delay=path.join(root,'delay.cjs');
  writeFileSync(operations,JSON.stringify([{op:'add',path:'/tags/-',value:'metadata'}]));
  writeFileSync(delay,`const fs=require('node:fs/promises'),{syncBuiltinESMExports}=require('node:module'),rename=fs.rename;fs.rename=async(from,to)=>{if(String(from).includes('.work-patch-')){require('node:fs').writeFileSync(${JSON.stringify(signal)},'ready');await new Promise(resolve=>setTimeout(resolve,3000));}return rename(from,to)};syncBuiltinESMExports();`);
  const patch = new Promise<{status:number|null;stderr:string}>((resolve,reject)=>{const child=spawn(process.execPath,['--no-warnings','--require',hook,'--require',delay,cli,'work','patch','wi-123','--claim',token,'--operations',operations],{cwd:root});let stderr='';child.stderr.on('data',data=>stderr+=data);child.once('error',reject).once('close',status=>resolve({status,stderr}));});
  for(let attempt=0;!existsSync(signal)&&attempt<100;attempt++) await new Promise(resolve=>setTimeout(resolve,10));
  const completed=run('work','complete','wi-123','--claim',token,'--evidence','record:ci','--json');
  const patched=await patch;

  expect(patched.status,patched.stderr).toBe(0);
  expect(completed.status).toBe(1);
  expect(readFileSync(path.join(root,wi),'utf8')).toContain('status: ready');
  expect(readFileSync(path.join(root,wi),'utf8')).toContain('metadata');
  expect(readFileSync(path.join(root,wi),'utf8')).not.toContain('status: completed');
});

it('work complete validates the same pinned scope, including on dry run', {timeout:30_000}, () => {
  const {root,git,run,token}=project('https://github.com/example/repo/pull/91','complete');
  const args = ['work','complete','wi-123','--claim',token,'--evidence','record:ci','--actual','3','--completed-date','2026-10-24','--json'];
  const before = readFileSync(path.join(root,wi));
  for (const dry of [true,false]) {
    const result = run(...args,...(dry ? ['--dry-run'] : []));
    expect(result.status,result.stderr).toBe(0);
    expect(JSON.parse(result.stdout)).toMatchObject({matchedRuleId:'completed-from-ready',prScope:{head:git('rev-parse','HEAD'),base:git('rev-parse','staging'),inputs:[wi,record],outputs:[wi]},workItem:{dryRun:dry,frontmatter:{status:'completed',actual:3,completed_date:'2026-10-24',links:{evidence:['[[record-ci]]']}}}});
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
