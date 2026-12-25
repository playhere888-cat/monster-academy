// 暫時測試（不進 main）：新同學第一天上手
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
const { chromium, devices } = createRequire(import.meta.url)(process.env.PLAYWRIGHT || 'playwright');
const types = { html: 'text/html', js: 'text/javascript', css: 'text/css', webp: 'image/webp', png: 'image/png', svg: 'image/svg+xml', jpg: 'image/jpeg', webmanifest: 'application/manifest+json' };
const root = process.cwd();
const bad = [], ok = (name, pass, info = '') => { console.log(pass ? '✓' : '✗', name, info); if (!pass) bad.push(`${name} ${info}`.trim()); };
const server = http.createServer((q, r) => {
  const p = path.join(root, decodeURIComponent(new URL(q.url, 'http://x').pathname).replace(/\/$/, '/index.html'));
  if (!p.startsWith(root + path.sep) || !fs.existsSync(p)) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { 'content-type': types[p.split('.').pop()] || 'application/octet-stream' }); fs.createReadStream(p).pipe(r);
}).listen(0);
await new Promise(r => server.once('listening', r));
const url = `http://localhost:${server.address().port}/`;
const browser = await chromium.launch();
const iphoneUA = devices['iPhone 13'].userAgent;
const shot = async (p, name) => { const b = await p.screenshot({ type: 'jpeg', quality: 55 }); console.log(`SHOT:${name}:${b.toString('base64')}`); };
const closeModals = p => p.evaluate(() => { for (const id of ['levelupOk', 'rewardModalOk', 'streakPopOk', 'a2hsOk', 'cloudGuideSkip']) { const e = document.getElementById(id); if (e && e.getClientRects().length) e.click(); } });
const vis = (p, sel) => p.evaluate(s => { const e = document.querySelector(s); if (!e) return false; const r = e.getBoundingClientRect(); return !!e.getClientRects().length && r.width > 0 && getComputedStyle(e).display !== 'none' && getComputedStyle(e).visibility !== 'hidden'; }, sel);
import { DatabaseSync } from 'node:sqlite';
const worker = (await import('../cloud/worker.js')).default;
const db = new DatabaseSync(':memory:');
const stmt = sql => ({ _a: [], bind(...a) { this._a = a; return this; }, async first() { return db.prepare(sql).get(...this._a) || null; }, async all() { return { results: db.prepare(sql).all(...this._a) }; }, async run() { db.prepare(sql).run(...this._a); return { success: true }; } });
const env = { DB: { prepare: stmt, async batch(l) { for (const s of l) await s.run(); } } };
let calls = [], offline = false;
const cors = { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*', 'access-control-allow-methods': '*' };
const phone = async (w = 390, h = 844) => {
  const ctx = await browser.newContext({ viewport: { width: w, height: h }, locale: 'zh-TW', timezoneId: 'Asia/Taipei', reducedMotion: 'reduce', userAgent: w < 500 ? iphoneUA : undefined, isMobile: w < 500, hasTouch: w < 500 });
  await ctx.route(u => !u.href.startsWith(url), async r => {
    const q = r.request(), u = new URL(q.url());
    if (!u.pathname.startsWith('/api/parent-link/') || offline) return r.abort();
    if (q.method() === 'OPTIONS') return r.fulfill({ status: 204, headers: cors });
    const hd = await q.allHeaders();
    const res = await worker.fetch(new Request('https://x' + u.pathname, { method: q.method(), headers: { 'Content-Type': 'application/json', Origin: 'https://monster-academy.onrender.com', 'CF-Connecting-IP': '1.2.3.4', ...(hd.authorization ? { Authorization: hd.authorization } : {}) }, body: q.postData() || undefined }), env);
    calls.push(q.method() + ' ' + u.pathname + ' ' + res.status);
    await r.fulfill({ status: res.status, headers: { ...cors, 'content-type': 'application/json' }, body: await res.text() });
  });
  const p = await ctx.newPage(); p.setDefaultTimeout(8000);
  p.on('pageerror', e => ok('沒有程式錯誤', false, e.message)); p.on('dialog', d => { p.lastDialog = d.message(); d.accept(); });
  return { ctx, p };
};
const ready = p => p.waitForFunction(() => window.__entryReady);
const join = async (p, name, g = 2) => {
  await p.goto(url); await ready(p); await p.click('#formalStart'); await p.waitForTimeout(400);
  await p.click(`#gateGrades button:nth-child(${g})`); await p.fill('#gateName', name); await p.click('#gatePets button:nth-child(2)'); await p.click('#gateStart');
  for (let k = 0; k < 5; k++) { await p.waitForTimeout(400); await closeModals(p); }
  await p.evaluate(() => { const m = document.getElementById('letterModal'); if (m) m.classList.add('hidden'); });
};
const answer = (p, n, right) => p.evaluate(([n, right]) => { for (let i = 0; i < n; i++) recordAnswer({ subj: '數學', q: '測試題' + i, opts: ['1', '2'], ans: 0, ex: '' }, i < right, '練習', 2); if (typeof persistProgress === 'function') persistProgress(); }, [n, right]);
const noWide = p => p.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1);
const inView2 = (p, s) => p.evaluate(s => { const e = document.querySelector(s), r = e.getBoundingClientRect(), t = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2); return !!t && (t === e || e.contains(t)); }, s);
const showCard = async (p, name) => { await p.evaluate(() => { document.querySelectorAll('.toast,#letterNote').forEach(t => t.remove()); document.getElementById('parentHomeCard').scrollIntoView({ block: 'center' }); }); await p.waitForTimeout(500); await shot(p, name); };
try {
  const { p: kid } = await phone();
  await join(kid, '小星星');
  const home = await kid.evaluate(() => ({ chips: document.querySelectorAll('#learnStrip .learn-chip').length, links: [...document.querySelectorAll('main a,main button')].filter(e => e.getClientRects().length && /家長|爸媽|看報告/.test(e.textContent)).map(e => e.textContent.trim()), dev: localStorage.getItem('ma_parent_device') }));
  ok('首頁只剩一個家長方塊', home.chips === 3 && home.links.length === 2, JSON.stringify(home));
  await showCard(kid, 'kid-home'); ok('孩子首頁沒有橫向捲動', await noWide(kid));
  await answer(kid, 6, 4);
  await kid.click('#parentHomeView'); await kid.waitForTimeout(500);
  ok('在這支手機看報告打得開', await vis(kid, '#parentCat-overview') && await vis(kid, '#parentSummary'));
  ok('孩子手機看過報告不會變家長手機', await kid.evaluate(() => !isParentDevice() && !document.body.classList.contains('parent-phone')));
  await kid.click('#parentBackBtn'); await kid.waitForTimeout(300);
  ok('回首頁沒有第二個家長卡', !(await vis(kid, '#parents')));
  await kid.click('#parentHomeConnect'); await kid.waitForTimeout(500);
  ok('先問家長密碼', await vis(kid, '#parentSetupCode'));
  await kid.fill('#parentSetupCode', '2468'); await kid.fill('#parentSetupCode2', '2468'); await kid.click('#parentSetupSave');
  await kid.waitForFunction(() => /^\d{6}$/.test(document.getElementById('inviteCodeShow').textContent));
  const code = await kid.textContent('#inviteCodeShow');
  ok('設好密碼自動產生邀請碼', await vis(kid, '#inviteCodeShow') && await vis(kid, '#inviteLine'));
  ok('LINE 連結帶著邀請碼', await kid.evaluate(c => { const u = decodeURIComponent(document.getElementById('inviteLine').href); return u.startsWith('https://line.me/R/share?text=') && u.includes(c) && u.includes('parent.html?invite=' + c); }, code));
  await kid.waitForTimeout(3500); ok('邀請碼沒有被註冊視窗蓋住', !(await kid.evaluate(() => !!document.getElementById('cloudGuideBox'))) && (await inView2(kid, '#inviteCodeShow'))); await kid.evaluate(() => document.querySelectorAll('.toast').forEach(t => t.remove())); await shot(kid, 'kid-invite');
  // 家長手機
  const { p: par } = await phone();
  await par.goto(url + 'parent.html?invite=' + code); await par.waitForTimeout(600);
  ok('家長頁先帶好邀請碼', await par.inputValue('#code') === code && await noWide(par)); await shot(par, 'parent-enter');
  await par.click('#linkForm button'); await par.waitForFunction(() => document.body.classList.contains('parent-phone') && window.__entryReady, null, { timeout: 15000 }); await par.waitForTimeout(1500);
  const rep = () => par.evaluate(() => ({ t: document.querySelector('#parentDevice').innerText, tot: document.querySelector('#parentReport .report-stat b').textContent, over: !!document.getElementById('parentCat-overview').getClientRects().length, loc: location.search, btn: [...document.querySelectorAll('[data-ps-weak],[data-ps-mission],[data-weak-subject]')].filter(e => e.getClientRects().length).length }));
  let r = await rep(); ok('家長手機直接看到孩子報告', r.t.includes('小星星的學習報告') && /最後更新 \d+\/\d+ \d\d:\d\d/.test(r.t) && r.tot === '6' && r.over && r.btn === 0, JSON.stringify(r));
  await par.evaluate(() => document.querySelectorAll('.toast').forEach(t => t.remove())); await shot(par, 'parent-report'); ok('家長報告沒有橫向捲動', await noWide(par));
  const dup = await par.evaluate(() => { const t = document.getElementById('parentSummary').innerText + document.getElementById('parentCat-overview').innerText; return { streak: (t.match(/連續練習/g) || []).length, wrong: (t.match(/錯題待重練|待重練/g) || []).length, math: (t.match(/（4\/6）/g) || []).length }; });
  ok('連續天數、錯題數、各科答對率只出現一次', dup.streak === 1 && dup.wrong === 1 && dup.math === 1, JSON.stringify(dup));
  await par.evaluate(() => document.getElementById('weeklySummary').scrollIntoView()); await par.waitForTimeout(400); await shot(par, 'parent-report2');
  // 更新
  await par.click('#parentRefresh'); await par.waitForTimeout(700); ok('沒有新進度時說是最新', (await rep()).t.includes('已經是最新'));
  await answer(kid, 4, 4); await kid.evaluate(() => { Object.defineProperty(document, 'hidden', { configurable: true, value: true }); document.dispatchEvent(new Event('visibilitychange')); }); await kid.waitForTimeout(800);
  await par.click('#parentRefresh'); await par.waitForTimeout(2500); await ready(par); r = await rep(); ok('孩子多做 4 題，家長按更新看得到', r.tot === '10', JSON.stringify(r) + calls.slice(-3).join('|'));
  offline = true; await par.click('#parentRefresh'); await par.waitForTimeout(700); ok('斷線有說明', (await rep()).t.includes('連不上')); offline = false;
  // 只能看
  for (const k of ['reward', 'letter', 'eye']) { await par.click(`.pg-btn[data-cat="${k}"]`); await par.waitForTimeout(300); ok(`${k} 標明到孩子手機改`, await par.evaluate(k => { const n = document.querySelector(`#parentCat-${k} .parent-phone-note`); return !!n && !!n.getClientRects().length; }, k)); if (k === 'eye') { await par.waitForTimeout(500); await shot(par, 'parent-settings'); } }
  const before = await par.evaluate(() => JSON.stringify([LS.rules, typeof eyeState !== 'undefined' && eyeState.play])); await par.evaluate(() => document.getElementById('ruleSave').click()); ok('家長手機按設定不會改', before === await par.evaluate(() => JSON.stringify([LS.rules, typeof eyeState !== 'undefined' && eyeState.play])));
  await par.goto(url + 'parent.html'); await par.waitForURL(/parent=1/, { timeout: 6000 }).then(() => ok('再開家長連結直接進報告', true), () => ok('再開家長連結直接進報告', false));
  await ready(par); await par.waitForTimeout(600); await par.click('#parentBackBtn'); await par.waitForTimeout(600); await closeModals(par);
  const ph = await par.evaluate(() => ({ t: document.getElementById('parentHomeView').textContent, c: !!document.getElementById('parentHomeConnect') })); ok('家長手機首頁只有看報告', ph.t.includes('小星星') && !ph.c, JSON.stringify(ph));
  // 有自己進度的手機輸入邀請碼要先確認
  const { p: own } = await phone(320, 640); await join(own, '大月亮', 3); ok('320 首頁方塊沒有超出', await noWide(own)); await showCard(own, 'kid-home320');
  await own.goto(url + '?parent=1&invite=' + code); await ready(own); await own.waitForTimeout(2500); ok('原本有進度的手機先問', (own.lastDialog || '').includes('大月亮'), own.lastDialog);
  await own.waitForFunction(() => document.body.classList.contains('parent-phone')); ok('320 家長報告沒有橫向捲動', await noWide(own));
  await own.click('.pg-btn[data-cat="eye"]'); await own.click('#inviteUnlink'); await own.waitForTimeout(1500); ok('可以取消連接', await own.evaluate(() => !document.body.classList.contains('parent-phone')));
  // 錯碼
  const { p: bad1 } = await phone(); await bad1.goto(url + '?parent=1'); await ready(bad1); await bad1.waitForTimeout(400); await bad1.fill('#parentCodeIn', '000000' === code ? '111111' : '000000'); await bad1.click('#parentCodeGo'); await bad1.waitForTimeout(800);
  ok('錯的邀請碼有說明', /不正確或已過期/.test(await bad1.textContent('#parentDevice')), await bad1.textContent('#parentDevice'));
  // 3→1 年級開關列
  const { p: g } = await phone(1280, 800); await join(g, '小三', 3); await g.evaluate(() => document.querySelector('.nav-in a[href="#quiz"]').click()); await g.waitForTimeout(500); await g.click('#quizGrades .pill:nth-of-type(1)'); await g.waitForTimeout(500);
  ok('改成一年級馬上看到注音和唸題開關', await vis(g, '#zyToggle')); 
  await g.evaluate(() => document.querySelector('.nav-in a[href="#top"]').click()); await g.waitForTimeout(300); ok('1280 首頁沒有橫向捲動', await noWide(g)); await showCard(g, 'home1280');
} catch (e) { ok('測試流程跑完', false, e.message.split('\n').slice(0, 3).join(' ')); }
await browser.close(); server.close();
if (bad.length) { console.log('\n沒過：\n- ' + bad.join('\n- ')); process.exit(1); }
console.log('\n全部通過');
