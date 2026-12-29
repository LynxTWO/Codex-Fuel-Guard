import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';
import {root,targetName} from './build-plugin.mjs';
import {buildKit,pickerName} from './beta-kit.mjs';
import {packageInput} from './package-input.mjs';

if(!process.argv.includes('--advisories'))throw Error('Only package the advisory build');
const repo=fileURLToPath(new URL('../',import.meta.url));
const {version}=JSON.parse(fs.readFileSync(path.join(repo,'package.json')));
const compare=process.argv.includes('--compare');
const windows=targetName==='windows-x64';
const options={unix:!windows};
const name='fuel-guard-'+version+'-windows.zip';
const hashes=packageInput(repo,root,options);
function build(name,source,expected){
const work=fs.mkdtempSync(path.join(repo,'.local','archive-'));
const archive=path.join(work,name),check=path.join(work,'extracted');
const script=String.raw`
$ErrorActionPreference='Stop'
Add-Type -AssemblyName System.IO.Compression.FileSystem
$zip=[IO.Compression.ZipFile]::Open($env:FG_ARCHIVE,'Create')
try{
  foreach($name in (ConvertFrom-Json $env:FG_MEMBERS)){
    $file=Join-Path $env:FG_SOURCE $name
    $entry=$zip.CreateEntry($name)
    $entry.LastWriteTime=[DateTimeOffset]::Parse('2000-01-01T00:00:00+00:00')
    $stream=$entry.Open()
    try{
      $bytes=[IO.File]::ReadAllBytes($file)
      $stream.Write($bytes,0,$bytes.Length)
    }finally{$stream.Dispose()}
  }
}finally{$zip.Dispose()}
[IO.Compression.ZipFile]::ExtractToDirectory($env:FG_ARCHIVE,$env:FG_CHECK)
`;
execFileSync('powershell.exe',['-NoProfile','-NonInteractive','-Command',script],{
  windowsHide:true,env:{...process.env,FG_SOURCE:source,FG_MEMBERS:JSON.stringify([...expected.keys()]),
    FG_ARCHIVE:archive,FG_CHECK:check}});
const actual=new Map();
for(const member of fs.readdirSync(check,{recursive:true})){
  const file=path.join(check,member);
  if(fs.statSync(file).isFile())actual.set(member.replaceAll('\\','/'),createHash('sha256').update(fs.readFileSync(file)).digest('hex'));
}
assert.deepEqual(actual,expected);
const target=path.join(repo,'dist',name);
fs.mkdirSync(path.dirname(target),{recursive:true});
const sum=createHash('sha256').update(fs.readFileSync(archive)).digest('hex');
const signature=sum+'  '+name+'\n';
if(compare){
  assert.ok(fs.lstatSync(target).isFile()&&fs.lstatSync(target+'.sha256').isFile(),'Missing regular candidate');
  assert.ok(fs.readFileSync(archive).equals(fs.readFileSync(target)),'Independent rebuild differs');
  assert.equal(fs.readFileSync(target+'.sha256','utf8'),signature,'Candidate checksum changed');
}else{
  fs.copyFileSync(archive,target);
  fs.writeFileSync(target+'.sha256',signature);
}
// Only clean the fresh per-build staging tree after verification succeeds.
if(path.dirname(work)===path.join(repo,'.local')&&path.basename(work).startsWith('archive-'))
  fs.rmSync(work,{recursive:true,force:true,maxRetries:3});
console.log({target,files:expected.size,sha256:sum});
return target;
}

if(windows)build(name,root,hashes);
// The desktop picker receives one plugin, without the marketplace wrapper.
const prefix='plugins/fuel-guard-preview/';
const members=new Map([...hashes].filter(([f])=>f.startsWith(prefix)).map(([f,h])=>[f.slice(prefix.length),h]));
assert.ok(members.has('.codex-plugin/plugin.json')&&members.has('hooks/hooks.json'));
const picker=build(pickerName(version,targetName),path.join(root,prefix),members);
if(!compare)console.log('Private tester kit',buildKit(repo,targetName,version,picker));
if(path.dirname(root)===path.join(repo,'.local')&&path.basename(root).startsWith('fuel-'+version+'-advisories-'))
  fs.rmSync(root,{recursive:true,force:true,maxRetries:3});
