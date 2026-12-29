// Instrument a disposable source copy. Never change the shipped hook.
import fs from 'node:fs';
import path from 'node:path';
import {execFileSync} from 'node:child_process';
import assert from 'node:assert/strict';
const version=process.argv[2];
assert.ok(['baseline','0.9.8','candidate'].includes(version));
const storage=process.argv[3]==='--storage';
assert.ok(storage||process.argv[3]===undefined);
fs.mkdirSync('.local',{recursive:true});
const dir=fs.mkdtempSync(path.resolve('.local/bench-'));
console.log(dir);
if(version!=='candidate'){
  const revision=version==='0.9.8'?'ddf460175c08fae7a5a44a8d79bef23515cdfdb7':'179b81d3df8f16d54378fd936002a252964fe934';
  execFileSync('git',['archive','-o',path.join(dir,'base.tar'),revision,'src','package.json']);
  execFileSync('tar',['-xf','base.tar'],{cwd:dir});
}else{
  fs.cpSync('src',path.join(dir,'src'),{recursive:true});
  fs.copyFileSync('package.json',path.join(dir,'package.json'));
}
const file=path.join(dir,'src/plugin.mjs');
let code=fs.readFileSync(file,'utf8');
for(const [fn,key] of Object.entries({refresh:'read',acquire:'lock',outputWithinBudget:'output'})){
  assert.ok(code.includes('async function '+fn+'('));
  code=code.replace('async function '+fn+'(','async function '+fn+'Impl(');
  code+='\nasync function '+fn+'(...args){const t=performance.now();try{return await '+fn+'Impl(...args)}finally{metrics.'+key+'+=performance.now()-t}}\n';
}
assert.ok(code.includes('import {checkpointDay,'));
code=code.replace('import {checkpointDay,','import {checkpointDay as backup,')+
  '\nexport const metrics={lock:0,read:0,output:0,recovery:0};function checkpointDay(...args){const t=performance.now();try{return backup(...args)}finally{metrics.recovery+=performance.now()-t}}\n';
code+=`
import {StatementSync as Stmt} from 'node:sqlite';
metrics.sql=0;
for(const [type,methods] of [[DatabaseSync,['exec','prepare']],[Stmt,['run','get','all']]]){
  for(const key of methods){
    const fn=type.prototype[key];
    type.prototype[key]=function(...args){
      if(key==='exec'&&/^(BEGIN|PRAGMA)/.test(args[0]))return fn.apply(this,args);
      const t=performance.now();
      try{return fn.apply(this,args)}finally{metrics.sql+=performance.now()-t}
    };
  }
}
`;
fs.writeFileSync(file,code);
const original=fs.readFileSync('test/stress/allowance.mjs','utf8');
const head=original.slice(0,original.indexOf("test('replay")).replaceAll('../../src/','./src/')
  .replace('import {observe','import {metrics,observe')
  .replaceAll('JSON.stringify({id,measure,','JSON.stringify({id,...metrics,internal:performance.now()-started,measure,');
assert.match(head,/async function retainedBurst/);
assert.equal(head.match(/internal:performance.now\(\)-started/g)?.length,2);
fs.writeFileSync(path.join(dir,'run.mjs'),head+String.raw`
for(const burst of ${storage?"['slow-copy']":"['delayed','cold','cached']"})for(let run=0;run<=10;run++){
  let cleanup;
  const t={after:fn=>cleanup=fn};
  const {dir,rows}=await retainedBurst(t,burst,['delayed','slow-copy'].includes(burst)?1400:0,burst==='cached');
  for(const r of rows)r.other=r.internal-r.lock-r.read-r.recovery-r.output;
  const dist=key=>{
    const a=rows.map(r=>r[key]).sort((a,b)=>a-b);
    return [a[23],a[45],a[47]].map(n=>Number(n.toFixed(2)));
  };
  const summary={burst,run,reads:fs.existsSync(path.join(dir,'reads'))?fs.readFileSync(path.join(dir,'reads'),'utf8').length:0,
    once:rows.filter(r=>r.delivered?.length===1&&r.delivered[0].includes('0 points left')).length,
    errors:rows.filter(r=>r.error).length,late:rows.filter(r=>r.internal>=2200).length,
    outer:rows.filter(r=>r.ms>=3000).length,
    ...Object.fromEntries(['ms','internal','lock','read','recovery','output','sql','other'].map(k=>[k,dist(k)]))};
  if(summary.errors){
    summary.failureKinds=rows.filter(r=>r.error).map(r=>['database is locked','database is busy','lock-timeout','budget-exhausted','refresh-wait','refresh-superseded','quota-timeout','output-timeout','Daily recovery conflict','Local WAL storage required'].includes(r.error)?r.error:'other');
  }
  fs.appendFileSync('runs.jsonl',JSON.stringify(summary)+String.fromCharCode(10));
  console.log(burst,run,summary.ms,summary.once,summary.reads);
  if(burst==='slow-copy'&&!rows.every(r=>r.stalls>0))process.exitCode=1;
  if(summary.errors||summary.once!==48||summary.late||summary.outer||summary.reads!==(burst==='cached'?0:1))process.exitCode=1;
  cleanup();
}
}
`);
execFileSync(process.execPath,['run.mjs'],{cwd:dir,stdio:'inherit',windowsHide:true});
