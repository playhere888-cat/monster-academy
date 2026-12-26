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
async function call(m,p,t,b,ip){const r=await worker.fetch(new Request('https://x'+p,{method:m,headers:{...H,...(ip?{'CF-Connecting-IP':ip}:{}),...(t?{Authorization:'Bearer '+t}:{})},body:b?JSON.stringify(b):undefined}),env);return{status:r.status,data:await r.json()};}
let pass=0,fail=0;const ok=(c,n)=>{c?(pass++,console.log('✓',n)):(fail++,console.log('✗',n));};
const mk=n=>'MA1.'+Buffer.from(JSON.stringify({profile:{grade:3,name:n,petId:'p1'}})).toString('base64');
const c=await call('POST','/api/parent-link/create',null,{code:mk('A')});
ok(c.status===201&&/^\d{8}$/.test(c.data.inviteCode)&&c.data.childToken,'孩子裝置產生 8 碼邀請碼＋childToken');
const bad=await call('POST','/api/parent-link/redeem',null,{inviteCode:'00000000'===c.data.inviteCode?'11111111':'00000000'});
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
ok(rf.status===200&&/^\d{8}$/.test(rf.data.inviteCode),'重新產生邀請碼');
// 2026-12-26：防亂猜與中斷連接
const old=await call('POST','/api/parent-link/redeem',null,{inviteCode:'123456'});
ok(old.status===400&&/重新產生/.test(old.data.error),'舊的 6 碼會請家長重新產生');
const oldCode=await call('POST','/api/parent-link/redeem',null,{inviteCode:c.data.inviteCode},'9.9.9.9');
ok(oldCode.status===404,'重新產生後，前一組邀請碼失效');
const tryAll=async ips=>{let n=0;for(const ip of ips)if((await call('POST','/api/parent-link/redeem',null,{inviteCode:'00000000'},ip)).status!==429)n++;return n;};
ok(await tryAll(Array(15).fill('5.5.5.5'))===10,'同一個 IPv4 每小時最多試 10 次');
ok(await tryAll(Array.from({length:30},(_,i)=>'2001:db8:1:2::'+i.toString(16)))===10,'IPv6 同一戶換位址，合計還是 10 次');
ok(await tryAll(['2001:0db8:0001:0002:aaaa:bbbb:cccc:dddd'])===0,'IPv6 換寫法也算同一戶');
ok(await tryAll(['2001:db8:1:3::1'])===1,'另一戶 IPv6 不受影響');
const burst=await Promise.all(Array.from({length:40},()=>call('POST','/api/parent-link/redeem',null,{inviteCode:'00000000'},'6.6.6.6')));
ok(burst.filter(x=>x.status!==429).length===10,'同時送 40 次也只放行 10 次');
const ph=await call('GET','/api/parent-link/phones',c.data.childToken);
ok(ph.status===200&&ph.data.phones.length===2&&!JSON.stringify(ph.data).includes('token'),'孩子手機看得到連了 2 支，不含憑證');
ok((await call('GET','/api/parent-link/phones',r.data.parentToken)).status===401&&(await call('POST','/api/parent-link/disconnect',r.data.parentToken)).status===401,'家長端憑證不能查或中斷');
const d2=await call('POST','/api/parent-link/create',null,{code:mk('D')}),p2=await call('POST','/api/parent-link/redeem',null,{inviteCode:d2.data.inviteCode},'7.7.7.7');
const dc=await call('POST','/api/parent-link/disconnect',c.data.childToken);
ok(dc.status===200&&(await call('GET','/api/parent-link/progress',r.data.parentToken)).status===401&&(await call('GET','/api/parent-link/progress',r2.data.parentToken)).status===401,'中斷後，兩支家長手機都收不到進度');
ok((await call('POST','/api/parent-link/redeem',null,{inviteCode:rf.data.inviteCode},'8.8.8.8')).status===404,'中斷後，還沒用的邀請碼失效');
ok((await call('GET','/api/parent-link/progress',p2.data.parentToken)).status===200,'不影響別的孩子');
const rf2=await call('POST','/api/parent-link/refresh',c.data.childToken,{code:mk('E')}),r3=await call('POST','/api/parent-link/redeem',null,{inviteCode:rf2.data.inviteCode},'8.8.8.8');
ok(r3.status===200&&r3.data.code===mk('E'),'中斷後可以用新邀請碼重新連接');
console.log(`通過 ${pass}，失敗 ${fail}`);process.exit(fail?1:0);
