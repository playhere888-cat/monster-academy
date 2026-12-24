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
const inView = (p, sel) => p.evaluate(s => { const r = document.querySelector(s).getBoundingClientRect(); return { ok: r.top >= 0 && r.top < innerHeight * .75 && r.height > 0, top: Math.round(r.top), h: innerHeight }; }, sel);
const mock = `window.__spoken=[];window.__cancel=0;window.SpeechSynthesisUtterance=function(t){this.text=t};
Object.defineProperty(window,'speechSynthesis',{configurable:true,value:{speak(u){__spoken.push(u.text)},cancel(){__cancel++},getVoices(){return[]},addEventListener(){},removeEventListener(){},resume(){},pause(){},speaking:false,pending:false,paused:false}});`;
const open = async (w, h, extra = '', opt = {}) => {
  const ctx = await browser.newContext({ viewport: { width: w, height: h }, locale: 'zh-TW', timezoneId: 'Asia/Taipei', reducedMotion: 'reduce', userAgent: w < 500 ? iphoneUA : undefined, isMobile: w < 500, hasTouch: w < 500, ...opt });
  await ctx.route(u => !u.href.startsWith(url), r => r.abort());
  await ctx.addInitScript(mock + extra);
  const p = await ctx.newPage(); p.setDefaultTimeout(8000);
  p.on('pageerror', e => ok(`${w}：沒有程式錯誤`, false, e.message));
  await p.goto(url); await p.waitForFunction(() => window.__entryReady);
  return { ctx, p };
};
const join = async (p, g) => {
  await p.click('#formalStart'); await p.waitForTimeout(500);
  await p.click(`#gateGrades button:nth-child(${g})`); await p.fill('#gateName', '小星星'); await p.click('#gatePets button:nth-child(2)'); await p.click('#gateStart');
  for (let k = 0; k < 6; k++) { await p.waitForTimeout(500); await closeModals(p); }
  await p.evaluate(() => { const m = document.getElementById('letterModal'); if (m) m.classList.add('hidden'); });
};
const go = async p => { await p.evaluate(() => document.querySelector('.nav-in a[href="#quiz"]').click()); await p.waitForTimeout(700); await closeModals(p); };
for (const [w, h] of [[390, 844], [320, 640], [768, 1024], [1280, 800]]) {
  const { ctx, p } = await open(w, h);
  try {
    ok(`${w}：進站寫 15 分鐘`, await p.evaluate(() => { const t = document.querySelector('#entryModal .entry-intro').textContent; return t.includes('15 分鐘') && !t.includes('10 分鐘'); }));
    await join(p, 1);
    ok(`${w}：離線年級跟著孩子`, await p.evaluate(() => { const el = document.body.innerText; return !/3 ?年級的題庫已/.test(el); }));
    await go(p);
    const btns = await p.evaluate(() => ({ zy: document.body.innerText.includes('注音'), ar: document.getElementById('autoReadToggle').textContent, shown: !!document.getElementById('autoReadToggle').getClientRects().length, eng: [...document.querySelectorAll('#quizSetup button')].some(b => b.textContent.includes('英文') && b.getClientRects().length), info: document.getElementById('quizInfo').textContent }));
    ok(`${w}：一年級設定列有自動唸題（開）、仍可選英文`, btns.shown && btns.ar.includes('開') && btns.eng, JSON.stringify(btns));
    if (w === 390) { await p.evaluate(() => document.getElementById('autoReadToggle').scrollIntoView({ block: 'center' })); await p.waitForTimeout(400); await shot(p, 'setup390'); }
    await p.evaluate(() => { __spoken.length = 0; }); 
    await p.click('#startQuiz'); await p.waitForTimeout(1200);
    const v = await inView(p, '#qText'); ok(`${w}：按開始作答後看得到題目`, v.ok, JSON.stringify(v));
    const o = await inView(p, '#qOpts'); ok(`${w}：選項也在畫面附近（320 只記錄）`, w < 390 || o.top < o.h, JSON.stringify(o));
    const st = await p.evaluate(() => ({ subs: [...new Set(quizQs.map(q => q.subj))], sp: __spoken.slice(), q: quizQs[0].q, ruby: document.querySelectorAll('#qText ruby, #qText rt, #qText [class^="z"]').length, wide: document.documentElement.scrollWidth <= innerWidth + 1 }));
    ok(`${w}：一年級綜合沒有英文`, !st.subs.includes('英文'), st.subs.join());
    ok(`${w}：自動唸題（或題目有注音而略過）`, /[\u3105-\u3129]/.test(st.q) ? st.sp.length === 0 : st.sp.length === 1, JSON.stringify([st.q, st.sp]));
    ok(`${w}：題目標了注音`, st.ruby > 0 || !/[\u4e00-\u9fff]/.test(st.q), String(st.ruby));
    ok(`${w}：沒有橫向捲動`, st.wide);
    if (w === 390 || w === 320 || w === 1280) await shot(p, 'question' + w);
    const c0 = await p.evaluate(() => __cancel); await p.locator('#qOpts .opt').first().click(); await p.waitForTimeout(100);
    ok(`${w}：作答時停止唸題`, await p.evaluate(c => __cancel > c, c0));
    if (w === 390) {
      // 關掉後不唸，且重新整理還記得
      await p.evaluate(() => { __autoRead.toggle(); __spoken.length = 0; showQuestion(); }); await p.waitForTimeout(200);
      ok('關掉自動唸題後不唸', await p.evaluate(() => __spoken.length === 0 && localStorage.getItem('ma-auto-read') === '0'));
      ok('進度碼帶著開關', await p.evaluate(() => { const c = encodeProgress(); localStorage.setItem('ma-auto-read', '1'); try { restoreProgress(c); } catch (e) { return 'err ' + e.message; } return localStorage.getItem('ma-auto-read') === '0'; }) === true);
      await p.evaluate(() => localStorage.setItem('ma-auto-read', '1'));
      // 出題抽樣
      const mix = await p.evaluate(() => { const r = {}; for (const g of [1, 2, 3]) { const a = new Set(); for (let i = 0; i < 40; i++) { poolFor(g, '綜合').slice(0, 4000).forEach(q => a.add(q.subj)); } r[g] = [...a]; } r.en = poolFor(1, '英文').length; r.sub = subjectsOf(1); return r; });
      ok('綜合題庫：1 年級無英文、選英文仍有題', !mix[1].includes('英文') && mix.en > 50 && mix.sub.includes('英文'), JSON.stringify(mix));
      const g3 = await p.evaluate(() => mixSubjects(3).join() === subjectsOf(3).join() && mixSubjects(6).includes('英文')); ok('3 年級以上照舊有英文', g3);
      const cmp = await p.evaluate(() => { let n = 0, b = 0; for (let i = 0; i < 6000; i++) { const q = makeMath(1, ['易','中','難'][i % 3]) || {q:''}; if (q && /哪個.*大|哪一個.*大/.test(q.q) && q.opts) { n++; const nums = q.q.match(/\d+/g); if (q.opts.some(o => /^\d+$/.test(o) && !nums.includes(o))) b++; } } return { n, b }; });
      ok('比大小選項只用題目的數', cmp.n > 0 && cmp.b === 0, JSON.stringify(cmp));
      // 家長報告
      const rep = await p.evaluate(() => { const o = JSON.stringify(LS.stats); LS.stats = {}; const set = (s, c, t) => { LS.stats[s] = { total: t, correct: c }; }; set('數學', 5, 5); set('英文', 1, 2); const a = reportData(); const ta = parentReportText(); set('國語', 2, 5); const b = reportData(); LS.stats = JSON.parse(o); return { a: a.weak, few: a.few, ta, b: b.weak && b.weak.subj }; }).catch(e => ({ err: e.message }));
      ok('家長報告不把全對科目當弱點、真的弱仍會指出', rep.a === null && rep.few.includes('英文') && !rep.ta.includes('最需要加強：數學') && rep.b === '國語', JSON.stringify(rep).slice(0, 400));
      await p.evaluate(fn => { LS.stats = { '數學': { total: 5, correct: 5 }, '英文': { total: 2, correct: 1 } }; window[fn](); let e = document.getElementById('parentReport'); while (e && e !== document.body) { e.classList.remove('hidden'); e = e.parentElement; } }, 'renderParentReport');
      const note = await p.evaluate(() => [...document.querySelectorAll('#parentReport .weak-note')].map(e => e.textContent).join()); ok('家長報告畫面文字', note.includes('英文') && !note.includes('最需要加強：數學'), note);
      // 加入主畫面
      await p.evaluate(() => { const m = document.getElementById('a2hsCopyCode'); let e = m; while (e && e !== document.body) { e.classList.remove('hidden'); e = e.parentElement; } m.scrollIntoView({ block: 'center' }); navigator.clipboard && 0; });
      await p.waitForTimeout(500);
      const a2 = await p.evaluate(() => { const b = document.getElementById('a2hsCopyCode').getBoundingClientRect(); return { vis: b.height > 0 && b.width > 0, same: document.body.innerHTML.includes('學習進度不變') && [...document.querySelectorAll('.a2hs-note')].some(e => e.textContent.includes('進度不變')) }; });
      ok('iPhone 說明有複製進度碼、沒有舊說法', a2.vis && !a2.same, JSON.stringify(a2));
      await shot(p, 'a2hs390');
      const cp = await p.evaluate(async () => { let got = ''; Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText: async t => { got = t; } } }); document.getElementById('a2hsCopyCode').click(); await new Promise(r => setTimeout(r, 100)); return { same: got.length > 50, len: got.length, t: document.getElementById('a2hsCopyCode').textContent }; });
      ok('複製進度碼按得動', cp.same && cp.t.includes('已複製'), JSON.stringify(cp));
    }
  } catch (e) { ok(`${w}：測試流程跑完`, false, e.message.split('\n')[0]); }
  await ctx.close();
}
// 已選過注音關／自動唸關的裝置
{
  const { ctx, p } = await open(390, 844, `if(!localStorage.getItem('__s')){localStorage.setItem('__s','1');localStorage.setItem('ma-zhuyin','0');localStorage.setItem('ma-auto-read','0')}`);
  try { await join(p, 2); await go(p); await p.evaluate(() => { __spoken.length = 0; }); await p.click('#startQuiz'); await p.waitForTimeout(1000);
    const r = await p.evaluate(() => ({ ruby: document.querySelectorAll('#qText ruby, #qText rt, #qText [class^="z"]').length, sp: __spoken.length, subs: [...new Set(quizQs.map(q => q.subj))] }));
    ok('關過注音和唸題的裝置維持關', r.ruby === 0 && r.sp === 0, JSON.stringify(r)); ok('二年級綜合沒有英文', !r.subs.includes('英文'));
  } catch (e) { ok('舊設定測試', false, e.message.split('\n')[0]); } await ctx.close();
}
// 三年級：不自動唸、沒有開關
{
  const { ctx, p } = await open(390, 844);
  try { await join(p, 3); await go(p); await p.evaluate(() => { __spoken.length = 0; }); await p.click('#startQuiz'); await p.waitForTimeout(1000);
    ok('三年級不自動唸、不標注音', await p.evaluate(() => __spoken.length === 0 && !document.querySelector('#qHintRow [data-auto-read]') && !document.querySelector('#qText ruby')));
  } catch (e) { ok('三年級測試', false, e.message.split('\n')[0]); } await ctx.close();
}
// iPhone 主畫面圖示第一次打開
{
  const { ctx, p } = await open(390, 844, `Object.defineProperty(navigator,'standalone',{configurable:true,value:true});`);
  const t = await p.evaluate(() => { const e = document.querySelector('#entryModal .rescue'); return e ? e.innerText : ''; });
  ok('主畫面圖示第一次打開提示貼進度碼', t.includes('Safari') && t.includes('貼上進度碼接著玩'), t); await shot(p, 'home-icon390');
  await p.click('#entryModal [data-rs="open"]').catch(() => ok('貼進度碼按得動', false)); await ctx.close();
}
await browser.close(); server.close();
if (bad.length) { console.log('\n沒過：\n- ' + bad.join('\n- ')); process.exit(1); }
console.log('\n全部通過');
