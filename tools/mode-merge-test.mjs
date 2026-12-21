// 暫時測試（不進 main）：合併重複模式（63 號檔）＋玩法分化回歸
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
async function shot(p, name) { const b = await p.screenshot({ type: 'jpeg', quality: 45 }); shots.push([name, b.toString('base64')]); }
const iphoneUA = devices['iPhone 13'].userAgent;
const browser = await chromium.launch();
const closeModals = p => p.evaluate(() => { for (const id of ['levelupOk', 'rewardModalOk', 'streakPopOk', 'a2hsOk', 'cloudGuideSkip']) { const e = document.getElementById(id); if (e && e.getClientRects().length) e.click(); } });

for (const [w, h] of [[390, 844], [320, 640], [1280, 800]]) {
  const ctx = await browser.newContext({ viewport: { width: w, height: h }, locale: 'zh-TW', timezoneId: 'Asia/Taipei', reducedMotion: 'reduce', userAgent: w < 500 ? iphoneUA : undefined, isMobile: w < 500, hasTouch: w < 500 });
  await ctx.route(u => !u.href.startsWith(url), r => r.abort());
  const p = await ctx.newPage(); p.setDefaultTimeout(8000);
  p.on('pageerror', e => ok(`${w}：沒有程式錯誤`, false, e.message));
  await p.goto(url); await p.waitForFunction(() => window.__entryReady);
  await p.click('#formalStart'); await p.waitForTimeout(700);
  await p.click('#gateGrades button:nth-child(3)'); await p.fill('#gateName', '測試'); await p.click('#gatePets button:nth-child(2)'); await p.click('#gateStart');
  await p.waitForTimeout(3000); await closeModals(p);

  // 挑戰頁：沒有每日分頁、預設闖關
  await p.click('.nav-in a[href="#challenge"]'); await p.waitForTimeout(500);
  const tabs = await p.evaluate(() => [...document.querySelectorAll('#modeTabs .mode-tab')].filter(t => t.getClientRects().length).map(t => t.dataset.mode));
  ok(`${w}：挑戰頁只剩闖關和計時`, tabs.join() === 'stage,timed', tabs.join());
  ok(`${w}：預設闖關地圖`, await p.isVisible('#chStageMap') && await p.evaluate(() => chMode === 'stage'));
  ok(`${w}：小標籤改名`, /闖關挑戰/.test(await p.textContent('#pgSubs')));
  ok(`${w}：沒有左右超出畫面（挑戰頁）`, await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1));
  if (w !== 1280) await shot(p, `${w}-1-挑戰頁`);

  // 今日任務 → 加分回合
  await p.click('.nav-in a[href="#top"]'); await p.waitForTimeout(500); await closeModals(p);
  await p.click('[data-mission="1"]'); await p.waitForTimeout(1000); await closeModals(p);
  let guard = 0;
  while (!(await p.isVisible('#quizResult')) && guard++ < 40) {
    await closeModals(p);
    const clicked = await p.evaluate(() => {
      const q = quizQs[quizIdx]; if (!q || quizAnswered) return false;
      const o = document.querySelectorAll('#qOpts .opt'); if (!o[q.ans]) return false; o[q.ans].click(); return true;
    });
    await p.waitForTimeout(clicked ? 1500 : 600);
  }
  ok(`${w}：今日任務做完`, await p.isVisible('#quizResult'), `${guard} 輪`);
  ok(`${w}：成績畫面有加分回合`, await p.isVisible('#mmBonus'), await p.textContent('#mmBonus').catch(() => ''));
  if (w !== 1280) await shot(p, `${w}-2-任務完成加分回合`);
  await p.click('#mmBonus'); await p.waitForTimeout(1200); await closeModals(p);
  ok(`${w}：加分回合開的是每日挑戰`, await p.isVisible('#chPlay') && /每日挑戰/.test(await p.textContent('#chMeta')), await p.textContent('#chMeta'));
  guard = 0; const seen = {};
  while (await p.evaluate(() => !document.getElementById('chPlay').classList.contains('hidden')) && guard++ < 20) {
    const f = await p.evaluate(() => { const b = document.getElementById('pvBox'); return !b ? 'choice' : b.querySelector('.pv-tf') ? 'tf' : b.querySelector('.pv-fill') ? 'fill' : 'match'; });
    seen[f] = 1;
    await p.evaluate(f => {
      const q = ch.qs[ch.idx];
      if (f === 'tf') { const c = document.querySelector('.pv-claim b').textContent.trim(); document.querySelector(c === String(q.opts[q.ans]).trim() ? '.pv-yes' : '.pv-no').click(); }
      else if (f === 'fill') { document.getElementById('pvFill').value = String(window.__playVariety.numInfo(q).num); document.getElementById('pvFillGo').click(); }
      else if (f === 'match') { for (let k = 0; k < 3; k++) { document.querySelector(`.pv-left[data-l="${k}"]`).click(); document.querySelector(`.pv-right[data-r="${k}"]`).click(); } }
      else document.querySelectorAll('#chOpts .opt')[q.ans].click();
    }, f);
    await p.waitForTimeout(f === 'match' ? 2200 : 1600); await closeModals(p);
  }
  ok(`${w}：加分回合有新題型`, Object.keys(seen).some(k => k !== 'choice'), JSON.stringify(seen));
  ok(`${w}：加分回合有結算並記錄每日完成`, await p.isVisible('#chResult') && await p.evaluate(() => !!dailyDone[todayKey() + '-' + chGrade]));
  await p.click('#chBack'); await p.waitForTimeout(400);
  ok(`${w}：回挑戰選單是闖關`, await p.evaluate(() => chMode === 'stage') && await p.isVisible('#chStageMap'));

  // 錯題本 → 打錯題魔王
  await p.evaluate(() => {
    const g = 3, pool = poolFor(g, '國語').slice(0, 4);
    pool.forEach(q => LS.wrong.unshift({ q: q.q, opts: q.opts.slice(), ans: q.ans, ex: q.ex || '', subj: '國語', grade: g, misses: 1, last: Date.now() }));
    renderWrongBook();
  });
  const n0 = await p.evaluate(() => LS.wrong.length);
  await p.click('.nav-in a[href="#monsterPlus"]'); await p.waitForTimeout(400);
  await p.click('[data-plus-tab="wrong"]'); await p.waitForTimeout(300);
  ok(`${w}：錯題本按鈕改成打錯題魔王`, /打錯題魔王/.test(await p.textContent('#wrongAll')));
  await p.click('#wrongAll'); await p.waitForTimeout(800);
  ok(`${w}：魔王血量＝題數`, new RegExp(`血量 ${n0} / ${n0}`).test(await p.textContent('#mmBossHud')), await p.textContent('#mmBossHud'));
  if (w !== 1280) await shot(p, `${w}-3-錯題魔王`);
  guard = 0;
  while (guard++ < 15) {
    const st = await p.evaluate(() => {
      if (!wrongCurrent) return 'end';
      if (wrongAnswered) return 'wait';
      const right = String(wrongCurrent.opts[wrongCurrent.ans]);
      const b = [...document.querySelectorAll('#wrongOpts .opt')].find(o => o.textContent.replace('★', '').trim() === right.trim());
      b.click(); return 'ans';
    });
    if (st === 'end') break;
    await p.waitForTimeout(1600); await closeModals(p);
  }
  const end = await p.textContent('#wrongPlay');
  ok(`${w}：全對打倒錯題魔王`, /打倒了錯題魔王/.test(end), end.slice(0, 60));
  ok(`${w}：答對的題移出錯題本`, await p.evaluate(() => LS.wrong.length) === 0 && await p.evaluate(() => LS.review.length) >= n0);
  if (w !== 1280) await shot(p, `${w}-4-魔王打倒`);
  // 單題重練不是魔王
  await p.evaluate(() => { const q = poolFor(3, '國語')[9]; LS.wrong.unshift({ q: q.q, opts: q.opts.slice(), ans: q.ans, ex: '', subj: '國語', grade: 3, misses: 1, last: Date.now() }); renderWrongBook(); });
  await p.evaluate(() => { const b = document.querySelector('[data-wrong-retry]'); if (b) b.click(); });
  await p.waitForTimeout(400);
  ok(`${w}：單題重練沒有魔王`, !(await p.isVisible('#mmBossHud')));

  // 進度碼還原後資料一樣
  const code = await p.evaluate(() => encodeProgress());
  ok(`${w}：進度碼可產生`, typeof code === 'string' && code.length > 100);
  await ctx.close();
}
await browser.close(); server.close();
for (const [name, b64] of shots) console.log(`SHOT ${name} ${b64}`);
console.log(bad.length ? `\n失敗 ${bad.length} 項：\n- ` + bad.join('\n- ') : '\n全部通過');
process.exitCode = bad.length ? 1 : 0;
