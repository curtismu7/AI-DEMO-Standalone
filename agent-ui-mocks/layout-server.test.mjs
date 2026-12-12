import test from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { DEFAULT_NODES } from './layout-store.mjs';

const root=fileURLToPath(new URL('.',import.meta.url));
const nodes=(x=300,y=55)=>({...structuredClone(DEFAULT_NODES),portal:{x,y}});
async function listening(port) { for(let i=0;i<120;i++){try{if((await fetch(`http://127.0.0.1:${port}/api/health`)).ok)return;}catch{}await new Promise(resolve=>setTimeout(resolve,25));}throw new Error('Isolated layout service did not start.'); }
async function start(port,file) { const child=spawn(process.execPath,['layout-server.mjs'],{cwd:root,env:{...process.env,PORT:String(port),DATA_FILE:file},stdio:['ignore','pipe','pipe']});let error='';child.stderr.on('data',d=>{error+=d;});await listening(port);return{child,stop:()=>new Promise(resolve=>{child.once('exit',resolve);child.kill('SIGTERM');}),error:()=>error}; }
function call(base,method,body,headers={}) {
  const path='/api/diagrams/a2a-console/layouts/shared-nine-actors';
  return async()=>{const r=await fetch(base+path,{method,headers:{'content-type':'application/json',origin:'http://127.0.0.1:8766',...headers},body:typeof body==='string'?body:body===undefined?undefined:JSON.stringify(body)}),text=await r.text();return{status:r.status,body:r.status===204?null:JSON.parse(text),allow:r.headers.get('access-control-allow-origin')};};
}

test('isolated layout API protects revisions, validates writes and survives restart',async t=>{
  const dir=await mkdtemp(path.join(tmpdir(),'a2a-layout-api-test-')),file=path.join(dir,'layouts.json'),port=18700+process.pid%1000,base=`http://127.0.0.1:${port}`;
  let service=await start(port,file);t.after(async()=>{if(service.child.exitCode===null)await service.stop();await rm(dir,{recursive:true,force:true});});
  const request=(method,body,headers)=>call(base,method,body,headers)();
  let r=await request('OPTIONS',undefined,{'access-control-request-method':'PUT'});assert.equal(r.status,204);assert.equal(r.allow,'http://127.0.0.1:8766');
  r=await fetch(base+'/api/diagrams/a2a-console/layouts/shared-nine-actors',{method:'OPTIONS',headers:{origin:'https://attacker.invalid','access-control-request-method':'PUT'}});assert.equal(r.status,403);
  r=await request('PUT',{revision:0,nodes:nodes()},{origin:'https://attacker.invalid'});assert.equal(r.status,403);
  r=await request('GET');assert.equal(r.status,404);
  r=await request('PUT',{revision:0,nodes:nodes()});assert.equal(r.status,200);assert.equal(r.body.revision,1);
  r=await request('PUT',{revision:1,nodes:nodes()});assert.equal(r.status,200);assert.equal(r.body.revision,1, 'No-op does not increase a revision');
  r=await request('PUT',{revision:0,nodes:nodes(444,80)});assert.equal(r.status,409);assert.equal(r.body.error,'stale_layout');assert.equal(r.body.revision,1);
  for(const [body,code] of [[null,'invalid_body'],[[],'invalid_body'],[{revision:1},'invalid_body'],[{revision:1,nodes:[]},'invalid_positions'],[{revision:1,nodes:{...nodes(),tool:{x:1241,y:1}}},'invalid_positions'],[{revision:1,nodes:{...nodes(),unknown:{x:1,y:1}}},'unknown_actor']]){r=await request('PUT',body);assert.equal(r.status,400);assert.equal(r.body.error,code);}
  r=await request('PUT','{"nodes":');assert.equal(r.status,400);assert.equal(r.body.error,'invalid_json');
  r=await request('PUT',JSON.stringify({revision:1,nodes:nodes(),padding:'x'.repeat(17000)}));assert.equal(r.status,413);assert.equal(r.body.error,'request_too_large');
  r=await request('PUT',{revision:1,nodes:nodes()},{'content-type':'text/plain'});assert.equal(r.status,415);
  r=await request('POST',{revision:1,nodes:nodes(400,40)});assert.equal(r.status,405);
  await service.stop();service=await start(port,file);
  r=await request('GET');assert.equal(r.status,200);assert.equal(r.body.revision,1);assert.deepEqual(r.body.nodes.portal,{x:300,y:55});
  r=await request('DELETE',{revision:0});assert.equal(r.status,409);
  r=await request('DELETE',{revision:1});assert.equal(r.status,200,JSON.stringify(r.body)+service.error());
  r=await request('DELETE',{revision:0});assert.equal(r.status,200,'A repeated restore stays original without a null serialization failure'+service.error());
  r=await request('GET');assert.equal(r.status,404);
  r=await request('DELETE',{revision:0});assert.equal(r.status,200, 'Restoring an already-original layout is an idempotent no-op');
  r=await request('PUT',{revision:0,nodes:nodes(555,99)});assert.equal(r.body.revision,1);
  await service.stop();service=await start(port,file);r=await request('GET');assert.equal(r.body.revision,1);assert.deepEqual(r.body.nodes.portal,{x:555,y:99});
  assert.equal(service.error(),'');
});
