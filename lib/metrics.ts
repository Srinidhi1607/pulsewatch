export type ApiEvent={id:string;service:string;method:string;path:string;status:number;latency:number;created:number};
export function percentile(values:number[],q=.95){const a=[...values].sort((a,b)=>a-b);return a.length?a[Math.ceil(a.length*q)-1]:0}
export function summarize(events:ApiEvent[],minutes=60,now=Date.now()){
 const selected=events.filter(e=>e.created>=now-minutes*60000&&e.created<=now), total=selected.length;
 const services=[...new Set(selected.map(e=>e.service))].map(name=>{const a=selected.filter(e=>e.service===name);return{name,path:a[0].path,count:a.length,p95:percentile(a.map(e=>e.latency)),errors:a.filter(e=>e.status>=500).length/a.length*100}});
 const buckets=Array.from({length:30},(_,i)=>{const a=selected.filter(e=>Math.min(29,Math.floor((e.created-(now-minutes*60000))/(minutes*60000)*30))===i);return{count:a.length,latency:a.length?Math.round(a.reduce((s,e)=>s+e.latency,0)/a.length):0}});
 return{total,p95:percentile(selected.map(e=>e.latency)),errorRate:total?selected.filter(e=>e.status>=500).length/total*100:0,services,buckets}
}
export function demoEvents():ApiEvent[]{const now=Date.now();return Array.from({length:1800},(_,i)=>{const n=i%5;return{id:`demo-${i}`,service:['auth-api','payments-api','users-api','search-api','notifications-api'][n],path:['/v1/auth/token','/v1/payments','/v1/users','/v1/search','/v1/notifications'][n],method:'POST',status:n===1&&i%13<2?503:200,latency:Math.round(70+n*32+Math.sin(i*.19)*35+(n===3&&i%11<3?850:0)),created:now-(i*1973)%3600000}})}
