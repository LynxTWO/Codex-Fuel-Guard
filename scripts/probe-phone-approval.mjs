// Optional native transport check. Only a disposable client and a loopback
// model fixture participate. This cannot establish phone delivery or consent.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import http from 'node:http';
import {execFileSync} from 'node:child_process';
import {setTimeout as delay} from 'node:timers/promises';
import {AppServer} from '../src/protocol.mjs';
import {isolatedProfile,startFixture,answer} from './probe-fixture.mjs';

const cli=process.argv[2];
const {lab,profile,cwd,close}=isolatedProfile(cli);
const question={id:'sample_color',header:'Color',question:'Which sample color?',
  options:[{label:'Blue',description:'First sample'},{label:'Green',description:'Second sample'}]};
const reply={answers:{sample_color:{answers:['Green']}}};
const input=text=>[{type:'text',text}];
const marker='Disposable color fixture';
const steering='Separate color fixture note';
let active;
function schema(){
  const dir=path.join(lab,'schema');
  const run=args=>execFileSync(cli,args,{encoding:'utf8',windowsHide:true,timeout:20000,stdio:['ignore','pipe','ignore']});
  console.log(run(['--version']).trim());
  run(['app-server','generate-json-schema','--experimental','--out',dir]);
  const read=file=>JSON.parse(fs.readFileSync(path.join(dir,file+'.json')));
  const response=read('ToolRequestUserInputResponse');
  assert.deepEqual(Object.keys(response.properties),['answers']);
  assert.deepEqual(Object.keys(response.definitions.ToolRequestUserInputAnswer.properties),['answers']);
  assert.equal(response.definitions.ToolRequestUserInputAnswer.properties.answers.items.type,'string');
  for(const file of ['ToolRequestUserInputParams','ToolRequestUserInputResponse',
    'McpServerElicitationRequestResponse','CommandExecutionRequestApprovalResponse','AttestationGenerateResponse']){
    console.log(file,Object.keys(read(file).properties).sort().join(','));
  }
}

// Hold the question for inspection. All actual approval requests go to
// AppServer's default rejection handler, exactly as in production.
class FixtureClient extends AppServer{
  receive(line){
    let msg;
    try{msg=JSON.parse(line);}catch{return super.receive(line);}
    if(msg.id!=null&&msg.method==='item/tool/requestUserInput'&&active&&!active.request){
      active.request=msg;
      return;
    }
    if(msg.id!=null&&msg.method&&active)active.unexpected=true;
    super.receive(line);
  }
}
const client=new FixtureClient({executable:cli,codexHome:profile});
client.on('notification',(method,p)=>{
  if(!active||p?.threadId!==active.threadId)return;
  if(method==='turn/started')active.starts++;
  if(method==='turn/completed')active.outcome=p.turn.status;
  if(method==='serverRequest/resolved'&&active.request&&p.requestId===active.request.id)active.resolved++;
});

async function scripted(req,res){
  const s=active;
  assert.ok(s&&req.method==='POST'&&req.url==='/v1/responses'&&!req.headers.authorization);
  res.sequence=++s.calls;
  assert.ok(s.calls<=2);
  let data='';
  for await(const chunk of req){data+=chunk;assert.ok(data.length<4000000);}
  const body=JSON.parse(data);
  const has=text=>body.input.some(x=>x.role==='user'&&x.content?.some(c=>c.text===text));
  if(s.calls===1){
    assert.ok(has(marker));
    const name='request_user_input';
    const tool=body.tools.find(t=>t.name===name||t.tools?.some(x=>x.name===name));
    s.offered=!!tool;
    if(!tool&&s.mode==='default'&&s.case==='answer')return answer(res);
    if(s.case==='steer'){s.held=res;return;}
    assert.ok(tool);
    return answer(res,1000,{type:'function_call',id:'fc_fixture',call_id:'call_fixture',
      ...(tool.name===name?{}:{namespace:tool.name}),name,
      arguments:JSON.stringify({questions:[question]}),status:'completed'});
  }
  if(s.case==='steer')s.steered=has(steering);
  else{
    const output=body.input.find(x=>x.type==='function_call_output'&&x.call_id==='call_fixture')?.output;
    if(s.request){
      const parsed=typeof output==='string'?JSON.parse(output):output;
      s.answerReturned=JSON.stringify(parsed)===JSON.stringify(reply);
    }
    s.unavailable=/unavailable in default mode|only available in plan mode|disabled in default mode/i.test(JSON.stringify(output??''));
  }
  answer(res);
}
const server=http.createServer((req,res)=>scripted(req,res).catch(()=>{
  if(active)active.unexpected=true;
  res.writeHead(400).end();
}));
async function until(condition){
  for(let i=0;i<300;i++){
    assert.ok(!active.unexpected,'Unexpected request. No decision sent.');
    if(condition())return;
    await delay(20);
  }
  throw Error('Timed out waiting for '+active.case);
}

async function scenario(name,mode='plan'){
  const start=await client.rpc('thread/start',{cwd,ephemeral:true,sandbox:'read-only',
    approvalPolicy:'never',modelProvider:'fg_fixture'});
  assert.equal(start.modelProvider,'fg_fixture');
  const threadId=start.thread.id;
  const s=active={case:name,mode,threadId,calls:0,starts:0,resolved:0};
  const {turn}=await client.rpc('turn/start',{threadId,input:input(marker),
    collaborationMode:{mode,settings:{model:'gpt-5.4'}}});
  if(name==='steer'){
    await until(()=>s.held);
    const result=await client.rpc('turn/steer',{threadId,expectedTurnId:turn.id,input:input(steering)});
    assert.ok(result.turnId===turn.id);
    answer(s.held);
  }else{
    await until(()=>s.request||s.outcome);
    if((!s.offered||s.unavailable)&&mode==='default'&&name==='answer'){
      assert.ok(!s.request&&s.starts===1&&s.calls===(s.offered?2:1)&&s.outcome==='completed');
      console.log('Default mode question unavailable',{offered:s.offered,explicitError:!!s.unavailable});
      active=undefined;
      return false;
    }
    assert.ok(s.request,'No native question received');
    const {id,params:p}=s.request;
    assert.ok(p.threadId===threadId&&p.turnId===turn.id&&p.questions.length===1);
    const q=p.questions[0];
    assert.ok(q.id===question.id&&q.question===question.question&&!q.isSecret&&
      q.options.map(o=>o.label).join(',')==='Blue,Green');
    if(name==='answer')client.send({id,result:reply});
    else await client.rpc('turn/interrupt',{threadId,turnId:turn.id});
  }
  await until(()=>s.outcome);
  assert.equal(s.starts,1);
  assert.equal(s.outcome,name==='cancel'?'interrupted':'completed');
  assert.equal(s.calls,['answer','steer'].includes(name)?2:1);
  if(name==='answer')assert.equal(s.answerReturned,true);
  if(name==='steer')assert.equal(s.steered,true);
  if(s.request)await until(()=>s.resolved);
  assert.equal(s.resolved,['answer','cancel'].includes(name)?1:0);
  console.log('PASS',mode,name,{offered:s.offered,answered:!!s.answerReturned,
    resolved:s.resolved,steered:!!s.steered,turns:s.starts});
  active=undefined;
  return true;
}

try{
  schema();
  await startFixture(profile,server);
  await client.connect();
  if(await scenario('answer','default'))await scenario('cancel','default');
  for(const name of ['answer','cancel','steer'])await scenario(name);
}finally{
  await close(server,client);
}
