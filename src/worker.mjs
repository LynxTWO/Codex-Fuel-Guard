// Opt-in library for an existing supervisor. The owner supplies native events
// and a private dedicated DatabaseSync. No hooks, polling, RPC or global state.
import {pathToFileURL} from 'node:url';

const names=['warning','checkpoint','urgent'];
const freshMs=90000;
const idKeys=['sessionId','rootThreadId','rootTurnId','taskId','workerThreadId','workerTurnId'];
const integer=n=>Number.isSafeInteger(n)&&n>=0;
const label=x=>typeof x==='string'&&/^[a-zA-Z0-9][a-zA-Z0-9_.:-]{0,159}$/.test(x);
const object=x=>x!==null&&typeof x==='object'&&!Array.isArray(x);
const check=(ok,why='Mismatched worker identity')=>{if(!ok)throw Error(why);};
const exact=(x,keys)=>object(x)&&Object.keys(x).every(k=>keys.includes(k));
const time=at=>check(integer(at),'Invalid observation time');

function identity({root,worker,spawn,started}){
  const call=spawn?.item,source=worker?.source?.subAgent?.thread_spawn,turn=started?.turn;
  const key={sessionId:root?.sessionId,rootThreadId:root?.id,rootTurnId:spawn?.turnId,
    taskId:call?.id,workerThreadId:worker?.id,workerTurnId:turn?.id};
  check(Object.values(key).every(label));
  check(root.parentThreadId==null&&!root.source?.subAgent&&worker.forkedFromId==null&&
    worker.id!==root.id&&worker.id!==root.sessionId&&
    worker.sessionId===root.sessionId&&worker.parentThreadId===root.id&&
    source?.parent_thread_id===root.id&&source.depth===1);
  check(call.type==='collabAgentToolCall'&&call.tool==='spawnAgent'&&call.status==='completed'&&
    spawn.threadId===root.id&&call.senderThreadId===root.id&&Array.isArray(call.receiverThreadIds)&&
    call.receiverThreadIds.length===1&&call.receiverThreadIds[0]===worker.id);
  check(started.threadId===worker.id&&turn.status==='inProgress'&&turn.id!==spawn.turnId&&
    turn.rootTurnId===spawn.turnId);
  return key;
}

function policy(old,changes){
  check(exact(changes,['levels','enabled']),'Unsupported worker policy');
  const {levels,enabled}={...old,...changes};
  check(typeof enabled==='boolean'&&Array.isArray(levels)&&levels.length===3&&
    [0,1,2].every(i=>integer(levels[i])&&levels[i]>(levels[i-1]??0)),'Invalid advisory levels');
  return {levels,enabled};
}

function packet(key,{worker,spawn,started},at,options){
  const field=x=>label(x)?x:null;
  const seconds=started.turn.startedAt;
  return {identity:key,model:field(worker.model),reasoningEffort:field(worker.reasoningEffort),
    requestedModel:field(spawn.item.model),requestedReasoningEffort:field(spawn.item.reasoningEffort),
    policy:policy({enabled:true,levels:[40000,50000,60000]},options),highest:-1,pending:null,
    startedAt:integer(seconds)&&integer(seconds*1000)?seconds*1000:null,boundAt:at,
    observedAt:null,elapsedMs:null,outcome:'inProgress',retries:null,work:null,
    watermark:null,inputAppearances:null,cachedInput:null,output:null,lastRequestInput:null,peakRequestInput:null,
    interventions:[],checkpoint:null,policyAt:at};
}

function counters(value){
  const input=value?.inputTokens,cached=value?.cachedInputTokens,output=value?.outputTokens;
  if(!integer(input)||cached!=null&&(!integer(cached)||cached>input))return null;
  return {input,cached:cached??null,output:integer(output)?output:null};
}

// 'total' is a snapshot. Never sum cumulative snapshots or add cache hits.
// 'last' is an observed request input proxy, never a context-window capacity.
function sample(p,usage,at){
  const total=counters(usage?.total),last=counters(usage?.last);
  if(total&&p.watermark!==null&&total.input<=p.watermark)return;
  const delta=total?total.input-(p.watermark??0):0;
  if(total)p.watermark=total.input;
  p.inputAppearances=total?.input??null;
  p.cachedInput=total?.cached??null;
  p.output=total?.output??null;
  p.observedAt=at;
  if(p.startedAt!==null&&at>=p.startedAt)p.elapsedMs=at-p.startedAt;
  p.lastRequestInput=null;
  if(!total||!last||last.input>delta||
    last.cached!==null&&total.cached!==null&&last.cached>total.cached||
    last.output!==null&&total.output!==null&&last.output>total.output){
    p.pending=null;
  }else{
    p.lastRequestInput=last.input;
    p.peakRequestInput=Math.max(p.peakRequestInput??0,last.input);
    if(p.pending&&last.input<p.pending.limit)p.pending=null;
    const index=p.policy.levels.findLastIndex(n=>last.input>=n);
    if(index>p.highest){
      p.highest=index;
      const limit=p.policy.levels[index];
      if(p.policy.enabled&&at>=p.policyAt)
        p.pending={level:names[index],limit,observedAt:at,overshoot:last.input-limit};
    }
  }
}

function received(p,{method,params},at){
  const k=p.identity;
  check(params?.threadId===k.workerThreadId);
  const done=method==='turn/completed';
  check(done||method==='thread/tokenUsage/updated','Unsupported worker event');
  if(done)check(params.turn?.id===k.workerTurnId&&params.turn.rootTurnId===k.rootTurnId&&
    ['completed','failed','interrupted'].includes(params.turn.status));
  else check(params.turnId===k.workerTurnId);
  if(p.outcome!=='inProgress'||at<(p.observedAt??p.boundAt))return;
  if(!done)return sample(p,params.tokenUsage,at);
  p.outcome=params.turn.status;
  p.elapsedMs=integer(params.turn.durationMs)?params.turn.durationMs:null;
  p.lastRequestInput=p.pending=null;
  p.observedAt=at;
}

const stale=(p,at)=>p.observedAt===null||at<p.observedAt||at-p.observedAt>freshMs;
function take(p,recipient,at){
  check(recipient?.threadId===p.identity.workerThreadId&&recipient.turnId===p.identity.workerTurnId);
  if(!p.pending||at<p.observedAt)return null;
  const pending=p.pending;
  p.pending=null;
  if(!p.policy.enabled||p.outcome!=='inProgress'||stale(p,at)||at-pending.observedAt>freshMs)return null;
  const hint={...pending,delayMs:at-pending.observedAt,route:'supervisor'};
  p.interventions.push(hint);
  const action={warning:'review scope',checkpoint:'request checkpoint',urgent:'request urgent checkpoint'}[hint.level];
  return {...hint,identity:p.identity,text:'Worker request input reached '+hint.limit+' tokens. Consider whether to '+action+'.'};
}

function report(p,at){
  const {identity,model,reasoningEffort,requestedModel,requestedReasoningEffort,elapsedMs,outcome,
    inputAppearances,cachedInput,output,peakRequestInput,observedAt,interventions,retries,work,policy}=p;
  const expired=stale(p,at);
  return {identity,model,reasoningEffort,requestedModel,requestedReasoningEffort,elapsedMs,outcome,
    inputAppearances,cachedInput,output,peakRequestInput,observedAt,interventions,retries,work,policy,
    stale:expired,lastRequestInput:expired?null:p.lastRequestInput,workerDelivery:'unavailable'};
}

function annotate(p,data){
  check(exact(data,['retries','work']),'Invalid supervisor annotation');
  if(Object.hasOwn(data,'retries')){
    check(integer(data.retries),'Invalid retries');
    p.retries=data.retries;
  }
  if(Object.hasOwn(data,'work')){
    const w=data.work;
    check(object(w)&&['accepted bytes','accepted functions','accepted items'].includes(w.unit)&&
      integer(w.value),'Invalid work measure');
    p.work={unit:w.unit,value:w.value};
  }
}

// Checkpoint text is private, supervisor-supplied data. Project onto a
// bounded schema and never execute, submit or cancel an operation.
function note(value,max=2048){
  check(typeof value==='string'&&value.length<=max&&value.trim()&&!value.includes('\0'),'Invalid checkpoint field');
  return value;
}
function notes(xs){
  check(Array.isArray(xs)&&xs.length>0&&xs.length<=32,'Missing checkpoint notes');
  return Array.from(xs,x=>note(x,512));
}
function operation(value){
  const {system,reference,nativeId,status}=value;
  check(exact(value,['system','reference','nativeId','status'])&&label(system)&&label(reference)&&
    (label(nativeId)||nativeId===null&&status==='unknown')&&
    ['unknown','queued','running','succeeded','failed','cancelled'].includes(status),'Invalid operation');
  return {system,reference,nativeId,status};
}
const match=(a,b)=>a.system===b.system&&a.reference===b.reference;
const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
function unique(ops){
  for(const [i,a] of ops.entries())for(const b of ops.slice(0,i))
    check(!match(a,b)&&!(a.system===b.system&&a.nativeId!==null&&a.nativeId===b.nativeId),'Duplicate operation');
}
function save(p,value,revision){
  check(exact(value,['requirements','candidate','sourceHashes','checks','operations']),'Invalid checkpoint');
  const hashes=value.sourceHashes,ops=value.operations;
  check(Array.isArray(hashes)&&hashes.length>0&&hashes.length<=64,'Missing source hashes');
  const sourceHashes=Array.from(hashes,x=>{
    check(exact(x,['source','sha256'])&&typeof x.sha256==='string'&&/^[a-f0-9]{64}$/i.test(x.sha256),'Invalid source hash');
    return {source:note(x.source,256),sha256:x.sha256.toLowerCase()};
  });
  check(new Set(sourceHashes.map(x=>x.source)).size===hashes.length,'Duplicate source');
  check(Array.isArray(ops)&&ops.length<=64,'Missing operation inventory');
  const operations=Array.from(ops,operation);
  unique(operations);
  const next={requirements:notes(value.requirements),sourceHashes,candidate:note(value.candidate),
    checks:notes(value.checks),operations};
  const prior=p.checkpoint;
  if(prior&&same(prior.body,next))return prior.revision;
  check(integer(revision)&&revision===(prior?.revision??0),'Checkpoint changed');
  for(const before of prior?.body.operations??[])
    check(operations.some(op=>same(op,before)),'Reconcile operation first');
  p.checkpoint={revision:revision+1,body:next};
  return p.checkpoint.revision;
}
function reconcile(p,value,revision){
  const next=operation(value),cp=p.checkpoint;
  const ops=cp?.body.operations,index=ops?.findIndex(x=>match(x,next));
  check(index>=0&&next.nativeId!==null&&next.status!=='unknown','Unverified job response');
  const old=ops[index];
  if(same(old,next))return cp.revision;
  check(cp.revision===revision&&(!old.nativeId||old.nativeId===next.nativeId)&&
    ['unknown','queued','running'].includes(old.status)&&
    !(old.status==='running'&&next.status==='queued'),'Stale or conflicting job response');
  ops[index]=next;
  unique(ops);
  return ++cp.revision;
}

// A claim is committed before it is returned. After an ambiguous response
// inspect report().interventions, never replay a model operation.
export function workerJournal(db){
  db.exec(`CREATE TABLE IF NOT EXISTS fg_worker_packet_v1 (
    worker TEXT PRIMARY KEY, turn TEXT UNIQUE NOT NULL, root TEXT NOT NULL,
    parentTurn TEXT NOT NULL, task TEXT NOT NULL, body TEXT NOT NULL,
    UNIQUE(root,parentTurn,task))`);
  const lookup=db.prepare('SELECT body FROM fg_worker_packet_v1 WHERE worker=?');
  const put=db.prepare('UPDATE fg_worker_packet_v1 SET body=? WHERE worker=?');
  const add=db.prepare('INSERT INTO fg_worker_packet_v1 VALUES(?,?,?,?,?,?)');
  function transaction(fn){
    db.exec('BEGIN IMMEDIATE');
    try{const result=fn();db.exec('COMMIT');return result;}
    catch(e){db.exec('ROLLBACK');throw e;}
  }
  function get(k,optional=false){
    check(idKeys.every(name=>label(k?.[name])));
    const row=lookup.get(k.workerThreadId);
    if(optional&&!row)return;
    check(row);
    const p=JSON.parse(row.body);
    check(idKeys.every(name=>k[name]===p.identity[name]));
    return p;
  }
  function write(k,fn){
    return transaction(()=>{
      const p=get(k),before=JSON.stringify(p),result=fn(p),after=JSON.stringify(p);
      if(before!==after)put.run(after,k.workerThreadId);
      return result;
    });
  }
  return {
    bind(evidence,at=Date.now(),options={}){
      time(at);
      const k=identity(evidence);
      return transaction(()=>{
        if(!get(k,true))add.run(k.workerThreadId,k.workerTurnId,k.rootThreadId,k.rootTurnId,k.taskId,
          JSON.stringify(packet(k,evidence,at,options)));
        return k;
      });
    },
    record(k,event,at=Date.now()){time(at);write(k,p=>received(p,event,at));},
    boundary(k,recipient,at=Date.now()){time(at);return write(k,p=>take(p,recipient,at));},
    report(k,at=Date.now()){time(at);return report(get(k),at);},
    annotate(k,data){write(k,p=>annotate(p,data));},
    saveCheckpoint(k,data,revision){return write(k,p=>save(p,data,revision));},
    checkpoint(k){
      const p=get(k),cp=p.checkpoint;
      return cp?{identity:p.identity,revision:cp.revision,...cp.body}:null;
    },
    reconcile(k,job,revision){return write(k,p=>reconcile(p,job,revision));},
    override(k,changes,at=Date.now()){
      time(at);
      write(k,p=>{
        check(at>=p.policyAt&&at>=(p.observedAt??0)&&p.outcome==='inProgress','Stale worker policy');
        p.policy=policy(p.policy,changes);
        p.pending=null;
        p.policyAt=at;
      });
    }
  };
}

// Replay only explicitly provided, minimal records. No discovery or profile I/O.
async function replay(){
  check(process.argv.length===3&&process.argv[2]==='--report'&&!process.stdin.isTTY);
  const chunks=[];
  let bytes=0;
  for await(const chunk of process.stdin){
    bytes+=chunk.length;
    check(bytes<=1048576);
    chunks.push(chunk);
  }
  const input=JSON.parse(Buffer.concat(chunks).toString('utf8').replace(/^\uFEFF/,''));
  check(exact(input,['evidence','boundAt','events','options','annotations']));
  const {evidence,boundAt,events,options,annotations}=input;
  time(boundAt);
  check(Array.isArray(events)&&events.length<=2048);
  const {DatabaseSync}=await import('node:sqlite');
  const db=new DatabaseSync(':memory:');
  try{
    const journal=workerJournal(db);
    const k=journal.bind(evidence,boundAt,options);
    let now=boundAt;
    for(const event of events){
      time(event.at);check(event.at>=now);
      now=event.at;
      journal.record(k,event,now);
      if(event.method==='thread/tokenUsage/updated')journal.boundary(k,event.params,now);
    }
    if(annotations!==undefined)journal.annotate(k,annotations);
    const result=journal.report(k,now);
    for(const hint of result.interventions)hint.route='simulation';
    process.stdout.write(JSON.stringify({mode:'replay',...result})+'\n');
  }finally{db.close();}
}

if(import.meta.main??(process.argv[1]&&pathToFileURL(process.argv[1]).href===import.meta.url)){
  try{await replay();}
  catch{
    console.error('Worker replay unavailable. Supply one bounded native evidence bundle to --report on standard input.');
    process.exitCode=2;
  }
}
