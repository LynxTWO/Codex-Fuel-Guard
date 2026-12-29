// Opt in with an absolute Codex CLI path. A disposable app-server talks only
// to a local scripted Responses fixture. No account, hosted model, live plugin,
// plugin trust, or permission decisions are involved.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import http from 'node:http';
import {execFileSync} from 'node:child_process';
import {setTimeout as delay} from 'node:timers/promises';
import {AppServer} from '../src/protocol.mjs';
import {observe,doctor} from '../src/plugin.mjs';
import {isolatedProfile,startFixture,answer} from './probe-fixture.mjs';

const cli=process.argv[2];
const {lab,profile,cwd,close}=isolatedProfile(cli);
const client=new AppServer({executable:cli,codexHome:profile});
const tool='request_user_input_async',call='call_disposable_fixture';
const input=text=>[{type:'text',text}];
const marker='Disposable native choice transport test';
const model={slug:'gpt-5.4',display_name:'Fixture',description:'Local only',
  default_reasoning_level:'medium',supported_reasoning_levels:[{effort:'medium',description:'Fixture'}],
  shell_type:'shell_command',visibility:'list',supported_in_api:true,priority:1,
  base_instructions:'Local fixture only',experimental_supported_tools:[tool],
  truncation_policy:{mode:'tokens',limit:10000},support_verbosity:false,
  supports_reasoning_summaries:false,supports_parallel_tool_calls:false};
let calls=0,starts=0,held,error,completion,threadId,questions,steering,received=false,output;
const choices=[],messages=[];
const active={id:'fuel-guard-preview@fixture',version:'0.9.8',data:path.join(lab,'store')};
const now=Date.now();
const reading={accountId:'fixture',rateLimits:{limitId:'codex',planType:'pro',
  primary:{windowDurationMins:10080,usedPercent:20,resetsAt:Math.floor(now/1000)+604800}}};
const feed=event=>observe({session_id:threadId,permission_mode:'default',...event},
  {dir:active.data,active,now:()=>now,read:async()=>reading,deliver:async()=>{}});
const status=()=>doctor(active.data,now,threadId);
client.on('notification',(method,p)=>{
  if(p?.threadId!==threadId)return;
  if(method==='turn/started')starts++;
  if(method==='turn/completed')completion=p.turn.status;
  if(method==='item/completed'&&p.item?.delivery==='async')choices.push(p);
  if(method==='item/completed'&&p.item?.type==='userMessage')messages.push(p);
});
async function scripted(req,res){
  assert.ok(req.method==='POST'&&req.url==='/v1/responses'&&!req.headers.authorization);
  res.sequence=++calls;
  assert.ok(calls<=3);
  let data='';
  for await(const chunk of req){data+=chunk;assert.ok(data.length<4000000);}
  const body=JSON.parse(data);
  const has=text=>body.input.some(x=>x.role==='user'&&x.content?.some(c=>c.text===text));
  if(calls===1){
    assert.ok(has(marker));
    const offered=body.tools.find(t=>t.name===tool||t.tools?.some(x=>x.name===tool));
    assert.ok(offered,'Async question unavailable in the disposable model catalog');
    return answer(res,1000,{type:'function_call',id:'fc_fixture',call_id:call,
      ...(offered.name===tool?{}:{namespace:offered.name}),name:tool,
      arguments:JSON.stringify(questions),status:'completed'});
  }
  if(calls===2){
    output=body.input.find(x=>x.type==='function_call_output'&&x.call_id===call)?.output;
    assert.deepEqual(typeof output==='string'?JSON.parse(output):output,{accepted:true});
    held=res;
    return;
  }
  received=has(steering);
  answer(res);
}
const server=http.createServer((req,res)=>scripted(req,res).catch(e=>{
  error=e;
  res.writeHead(400).end();
}));
async function until(predicate){
  for(let i=0;i<300;i++){
    if(error)throw error;
    if(predicate())return;
    await delay(20);
  }
  throw Error('Timed out waiting for the local fixture');
}
try{
  console.log(execFileSync(cli,['--version'],{encoding:'utf8',windowsHide:true,stdio:['ignore','pipe','ignore']}).trim());
  await startFixture(profile,server);
  const catalog=path.join(lab,'fixture.json'),config=path.join(profile,'config.toml');
  fs.writeFileSync(catalog,JSON.stringify({models:[model]}));
  fs.writeFileSync(config,'model_catalog_json = '+JSON.stringify(catalog)+'\n'+fs.readFileSync(config,'utf8'));
  await client.connect();
  const start=await client.rpc('thread/start',{cwd,ephemeral:true,sandbox:'read-only',
    approvalPolicy:'never',modelProvider:'fg_fixture'});
  assert.equal(start.modelProvider,'fg_fixture');
  threadId=start.thread.id;
  await feed({hook_event_name:'SessionStart'});
  await feed({hook_event_name:'UserPromptSubmit',prompt:marker});
  const original=status();
  questions=doctor(active.data,now,threadId,{proposal:{active,kind:'popup',body:'test'}}).preview;
  assert.equal(questions.questions.length,1);
  const q=questions.questions[0];
  steering='<send_user_message_question_reply>\n'+JSON.stringify([{
    questionItemId:JSON.stringify([tool,call,0]),question:q.title,answer:q.options[1]
  }])+'\n</send_user_message_question_reply>';
  const {turn}=await client.rpc('turn/start',{threadId,input:input(marker),
    collaborationMode:{mode:'default',settings:{model:model.slug}}});
  await until(()=>held||completion);
  assert.ok(held);
  const result=await client.rpc('turn/steer',{threadId,expectedTurnId:turn.id,input:input(steering)});
  assert.equal(result.turnId,turn.id);
  answer(held);
  await until(()=>completion);
  assert.equal(starts,1);
  assert.equal(calls,3);
  assert.ok(received);
  assert.equal(completion,'completed');
  assert.equal(choices.length,1);
  const item=choices[0].item;
  assert.equal(choices[0].turnId,turn.id);
  assert.equal(item.type,'agentMessage');
  assert.equal(item.id,call);
  assert.deepEqual(item.questions,questions.questions);
  assert.equal(messages.length,2);
  const last=messages.at(-1);
  assert.equal(last.turnId,turn.id);
  const prompt=last.item.content[0].text;
  assert.ok(prompt===steering);
  console.log('PASS native Default-mode async question, exact options and call ID, synthetic reply, one local turn.');

  // Separate simulation. This does not assert the host emitted these hook payloads.
  await feed({hook_event_name:'PostToolUse',tool_use_id:item.id,turn_id:turn.id,
    tool_name:tool,tool_input:{questions:item.questions},tool_response:output});
  assert.equal(status().observation.nativeChoice?.state,'pending');
  const event={hook_event_name:'UserPromptSubmit',prompt,turn_id:turn.id};
  await feed(event);
  const after=status();
  assert.equal(after.observation.nativeChoice?.state,'verified');
  assert.deepEqual(after.daily,original.daily);
  assert.deepEqual(after.settings,original.settings);
  const replay=await feed(event);
  assert.ok(!replay.advice.some(line=>line.includes('check received')));
  console.log('PASS simulated hook adapter, no policy changes or duplicate receipt. Native hook fields unverified.');
}finally{
  await close(server,client);
}
