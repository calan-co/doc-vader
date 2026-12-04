import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';

// Publish the test's Work Item to a real local bare remote. Only the external
// GitHub metadata/transport is substituted; the CLI still computes and locks its own Git diff.
export function publishWorkPr(root: string, basename: string) {
  const git = (...args:string[]) => execFileSync('git',args,{cwd:root,encoding:'utf8',stdio:['ignore','pipe','pipe']}).trim();
  if (!existsSync(path.join(root,'.git'))) git('init','-b','fixture');
  git('config','user.name','Fixture'); git('config','user.email','fixture@example.org');
  const dir = path.join(root,'.doc-vader','runtime'); mkdirSync(dir,{recursive:true});
  const ignore = path.join(root,'.gitignore'); writeFileSync(ignore, (existsSync(ignore)?readFileSync(ignore,'utf8'):'')+'\n.doc-vader/runtime/\n');
  git('add','.'); git('commit','--allow-empty','-m','fixture baseline'); git('branch','fixture-base');
  const file = path.join(root,'backlog',basename);
  const url='https://github.com/example/repo/pull/91';
  const raw = readFileSync(file,'utf8');
  writeFileSync(file, raw.includes('\nlinks:\n') ? raw.replace('\nlinks:\n', `\nlinks:\n  pull_requests: ['${url}']\n`) : raw.replace(/^---\r?\n/,`---\nlinks:\n  pull_requests: ['${url}']\n`));
  git('add',file); git('commit','-m','link fixture PR'); git('remote','add','origin','https://github.com/example/repo.git');
  return publishFixtureHead(root);
}

export function publishFixtureHead(root: string, commitPaths: string[] = []) {
  const git = (...args:string[]) => execFileSync('git',args,{cwd:root,encoding:'utf8',stdio:['ignore','pipe','pipe']}).trim();
  if (commitPaths.length) { git('add','--',...commitPaths); git('commit','-m','publish fixture changes'); }
  const dir = path.join(root,'.doc-vader','runtime');
  const url='https://github.com/example/repo/pull/91', repo={id:19,full_name:'example/repo'};
  const meta={id:77,number:91,state:'open',html_url:url,head:{ref:git('branch','--show-current'),sha:git('rev-parse','HEAD'),repo},base:{ref:'fixture-base',sha:git('rev-parse','fixture-base'),repo}};
  const bare=path.join(dir,`${meta.head.sha}.git`); git('clone','--bare',root,bare);
  const hook=path.join(dir,'fixture-transport.cjs');
  writeFileSync(hook,`const cp=require('node:child_process'), exec=cp.execFileSync; cp.execFileSync=(bin,args,opts)=>{
    if(bin==='gh' && args.includes('repos/example/repo/pulls/91')) return ${JSON.stringify(JSON.stringify(meta))};
    if(bin==='git' && (args.includes('fetch') || args.includes('ls-remote'))) args=args.map(a=>a==='origin'?${JSON.stringify(bare)}:a);
    return exec(bin,args,opts); }; require('node:module').syncBuiltinESMExports();`);
  return { NODE_OPTIONS:`--require ${JSON.stringify(hook)}` };
}
