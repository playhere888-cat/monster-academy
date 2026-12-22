// 暫時測試（不進 main）：錯題隔天才重出、觀念說明、繼續今日任務、浮動元件避讓、題庫選項長度
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { createRequire } from 'node:module';
const { chromium, devices } = createRequire(import.meta.url)(process.env.PLAYWRIGHT || 'playwright');
const types = { html: 'text/html', js: 'text/javascript', css: 'text/css', webp: 'image/webp', png: 'image/png', svg: 'image/svg+xml', jpg: 'image/jpeg', webmanifest: 'application/manifest+json' };
const root = process.cwd();
const bad = [], ok = (name, pass, info = '') => { console.log(pass ? '✓' : '✗', name, info); if (!pass) bad.push(`${name} ${info}`.trim()); };

// 題庫：沒有「正解比所有錯誤選項長兩倍以上」的題
{ let n = 0, total = 0; const ctx = { window: { __registerBankGrade: (g, d) => { for (const arr of Object.values(d)) for (const q of arr) { total++; const L = q[1].map(x => String(x).length), c = L[q[2]], mx = Math.max(...L.filter((x, i) => i !== q[2])); if (c >= mx * 2 && c - mx >= 5) n++; } } } };
  vm.createContext(ctx); for (let g = 1; g <= 6; g++) vm.runInContext(fs.readFileSync(`js/bank-g${g}.js`, 'utf8'), ctx);
  ok('題庫總數 50000', total === 50000, total); ok('沒有正解特別長的題', n === 0, n); }

const server = http.createServer((q, r) => {
  const p = path.join(root, decodeURIComponent(new URL(q.url, 'http://x').pathname).replace(/\/$/, '/index.html'));
  if (!p.startsWith(root + path.sep) || !fs.existsSync(p)) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { 'content-type': types[p.split('.').pop()] || 'application/octet-stream' }); fs.createReadStream(p).pipe(r);
}).listen(0);
await new Promise(r => server.once('listening', r));
const url = `http://localhost:${server.address().port}/`;
const browser = await chromium.launch();
const iphoneUA = devices['iPhone 13'].userAgent;
const closeModals = p => p.evaluate(() => { for (const id of ['levelupOk', 'rewardModalOk', 'streakPopOk', 'a2hsOk', 'cloudGuideSkip']) { const e = document.getElementById(id); if (e && e.getClientRects().length) e.click(); } });
for (const [w, h] of [[390, 844], [320, 640], [1280, 800]]) {
  const ctx = await browser.newContext({ viewport: { width: w, height: h }, locale: 'zh-TW', timezoneId: 'Asia/Taipei', reducedMotion: 'reduce', userAgent: w < 500 ? iphoneUA : undefined, isMobile: w < 500, hasTouch: w < 500 });
  await ctx.route(u => !u.href.startsWith(url), r => r.abort());
  const p = await ctx.newPage(); p.setDefaultTimeout(8000);
  p.on('pageerror', e => ok(`${w}：沒有程式錯誤`, false, e.message));
  try {
    await p.goto(url); await p.waitForFunction(() => window.__entryReady);
    await p.click('#formalStart'); await p.waitForTimeout(700);
    await p.click('#gateGrades button:nth-child(3)'); await p.fill('#gateName', '測試'); await p.click('#gatePets button:nth-child(1)'); await p.click('#gateStart');
    await p.waitForTimeout(2500); await closeModals(p);
    await p.waitForFunction(() => window.BANK && BANK[3] && BANK[3]['自然'] && BANK[3]['自然'].length > 300, null, { timeout: 20000 }).catch(() => {});
    // 1. 練習答錯一題
    await p.click('.nav-in a[href="#quiz"]'); await closeModals(p);
    await p.click('#startQuiz'); await p.waitForTimeout(300);
    let wq = null;
    for (let k = 0; k < 6 && !wq; k++) {
      const info = await p.evaluate(() => { const q = quizQs[quizIdx]; return { opts: q.opts ? q.opts.length : 0, ans: q.ans, q: q.q }; });
      if (info.opts >= 2) { await p.locator('#qOpts .opt').nth((info.ans + 1) % info.opts).click(); wq = info.q; }
    }
    ok(`${w}：答錯會進錯題本並記今天`, await p.evaluate(t => LS.wrong.some(x => x.q === t && wrongReady(x) === false), wq));
    const mini = await p.evaluate(() => { const m = document.querySelector('#qFeedback .concept-mini'); return m ? m.textContent : ''; });
    ok(`${w}：答錯的觀念說明是這題的單元或訂正步驟`, /^(這題的單元・|這題考的是・|訂正小步驟：)/.test(mini) && !/地圖和家鄉|閱讀找線索|列式再計算/.test(mini), mini.slice(0, 40));
    await p.waitForTimeout(1800);
    const ov = await p.evaluate(() => { const a = document.getElementById('petWidget').getBoundingClientRect(), b = document.getElementById('qFeedback').getBoundingClientRect();
      const hit = !(a.right < b.left || a.left > b.right || a.bottom < b.top || a.top > b.bottom); return { hit, tuck: document.getElementById('petWidget').classList.contains('pet-tuck') }; });
    ok(`${w}：小怪獸蓋到解析時會收起`, !ov.hit || ov.tuck, JSON.stringify(ov));
    // 提示條蓋到按鈕時移到上方
    await p.evaluate(() => { const b = document.querySelector('#qQuit'); b.scrollIntoView({ block: 'end' }); });
    await p.waitForTimeout(300);
    await p.evaluate(() => toast('測試提示條'));
    await p.waitForTimeout(200);
    const tw = await p.evaluate(() => { const wr = document.getElementById('toastWrap'), r = wr.getBoundingClientRect(); const pts = [0.1, 0.3, 0.5, 0.7, 0.9].map(x => { wr.style.visibility = 'hidden'; const e = document.elementFromPoint(r.left + r.width * x, r.top + r.height / 2); wr.style.visibility = ''; return e && e.closest('button,a') ? 1 : 0; }); return { top: wr.classList.contains('toast-top'), covers: pts.some(Boolean) }; });
    ok(`${w}：提示條不蓋住按鈕`, !tw.covers || tw.top, JSON.stringify(tw));
    await p.click('#qQuit'); await p.waitForTimeout(300); await closeModals(p);
    // 2. 今天才答錯的題，其他模式今天不重出
    const seen = await p.evaluate(t => { let n = 0; for (let k = 0; k < 25; k++) { if (drawQuestions(3, '綜合', 5, 1).some(q => q.q === t)) n++; if (drawQuestions(3, '綜合', 5, 3).some(q => q.q === t)) n++; } return n; }, wq);
    ok(`${w}：今天答錯的題不在闖關／冒險題裡`, seen === 0, seen);
    // 3. 今日任務做到一半，首頁按鈕變繼續
    await p.evaluate(() => startTodayMission()); await p.waitForTimeout(900); await closeModals(p);
    ok(`${w}：今日任務不含今天答錯的題`, await p.evaluate(t => !quizQs.some(q => q.q === t), wq));
    for (let k = 0; k < 2; k++) {
      const before = await p.evaluate(() => quizIdx);
      const info = await p.evaluate(() => { const q = quizQs[quizIdx]; return { opts: q.opts ? q.opts.length : 0, ans: q.ans }; });
      if (info.opts >= 2) await p.locator('#qOpts .opt').nth(info.ans).click();
      else { await p.evaluate(() => { const q = quizQs[quizIdx]; const i = document.querySelector('#qPlay input,#quizPlay input'); if (i) { i.value = q.a != null ? q.a : q.ans; } }); }
      for (let t = 0; t < 30; t++) { if (await p.evaluate(b => quizIdx !== b, before)) break; await closeModals(p); await p.waitForTimeout(200); if (t === 15) await p.evaluate(() => { const n = document.getElementById('qNext'); if (n && n.getClientRects().length) n.click(); }); }
    }
    const idx = await p.evaluate(() => quizIdx + 1), tot = await p.evaluate(() => quizQs.length);
    await p.click('.nav-in a[href="#top"]'); await p.waitForTimeout(400);
    ok(`${w}：練習卡按鈕維持開始練習`, (await p.innerText('.entries .entry a.btn[href="#quiz"]')).trim() === '開始練習');
    ok(`${w}：金句卡沒有任務按鈕`, await p.evaluate(() => !document.querySelector('#todayMission .mp-main')));
    ok(`${w}：右下小怪獸有驚嘆號而且看得到`, await p.evaluate(() => { const b = document.querySelector('#petPill .df-badge'); if (!b || b.hidden) return false; const r = b.getBoundingClientRect(); return r.width > 10 && r.height > 10 && getComputedStyle(b).display !== 'none' && r.right > 0 && r.left < innerWidth; }));
    await p.evaluate(() => document.getElementById('petPill').click()); await p.waitForTimeout(500);
    const tile = await p.evaluate(() => { const t = document.querySelector('#dpDaily [data-dp-mission]'); return t ? t.textContent : ''; });
    ok(`${w}：面板每日任務顯示做到第幾題`, tile.includes(`做到 ${idx}/${tot}`), tile);
    await p.evaluate(() => document.querySelector('#dpDaily [data-dp-mission]').click()); await p.waitForTimeout(600);
    ok(`${w}：點了接著做原題，不重新開始`, await p.isVisible('#quizPlay') && await p.evaluate(() => quizIdx + 1) === idx && await p.evaluate(() => quizQs.length) === tot);
    await p.click('#qQuit'); await p.waitForTimeout(300); await closeModals(p);
    await p.click('.nav-in a[href="#top"]'); await p.waitForTimeout(400);
    ok(`${w}：首頁沒有橫向捲動`, await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1));
    // 4. 隔天就會回來複習
    await p.evaluate(t => { LS.wrong.forEach(x => { if (x.q === t) x.last = Date.now() - 2 * 864e5; }); }, wq);
    const back = await p.evaluate(t => { let n = 0; for (let k = 0; k < 10; k++) if (drawQuestions(3, '綜合', 5, 1).some(q => q.q === t)) n++; return n; }, wq);
    ok(`${w}：隔天錯題會排進闖關複習`, back > 0, back);
  } catch (e) { ok(`${w}：測試流程跑完`, false, e.message.split('\n')[0]); }
  await ctx.close();
}
await browser.close(); server.close();
if (bad.length) { console.log('\n沒過：\n- ' + bad.join('\n- ')); process.exit(1); }
console.log('\n全部通過');
