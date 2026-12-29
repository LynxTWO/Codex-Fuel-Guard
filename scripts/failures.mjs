// Expose only fixture locations, safe codes and benchmark numbers. Keep raw TAP local.
export function failures(tap){
  return tap.replaceAll('\r\n','\n').split(/^not ok \d+ - /m).slice(1,41).map(part=>{
    const block=part.split(/^  \.\.\.$|^ok \d+ - /m)[0];
    const locations=[...block.matchAll(/(?:[\\/])((?:test|src|scripts)[\\/](?:stress[\\/])?[\w.-]+\.mjs:\d+:\d+)/g)]
      .map(m=>m[1].replaceAll('\\','/'));
    const result={locations:[...new Set(locations)].slice(0,5)};
    const reason=block.match(/^ {2,4}error: '?([a-zA-Z -]{1,40})'?$/m)?.[1];
    if(hookReasons.includes(reason))result.reason=reason;
    const launcher=block.match(/\bFG_LAUNCH_(?:UNKNOWN|\d{1,2})\b/)?.[0];
    if(launcher)result.launcher=launcher;
    const code=block.match(/^ {2,4}code: '?([A-Z_0-9]{2,40})'?$/m)?.[1];
    if(['ERR_ASSERTION','EACCES','EPERM','ENOENT','ERR_SQLITE_ERROR','ETIMEDOUT','EEXIST','ENOTDIR'].includes(code))result.code=code;
    for(const key of ['actual','expected','duration_ms']){
      const n=block.match(new RegExp('^ {2,4}'+key+': (\\d{1,6}(?:\\.\\d+)?)$','m'));
      if(n)result[key]=Number(n[1]);
    }
    return result;
  });
}

// Node TAP indents details by two or four spaces depending on the reporter.
// Keep only exact, known failure names. Never surface the raw error text.
const hookReasons=['lock-timeout','refresh-wait','refresh-superseded','budget-exhausted',
  'output-timeout','quota-timeout','Daily recovery conflict','database is locked'];
const burstFields=['p50Ms','p95Ms','maxMs','workerMaxMs','errors','deliveredOnce',
  'refreshMaxMs','quotaTimeouts','lockTimeouts','beforeReadMs'];
const detailFields=['writerWaitMaxMs','refreshWaitMaxMs','commitMaxMs','busyRetriesMax',
  'hookMaxMs','refreshWaitTimeouts','budgetExhausted','outputTimeouts','superseded','delayedReaders'];

const errorFields=['writerWaitMs','refreshWaitMs','commitMs','busyRetries','hookMs','remainingMs'];

// Only release-safe labels and numbers are allowed in CI artifacts.
export function burstReport(tap,prefix='burst'){
  if(!['burst','slow-copy','overload'].includes(prefix))return null;
  const lines=tap.split(/\r?\n/);
  const result={};
  for(const [kind,keys] of [['ms',burstFields],['detail',detailFields]]){
    const start='# '+prefix+'-'+kind+' ';
    const rows=lines.filter(line=>line.startsWith(start));
    if(rows.length!==1)return null;
    const values=rows[0].slice(start.length).split(' ');
    if(values.length!==keys.length||values.some(x=>!/^\d{1,6}$/.test(x)))return null;
    keys.forEach((k,i)=>result[k]=Number(values[i]));
  }
  const marker='# '+prefix+'-failure ';
  for(const line of lines.filter(l=>l.startsWith(marker)).slice(0,3)){
    const [phase,reason,...values]=line.slice(marker.length).split(' ');
    if(!['entry','wait','read','publish','receipt','output','commit'].includes(phase)||
       ![...hookReasons,'EPERM','EACCES','EBUSY','EIO','ERR_SQLITE_ERROR','other'].includes(reason)||
       values.length!==errorFields.length||values.some(x=>!/^\d{1,6}$/.test(x)))continue;
    const sample={phase,reason};
    errorFields.forEach((key,i)=>sample[key]=Number(values[i]));
    (result.failureSamples??=[]).push(sample);
  }
  if(prefix==='overload'){
    const replay=lines.filter(line=>line.startsWith('# overload-replay '));
    const m=replay[0]?.match(/^# overload-replay (\d{1,2}) (\d{1,2}) (\d{1,2}) (\d{1,2})$/);
    if(replay.length!==1||!m||Number(m[1])!==result.errors||Number(m[2])!==result.errors||
        Number(m[3])!==0||result.errors+result.deliveredOnce!==48||!result.deliveredOnce||
        Number(m[4])>result.deliveredOnce||result.delayedReaders!==result.deliveredOnce)return null;
    result.lateReturns=Number(m[4]);
    result.replayed=Number(m[2]);
    result.repeated=Number(m[3]);
  }
  return result;
}
