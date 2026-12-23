// 本機測試：家長邀請碼串接（假 D1，不連外網）
import { DatabaseSync } from 'node:sqlite';
import worker from './worker.js';
const db = new DatabaseSync(':memory:');
function stmt(sql){return{_args:[],bind(...a){this._args=a;return this;},
 async first(){return db.prepare(sql).get(...this._args)||null;},
 async all(){return{results:db.prepare(sql).all(...this._args)};},
 async run(){db.prepare(sql).run(...this._args);return{success:true};}};}
const env={DB:{prepare:stmt,async batch(l){for(const s of l)await s.run();}}};
const H={'Content-Type':'application/json',Origin:'https://monster-academy.onrender.com','CF-Connecting-IP':'1.2.3.4'};
async function call(m,p,t,b){const r=await worker.fetch(new Request('https://x'+p,{method:m,headers:{...H,...(t?{Authorization:'Bearer '+t}:{})},body:b?JSON.stringify(b):undefined}),env);return{status:r.status,data:await r.json()};}
let pass=0,fail=0;const ok=(c,n)=>{c?(pass++,console.log('✓',n)):(fail++,console.log('✗',n));};
const mk=n=>'MA1.'+Buffer.from(JSON.stringify({profile:{grade:3,name:n,petId:'p1'}})).toString('base64');
const c=await call('POST','/api/parent-link/create',null,{code:mk('A')});
ok(c.status===201&&/^\d{6}$/.test(c.data.inviteCode)&&c.data.childToken,'孩子裝置產生 6 碼邀請碼＋childToken');
const bad=await call('POST','/api/parent-link/redeem',null,{inviteCode:'000000'===c.data.inviteCode?'111111':'000000'});
ok(bad.status===404,'錯邀請碼被擋');
const r=await call('POST','/api/parent-link/redeem',null,{inviteCode:c.data.inviteCode});
ok(r.status===200&&r.data.parentToken&&r.data.code===mk('A'),'家長兌換拿到進度＋parentToken');
const r2=await call('POST','/api/parent-link/redeem',null,{inviteCode:c.data.inviteCode});
ok(r2.status===200&&r2.data.parentToken!==r.data.parentToken,'第二支家長手機也能兌換（不踢掉第一支）');
await new Promise(x=>setTimeout(x,5));
const put=await call('PUT','/api/parent-link/progress',c.data.childToken,{code:mk('B')});
ok(put.status===200,'孩子裝置自動上傳新進度');
const g=await call('GET','/api/parent-link/progress',r.data.parentToken);
ok(g.status===200&&g.data.code===mk('B'),'家長抓到最新進度');
const g2=await call('GET','/api/parent-link/progress',r2.data.parentToken);
ok(g2.status===200&&g2.data.code===mk('B'),'第二支家長也抓得到');
const noauth=await call('GET','/api/parent-link/progress','wrong-token');
ok(noauth.status===401,'假 token 被擋');
const rf=await call('POST','/api/parent-link/refresh',c.data.childToken,{code:mk('C')});
ok(rf.status===200&&/^\d{6}$/.test(rf.data.inviteCode),'重新產生邀請碼');
console.log(`通過 ${pass}，失敗 ${fail}`);process.exit(fail?1:0);
