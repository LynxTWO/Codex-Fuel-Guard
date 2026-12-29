// Shared by the two opt-in native probes. Run only in a standalone process.
// Never pass the caller's home, plugins, credentials or model provider to Codex.
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {once} from 'node:events';
import {setTimeout as delay} from 'node:timers/promises';
import assert from 'node:assert/strict';

export function isolatedProfile(cli){
  assert.ok(path.isAbsolute(cli)&&fs.statSync(cli).isFile());
  const repo=fileURLToPath(new URL('../',import.meta.url));
  fs.mkdirSync(path.join(repo,'.local'),{recursive:true});
  const lab=fs.mkdtempSync(path.join(repo,'.local','fg-probe-'));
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

  return {lab,profile,cwd,close:(server,...clients)=>stopFixture(repo,lab,server,clients)};
}

export async function startFixture(profile,server){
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
}

async function stopFixture(repo,lab,server,clients){
  for(const c of clients){
    const end=c.child&&c.child.exitCode===null?once(c.child,'exit'):null;
    c.close();if(end)await Promise.race([end,delay(800,undefined,{ref:false})]);
  }
  server.closeAllConnections();server.close();process.chdir(repo);
  fs.rmSync(lab,{recursive:true,force:true,maxRetries:4});
}

export function answer(res,input=1000,result){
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
