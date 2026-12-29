// Optional Windows CLI qualification. Only the loopback fixture below responds.
// No hosted models, real profiles, trust edits, external jobs or shell tools.
import fs from 'node:fs';
import path from 'node:path';
import http from 'node:http';
import {fileURLToPath} from 'node:url';
import {execFileSync} from 'node:child_process';
import {once} from 'node:events';
import {setTimeout as delay} from 'node:timers/promises';
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {workerJournal} from '../src/worker.mjs';
import {AppServer} from '../src/protocol.mjs';

const cli=process.argv[2];
assert.ok(path.isAbsolute(cli)&&fs.statSync(cli).isFile());
const repo=fileURLToPath(new URL('../',import.meta.url));
fs.mkdirSync(path.join(repo,'.local'),{recursive:true});
const lab=fs.mkdtempSync(path.join(repo,'.local','fg-095-'));
const profile=path.join(lab,'.codex'),cwd=path.join(lab,'project');
fs.mkdirSync(profile);
fs.mkdirSync(cwd);
const env={HOME:lab,USERPROFILE:lab,APPDATA:lab,LOCALAPPDATA:lab,CODEX_HOME:profile,
  TMP:lab,TEMP:lab,TMPDIR:lab,PATH:'/usr/bin:/bin',NO_PROXY:'127.0.0.1,localhost'};
if(process.platform==='win32'){
  for(const key of ['SystemRoot','windir','ProgramFiles','ProgramData','ComSpec','PATHEXT'])
    if(process.env[key])env[key]=process.env[key];
  env.PATH=[path.dirname(cli),path.join(env.SystemRoot,'System32'),env.SystemRoot].join(';');
}
// A background plugin clone can outlive the disposable app-server
// and leave Windows Git pack files in use during teardown.
env.GIT_ALLOW_PROTOCOL='file';
env.GIT_TERMINAL_PROMPT='0';
for(const k of Object.keys(process.env))delete process.env[k];
Object.assign(process.env,env);
process.chdir(cwd);

function schema(){
  const dir=path.join(lab,'schema');
  const run=args=>execFileSync(cli,args,{encoding:'utf8',windowsHide:true,timeout:20000,stdio:['ignore','pipe','ignore']});
  console.log(run(['--version']).trim());
  run(['app-server','generate-json-schema','--out',dir]);
  const read=name=>JSON.parse(fs.readFileSync(path.join(dir,'v2',name+'.json')));
  const {definitions:d}=read('ThreadReadResponse');
  for(const [obj,fields] of [
    [d.Thread,['id','sessionId','parentThreadId','source','model','reasoningEffort']],
    [d.Turn,['rootTurnId','id','status']],
    [read('ThreadTokenUsageUpdatedNotification'),['threadId','turnId','tokenUsage']],
    [read('ThreadTokenUsageUpdatedNotification').definitions.ThreadTokenUsage,['last','total']],
    [read('TurnInterruptParams'),['threadId','turnId']],
    [read('TurnSteerParams'),['threadId','expectedTurnId','input']]
  ])for(const key of fields)assert.ok(obj.properties[key],key);
  assert.ok(d.CollabAgentTool.enum.includes('spawnAgent'));
  for(const k of ['preModelRequest','postModelRequest'])
    assert.ok(read('HooksListResponse').definitions.HookEventName.enum.includes(k));
}

const owner=new AppServer({executable:cli,codexHome:profile});
const other=new AppServer({executable:cli,codexHome:profile});
let events=[],mode,linked,workerCalls=0,held,control,received=0,index=0,broken=false;
const alert='[FUEL GUARD] Disposable worker checkpoint test.';
const item=(ns,name,args)=>({type:'function_call',id:'fc_'+index,call_id:'call_fixture_'+index,
  namespace:ns,name,arguments:JSON.stringify(args),status:'completed'});
function answer(res,input=1000,result){
  if(res.destroyed)return;
  const data=(type,x)=>res.write('event: '+type+'\ndata: '+JSON.stringify({type,...x})+'\n\n');
  const response={id:'resp_fixture_'+res.sequence,object:'response',created_at:1700000000,model:'gpt-5.4',status:'in_progress',output:[]};
  res.writeHead(200,{'Content-Type':'text/event-stream','Cache-Control':'no-cache'});
  data('response.created',{response});
  const message=result??{id:'msg_'+res.sequence,type:'message',role:'assistant',status:'completed',content:[{type:'output_text',text:'fixture done',annotations:[]}]};
  data('response.output_item.added',{output_index:0,item:message});
  data('response.output_item.done',{output_index:0,item:message});
  data('response.completed',{response:{...response,status:'completed',output:[message],
    usage:{input_tokens:input,input_tokens_details:{cached_tokens:40},output_tokens:7,output_tokens_details:{reasoning_tokens:2},total_tokens:input+7}}});
  res.end();
}
async function scripted(req,res){
  assert.ok(req.method==='POST'&&req.url==='/v1/responses'&&!req.headers.authorization&&index<24);
  res.sequence=++index;
  let text='';
  for await(const chunk of req){text+=chunk;assert.ok(text.length<4000000);}
  const body=JSON.parse(text);
  const has=value=>body.input.some(t=>Array.isArray(t.content)&&t.content.some(c=>c.text===value));
  const worker=has('worker fixture '+mode);
  if(has(alert)){assert.ok(worker&&mode==='steer');received++;}
  if(has('control fixture '+mode)){assert.ok(!control);control=res;return;}
  if(worker){
    workerCalls++;
    if(mode!=='observe'&&workerCalls===1){held=res;return;}
    if(mode==='observe'&&workerCalls<=2){
      await until(()=>linked);
      // Read the unused, empty fixture goal. Never create or change a goal.
      assert.ok(body.tools.some(t=>t.name==='goals'&&t.tools.some(x=>x.name==='get_goal')));
      return answer(res,workerCalls===1?39000:63000,item('goals','get_goal',{}));
    }
    return answer(res,30770);
  }
  assert.ok(has('root fixture '+mode));
  if(body.input.some(x=>x.type==='function_call_output'))return answer(res);
  assert.ok(body.tools.some(t=>t.name==='multi_agent_v1'&&t.tools.some(x=>x.name==='spawn_agent')));
  answer(res,1000,item('multi_agent_v1','spawn_agent',{message:'worker fixture '+mode,fork_context:false}));
}
const server=http.createServer((req,res)=>scripted(req,res).catch(()=>{broken=true;res.writeHead(400).end();}));
owner.on('notification',(method,params)=>{
  events.push({method,params});
  if(!linked||!['thread/tokenUsage/updated','turn/completed'].includes(method))return;
  const {key,journal,levels}=linked;
  if(params.threadId!==key.workerThreadId){
    assert.throws(()=>journal.record(key,{method,params}));
    return;
  }
  journal.record(key,{method,params});
  if(method==='thread/tokenUsage/updated'){
    const hint=journal.boundary(key,params);
    if(hint)levels.push([hint.level,hint.overshoot]);
  }
});
async function until(predicate){
  for(let i=0;i<250;i++){
    if(broken)throw Error('Unexpected fixture request');
    if(predicate())return;
    await delay(20);
  }
  throw Error('Fixture boundary timed out');
}
const turn=(threadId,text)=>owner.rpc('turn/start',{threadId,input:[{type:'text',text}]});
const event=(method,id)=>events.find(e=>e.method===method&&e.params.threadId===id)?.params;
async function scenario(name){
  mode=name;events=[];received=workerCalls=0;held=control=null;
  const start={cwd,ephemeral:true,sandbox:'read-only',approvalPolicy:'never',modelProvider:'fg_fixture'};
  const a=await owner.rpc('thread/start',start);
  const b=await owner.rpc('thread/start',start);
  assert.equal(a.modelProvider,'fg_fixture');assert.equal(b.modelProvider,'fg_fixture');
  const root=a.thread,peer=b.thread;
  await turn(peer.id,'control fixture '+mode);
  await until(()=>control);
  const parent=await turn(root.id,'root fixture '+mode);
  const findSpawn=()=>events.find(e=>e.method==='item/completed'&&e.params.threadId===root.id&&
    e.params.item.tool==='spawnAgent')?.params;
  await until(findSpawn);
  const spawn=findSpawn();
  assert.equal(spawn.item.status,'completed');
  assert.equal(spawn.item.receiverThreadIds.length,1);
  const child=spawn.item.receiverThreadIds[0];
  await until(()=>event('turn/started',child));
  const started=event('turn/started',child);
  const worker=(await owner.rpc('thread/read',{threadId:child,includeTurns:false})).thread;
  assert.ok(child!==root.id&&child!==peer.id&&started.turn.id!==parent.turn.id);
  assert.ok(worker.sessionId===root.sessionId&&root.sessionId!==peer.sessionId);
  assert.ok(worker.parentThreadId===root.id&&worker.source.subAgent.thread_spawn.parent_thread_id===root.id);
  assert.ok(started.turn.rootTurnId===parent.turn.id&&spawn.turnId===parent.turn.id);
  assert.ok((await owner.rpc('thread/loaded/list')).data.includes(child));
  assert.equal((await other.rpc('thread/loaded/list')).data.length,0);
  if(mode==='observe'){
    const db=new DatabaseSync(':memory:');
    const journal=workerJournal(db),key=journal.bind({root,worker,spawn,started});
    linked={db,journal,key,levels:[]};
  }else{
    await until(()=>held);
    const steering={threadId:child,expectedTurnId:started.turn.id,input:[{type:'text',text:alert}]};
    const stop={threadId:child,turnId:started.turn.id};
    if(mode==='steer'){
      await assert.rejects(other.rpc('turn/steer',steering),/-32600/);
      await assert.rejects(owner.rpc('turn/steer',{...steering,expectedTurnId:parent.turn.id}),/-32600/);
      const reply=await owner.rpc('turn/steer',steering);
      assert.ok(reply.turnId===started.turn.id);
      answer(held);
    }else{
      await assert.rejects(other.rpc('turn/interrupt',stop),/-32600/);
      await owner.rpc('turn/interrupt',stop);
    }
  }
  await until(()=>event('turn/completed',child)&&event('turn/completed',root.id));
  assert.equal(event('turn/completed',child).turn.status,mode==='interrupt'?'interrupted':'completed');
  assert.equal(event('turn/completed',root.id).turn.status,'completed');
  assert.ok(!event('turn/completed',peer.id)&&!control.destroyed);
  answer(control);
  await until(()=>event('turn/completed',peer.id));
  assert.equal(event('turn/completed',peer.id).turn.status,'completed');
  assert.equal(events.filter(e=>e.method==='turn/started'&&e.params.threadId===child).length,1);
  assert.equal(received,mode==='steer'?1:0);
  if(mode==='observe'){
    const usage=events.filter(e=>e.method==='thread/tokenUsage/updated'&&e.params.threadId===child);
    assert.ok(usage.every(e=>e.params.turnId===started.turn.id));
    assert.deepEqual(usage.map(e=>e.params.tokenUsage.last.inputTokens),[39000,63000,30770]);
    const total=usage.at(-1).params.tokenUsage.total;
    assert.deepEqual([total.inputTokens,total.cachedInputTokens,total.outputTokens],[132770,120,21]);
    const {levels,journal,key,db}=linked;
    assert.deepEqual(levels,[['urgent',3000]]);
    const r=journal.report(key);
    assert.deepEqual([r.inputAppearances,r.peakRequestInput,r.cachedInput,r.outcome],[132770,63000,120,'completed']);
    db.close();linked=null;
  }
  assert.ok(!broken);
  console.log('PASS',mode,'worker requests',workerCalls,'worker turns 1, unrelated active control intact');
}
try{
  schema();
  server.listen(0,'127.0.0.1');
  await once(server,'listening');
  fs.writeFileSync(path.join(profile,'config.toml'),[
    'model_provider = "fg_fixture"','model = "gpt-5.4"','web_search = "disabled"',
    '[analytics]','enabled = false','[features]','plugins = false','remote_plugin = false',
    '[model_providers.fg_fixture]','name = "Fixture"',
    'base_url = "http://127.0.0.1:'+server.address().port+'/v1"',
    'wire_api = "responses"','requires_openai_auth = false','supports_websockets = false',
    'request_max_retries = 0','stream_max_retries = 0','stream_idle_timeout_ms = 5000'
  ].join('\n'));
  await owner.connect();await other.connect();
  for(const name of ['observe','steer','interrupt'])await scenario(name);
}finally{
  for(const c of [owner,other]){
    const end=c.child&&c.child.exitCode===null?once(c.child,'exit'):null;
    c.close();if(end)await Promise.race([end,delay(800,undefined,{ref:false})]);
  }
  server.closeAllConnections();server.close();process.chdir(repo);
  fs.rmSync(lab,{recursive:true,force:true,maxRetries:4});
}
