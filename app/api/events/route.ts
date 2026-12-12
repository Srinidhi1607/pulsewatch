import {database,mutationAllowed} from '../../../lib/store';
import {summarize,type ApiEvent} from '../../../lib/metrics';
import {z} from 'zod';
const event=z.object({id:z.string().min(1).max(100),service:z.string().regex(/^[a-zA-Z0-9_-]{1,64}$/),method:z.enum(['GET','POST','PUT','PATCH','DELETE','HEAD','OPTIONS']),path:z.string().startsWith('/').max(200),status:z.number().int().min(100).max(599),latency:z.number().int().min(0).max(300000)}).strict();
export async function GET(){try{const db=database();const e=await db.prepare('SELECT * FROM events WHERE created >= ? ORDER BY created DESC LIMIT 10001').bind(Date.now()-86400000).all();const i=await db.prepare('SELECT * FROM incidents ORDER BY created DESC LIMIT 100').all();return Response.json({events:e.results,incidents:i.results},{headers:{'Cache-Control':'no-store'}})}catch(e){console.error(e);return Response.json({error:'Event storage is temporarily unavailable.'},{status:503})}}
export async function POST(r:Request){
 if(!mutationAllowed(r))return Response.json({error:'Origin not allowed'},{status:403});
 try{const raw=await r.text();if(raw.length>65536)return Response.json({error:'Payload exceeds 64 KB'},{status:413});let input;try{input=z.array(event).min(1).max(100).parse(JSON.parse(raw))}catch{return Response.json({error:'Use 1–100 events with id, service, method, path, HTTP status (100–599), and integer latency (0–300000 ms).'},{status:400})}
 const db=database(),now=Date.now();await db.prepare('DELETE FROM events WHERE created < ?').bind(now-86400000).run();const count=await db.prepare('SELECT COUNT(*) AS n FROM events').first<{n:number}>();if((count?.n??0)+input.length>10000)return Response.json({error:'Workspace daily capacity reached (10,000 events). Retry after older events expire.'},{status:429});
 const results=await db.batch(input.map(e=>db.prepare('INSERT OR IGNORE INTO events (id,service,method,path,status,latency,created) VALUES (?,?,?,?,?,?,?)').bind(e.id,e.service,e.method,e.path,e.status,e.latency,now)));
 const recent=await db.prepare('SELECT * FROM events WHERE created >= ?').bind(now-300000).all<ApiEvent>();const metrics=summarize(recent.results,5,now);
 for(const s of metrics.services){if(s.count<10)continue;for(const kind of ['error','latency']){if(kind==='error'?s.errors<=5:s.p95<=800)continue;const detail=kind==='error'?`Error rate ${s.errors.toFixed(2)}% exceeded 5% over ${s.count} requests.`:`P95 latency ${s.p95} ms exceeded 800 ms over ${s.count} requests.`;await db.prepare('INSERT OR IGNORE INTO incidents (id,service,kind,status,detail,created) VALUES (?,?,?,?,?,?)').bind(crypto.randomUUID(),s.name,kind,'open',detail,now).run()}}
 return Response.json({accepted:results.reduce((n,r)=>n+(r.meta.changes??0),0)},{status:201});
 }catch(e){console.error(e);return Response.json({error:'Unable to store or analyze events. Retry with the same event IDs to avoid duplicates.'},{status:503})}
}
