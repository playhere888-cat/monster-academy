import http from 'node:http';import fs from 'node:fs';import path from 'node:path';import { createRequire } from 'node:module';
const { chromium } = createRequire(import.meta.url)(process.env.PLAYWRIGHT || 'playwright');
const types={html:'text/html',js:'text/javascript',css:'text/css',webp:'image/webp',png:'image/png'},root=process.cwd();
const server=http.createServer((q,r)=>{const p=path.join(root,decodeURIComponent(new URL(q.url,'http://x').pathname).replace(/\/$/,'/index.html'));if(!fs.existsSync(p)){r.writeHead(404);return r.end()}r.writeHead(200,{'content-type':types[p.split('.').pop()]||'application/octet-stream'});fs.createReadStream(p).pipe(r)}).listen(0);
await new Promise(r=>server.once('listening',r));const url=`http://localhost:${server.address().port}/`;let bad=0;const ok=(n,p,i='')=>{console.log(p?'✓':'✗',n,i);if(!p)bad++};fs.mkdirSync('shots',{recursive:true});
const b=await chromium.launch();
for(const w of [320,390,768,1280]){
 const ctx=await b.newContext({viewport:{width:w,height:800},locale:'zh-TW',timezoneId:'Asia/Taipei',reducedMotion:'reduce'});let phones=[],code='',childTokens=0;
 await ctx.route(u=>!u.href.startsWith(url),async r=>{const u=r.request().url(),h={'access-control-allow-origin':'*','access-control-allow-headers':'*','access-control-allow-methods':'*'},j=d=>r.fulfill({status:200,headers:h,contentType:'application/json',body:JSON.stringify(d)});
  if(r.request().method()==='OPTIONS')return r.fulfill({status:204,headers:h});
  if(u.includes('/parent-link/create')||u.includes('/parent-link/refresh'))return j({inviteCode:'12345678',childToken:'c'.repeat(64),expiresAt:Date.now()+86400000,updatedAt:Date.now()});
  if(u.includes('/parent-link/phones'))return j({phones});
  if(u.includes('/parent-link/disconnect')){phones=[];return j({ok:true,phones:[]})}
  if(u.includes('/parent-link/redeem'))return j({parentToken:'p'.repeat(64),code,updatedAt:Date.now()});
  if(u.includes('/parent-link/progress'))return j({code,updatedAt:Date.now(),ok:true});
  return r.abort()});
 const p=await ctx.newPage();p.setDefaultTimeout(8000);p.on('pageerror',e=>ok('沒有程式錯誤',false,e.message));p.on('dialog',d=>d.accept());
 const clear=()=>p.evaluate(()=>{for(const id of ['levelupOk','rewardModalOk','a2hsOk','cloudGuideSkip','letterNoteLater']){const e=document.getElementById(id);if(e&&e.getClientRects().length)e.click()}});
 const shot=n=>p.screenshot({path:`shots/${w}-${n}.png`,type:'jpeg',quality:55});
 const ev=(q)=>p.evaluate(q=>document.querySelector(q).click(),q);
 try{
  await p.goto(url);await p.waitForFunction(()=>window.__entryReady);await p.click('#formalStart');await p.waitForTimeout(800);
  await p.click('#gateGrades button:nth-child(3)');await p.fill('#gateName','測試');await p.click('#gatePets button:nth-child(1)');await p.click('#gateStart');await p.waitForTimeout(1500);await clear();
  await ev('#parentHomeView');await p.waitForTimeout(400);await clear();await ev('.pg-btn[data-cat="eye"]');
  ok(`${w} 沒連接時不顯示已連接`,!(await p.isVisible('#linkedPhones')));
  await ev('#inviteCreate');await p.fill('#parentSetupCode','2468');await p.fill('#parentSetupCode2','2468');await ev('#parentSetupSave');await p.waitForTimeout(500);
  phones=[new Date().toISOString(),new Date(Date.now()-86400000).toISOString()];
  await ev('.pg-btn[data-cat="eye"]');await ev('#inviteCreate');await p.waitForTimeout(800);
  ok(`${w} 邀請碼 8 碼分兩組`,(await p.innerText('#inviteCodeShow'))==='1234 5678',await p.innerText('#inviteCodeShow'));
  ok(`${w} 看得到 2 支`,/已連接 2 支/.test(await p.innerText('#linkedPhonesText')),await p.innerText('#linkedPhonesText'));
  await p.locator('#linkedPhones').scrollIntoViewIfNeeded();await p.evaluate(()=>{const s=document.getElementById('cloudGuideSkip');if(s)s.click()});await p.waitForTimeout(500);await p.locator('#linkedPhones').scrollIntoViewIfNeeded();await shot('phones');
  ok(`${w} 沒有左右超出`,await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
  await ev('.pg-btn[data-cat="letter"]');await p.fill('#parentCat-letter textarea','第一行寫得很長很長很長很長很長很長很長很長很長很長很長很長很長很長\n第二行也要看得到');await p.evaluate(()=>{const x=[...document.querySelectorAll('#parentCat-letter button')].find(b=>/寄出/.test(b.textContent));x.click()});await p.waitForTimeout(500);
  code=await p.evaluate(()=>encodeProgress());
  await ev('.pg-btn[data-cat="eye"]');await ev('#inviteDisconnect');await p.waitForTimeout(500);
  ok(`${w} 中斷後清空`,!(await p.isVisible('#linkedPhones'))&&/已中斷/.test(await p.innerText('#parentInviteBox')));
  // 家長手機
  const q=await ctx.browser().newContext({viewport:{width:w,height:800},locale:'zh-TW',timezoneId:'Asia/Taipei',reducedMotion:'reduce'});
  await q.route(u=>!u.href.startsWith(url),async r=>{const u=r.request().url(),h={'access-control-allow-origin':'*','access-control-allow-headers':'*','access-control-allow-methods':'*'};if(r.request().method()==='OPTIONS')return r.fulfill({status:204,headers:h});if(u.includes('/parent-link/'))return r.fulfill({status:200,headers:h,contentType:'application/json',body:JSON.stringify({parentToken:'p'.repeat(64),code,updatedAt:1766700000000})});return r.abort()});
  const g=await q.newPage();g.setDefaultTimeout(8000);g.on('dialog',d=>d.accept());g.on('pageerror',e=>ok('家長手機沒有程式錯誤',false,e.message));
  await g.goto(url+'parent.html');
  const inp=g.locator('input[maxlength="9"]').first();await inp.fill('123456');await inp.press('Enter');await g.waitForTimeout(300);
  ok(`${w} 舊 6 碼有說明`,/改成 8 碼/.test(await g.innerText('body')));
  await g.screenshot({path:`shots/${w}-parenthtml.png`,type:'jpeg',quality:55});
  await inp.fill('1234 5678');await inp.press('Enter');for(let i=0;i<40;i++){await g.waitForTimeout(500);if(await g.evaluate(()=>window.__entryReady&&window.__parentLink&&window.__parentLink.readOnly()).catch(()=>false))break}await g.waitForTimeout(3500);if(!(await g.evaluate(()=>document.body.classList.contains('parent-page'))))await g.evaluate(()=>document.querySelector('#parentHomeView').click());
  const st=await g.evaluate(()=>window.__parentLink&&window.__parentLink.readOnly());ok(`${w} 家長手機輸入 8 碼連上`,st===true,g.url().replace(url,''));
  await g.evaluate(()=>{for(const id of ['levelupOk','a2hsOk','cloudGuideSkip','letterNoteLater']){const e=document.getElementById(id);if(e&&e.getClientRects().length)e.click()}});
  for(const c of ['eye','reward','letter']){await g.evaluate(c=>document.querySelector(`.pg-btn[data-cat="${c}"]`).click(),c);await g.waitForTimeout(200);
   const r=await g.evaluate(c=>{document.querySelectorAll('#parentCat-'+c+' details').forEach(d=>d.open=true);let n=0,o=0;document.querySelectorAll('#parentCat-'+c+' .pdesc-more').forEach(b=>{if(b.getClientRects().length){n++;b.click();if(/收起/.test(b.textContent))o++}});return[n,o]},c);ok(`${w} 家長手機 ${c} 更多說明`,r[0]===r[1],r.join('/'))}
  const t=await g.evaluate(()=>{const t=[...document.querySelectorAll('#letterList .lt-text')].find(x=>x.textContent.includes('第二行'));if(!t)return null;t.click();return{o:t.classList.contains('open'),h:t.clientHeight,ov:t.scrollWidth-t.clientWidth}});
  ok(`${w} 家長手機看信全文`,!!t&&t.o&&t.h>40&&t.ov<=2,JSON.stringify(t));
  const before=await g.locator('#letterList li').count();await g.evaluate(()=>{const d=document.querySelector('#letterList [data-del]');if(d)d.click()});ok(`${w} 家長手機不能刪信`,await g.locator('#letterList li').count()===before);
  await g.evaluate(()=>{const t=document.querySelector('#letterList');t.scrollIntoView({block:'center'})});await g.screenshot({path:`shots/${w}-letter.png`,type:'jpeg',quality:55});await q.close();
 }catch(e){ok(`${w} 流程中斷`,false,e.message.split('\n').slice(0,3).join(' '));await shot('err')}
 await ctx.close();
}
for(const f of ['320-phones','390-phones','390-letter','320-parenthtml'])if(fs.existsSync('shots/'+f+'.png'))console.log('IMG',f,fs.readFileSync('shots/'+f+'.png').toString('base64'));
await b.close();server.close();process.exit(bad?1:0);
