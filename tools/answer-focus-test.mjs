// 暫時測試（不進 main）：作答專心模式、首次進站彈窗、加入主畫面只列本機步驟、雲端引導時機
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
const { chromium, devices } = createRequire(import.meta.url)(process.env.PLAYWRIGHT || 'playwright');

const types = { html: 'text/html', js: 'text/javascript', css: 'text/css', webp: 'image/webp', png: 'image/png', svg: 'image/svg+xml', jpg: 'image/jpeg', webmanifest: 'application/manifest+json' };
const root = process.cwd();
const server = http.createServer((q, r) => {
  const p = path.join(root, decodeURIComponent(new URL(q.url, 'http://x').pathname).replace(/\/$/, '/index.html'));
  if (!p.startsWith(root + path.sep) || !fs.existsSync(p)) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { 'content-type': types[p.split('.').pop()] || 'application/octet-stream' }); fs.createReadStream(p).pipe(r);
}).listen(0);
await new Promise(r => server.once('listening', r));
const url = `http://localhost:${server.address().port}/`;
const bad = [], ok = (name, pass, info = '') => { console.log(pass ? '✓' : '✗', name, info); if (!pass) bad.push(`${name} ${info}`.trim()); };
const shots = [];
async function shot(p, name) {
  const b = await p.screenshot({ type: 'jpeg', quality: 45 });
  shots.push([name, b.toString('base64')]);
}
const iphoneUA = devices['iPhone 13'].userAgent;

const browser = await chromium.launch();
async function newUser(w, h, ua) {
  const ctx = await browser.newContext({ viewport: { width: w, height: h }, locale: 'zh-TW', timezoneId: 'Asia/Taipei', reducedMotion: 'reduce', userAgent: ua, isMobile: w < 500, hasTouch: w < 500 });
  await ctx.route(u => !u.href.startsWith(url), r => r.abort());
  const p = await ctx.newPage(); p.setDefaultTimeout(8000);
  p.on('pageerror', e => ok(`${w}：沒有程式錯誤`, false, e.message));
  await p.goto(url); await p.waitForFunction(() => window.__entryReady);
  await p.click('#formalStart'); await p.waitForTimeout(700);
  await p.click('#gateGrades button:nth-child(3)'); await p.click('#gatePets button:nth-child(2)'); await p.click('#gateStart');
  return { ctx, p };
}
const closeModals = p => p.evaluate(() => { for (const id of ['levelupOk', 'rewardModalOk', 'streakPopOk']) { const e = document.getElementById(id); if (e && e.getClientRects().length) e.click(); } });
const qTop = p => p.evaluate(() => {
  const nav = document.querySelector('nav[aria-label="主選單"]').getBoundingClientRect();
  return { top: Math.round(document.getElementById('quizPlay').getBoundingClientRect().top), nav: Math.round(nav.bottom), vh: innerHeight };
});

for (const [w, h] of [[390, 844], [320, 640], [1280, 800]]) {
  const ua = w < 500 ? iphoneUA : undefined;
  const { ctx, p } = await newUser(w, h, ua);
  await p.waitForTimeout(4500);
  ok(`${w}：開始學習後沒有雲端註冊視窗`, !(await p.isVisible('#cloudGuideBox')));
  ok(`${w}：開始學習後沒有加入主畫面說明`, !(await p.isVisible('#a2hsPanel')));
  await shot(p, `${w}-1-進站後首頁`);

  // 今日任務
  await p.click('[data-mission="1"]'); await p.waitForTimeout(900); await closeModals(p);
  ok(`${w}：作答中收起子選單方塊`, await p.evaluate(() => document.body.classList.contains('ma-answering') && !document.getElementById('pgSubs').getClientRects().length));
  ok(`${w}：作答中收起難度說明`, await p.evaluate(() => !document.querySelector('#quiz [data-diff-line]').getClientRects().length));
  await p.evaluate(() => scrollTo(0, 0)); await p.waitForTimeout(200);
  const t0 = await p.evaluate(() => Math.round(document.getElementById('qText').getBoundingClientRect().bottom));
  ok(`${w}：頁首時題目在第一個畫面內`, t0 < h * 0.6, `題目底 ${t0}px／畫面 ${h}px`);
  await shot(p, `${w}-2-今日任務第一題`);

  // 答錯兩題：先捲到下面再按下一題
  for (let k = 0; k < 2; k++) {
    const wrong = await p.evaluate(() => (quizQs[quizIdx].ans + 1) % quizQs[quizIdx].opts.length);
    await p.locator('#qOpts .opt').nth(wrong).click(); await p.waitForTimeout(300); await closeModals(p);
    await p.evaluate(() => document.getElementById('qNext').scrollIntoView({ block: 'end' })); await p.waitForTimeout(200);
    await p.click('#qNext'); await p.waitForTimeout(900);
    const pos = await qTop(p);
    ok(`${w}：第 ${k + 1} 次換題後作答區在主選單下方`, pos.top >= pos.nav - 6 && pos.top <= pos.vh * 0.45, JSON.stringify(pos));
  }
  const hint = await p.evaluate(() => { const e = document.querySelector('#qHintRow .stuck-help') || document.getElementById('qHintRow'); const r = e.getBoundingClientRect(); return { top: Math.round(r.top), bottom: Math.round(r.bottom), vh: innerHeight, txt: e.innerText.slice(0, 30) }; });
  ok(`${w}：連錯 2 題的小怪獸提示在畫面內`, hint.top >= 0 && hint.bottom <= hint.vh && /提示/.test(hint.txt), JSON.stringify(hint));
  await shot(p, `${w}-3-連錯兩題換題後`);

  // 做完這一輪
  for (let i = 0; i < 40 && !(await p.isVisible('#quizResult')); i++) {
    const before = await p.evaluate(() => quizIdx);
    await p.locator('#qOpts .opt').nth(await p.evaluate(() => quizQs[quizIdx].ans)).click();
    for (let t = 0; t < 40; t++) {
      if (await p.evaluate(b => quizIdx !== b || !document.getElementById('quizResult').classList.contains('hidden'), before)) break;
      await closeModals(p); await p.waitForTimeout(200);
    }
  }
  ok(`${w}：做完一回合看到成績`, await p.isVisible('#quizResult'));
  ok(`${w}：看成績時子選單方塊恢復`, await p.evaluate(() => !document.body.classList.contains('ma-answering')));
  for (let t = 0; t < 25 && !(await p.isVisible('#a2hsPanel')); t++) { await closeModals(p); await p.waitForTimeout(400); }
  ok(`${w}：完成第一回合後才出現加入主畫面說明`, await p.isVisible('#a2hsPanel'));
  if (ua) {
    ok(`${w}：iPhone 只列 iPhone 步驟`, await p.isVisible('#a2hsIos') && !(await p.isVisible('#a2hsAndroid')));
    await shot(p, `${w}-4-加入主畫面（iPhone）`);
    await p.click('.a2hs-other'); ok(`${w}：可以點開另一種做法`, await p.isVisible('#a2hsAndroid'));
  } else {
    ok(`${w}：電腦兩種都列`, await p.isVisible('#a2hsIos') && await p.isVisible('#a2hsAndroid'));
    await shot(p, `${w}-4-加入主畫面（電腦）`);
  }
  await p.evaluate(() => document.getElementById('a2hsOk').click());
  ok(`${w}：雲端註冊視窗還沒出現`, !(await p.isVisible('#cloudGuideBox')));

  // 挑戰
  await p.click('.nav-in a[href="#challenge"]'); await p.waitForTimeout(500);
  await p.click('#chDailyStart'); await p.waitForTimeout(700); await closeModals(p);
  ok(`${w}：挑戰作答中收起子選單和難度說明`, await p.evaluate(() => document.body.classList.contains('ma-answering-ch') && !document.getElementById('pgSubs').getClientRects().length && !document.querySelector('#challenge [data-diff-line]').getClientRects().length));
  await shot(p, `${w}-5-挑戰作答`);
  await p.click('#chQuit').catch(() => {}); await p.waitForTimeout(400);

  // 家長第一次進家長專區（解鎖後）才跳雲端引導
  await p.click('.nav-in a[href="#parents"]'); await p.fill('#parentSetupCode', '2468'); await p.fill('#parentSetupCode2', '2468'); await p.click('#parentSetupSave');
  await p.waitForTimeout(1500);
  ok(`${w}：家長解鎖後出現雲端備份引導`, await p.isVisible('#cloudGuideBox'));
  await shot(p, `${w}-6-家長專區雲端引導`);
  await p.click('#cloudGuideSkip'); await p.waitForTimeout(300);
  await p.click('.parent-back, [data-parent-back], #parentBack').catch(() => {});
  await ctx.close();
}

// 練滿 3 天：孩子端提醒一次
{
  const { ctx, p } = await newUser(390, 844, iphoneUA);
  await p.waitForTimeout(1500);
  await p.evaluate(() => { for (let i = 2; i >= 0; i--) { const d = new Date(); d.setDate(d.getDate() - i); LS.days[dayKeyOf(d)] = 3; } });
  await p.waitForTimeout(3500);
  await p.reload(); await p.waitForFunction(() => window.__entryReady);
  let seen = false; for (let t = 0; t < 20 && !seen; t++) { await p.waitForTimeout(500); seen = await p.isVisible('#cloudGuideBox'); }
  ok('練滿 3 天後出現雲端備份引導', seen);
  await p.click('#cloudGuideSkip').catch(() => {}); await p.reload(); await p.waitForFunction(() => window.__entryReady); await p.waitForTimeout(5500);
  ok('略過後不再出現', !(await p.isVisible('#cloudGuideBox')));
  await ctx.close();
}
// 舊玩家（建檔時沒有「待提醒」）不跳
{
  const { ctx, p } = await newUser(390, 844, iphoneUA);
  await p.evaluate(() => { localStorage.removeItem('ma-cloud-guide-pending'); localStorage.removeItem('monsterAcademyA2hsPending'); for (let i = 5; i >= 0; i--) { const d = new Date(); d.setDate(d.getDate() - i); LS.days[dayKeyOf(d)] = 3; } });
  await p.waitForTimeout(3500); await p.reload(); await p.waitForFunction(() => window.__entryReady); await p.waitForTimeout(6000);
  ok('舊玩家不跳雲端引導', !(await p.isVisible('#cloudGuideBox')));
  await ctx.close();
}

await browser.close(); server.close();
for (const [n, b] of shots) { console.log(`=====SHOT ${n}=====`); console.log(b); console.log('=====END====='); }
console.log(bad.length ? `\n${bad.length} 項沒過` : '\n全部通過');
process.exit(bad.length ? 1 : 0);
