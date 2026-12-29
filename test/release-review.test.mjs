import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import {createHash} from 'node:crypto';
import {targets} from '../scripts/targets.mjs';
import {gates,checks} from '../scripts/gates.mjs';
import {artifact,releaseDraft,reviewFallback,renderNotes,reviewKit} from '../scripts/release-review.mjs';

function fixture(t,variant='picker'){
  const dir=fs.mkdtempSync(path.join(os.tmpdir(),'fg-review-'));
  t.after(()=>fs.rmSync(dir,{recursive:true,force:true,maxRetries:4}));
  const version='1.0.0',commit='c'.repeat(40),names=Object.keys(targets);
  const prepare=(v,name,type)=>{
    const file=type==='catalog'?'fuel-guard-'+v+'-windows.zip':
      'fuel-guard-'+v+(type==='universal'?'-universal':name==='windows-x64'?'':'-'+name)+'-picker.zip';
    const digest=createHash('sha256').update(file).digest('hex');
    fs.writeFileSync(path.join(dir,file),file);
    fs.writeFileSync(path.join(dir,file+'.sha256'),digest+'  '+file+'\n');
    return digest;
  };
  const review={commit,version,openCritical:0,targets:{},withdrawn:[]},hashes={};
  const results={functional:true,stress:true,handoff:true,mutations:true,perTarget:{}};
  for(const target of names){
    if(variant==='catalog'&&target!=='windows-x64')continue;
    hashes[target]=prepare(version,target,variant);
    results.perTarget[target]={packaging:true,launcher:true,firstUse:true,reset:true,rollback:true,upgrade:true,rebuilt:true};
    review.targets[target]={target,variant,sha256:hashes[target],ci:'pass',openCritical:0,independent:true,
      kind:'native-desktop',reviewed:true,selfApproved:false,maintainerApproved:true,supportReviewed:true,
      fallback:{version:'0.9.3',variant:'universal',target,sha256:prepare('0.9.3',target,'universal'),verified:true},
      field:{source:'native-workload',reviewed:true,consecutiveFailures:0,missedRefreshWrites:0,
        days:[{date:'2026-12-01',attempts:50,successes:49},{date:'2026-12-02',attempts:50,successes:50}]},
      ...Object.fromEntries(checks.map(k=>[k,'pass']))};
  }
  function run(patch={}){
    const selected=variant==='catalog'?'windows-x64':undefined;
    for(const target of Object.keys(hashes))
      results.perTarget[target].fallback=reviewFallback(dir,version,target,review.targets[target].fallback);
    const report={version,commit,variant,hashes,selected,clean:true,status:'passed',
      gates:gates(results,version,hashes,review,true,selected,variant,commit),...patch};
    return releaseDraft(report,review,dir);
  }
  return {run,dir,review,hashes,results};
}

test('release selection excludes unsupported platforms and keeps fallback distinct from a stable asset',t=>{
  const {run,review,results}=fixture(t);
  const {targets:rows}=review;
  assert.equal(run().assets.length,4);
  rows['macos-arm64'].independent=false;
  rows['linux-x64'].field.days[0].successes=48;
  rows['linux-arm64'].ci='untested';
  const out=run();
  assert.deepEqual(out.assets.map(x=>x.file),['fuel-guard-1.0.0-picker.zip']);
  assert.deepEqual(out.assets[0].targets,['windows-x64']);
  assert.equal(out.matrix['macos-arm64'].level,'beta');
  assert.equal(out.matrix['windows-x64'].fallback.file,'fuel-guard-0.9.3-universal-picker.zip');
  assert.match(renderNotes(out),/Windows x64/);
  assert.doesNotMatch(renderNotes(out),/attempts|2026-12-01/);
  assert.deepEqual(run({clean:false}).assets,[]);
  assert.deepEqual(run({status:'incomplete'}).assets,[]);
  results.functional=false;
  assert.deepEqual(run().assets,[]);
  results.functional=true;
  review.openCritical=1;
  assert.deepEqual(run().assets,[]);
});

test('release withdrawal and selective requalification fail closed on new bytes, commits and unknown scope',t=>{
  const {run,dir,review,hashes}=fixture(t,'universal');
  assert.equal(run().assets.length,1);
  assert.equal(run().assets[0].targets.length,4);
  review.withdrawn=['macos-arm64'];
  assert.deepEqual(run().assets[0].targets,['windows-x64','linux-x64','linux-arm64']);
  review.withdrawn=['not-scoped'];
  assert.deepEqual(run().assets,[]);
  review.withdrawn=[];
  review.targets['macos-arm64'].sha256='a'.repeat(64);
  assert.equal(run().assets[0].targets.length,3);
  review.targets['macos-arm64'].sha256=hashes['macos-arm64'];
  assert.equal(run().assets[0].targets.length,4);
  const old=review.commit;
  review.commit='d'.repeat(40);
  assert.deepEqual(run().assets,[]);
  assert.equal(run().matrix['windows-x64'].fallback,null);
  review.commit=old;
  fs.appendFileSync(path.join(dir,'fuel-guard-1.0.0-universal-picker.zip'),'changed');
  assert.deepEqual(run().assets,[]);
  assert.match(renderNotes(run()),/No stable assets/);
});

test('release checks bind catalog, picker, fallback and private target forms independently',t=>{
  const {run,dir,review,hashes}=fixture(t,'catalog');
  const name='windows-x64',row=review.targets[name],out=run();
  assert.equal(out.assets[0].file,'fuel-guard-1.0.0-windows.zip');
  assert.equal(artifact(dir,'1.0.0',name,'picker',hashes[name]),null);
  assert.equal(artifact(dir,'1.0.0','linux-arm64','catalog',hashes[name]),null);
  assert.equal(artifact(dir,'../1.0.0',name,'catalog',hashes[name]),null);
  const kit=reviewKit(out,name);
  assert.match(kit,/catalog/i);assert.match(kit,/rollback/i);assert.match(kit,/privacy/i);
  assert.ok(kit.includes(hashes[name]));
  assert.throws(()=>reviewKit(out,'macos-arm64'));
  const fallback=row.fallback;
  for(const edit of [{verified:false},{version:'1.0.0'},{version:'1.5.0'},{target:'linux-arm64'},
    {variant:'catalog'},{sha256:'f'.repeat(64)}]){
    row.fallback={...fallback,...edit};
    assert.deepEqual(run().assets,[]);
  }
  row.fallback=fallback;
  fs.writeFileSync(path.join(dir,'fuel-guard-0.9.3-universal-picker.zip.sha256'),fallback.sha256+'  unrelated.zip\n');
  assert.deepEqual(run().assets,[]);
});
