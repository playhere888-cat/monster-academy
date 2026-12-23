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
for (const [w, h] of [[390, 844], [320, 640], [1280, 800]]) {
  const ctx = await browser.newContext({ viewport: { width: w, height: h }, locale: 'zh-TW', timezoneId: 'Asia/Taipei', reducedMotion: 'reduce', userAgent: w < 500 ? iphoneUA : undefined, isMobile: w < 500, hasTouch: w < 500 });
  await ctx.route(u => !u.href.startsWith(url), r => r.abort());
  const p = await ctx.newPage(); p.setDefaultTimeout(8000);
  p.on('pageerror', e => ok(`${w}：沒有程式錯誤`, false, e.message));
  try {
    await p.goto(url); await p.waitForFunction(() => window.__entryReady);
    const intro = await p.evaluate(() => { const e = document.querySelector('#entryModal .entry-intro'); if (!e) return null; const r = e.getBoundingClientRect(), c = document.querySelector('#entryModal .entry-card').getBoundingClientRect(); return { t: e.textContent, inside: r.left >= c.left && r.right <= c.right + 1, lines: Math.round(r.height / parseFloat(getComputedStyle(e).lineHeight)) }; });
    ok(`${w}：進站彈窗有一句介紹`, intro && intro.t.includes('國小 1–6 年級課後複習') && intro.inside, JSON.stringify(intro));
    if (w === 390) await shot(p, 'entry390');
    await p.click('#formalStart'); await p.waitForTimeout(700);
    ok(`${w}：進站畫面沒有提示條蓋住`, await p.evaluate(() => document.getElementById('toastWrap').children.length === 0));
    await p.click('#gateGrades button:nth-child(3)'); await p.fill('#gateName', '小星星'); await p.click('#gatePets button:nth-child(2)');
    await p.evaluate(() => document.querySelector('#gateStart').scrollIntoView({ block: 'end' }));
    ok(`${w}：開始學習按鈕沒被蓋住`, await p.evaluate(() => { const b = document.getElementById('gateStart'), r = b.getBoundingClientRect(); const e = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2); return !!e && b.contains(e); }));
    await p.click('#gateStart'); await p.waitForTimeout(900);
    ok(`${w}：建檔時舊提示條清掉（只剩新的）`, await p.evaluate(() => ![...document.getElementById('toastWrap').children].some(t => t.textContent.includes('正式開始'))));
    for (let k = 0; k < 6; k++) { await closeModals(p); await p.waitForTimeout(600); }
    ok(`${w}：新同學首頁先藏每日金句`, !(await vis(p, '#todayMission')));
    ok(`${w}：新同學第一天沒有加入主畫面跑馬燈`, !(await vis(p, '#a2hsBar')));
    await p.waitForFunction(() => document.getElementById('letterNote').classList.contains('show'), null, { timeout: 12000 }).catch(() => {});
    ok(`${w}：歡迎信通知跳出`, await p.evaluate(() => document.getElementById('letterNote').classList.contains('show')));
    if (w === 390) await shot(p, 'home390');
    await p.click('#letterNoteOpen'); await p.waitForTimeout(400);
    ok(`${w}：歡迎信有開始練習按鈕`, await vis(p, '#letterModal .lp-start'));
    if (w < 500) ok(`${w}：開始練習按鈕不用捲就看得到`, await p.evaluate(() => { const b = document.querySelector('#letterModal .lp-start').getBoundingClientRect(), pp = document.querySelector('#letterModal .ltr-paper').getBoundingClientRect(); return b.bottom <= pp.bottom && b.top >= pp.top; }));
    if (w === 390) await shot(p, 'letter390');
    await p.click('#letterModal .lp-start'); await p.waitForTimeout(900);
    ok(`${w}：按開始練習到練習頁`, await p.evaluate(() => document.documentElement.dataset.page === 'quiz') && await vis(p, '#startQuiz') && await p.evaluate(() => document.getElementById('letterModal').classList.contains('hidden')));
    // 做完第一回合
    await p.click('#startQuiz');
    for (let i = 0; i < 40 && !(await vis(p, '#quizResult')); i++) {
      const before = await p.evaluate(() => quizIdx);
      const info = await p.evaluate(() => { const q = quizQs[quizIdx]; return { n: q.opts ? q.opts.length : 0, a: q.ans }; });
      if (info.n >= 2) await p.locator('#qOpts .opt').nth(info.a).click(); else await p.evaluate(() => { const n = document.getElementById('qNext'); if (n) n.click(); });
      for (let t = 0; t < 40; t++) { if (await p.evaluate(b => quizIdx !== b || !document.getElementById('quizResult').classList.contains('hidden'), before)) break; await closeModals(p); await p.waitForTimeout(200); if (t === 20) await p.evaluate(() => { const n = document.getElementById('qNext'); if (n && n.getClientRects().length) n.click(); }); }
    }
    ok(`${w}：做完第一回合`, await vis(p, '#quizResult'));
    await p.waitForTimeout(500);
    ok(`${w}：第一回合後恢復一般首頁`, await p.evaluate(() => !document.body.classList.contains('ma-newbie') && localStorage.getItem('ma-newbie') === null));
    await p.waitForTimeout(2500); await closeModals(p);
    ok(`${w}：第一回合後照舊打開加入主畫面說明`, await p.evaluate(() => localStorage.getItem('monsterAcademyA2hsNewShown') === '1'));
    await closeModals(p);
    await p.click('.nav-in a[href="#top"]'); await p.waitForTimeout(500);
    ok(`${w}：每日金句回來了`, await vis(p, '#todayMission'));
    await p.waitForTimeout(3200);
    await p.reload(); await p.waitForFunction(() => window.__entryReady); await p.waitForTimeout(1200); await closeModals(p);
    ok(`${w}：舊同學重新整理仍看到每日金句`, await vis(p, '#todayMission'));
    ok(`${w}：首頁沒有橫向捲動`, await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1));
  } catch (e) { ok(`${w}：測試流程跑完`, false, e.message.split('\n')[0]); }
  await ctx.close();
}
await browser.close(); server.close();
if (bad.length) { console.log('\n沒過：\n- ' + bad.join('\n- ')); process.exit(1); }
console.log('\n全部通過');
