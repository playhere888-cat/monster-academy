// 暫時功能測試（不進 main）
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path';
import { createRequire } from 'node:module';
const { chromium } = createRequire(import.meta.url)('playwright');
const root = process.cwd();
const types = { html: 'text/html', js: 'text/javascript', css: 'text/css', webp: 'image/webp', png: 'image/png', svg: 'image/svg+xml', jpg: 'image/jpeg', json:'application/json', webmanifest:'application/manifest+json' };
const server = http.createServer((q, r) => { const p = path.join(root, decodeURIComponent(new URL(q.url, 'http://x').pathname).replace(/\/$/, '/index.html'));
  if (!p.startsWith(root + path.sep) || !fs.existsSync(p)) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { 'content-type': types[p.split('.').pop()] || 'application/octet-stream' }); fs.createReadStream(p).pipe(r); }).listen(0);
await new Promise(r => server.once('listening', r));
const url = `http://localhost:${server.address().port}/`;
const bad = []; const log = s => fs.writeSync(1, s + '\n');
const ok = (n, pass, info = '') => { log((pass ? '✓ ' : '✗ ') + n + ' ' + info); if (!pass) bad.push(n + ' ' + info); };
const shot = async (p, name) => { const b = await p.screenshot({ type: 'jpeg', quality: 35 }); fs.writeFileSync('/tmp/shots/' + name + '.jpg', b); };
fs.mkdirSync('/tmp/shots', { recursive: true });
const IOS = 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1';
const browser = await chromium.launch();
const CLOSE = ['levelupOk', 'rewardModalOk', 'cloudGuideSkip', 'streakPopOk'];
for (const [w, h, ua] of [[390, 844, IOS], [320, 640, IOS], [1280, 800, null]]) {
  const T = `[${w}]`;
  const ctx = await browser.newContext({ viewport: { width: w, height: h }, locale: 'zh-TW', timezoneId: 'Asia/Taipei', reducedMotion: 'reduce', ...(ua ? { userAgent: ua, isMobile: true, hasTouch: true } : {}) });
  await ctx.route(u => !u.href.startsWith(url), r => r.abort());
  const p = await ctx.newPage(); p.setDefaultTimeout(8000);
  const errs = [];
  p.on('pageerror', e => errs.push(e.message));
  p.on('console', m => { if (m.type() === 'error' && !/net::ERR_FAILED|Failed to load resource/.test(m.text())) errs.push('console ' + m.text().slice(0, 160)); });
  p.on('response', r => { if (r.status() >= 400 && r.url().startsWith(url)) errs.push('404 ' + r.url().replace(url, '')); });
  p.on('dialog', d => d.dismiss().catch(() => {}));
  const closeAll = () => p.evaluate(ids => { for (const id of ids) { const e = document.getElementById(id); if (e && e.getClientRects().length) e.click(); } }, CLOSE);
  try {
    await p.goto(url); await p.waitForFunction(() => window.__entryReady, null, { timeout: 30000 });
    if (w === 390) { await p.waitForFunction(() => window.__bankExtraLoaded, null, { timeout: 90000 });
      const bk = await p.evaluate(() => { let n = 0; for (const g in BANK) for (const s in BANK[g]) n += BANK[g][s].length; return { n, v95: window.__bankV95Added, v115: window.__bankV115Added, v94: window.__bankV94Added }; });
      ok(T + ' 新題庫有併入', bk.v95 > 0 && bk.v115 > 0 && bk.v94 > 0, JSON.stringify(bk)); }
    ok(T + ' 60 號檔已載入', await p.evaluate(() => typeof window.__maBringIntoView === 'function'));
    await p.click('#formalStart'); await p.waitForTimeout(800);
    await p.click('#gateGrades button:nth-child(3)'); await p.fill('#gateName', '測試'); await p.click('#gatePets button:nth-child(1)'); await p.click('#gateStart');
    await p.waitForTimeout(1500); await closeAll();
    ok(T + ' 開始學習後不立刻跳加入主畫面', !(await p.isVisible('#a2hsPanel')));
    ok(T + ' 新玩家有保護卡', await p.evaluate(() => typeof LS !== 'undefined' && LS.shield && LS.shield.n >= 1));
    await p.click('.nav-in a[href="#quiz"]'); await p.waitForTimeout(300);
    ok(T + ' 練習頁上方方塊選單看得到', await p.isVisible('#pgSubs'));
    await p.click('#startQuiz'); await p.waitForTimeout(400); await closeAll();
    ok(T + ' 作答中收起上方方塊', !(await p.isVisible('#pgSubs')) && await p.evaluate(() => document.body.classList.contains('ma-answering')));
    // 連錯兩題
    for (let k = 0; k < 2; k++) {
      const wrong = await p.evaluate(() => { const a = quizQs[quizIdx].ans; return a === 0 ? 1 : 0; });
      await p.locator('#qOpts .opt').nth(wrong).click(); await p.waitForTimeout(300); await closeAll();
      if (await p.isVisible('#qNext')) { await p.evaluate(() => window.scrollTo(0, document.body.scrollHeight)); await p.click('#qNext'); await p.waitForTimeout(700); }
    }
    ok(T + ' 連錯 2 題出現小怪獸提示', await p.isVisible('#quizPlay .stuck-help'));
    const pos = await p.evaluate(() => { const qt = document.querySelector('#quizPlay .qtext'), hp = document.querySelector('#quizPlay .stuck-help'); const r = qt.getBoundingClientRect(), r2 = hp ? hp.getBoundingClientRect() : null; return { qt: Math.round(r.top), help: r2 ? [Math.round(r2.top), Math.round(r2.bottom)] : null, vh: innerHeight }; });
    ok(T + ' 換題後題目在畫面內', pos.qt >= 0 && pos.qt < pos.vh * 0.6, JSON.stringify(pos));
    ok(T + ' 提示框在畫面內', pos.help && pos.help[0] >= 0 && pos.help[1] <= pos.vh + 2, JSON.stringify(pos));
    if (w === 390) await shot(p, 'hint390');
    // 刪一個答案按鈕
    const del = p.locator('#quizPlay .stuck-help button').filter({ hasText: /刪/ });
    if (await del.count()) { const before = await p.locator('#qOpts .opt:visible').count(); await del.first().click(); await p.waitForTimeout(300); const after = await p.locator('#qOpts .opt:visible').count(); ok(T + ' 刪掉一個答案', after === before - 1 || await p.locator('#qOpts .opt[disabled], #qOpts .opt.removed, #qOpts .opt.gone').count() > 0, `${before}->${after}`); }
    // 答完這一回合
    for (let i = 0; i < 40 && !(await p.isVisible('#quizResult')); i++) {
      const before = await p.evaluate(() => quizIdx);
      await p.locator('#qOpts .opt').nth(await p.evaluate(() => quizQs[quizIdx].ans)).click();
      for (let t = 0; t < 40; t++) { if (await p.evaluate(b => quizIdx !== b || !document.getElementById('quizResult').classList.contains('hidden'), before)) break; await closeAll(); await p.waitForTimeout(200); }
    }
    ok(T + ' 回合結束', await p.isVisible('#quizResult'));
    let a2 = false; for (let t = 0; t < 40 && !a2; t++) { await closeAll(); await p.waitForTimeout(250); a2 = await p.isVisible('#a2hsPanel'); }
    ok(T + ' 第一回合後跳加入主畫面', a2, await p.evaluate(() => JSON.stringify({ pend: localStorage.getItem('monsterAcademyA2hsPending'), shown: localStorage.getItem('monsterAcademyA2hsNewShown'), lv: !!document.querySelector('#levelup:not(.hidden)') })));
    if (w === 390) { ok(T + ' 只列 iPhone 步驟', await p.evaluate(() => document.getElementById('a2hsPanel').classList.contains('only-mine'))); await shot(p, 'a2hs390'); }
    await p.evaluate(() => { const e = document.getElementById('a2hsOk'); if (e) e.click(); });
    await p.waitForTimeout(400);
    ok(T + ' 回合結束後恢復上方方塊', await p.isVisible('#pgSubs'));
    // 家長專區（示範模式，不輸入密碼）
    await p.waitForTimeout(3300);
    await p.goto(url + '?parent=1&demo=1'); await p.waitForFunction(() => window.__entryReady, null, { timeout: 30000 }); await p.waitForTimeout(1500); await closeAll();
    await p.evaluate(() => { if (window.__openParentPage) window.__openParentPage('overview') }); await p.waitForTimeout(800);
    const pv = await p.evaluate(() => { const vis = e => !!e && e.getClientRects().length > 0 && getComputedStyle(e).visibility !== 'hidden';
      const txt = document.body.innerText; return { weekly: vis(document.getElementById('weeklySummary')), locks: [...document.querySelectorAll('.sub-lock,.lock-veil,.sub-locked,[data-locked]')].filter(vis).length, trial: (txt.match(/.{0,20}試閱.{0,20}/g) || []).slice(0, 5), cloud: vis(document.getElementById('cloudGuide')) }; });
    const wk = await p.evaluate(() => { const c = document.getElementById('weeklySummary'); if (!c) return 'none'; let hid = ''; for (let e = c; e && e !== document.body; e = e.parentElement) { if (getComputedStyle(e).display === 'none') { hid = (e.id || e.className); break; } } return JSON.stringify({ parent: c.parentElement && (c.parentElement.id || c.parentElement.className), hid, txt: c.innerText.slice(0, 40), body: document.body.className }); });
    ok(T + ' 家長總覽有本週摘要', pv.weekly, wk);
    if (w === 390) { await p.evaluate(() => { const c = document.getElementById('weeklySummary'); if (c) c.scrollIntoView(); }); await p.waitForTimeout(300); await shot(p, 'weekly390'); }
    ok(T + ' 家長頁沒有鎖頭', pv.locks === 0, String(pv.locks));
    ok(T + ' 家長頁畫面沒有試閱字樣', !pv.trial.length, JSON.stringify(pv.trial));
    if (w === 390) await shot(p, 'parent390');
    // 真的家長模式（測試瀏覽器裡設密碼）
    await p.goto(url); await p.waitForFunction(() => window.__entryReady, null, { timeout: 30000 }); await p.waitForTimeout(1500); await closeAll();
    const un = await p.evaluate(() => { try { setParentPassword('1234'); if (typeof renderAdminLock === 'function') renderAdminLock(); window.__openParentPage('overview'); return 'ok' } catch (e) { return e.message } });
    await p.waitForTimeout(800);
    const wk2 = await p.evaluate(() => { const c = document.getElementById('weeklySummary'); return !!c && c.getClientRects().length > 0 && /本週學習摘要/.test(c.innerText) && /題/.test(c.innerText); });
    ok(T + ' 家長解鎖後看得到本週摘要', wk2, un);
    const tr = await p.evaluate(() => (document.getElementById('parents').innerText.match(/.{0,20}試閱.{0,20}/g) || []).slice(0, 4));
    ok(T + ' 家長頁（解鎖）沒有試閱字樣', !tr.length, JSON.stringify(tr));
    if (w === 390) { await p.evaluate(() => { const c = document.getElementById('weeklySummary'); if (c) c.scrollIntoView(); }); await p.waitForTimeout(300); await shot(p, 'weeklyReal390'); }
    const lineHref = await p.evaluate(() => { const a = document.getElementById('weeklyLine'); return a ? a.href : '' });
    ok(T + ' LINE 分享網址', /^https:\/\/line\.me\/R\/share\?text=/.test(lineHref), lineHref.slice(0, 60));
    const ht = await p.evaluate(() => document.documentElement.scrollWidth - innerWidth);
    ok(T + ' 沒有橫向溢出', ht <= 1, String(ht));
  } catch (e) { ok(T + ' 流程跑完', false, e.message.split('\n')[0]); await shot(p, 'fail' + w).catch(() => {}); }
  ok(T + ' 沒有程式錯誤或 404', !errs.length, errs.slice(0, 6).join(' | '));
  await ctx.close();
}
await browser.close(); server.close();
log(bad.length ? `\n${bad.length} 項沒過` : '\n全部通過');
process.exit(bad.length ? 1 : 0);
