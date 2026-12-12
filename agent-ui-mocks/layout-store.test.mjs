import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { DEFAULT_NODES, LayoutStore, LayoutError, originalLayout, validateNodeMap, diagramKey } from './layout-store.mjs';

const D='shared-nine-actors';
async function fixture() { const dir=await mkdtemp(path.join(tmpdir(),'a2a-layout-test-')),file=path.join(dir,'layouts.json'),store=new LayoutStore(file);await store.init();return{dir,file,store}; }
function moved(x=300,y=55){ return {...structuredClone(DEFAULT_NODES),portal:{x,y}}; }
function rejects(code,fn){return assert.rejects(fn,e=>e instanceof LayoutError&&e.status===400&&e.code===code);}

test('health followed by valid layout IDs keeps a stable diagram and shape',()=>{
  assert.deepEqual(diagramKey('a2a-console',D),['a2a-console',D]);
  assert.equal(originalLayout('a2a-console',D).revision,0);
});

test('successful save, reset baseline, stale write and reload',async()=>{
  const{dir,file,store}=await fixture();
  try {
    assert.equal(store.get('a2a-console',D),null);
    const saved=await store.save('a2a-console',D,moved(),0);
    assert.equal(saved.record.revision,1);assert.deepEqual(saved.record.nodes.portal,{x:300,y:55});
    const stale=await store.save('a2a-console',D,moved(321,70),0);
    assert.equal(stale.stale,true);assert.equal(stale.current.revision,1);
    assert.deepEqual(store.get('a2a-console',D).nodes.portal,{x:300,y:55});
    const overwritten=await store.save('a2a-console',D,moved(321,70),1);
    assert.equal(overwritten.record.revision,2);
    await store.remove('a2a-console',D,2);assert.equal(store.get('a2a-console',D),null);
    const reopened=new LayoutStore(file);await reopened.init();assert.equal(reopened.get('a2a-console',D),null);
    await store.save('a2a-console',D,moved(),0);const reopenedSaved=new LayoutStore(file);await reopenedSaved.init();assert.deepEqual(reopenedSaved.get('a2a-console',D).nodes,moved());
  }finally{await rm(dir,{recursive:true,force:true});}
});

test('unchanged original or saved coordinates do not add a revision',async()=>{
  const{dir,store}=await fixture();
  try {
    const first=await store.save('a2a-console',D,structuredClone(DEFAULT_NODES),0);
    assert.equal(first.unchanged,true);assert.equal(first.record.revision,0);assert.equal(store.get('a2a-console',D),null);
    const one=await store.save('a2a-console',D,moved(),0);const again=await store.save('a2a-console',D,moved(),1);
    assert.equal(again.unchanged,true);assert.equal(again.record.revision,1);assert.equal(store.get('a2a-console',D).revision,one.record.revision);
  }finally{await rm(dir,{recursive:true,force:true});}
});

test('every shape keeps coordinates independent',async()=>{
  const{dir,store}=await fixture();
  try {
    await store.save('diagram-one','shared-nine-actors',moved(400,100),0);await store.save('diagram-two','reduced',moved(500,120),0);
    assert.deepEqual(store.get('diagram-one','shared-nine-actors').nodes.portal,{x:400,y:100});assert.deepEqual(store.get('diagram-two','reduced').nodes.portal,{x:500,y:120});
  }finally{await rm(dir,{recursive:true,force:true});}
});

test('invalid diagram IDs, bounds and exact inventory are rejected',async()=>{
  assert.throws(()=>diagramKey('../etc','x'),e=>e.code==='invalid_diagram_id');assert.throws(()=>diagramKey('a/','x'),e=>e.code==='invalid_diagram_id');assert.throws(()=>diagramKey('x',' '),e=>e.code==='invalid_diagram_id');
  assert.throws(()=>diagramKey('x','a'.repeat(81)),e=>e.code==='invalid_diagram_id');
  for(const v of [null,[],{},'x',new Map()])assert.throws(()=>validateNodeMap(v),e=>e.code==='invalid_positions'||e.code==='invalid_actor_inventory');
  for(const coord of [{x:NaN,y:1},{x:Infinity,y:1},{x:1241,y:1},{x:1,y:316},{x:1,y:-1},{x:1,y:1,z:2},{x:'1',y:1}])assert.throws(()=>validateNodeMap({...moved(),portal:coord}),e=>e.code==='invalid_positions');
  const missing=structuredClone(DEFAULT_NODES);delete missing.portal;assert.throws(()=>validateNodeMap(missing),e=>e.code==='invalid_actor_inventory');
  for(const key of ['__proto__','prototype','constructor','unknown'])assert.throws(()=>validateNodeMap({...DEFAULT_NODES,[key]:{x:1,y:1}}),e=>e.code==='unknown_actor'||e.code==='invalid_actor_inventory');
  await rejects('invalid_revision',async()=>{const{dir,store}=await fixture();try{await store.save('a',D,moved(),-1);}finally{await rm(dir,{recursive:true,force:true});}});
});

test('concurrent stale writes cannot lose a committed coordinate',async()=>{
  const{dir,store}=await fixture();
  try{
    const one=store.save('a2a-console',D,moved(),0),two=store.save('a2a-console',D,moved(500,80),0);
    const results=await Promise.all([one,two]);assert.equal(results.filter(r=>r.stale).length,1);assert.equal(store.get('a2a-console',D).revision,1);
    const later=await Promise.all(Array.from({length:12},(_,i)=>store.save('a2a-console',D,moved(300+i,55),1)));
    assert.equal(later.filter(r=>r.stale).length,10);assert.equal(later.filter(r=>r.record?.revision===2).length,1);assert.equal(later.filter(r=>r.unchanged).length,1);assert.equal(store.get('a2a-console',D).revision,2);assert.deepEqual(store.get('a2a-console',D).nodes,moved(301,55));
    const staleDifferent=await store.save('a2a-console',D,moved(444,60),1);assert.equal(staleDifferent.stale,true);assert.deepEqual(store.get('a2a-console',D).nodes,moved(301,55));
  }finally{await rm(dir,{recursive:true,force:true});}
});

test('deleting a missing layout is a persisted no-op that returns revision zero',async()=>{
  const{dir,store}=await fixture();
  try{const out=await store.remove('a2a-console',D,0);assert.deepEqual(out,{unchanged:true,record:originalLayout('a2a-console',D)});assert.equal(store.get('a2a-console',D),null);}finally{await rm(dir,{recursive:true,force:true});}
});

test('failed malformed file starts no mutated store',async()=>{
  const{dir,file}=await fixture();await writeFile(file,'{"not":"valid for schema"}');
  const store=new LayoutStore(file);await assert.rejects(store.init());assert.equal(store.get('a2a-console',D),null);await rm(dir,{recursive:true,force:true});
});
