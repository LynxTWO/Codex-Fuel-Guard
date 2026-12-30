import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import {spawnSync} from 'node:child_process';
import assert from 'node:assert/strict';

const cases=[
  ['allowance','late?observedAt:now','now','audit-continuity','pre-reset debit survives a delayed publication'],
  ['allowance','if(commit&&!remove)rearmDaily','if(false)rearmDaily','audit-continuity','daily guidance resumes after expire'],
  ['core','levels.includes(t)&&w.remaining','w.event?.threshold===t&&levels.includes(t)&&w.remaining','audit-continuity','partial recovery keeps a pending crossing for 300 minutes'],
  ['plugin','if(pendingMetric&&!recorded)markRefreshGap','if(false)markRefreshGap','audit-continuity','dual writer contention'],
  ['plugin','if(deliver&&(choice||!cached||','if(deliver&&(!cached||','native-choice','native receipt survives'],
  ['native-choice','!accepted(event.tool_response)','false','native-choice','native pairing ignores workers'],
  ['native-choice','answer.call!==old.call','false','native-choice','native delayed answers'],
  ['allowance',"o.resetPolicy==='continue'&&d.reset>o.reset","d.reset>o.reset",'native-choice','timed weekly reset policies'],
  ['allowance',"o.resetPolicy==='ask'","false",'native-choice','timed weekly reset policies'],
  ['allowance','day.waivers=day.waivers.filter(o=>!selected(o))','day.waivers=day.waivers','timed-pacing','timed legacy overlap'],
  ['allowance','now<o.until&&','now<=o.until&&','native-choice','timed scope replacement'],
  ['native-choice','index<1','false','native-choice','native malformed, generic'],
  ['native-choice','old&&at<=old.at','old&&at<old.at','native-choice','native choices are single use'],
  ['native-choice','event.agent_id!=null','false','native-choice','native pairing ignores workers'],
  ['native-choice','event.thread_id!==event.session_id','false','native-choice','native pairing ignores workers'],
  ['confirmation',"approval:'desktop-only'","approval:'chat'",'sandbox','phone preview identifies'],
  ['plugin',"if(!askDesktop(approvalText(active,id,p)))","if(false)",'sandbox','remote answers cannot substitute'],
  ['confirmation',"return 'retired';","return false;",'sandbox','phone preview identifies'],
  ['plugin',"||direct.reason==='busy'","","concurrency","doctor retries one brief SQLite lock"],
  ['plugin','record.failed?record.at:guard.state.lastSample','record.at','concurrency','older cache with a late write marker'],
  ['plugin','!expired&&!recoveredClock','!expired','concurrency','same tick invalidation retries'],
  ['plugin','monitored(w).available&&w.resetsAt','w.available&&w.resetsAt','concurrency','tentative weekly observation'],
  ['plugin','if(deliver&&(choice||!cached||','if(deliver&&!record.failed&&(choice||!cached||','concurrency','failed cold read survives'],
  ['plugin','if(!edited)return true;','return !edited;','concurrency','credit-only invalidation'],
  ['plugin','if(!edited)return true;','return true;','concurrency','threshold change between writer phases'],
  ['plugin',"db.exec('BEGIN');","db.exec('SELECT 1');",'concurrency','doctor reads the cache'],
  ['plugin',"attempt?'lock-timeout':'budget-exhausted'","'lock-timeout'",'concurrency','exhausted budget before reacquisition'],
  ['credits','c.seenAt<=now &&','true &&','concurrency','future quota and credit receipts'],
  ['core','w.seenAt <= now &&','true &&','concurrency','future quota and credit receipts'],
  ['plugin','behind>0&&behind<=16','behind>0&&behind<=2','plugin','one tick of negative clock skew'],
  ['worker','source?.parent_thread_id===root.id','true','worker','worker identity needs'],
  ['worker','last.input>=n','total.input>=n','worker','worker concurrency isolates'],
  ['worker','p.highest=index','p.highest=-1','worker','worker advisory levels'],
  ['worker','old.nativeId===next.nativeId','true','worker','worker durable handoff'],
  ['worker','last.input>delta','last.input>total.input','worker','worker evidence gaps'],
  ['forecast','span<120000','span<110000','forecast','shared forecasts are opt-in'],
  ['forecast','high>10','high>11','forecast','forecast latch requires'],
  ['forecast','o.issuer===id','true','forecast-hook','forecast daily policy respects'],
  ['confirmation','total<current.used','false','early-reset','provisional total needs desktop approval'],
  ['allowance','if(d.provisional)return','if(false)return','early-reset','early weekly refill persists'],
  ['plugin','record.timeoutStreak===1','record.timeoutStreak===2','reliability','isolated timeout stays quiet'],
  ['reliability','29*86400000','28*86400000','reliability','rolling reliability uses local calendar'],
  ['plugin','if(deliver&&(choice||!cached||','if(false&&(choice||!cached||','fault-replay','crash in warning callback'],
  ['plugin','current&&!deferCopy?prepareRecovery','!deferCopy?prepareRecovery','refresh','a busy schema probe defers'],
  ['plugin','||guard.state.account!==account','','refresh','refresh rechecks account'],
  ['plugin','left<=leaseMs+16','left<=leaseMs','refresh','a Windows clock tick between processes'],
  ['plugin','left<=leaseMs+16','true','refresh','an impossible future reservation'],
  ['plugin','deferCopy=!!row','deferCopy=false','refresh','expired reservation keeps'],
  ['plugin','if(!owned)throw','if(false)throw','refresh','refresh expiry rejects'],
  ['plugin','guard.state.lastSample!==lastSample','false','refresh','refresh owner must revalidate'],
  ['plugin',"if(left<=1)throw Error('refresh-wait')","if(left<=1)throw Error('lock-timeout')",'refresh','refresh wait has'],
  ['plugin','if(performance.now()>end)recordMetric','if(false)recordMetric','refresh','late commit counts'],
  ['recovery','&&unchanged(dir,prepared)','&&true','recovery','recovery preflight rejects'],
  ['plugin','flushReceipt=!!budgetNotice','flushReceipt=false','recovery','duplicate daily threshold remains'],
  ['core','w.remaining <= t &&','w.remaining < t &&','core','20, 10, 5'],
  ['core','Math.min(...crossed)','Math.max(...crossed)','core','steep drop'],
  ['core','at-prior.at>=15000','at-prior.at>=90000','early-reset','early weekly refill persists'],
  ['confirmation','now-at>=300000','now-at>300000','sandbox','save and reconcile once'],
  ['confirmation','event.agent_id!=null','false','sandbox','save and reconcile once'],
  ['confirmation',String.raw`event.prompt.replace(/\r?\n$/,'')`,'event.prompt','sandbox','save and reconcile once'],
  ['allowance','Math.min(d.low,w.remaining)','w.remaining','histories','365 local days']
];
const dir=fs.mkdtempSync(path.join(os.tmpdir(),'fg-mutate-'));
let killed=0;
try{
  for(const name of ['src','test'])fs.cpSync(name,path.join(dir,name),{recursive:true});
  fs.mkdirSync(path.join(dir,'scripts'));
  for(const file of ['histories.mjs','gates.mjs','targets.mjs'])
    fs.copyFileSync(path.join('scripts',file),path.join(dir,'scripts',file));
  for(const [module,original,defect,suite,pattern] of cases){
    const file=path.join(dir,'src',module+'.mjs'),source=fs.readFileSync(file,'utf8');
    assert.equal(source.split(original).length,2,'mutation anchor changed: '+original);
    const run=()=>spawnSync(process.execPath,['--test','--test-reporter=tap','--test-name-pattern=^'+pattern,
      'test/'+suite+'.test.mjs'],{cwd:dir,encoding:'utf8',timeout:30000,windowsHide:true});
    const clean=run();
    assert.ok(clean.status===0&&clean.stdout.includes('ok 1 - '+pattern)&&/# pass [1-9]/.test(clean.stdout),clean.stdout);
    fs.writeFileSync(file,source.replace(original,()=>defect));
    const result=run();
    fs.writeFileSync(file,source);
    const caught=result.status===1&&result.stdout.split(/\r?\n/).some(line=>line.startsWith('not ok ')&&line.includes(' - '+pattern))&&result.stdout.includes('ERR_ASSERTION');
    if(caught)killed++;
    console.log(caught?'caught':'survived or invalid',module,original);
    if(!caught)console.error(result.stdout?.slice(-700));
  }
  console.log('Mutations detected '+killed+'/'+cases.length);
  if(killed!==cases.length)process.exitCode=1;
}finally{fs.rmSync(dir,{recursive:true,force:true,maxRetries:3});}
