import http from 'node:http';
import { LayoutError, LayoutStore } from './layout-store.mjs';

const data=process.env.DATA_FILE || `${process.env.HOME}/.local/share/a2a-console-layout-mock/layouts.json`;
const store=new LayoutStore(data); await store.init();
const port=Number(process.env.PORT || 8767);
const host='127.0.0.1';
function originAllowed(req) {
  const origin=req.headers.origin;if(!origin)return true;
  try { const u=new URL(origin);return ['127.0.0.1','localhost','local.ping-devops.com'].includes(u.hostname) && (u.protocol==='https:' || u.port==='8766'); }
  catch { return false; }
}
function response(req,res,status,body) {
  const origin=originAllowed(req)?req.headers.origin:undefined;
  const b=JSON.stringify(body);res.writeHead(status,{'content-type':'application/json; charset=utf-8','cache-control':'no-store',vary:'Origin',...(origin?{'access-control-allow-origin':origin,'access-control-allow-methods':'GET, PUT, DELETE, OPTIONS','access-control-allow-headers':'Content-Type','access-control-max-age':'300'}: {})});res.end(b);
}
async function json(req) {
  const chunks=[];let size=0;
  for await(const chunk of req) { size+=chunk.length;if(size>16384){req.resume();throw new LayoutError(413,'request_too_large','Layout JSON cannot exceed 16 KiB.');}chunks.push(chunk); }
  const text=Buffer.concat(chunks).toString('utf8');
  return text?JSON.parse(text):null;
}
const server=http.createServer(async(req,res)=>{
  try {
    if(!originAllowed(req))return response(req,res,403,{error:'origin_not_allowed',message:'Only the local mock origin can write layouts.'});
    const url=new URL(req.url,'http://127.0.0.1');
    if(req.method==='OPTIONS'){res.writeHead(204,originAllowed(req)&&req.headers.origin?{'access-control-allow-origin':req.headers.origin,'access-control-allow-methods':'GET, PUT, DELETE, OPTIONS','access-control-allow-headers':'Content-Type','access-control-max-age':'300',vary:'Origin'}:{});return res.end();}
    if(req.method==='GET' && url.pathname==='/api/health')return response(req,res,200,{service:'diagram-layout-mock',version:1,role:'local_layout_editor_and_reader'});
    const layoutRoute=url.pathname.match(/^\/api\/diagrams\/([^/]+)\/layouts\/([^/]+)$/);
    if(!layoutRoute)return response(req,res,404,{error:'not_found',message:'Unknown mock endpoint.'});
    const [diagramId,shapeId]=layoutRoute.slice(1);
    if(req.method==='GET') {
      const r=store.get(diagramId,shapeId);if(!r)return response(req,res,404,{error:'layout_not_found',diagram:diagramId,shape:shapeId,revision:0});
      return response(req,res,200,r);
    }
    if(req.method==='PUT'||req.method==='DELETE') {
      if(req.headers['content-type']?.split(';')[0].trim().toLowerCase()!=='application/json')return response(req,res,415,{error:'json_required',message:'Layout writes use application/json.'});
      const body=await json(req);
      if(!body || typeof body!=='object' || Array.isArray(body) || Object.getPrototypeOf(body)!==Object.prototype)return response(req,res,400,{error:'invalid_body',message:'Send a plain JSON object.'});
      if(req.method==='PUT') {
        if(Object.keys(body).length!==2 || !Object.hasOwn(body,'nodes') || !Object.hasOwn(body,'revision'))return response(req,res,400,{error:'invalid_body',message:'Use exactly nodes and revision.'});
        const out=await store.save(diagramId,shapeId,body.nodes,body.revision);
        if(out.stale)return response(req,res,409,{error:'stale_layout',revision:out.current?.revision||0,nodes:out.current?.nodes});
        return response(req,res,200,out.record||out);
      }
      if(Object.keys(body).length!==1 || !Object.hasOwn(body,'revision'))return response(req,res,400,{error:'invalid_body',message:'Use exactly revision.'});
      const out=await store.remove(diagramId,shapeId,body.revision);
      if(out?.stale)return response(req,res,409,{error:'stale_layout',revision:out.current?.revision||0,nodes:out.current?.nodes});
      return response(req,res,200,{ok:true,diagram:diagramId,shape:shapeId,revision:0});
    }
    return response(req,res,405,{error:'method_not_allowed',message:'Use GET, PUT, or DELETE for layouts.'});
  } catch(e) {
    if(e instanceof LayoutError)return response(req,res,e.status,{error:e.code,message:e.message});
    if(e instanceof SyntaxError)return response(req,res,400,{error:'invalid_json',message:'Request body must be valid JSON.'});
    console.error('Mock layout service failed:',e.message);return response(req,res,503,{error:'layout_service_unavailable',message:'The local layout service could not commit. No save was reported.'});
  }
});
server.listen(port,host,()=>console.log(`A2A local layout mock on http://${host}:${port}; shared diagrams are loopback-only.`));
for(const sig of ['SIGINT','SIGTERM'])process.on(sig,()=>server.close(()=>process.exit(0)));
