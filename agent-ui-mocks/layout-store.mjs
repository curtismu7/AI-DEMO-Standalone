import { mkdir, open, readFile, rename, unlink } from 'node:fs/promises';
import path from 'node:path';

const ID = /^[a-zA-Z0-9][a-zA-Z0-9._-]{0,79}$/;
const FORBIDDEN = new Set(['__proto__', 'prototype', 'constructor']);
export const DEFAULT_NODES = Object.freeze({
  user: {x:32,y:47}, portal: {x:279,y:47}, agent: {x:526,y:47}, gateway: {x:811,y:47},
  specialist: {x:1120,y:47}, tool: {x:1120,y:277}, idp: {x:279,y:277},
  registry: {x:811,y:277}, idp2: {x:526,y:277}
});
export class LayoutError extends Error {
  constructor(status, code, message) { super(message); this.status=status; this.code=code; }
}
export function diagramKey(diagram, shape) {
  if(typeof diagram !== 'string' || typeof shape !== 'string' || !ID.test(diagram) || !ID.test(shape)) {
    throw new LayoutError(400, 'invalid_diagram_id', 'Use bounded IDs with letters, digits, dot, underscore, hyphen.');
  }
  return [diagram, shape];
}
export function validateNodeMap(value, required = Object.keys(DEFAULT_NODES)) {
  if(!value || Object.getPrototypeOf(value) !== Object.prototype) fail('invalid_positions', 'nodes must be a plain JSON object.');
  const keys = Object.keys(value);
  for(const key of keys)if(FORBIDDEN.has(key) || !ID.test(key) || !required.includes(key)) fail('unknown_actor','Only current diagram actor IDs can be saved.');
  if(keys.length!==required.length || required.some(id => !keys.includes(id))) fail('invalid_actor_inventory', 'Provide every actor in the current diagram shape.');
  for (const key of keys) {
    const pos=value[key];
    if(!pos || Object.getPrototypeOf(pos)!==Object.prototype || Object.keys(pos).length!==2 || !Object.hasOwn(pos,'x') || !Object.hasOwn(pos,'y') || typeof pos.x!=='number' || typeof pos.y!=='number' || !Number.isFinite(pos.x) || !Number.isFinite(pos.y) || pos.x<0 || pos.y<0 || pos.x>1400-160 || pos.y<0 || pos.y>385-70) fail('invalid_positions','All x/y positions must be finite and fit a 1400×385 canvas with a 160×70 actor.');
  }
  return structuredClone(value);
}
function fail(code, message) { throw new LayoutError(400, code, message); }

export function originalLayout(diagram, shape) {
  const [diagramId, shapeId] = diagramKey(diagram,shape);
  return {diagram:diagramId,shape:shapeId,revision:0,nodes:structuredClone(DEFAULT_NODES),updatedAt:null};
}

// Tiny local mock store: diagram positions only. This single-chain commit prevents snapshots
// from being replaced with JSON tmp-validity races; no credentials, run or viewer identity.
export class LayoutStore {
  constructor(file) { this.file=file; this.records=new Map(); this.queue=Promise.resolve(); }
  async init() {
    let raw;
    try { raw=await readFile(this.file,'utf8'); }
    catch(e) { if(e.code==='ENOENT') return; throw e; }
    let data;
    try { data=JSON.parse(raw); } catch(e) { throw new Error('Layout database is malformed; no store overwritten.'); }
    if(!Array.isArray(data)) throw new Error('Layout database is malformed; no store overwritten.');
    const next=new Map();
    for(const [pair,record] of data) {
      const [diagram,shape]=diagramKey(...pair.split('/'));
      const nodes=validateNodeMap(record.nodes);
      if(!Number.isInteger(record.revision) || record.revision<1 || typeof record.updatedAt!=='string') throw new Error('Layout database is malformed; no store overwritten.');
      next.set(`${diagram}/${shape}`,{diagram,shape,revision:record.revision,nodes,updatedAt:record.updatedAt});
    }
    this.records=next;
  }
  get(diagram,shape) { const [d,s]=diagramKey(diagram,shape); const record=this.records.get(`${d}/${s}`); return record?structuredClone(record):null; }
  transact(diagram,shape,revision,mutate) {
    diagramKey(diagram,shape);
    if(!Number.isInteger(revision) || revision<0) throw new LayoutError(400,'invalid_revision','revision must be a nonnegative integer.');
    const result=this.queue.then(async()=>{
      const key=`${diagram}/${shape}`, current=this.records.get(key);
      if((current?.revision || 0)!==revision) return {stale:true,current:current?structuredClone(current):null};
      const next=new Map(this.records);
      const newRecord=mutate(next,key,current);
      await this.commit(next);
      this.records=next;
      return newRecord;
    });
    this.queue=result.catch(()=>{});
    return result;
  }
  save(diagram,shape,nodes,revision) {
    const clean=validateNodeMap(nodes);
    return this.transact(diagram,shape,revision,(next,key,current)=>{
      const baseline=current?current.nodes:DEFAULT_NODES;
      if(JSON.stringify(clean)===JSON.stringify(baseline))return current?{unchanged:true,record:structuredClone(current)}:{unchanged:true,record:originalLayout(diagram,shape)};
      const r={diagram,shape,revision:revision+1,nodes:clean,updatedAt:new Date().toISOString()};next.set(key,r);return {record:structuredClone(r)};
    });
  }
  remove(diagram,shape,revision) { return this.transact(diagram,shape,revision,(next,key,current)=>{next.delete(key);return current?null:{unchanged:true,record:originalLayout(diagram,shape)};}); }
  async commit(records) {
    await mkdir(path.dirname(this.file),{recursive:true,mode:0o700});
    const tmp=`${this.file}.${process.pid}.tmp`;
    const h=await open(tmp,'w',0o600);
    try { await h.writeFile(JSON.stringify([...records]),'utf8'); await h.sync(); }
    finally { await h.close(); }
    try { await rename(tmp,this.file); }
    catch(e) { await unlink(tmp).catch(()=>{});throw e; }
  }
}
