// 暫時的功能測試（2026-12-20 保護卡、卡關提示、本週摘要），在分支的 GitHub Actions 跑，合併前移除
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
const { chromium } = createRequire(import.meta.url)(process.env.PLAYWRIGHT || 'playwright');
const types = { html: 'text/html', js: 'text/javascript', css: 'text/css', webp: 'image/webp', png: 'image/png' };
const root = process.cwd();
const server = http.createServer((q, r) => {
  const p = path.join(root, decodeURIComponent(new URL(q.url, 'http://x').pathname).replace(/\/$/, '/index.html'));
  if (!p.startsWith(root + path.sep) || !fs.existsSync(p)) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { 'content-type': types[p.split('.').pop()] || 'application/octet-stream' }); fs.createReadStream(p).pipe(r);
}).listen(0);
await new Promise(r => server.once('listening', r));
const url = `http://localhost:${server.address().port}/`;
const bad = [], ok = (name, pass, info = '') => { console.log(pass ? '✓' : '✗', name, info); if (!pass) bad.push(`${name} ${info}`.trim()); };
fs.mkdirSync('shots', { recursive: true });
const browser = await chromium.launch();
for (const [w, h] of [[390, 844], [320, 640], [1280, 800]]) {
  const ctx = await browser.newContext({ viewport: { width: w, height: h }, locale: 'zh-TW', timezoneId: 'Asia/Taipei', reducedMotion: 'reduce' });
  await ctx.route(u => !u.href.startsWith(url), r => r.abort());
  const p = await ctx.newPage(); p.setDefaultTimeout(8000);
  p.on('pageerror', e => ok(`沒有程式錯誤（${w}）`, false, e.message));
  const shot = async name => p.screenshot({ path: `shots/${w}-${name}.jpg`, type: 'jpeg', quality: 55 });
  const closeAll = async () => { for (const id of ['levelupOk', 'rewardModalOk', 'a2hsOk', 'cloudGuideSkip', 'entryClose']) await p.evaluate(id => { const e = document.getElementById(id); if (e && e.getClientRects().length) e.click(); }, id); };
  await p.addLocatorHandler(p.locator('#a2hsPanel:not(.hidden)'), () => p.evaluate(() => document.getElementById('a2hsOk').click()));
  await p.addLocatorHandler(p.locator('#cloudGuideSkip'), () => p.evaluate(() => document.getElementById('cloudGuideSkip').click()));
  try {
    await p.goto(url); await p.waitForFunction(() => window.__entryReady);
    await p.click('#formalStart'); await p.waitForTimeout(900);
    await p.click('#gateGrades button:nth-child(3)'); await p.fill('#gateName', '測試'); await p.click('#gatePets button:nth-child(1)'); await p.click('#gateStart');
    await p.waitForTimeout(800); await closeAll();
    // 新玩家有 1 張保護卡，狀態列看得到
    ok(`新玩家有 1 張保護卡（${w}）`, await p.evaluate(() => LS.shield.n === 1 && /保護卡 ×1/.test(document.getElementById('learnStrip').innerText)));
    // 舊進度碼沒有 shield 也能還原，送 1 張
    ok(`舊進度碼還原送 1 張（${w}）`, await p.evaluate(() => { const d = decodeProgress(encodeProgress()); delete d.learn.shield; d.learn.days = {}; restoreProgress(encodeRawProgress(d)); return LS.shield.n === 1; }));
    // 斷一天：前 5 天有練、昨天沒練 → 自動用卡、連續不歸零、跳通知
    await p.evaluate(() => { LS.days = {}; for (let i = 2; i <= 6; i++) { const d = new Date(); d.setDate(d.getDate() - i); LS.days[dayKeyOf(d)] = 3; } LS.shield = { n: 1, used: {}, earned: '', ms: '', note: '' }; renderLearnStrip(); });
    ok(`斷一天用保護卡，連續天數保住（${w}）`, await p.evaluate(() => streakDays() === 5 && LS.shield.n === 0), await p.evaluate(() => streakDays() + '天/' + LS.shield.n + '張'));
    await p.evaluate(() => document.dispatchEvent(new Event('visibilitychange'))); for (let t = 0; t < 15 && !(await p.isVisible('#streakPop')); t++) { await closeAll(); await p.waitForTimeout(400); }
    ok(`跳出保護卡通知（${w}）`, await p.isVisible('#streakPop') && /保護卡/.test(await p.innerText('#streakPop')));
    await shot('1-shield-saved');
    await p.click('#streakPopOk'); await p.waitForTimeout(300);
    ok(`通知只跳一次（${w}）`, await p.evaluate(() => LS.shield.note === '') && !(await p.isVisible('#streakPop')));
    await p.evaluate(() => { const d = new Date(); d.setDate(d.getDate() - 1); });
    await p.click('.nav-in a[href="#top"]'); await p.waitForTimeout(400); await p.locator('#learnStrip').scrollIntoViewIfNeeded(); await p.locator('#learnStrip').screenshot({ path: `shots/${w}-2-learnstrip.jpg`, type: 'jpeg', quality: 55 });
    // 進度碼帶著保護卡狀態
    ok(`進度碼帶保護卡（${w}）`, await p.evaluate(() => { const d = decodeProgress(encodeProgress()); return d.learn.shield && Object.keys(d.learn.shield.used).length === 1; }));
    // 連續 7 天：前 6 天有練，今天第一題 → 慶祝＋保護卡
    await p.evaluate(() => { LS.days = {}; for (let i = 1; i <= 6; i++) { const d = new Date(); d.setDate(d.getDate() - i); LS.days[dayKeyOf(d)] = 3; } LS.shield = { n: 0, used: {}, earned: '', ms: '', note: '' }; });
    await p.click('.nav-in a[href="#quiz"]'); await p.click('.pg-sub[data-sub="quiz"]'); await p.click('#startQuiz');
    await p.locator('#qOpts .opt').nth(await p.evaluate(() => quizQs[quizIdx].ans)).click();
    for (let t = 0; t < 20 && !(await p.isVisible('#streakPop')); t++) { await closeAll(); await p.waitForTimeout(300); }
    ok(`連續 7 天跳慶祝（${w}）`, await p.isVisible('#streakPop') && /7 天/.test(await p.innerText('#streakPop')));
    ok(`連續 7 天送保護卡（${w}）`, await p.evaluate(() => LS.shield.n === 1));
    await shot('3-milestone');
    const idxBefore = await p.evaluate(() => quizIdx);
    await p.waitForTimeout(1500);
    ok(`慶祝畫面開著時不自動跳題（${w}）`, await p.evaluate(b => quizIdx === b, idxBefore));
    await p.click('#streakPopOk'); await p.waitForTimeout(1800); await closeAll();
    // 卡關提示：連錯兩題
    for (let k = 0; k < 2; k++) {
      await p.waitForFunction(() => !quizAnswered);
      await p.locator('#qOpts .opt').nth(await p.evaluate(() => (quizQs[quizIdx].ans + 1) % quizQs[quizIdx].opts.length)).click();
      ok(`答錯${k + 1}題後還沒有卡關提示（${w}）`, (await p.locator('#qHintRow .stuck-help').count()) === 0);
      await p.click('#qNext'); await p.waitForTimeout(300);
    }
    ok(`連錯兩題跳小怪獸提示（${w}）`, await p.isVisible('#qHintRow .stuck-help'));
    const hint = await p.innerText('#qHintRow .stuck-help'); console.log('  提示：', hint.replace(/\n/g, ' / '), '｜題目：', await p.innerText('#qText'));
    const cutN = await p.locator('#qHintRow .sh-cut').count();
    if (cutN) {
      await p.click('#qHintRow .sh-cut');
      ok(`刪掉的是錯的答案（${w}）`, await p.evaluate(() => { const o = [...document.querySelectorAll('#qOpts .opt')]; const c = o.filter(x => x.classList.contains('opt-cut')); return c.length === 1 && o.indexOf(c[0]) !== quizQs[quizIdx].ans; }));
    }
    await shot('4-stuck-hint');
    await p.locator('#qOpts .opt').nth(await p.evaluate(() => quizQs[quizIdx].ans)).click();
    await p.waitForTimeout(1800); await closeAll();
    ok(`答對後提示歸零（${w}）`, (await p.locator('#qHintRow .stuck-help').count()) === 0 && await p.evaluate(() => window.__stuckHint.miss.qOpts === 0));
    ok(`沒有左右超出畫面（${w}）`, await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
    // 數學提示內容
    console.log('  數學提示樣本：', await p.evaluate(() => ['小明有 12 顆糖，平分給 3 人，每人幾顆？', '每盒 6 顆，4 盒共有幾顆？', '小華有 20 元，用掉 8 元，還剩多少元？', '長方形長 5 公分、寬 3 公分，周長是多少？'].map(q => window.__stuckHint.stepHint({ q, subj: '數學' }, 3)).join(' ｜ ')));
    // 本週摘要
    await p.evaluate(() => { LS.days = {}; for (let i = 0; i < 5; i++) { const d = new Date(); d.setDate(d.getDate() - i); LS.days[dayKeyOf(d)] = 12; } for (let i = 1; i <= 9; i++) { const d = new Date(); d.setDate(d.getDate() - i); LS.days[dayKeyOf(d)] = LS.days[dayKeyOf(d)] || (i > 6 ? 8 : 0); if (!LS.days[dayKeyOf(d)]) delete LS.days[dayKeyOf(d)]; } const S = [['國語', 0.85, 20], ['數學', 0.92, 25], ['英文', 0.6, 15]]; LS.answerLog = []; S.forEach(([s, r, n]) => { for (let i = 0; i < n; i++) LS.answerLog.push({ t: Date.now() - i * 3600e3, subj: s, right: i < Math.round(n * r), q: 'x' }); }); LS.answerLog.sort((a, b) => b.t - a.t); });
    await p.click('.nav-in a[href="#parents"]'); await p.fill('#parentSetupCode', '2468'); await p.fill('#parentSetupCode2', '2468'); await p.click('#parentSetupSave');
    await p.waitForTimeout(500);
    await p.click('.pg-btn[data-cat="overview"]'); await p.waitForTimeout(300);
    ok(`總覽有本週學習摘要（${w}）`, await p.isVisible('#weeklySummary'));
    const href = await p.getAttribute('#weeklyLine', 'href');
    ok(`LINE 分享網址（${w}）`, href.startsWith('https://line.me/R/share?text=') && decodeURIComponent(href).includes('本週學習摘要'));
    console.log('  分享文字：\n' + decodeURIComponent(href.split('text=')[1]));
    await p.locator('#weeklySummary').scrollIntoViewIfNeeded();
    await shot('5-weekly');
    await p.locator('#weeklySummary').screenshot({ path: `shots/${w}-6-weekly-card.jpg`, type: 'jpeg', quality: 55 });
    ok(`家長頁沒有左右超出（${w}）`, await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
  } catch (e) { ok(`流程中斷（寬 ${w}）`, false, e.message.split('\n').slice(0, 3).join(' ')); await shot('error'); }
  await ctx.close();
}
await browser.close(); server.close();
for (const f of fs.readdirSync('shots')) { if (!/^(390|320)-/.test(f)) continue; const b = fs.readFileSync('shots/' + f).toString('base64'); for (let i = 0; i < b.length; i += 4000) console.log(`B64|${f}|${b.slice(i, i + 4000)}`); }
if (bad.length) { console.log('\n功能測試沒過：\n- ' + [...new Set(bad)].join('\n- ')); process.exit(1); }
console.log('功能測試全部通過');
