// 暫時測試（不進 main）：挑戰玩法分化（62 號檔）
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

async function newUser(w, h, grade) {
  const ctx = await browser.newContext({ viewport: { width: w, height: h }, locale: 'zh-TW', timezoneId: 'Asia/Taipei', reducedMotion: 'reduce', userAgent: w < 500 ? iphoneUA : undefined, isMobile: w < 500, hasTouch: w < 500 });
  await ctx.route(u => !u.href.startsWith(url), r => r.abort());
  const p = await ctx.newPage(); p.setDefaultTimeout(8000);
  p.on('pageerror', e => ok(`${w}：沒有程式錯誤`, false, e.message));
  await p.goto(url); await p.waitForFunction(() => window.__entryReady);
  await p.click('#formalStart'); await p.waitForTimeout(700);
  await p.click(`#gateGrades button:nth-child(${grade})`); await p.fill('#gateName', '測試'); await p.click('#gatePets button:nth-child(2)'); await p.click('#gateStart');
  await p.waitForTimeout(2500);
  return { ctx, p };
}
const closeModals = p => p.evaluate(() => { for (const id of ['levelupOk', 'rewardModalOk', 'streakPopOk', 'a2hsOk', 'cloudGuideSkip']) { const e = document.getElementById(id); if (e && e.getClientRects().length) e.click(); } });
const fmtNow = p => p.evaluate(() => {
  const b = document.getElementById('pvBox'); if (!b) return 'choice';
  return b.querySelector('.pv-tf') ? 'tf' : b.querySelector('.pv-fill') ? 'fill' : b.querySelector('.pv-match') ? 'match' : '?';
});
/* 依題型作答；right=true 答對、false 答錯 */
async function answer(p, right) {
  const f = await fmtNow(p);
  await p.evaluate(([f, right]) => {
    const q = ch.qs[ch.idx], at = String(q.opts[q.ans]).trim();
    if (f === 'tf') {
      const claim = document.querySelector('.pv-claim b').textContent.trim();
      const truth = claim === at;
      document.querySelector(right === truth ? '.pv-yes' : '.pv-no').click();
    } else if (f === 'fill') {
      const n = window.__playVariety.numInfo(q).num;
      document.getElementById('pvFill').value = right ? String(n) : String(n + 1);
      document.getElementById('pvFillGo').click();
    } else if (f === 'match') {
      const start = ch.idx;
      for (let k = 0; k < 3; k++) {
        document.querySelector(`.pv-left[data-l="${k}"]`).click();
        if (!right && k === 0) document.querySelector(`.pv-right[data-r="1"]`).click();
        document.querySelector(`.pv-right[data-r="${k}"]`).click();
      }
    } else {
      const opts = document.querySelectorAll('#chOpts .opt');
      opts[right ? q.ans : (q.ans + 1) % opts.length].click();
    }
  }, [f, right]);
  if (f === 'match') await p.waitForTimeout(700);
  return f;
}
async function nextIfAny(p) {
  await p.waitForTimeout(250); await closeModals(p);
  const vis = await p.evaluate(() => { const n = document.getElementById('chNext'); return n && !n.classList.contains('hidden') && n.getClientRects().length > 0; });
  if (vis) await p.click('#chNext');
  else await p.waitForTimeout(1300); // 答對自動跳題
  await closeModals(p);
}
const playing = p => p.evaluate(() => !document.getElementById('chPlay').classList.contains('hidden'));
const overflowX = p => p.evaluate(() => document.documentElement.scrollWidth > innerWidth + 1);

for (const [w, h] of [[390, 844], [320, 640], [1280, 800]]) {
  const { ctx, p } = await newUser(w, h, 3);
  await closeModals(p);
  await p.click('.nav-in a[href="#challenge"]'); await p.waitForTimeout(500);
  ok(`${w}：每日玩法說明`, /是非快答/.test(await p.textContent('#pvRule')));

  // ── 每日：題型混合 ──
  await p.click('#chDailyStart'); await p.waitForTimeout(700); await closeModals(p);
  const seen = {}; let guard = 0, shotTaken = {};
  while (await playing(p) && guard++ < 20) {
    const f = await fmtNow(p); seen[f] = (seen[f] || 0) + 1;
    if (!shotTaken[f] && w !== 1280) { shotTaken[f] = 1; await shot(p, `${w}-每日-${f}`); if (await overflowX(p)) ok(`${w}：${f} 不超出畫面`, false); }
    await answer(p, guard % 2 === 1);
    if (f === 'match' && !shotTaken['match-done'] && w !== 1280) { shotTaken['match-done'] = 1; await shot(p, `${w}-每日-配對結果`); }
    await nextIfAny(p);
  }
  console.log(`${w} 每日題型`, JSON.stringify(seen));
  ok(`${w}：每日出現是非快答`, !!seen.tf);
  ok(`${w}：每日有一般以外兩種以上題型`, Object.keys(seen).filter(k => k !== 'choice').length >= 2, JSON.stringify(seen));
  ok(`${w}：每日有結算`, await p.isVisible('#chResult'));
  const wb = await p.evaluate(() => LS.wrong.slice(0, 5).map(x => ({ q: x.q, n: (x.opts || []).length })));
  ok(`${w}：錯題本存的是原題（有選項）`, wb.length > 0 && wb.every(x => x.n >= 3), JSON.stringify(wb).slice(0, 200));
  const log = await p.evaluate(() => (LS.answerLog || LS.log || []).slice(0, 3));
  console.log(`${w} 作答明細樣本`, JSON.stringify(log).slice(0, 400));

  // ── 闖關：全錯，愛心用完提前結束 ──
  await p.click('#chBack').catch(() => {}); await p.waitForTimeout(300);
  await p.click('#modeTabs [data-mode="stage"]'); await p.waitForTimeout(300);
  ok(`${w}：闖關玩法說明`, /愛心/.test(await p.textContent('#pvRule')));
  await p.click('.stage-node[data-stage="1"]'); await p.waitForTimeout(600); await closeModals(p);
  const n1 = await p.evaluate(() => ch.qs.length);
  ok(`${w}：闖關顯示愛心`, await p.isVisible('#pvHearts'), await p.textContent('#pvHearts'));
  let answered = 0; guard = 0;
  while (await playing(p) && guard++ < 12) {
    await answer(p, false); answered++;
    if (answered === 1 && w !== 1280) await shot(p, `${w}-闖關-扣愛心`);
    await nextIfAny(p);
  }
  ok(`${w}：愛心用完提前結束`, answered < n1 && answered === Math.floor(n1 * 0.6) + 1, `題數 ${n1}、答了 ${answered}`);
  ok(`${w}：結算說明愛心用完`, /愛心用完/.test(await p.textContent('#chResult')));
  ok(`${w}：沒解鎖第 2 關`, await p.evaluate(() => stageState().unlocked === 1));
  // 全對：過關、剩愛心換金幣
  const coins0 = await p.evaluate(() => petState.coins);
  await p.click('#chRetry'); await p.waitForTimeout(600); await closeModals(p);
  guard = 0;
  while (await playing(p) && guard++ < 12) { await answer(p, true); await nextIfAny(p); }
  const res = await p.textContent('#chResult');
  ok(`${w}：全對過關並換金幣`, /換成 \d+ 枚金幣/.test(res) && await p.evaluate(() => stageState().unlocked === 2), res.slice(0, 80));
  if (w !== 1280) await shot(p, `${w}-闖關-結算`);
  console.log(`${w} 金幣`, coins0, '→', await p.evaluate(() => petState.coins));

  // ── 計時：連擊加倍、是非快答輪流 ──
  await p.click('#chBack'); await p.waitForTimeout(300);
  await p.click('#modeTabs [data-mode="timed"]'); await p.waitForTimeout(300);
  await p.click('#chTimedStart'); await p.waitForTimeout(500);
  const tf = {}; const scores = [];
  for (let k = 0; k < 6; k++) {
    const f = await fmtNow(p); tf[f] = (tf[f] || 0) + 1;
    if (f === 'tf' && !shotTaken.timed && w !== 1280) { shotTaken.timed = 1; await shot(p, `${w}-計時-是非`); }
    await answer(p, true); await p.waitForTimeout(450);
    scores.push(await p.evaluate(() => ch.score));
  }
  console.log(`${w} 計時分數`, scores.join(','), JSON.stringify(tf));
  ok(`${w}：計時連擊加倍`, scores[0] === 100 && scores[1] === 200 && scores[2] === 400 && scores[5] === 1100, scores.join(','));
  ok(`${w}：計時有是非快答`, !!tf.tf);
  await p.click('#chQuit');
  await ctx.close();
}

// 每日題型安排：各年級隨機抽樣，看配對與填空的出現比例
{
  const { ctx, p } = await newUser(1280, 800, 4);
  const stat = await p.evaluate(() => {
    const out = {};
    for (const g of [1, 2, 3, 4, 5, 6]) {
      const c = { match: 0, fill: 0, tf: 0, rounds: 30 };
      for (let r = 0; r < 30; r++) {
        const qs = shuffle(poolFor(g, '綜合')).slice(0, diffOf(g).daily).map(q => finalizeQ(q, g));
        for (let i = 0; i < 3; i++) qs[i] = mathQuestionUnique(g, 2, {});
        const plan = window.__playVariety.makeDailyPlan(qs);
        if (plan.includes('match')) c.match++; if (plan.includes('fill')) c.fill++; if (plan.includes('tf')) c.tf++;
      }
      out[g] = c;
    }
    return out;
  });
  console.log('每日題型抽樣（30 輪中有幾輪出現）', JSON.stringify(stat));
  await ctx.close();
}

await browser.close(); server.close();
for (const [name, b64] of shots) console.log(`SHOT ${name} ${b64}`);
console.log(bad.length ? `\n失敗 ${bad.length} 項：\n- ` + bad.join('\n- ') : '\n全部通過');
process.exitCode = bad.length ? 1 : 0;
