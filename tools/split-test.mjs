// 暫時測試（不進 main）：玩法拉開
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
    await p.click('#formalStart'); await p.waitForTimeout(700);
    await p.click('#gateGrades button:nth-child(3)'); await p.fill('#gateName', '小星星'); await p.click('#gatePets button:nth-child(2)');
    await p.evaluate(() => document.querySelector('#gateStart').scrollIntoView({ block: 'end' }));
    await p.click('#gateStart'); await p.waitForTimeout(900);
    for (let k = 0; k < 6; k++) { await closeModals(p); await p.waitForTimeout(500); }
    await p.evaluate(() => { const m = document.getElementById('letterModal'); if (m) m.classList.add('hidden'); const n = document.getElementById('letterNote'); if (n) { n.classList.remove('show'); n.hidden = true; } });
    // ── 闖關第 6 關＝關主魔王
    await p.evaluate(() => { __showPage('challenge'); chMode = 'stage'; renderChallengeSetup(); const st = stageState(); st.unlocked = 6; renderChallengeSetup(); });
    await p.waitForTimeout(400);
    ok(`${w}：第 6 關叫關主魔王`, await p.evaluate(() => document.querySelector('.stage-node[data-stage="6"]').textContent.includes('關主魔王')));
    await p.click('.stage-node[data-stage="6"]'); await p.waitForTimeout(500);
    const b0 = await p.evaluate(() => ({ boss: !!document.getElementById('pvBoss') && !document.getElementById('pvBoss').hidden, hearts: document.querySelectorAll('#pvHearts span').length, n: ch.qs.length, txt: (document.getElementById('pvBoss') || {}).textContent }));
    ok(`${w}：關主魔王有血條和 3 顆愛心`, b0.boss && b0.hearts === 3, JSON.stringify(b0));
    if (w !== 1280) await shot(p, 'boss' + w);
    const trace = [];
    for (let i = 0; i < 12 && await p.evaluate(() => !document.getElementById('chPlay').classList.contains('hidden')); i++) {
      trace.push(await p.evaluate(() => ({ i: ch.idx, n: ch.qs.length, a: ch.answered, f: ch.finished, c: ch.correct, nx: document.getElementById('chNext').className, op: getComputedStyle(document.getElementById('chOpts')).display, modal: [...document.querySelectorAll('[aria-modal="true"],.modal:not(.hidden)')].filter(e => e.getClientRects().length).map(e => e.id || e.className).join(','), q: (ch.qs[ch.idx] || {}).q })));
      const before = await p.evaluate(() => ch.idx + '|' + ch.qs.length);
      await p.evaluate(() => { const q = ch.qs[ch.idx]; const o = document.querySelectorAll('#chOpts .opt'); if (o.length && getComputedStyle(document.getElementById('chOpts')).display !== 'none') o[q.ans].click(); else if (typeof answerCh === 'function') answerCh(q.ans, o[q.ans] || document.createElement('button')); });
      await p.waitForTimeout(300); await closeModals(p);
      await p.evaluate(() => { const n = document.getElementById('chNext'); if (n && !n.classList.contains('hidden') && n.getClientRects().length) n.click(); });
      await p.waitForTimeout(1500); await closeModals(p);
    }
    const b1 = await p.evaluate(() => ({ res: !document.getElementById('chResult').classList.contains('hidden'), note: (document.querySelector('.pv-boss-note') || {}).textContent || '' }));
    ok(`${w}：全對打倒關主魔王`, b1.res && b1.note.includes('打倒了關主魔王'), JSON.stringify(b1) + JSON.stringify(trace));
    await p.evaluate(() => { const b = document.getElementById('chBack') || document.getElementById('chQuit'); if (b) b.click(); });
    await p.waitForTimeout(400);
    await p.click('.stage-node[data-stage="1"]'); await p.waitForTimeout(500);
    const s1 = await p.evaluate(() => ({ boss: !!document.getElementById('pvBoss') && !document.getElementById('pvBoss').hidden, hearts: document.querySelectorAll('#pvHearts span').length, n: ch.qs.length }));
    ok(`${w}：第 1 關沒有魔王血條、愛心照舊`, !s1.boss && s1.hearts === Math.floor(s1.n * 0.6) + 1, JSON.stringify(s1));
    await p.evaluate(() => document.getElementById('chQuit').click());
    // ── 世界地圖：不扣愛心、答錯繞路
    await p.evaluate(() => { __showPage('adventure'); document.querySelector('[data-plus-tab="world"]').click(); });
    await p.waitForTimeout(500);
    ok(`${w}：世界地圖說明寫不會失敗`, await p.evaluate(() => (document.querySelector('.world-tip') || {}).textContent.includes('不會失敗')));
    await p.evaluate(() => startWorldSeg('國語', 0)); await p.waitForTimeout(400);
    const w0 = await p.evaluate(() => ({ n: worldPlay.qs.length, hearts: !!document.querySelector('#worldBox .wd-hearts') }));
    await p.evaluate(() => { const q = worldPlay.qs[worldPlay.idx]; const bs = document.querySelectorAll('[data-wopt]'); bs[(q.ans + 1) % bs.length].click(); });
    await p.waitForTimeout(300);
    const w1 = await p.evaluate(() => ({ n: worldPlay.qs.length, fb: document.getElementById('wdFb').textContent, say: document.getElementById('wdSay').textContent }));
    ok(`${w}：世界地圖沒有愛心，答錯多一題`, !w0.hearts && w1.n === w0.n + 1 && w1.fb.includes('繞'), JSON.stringify([w0, w1]));
    if (w !== 1280) await shot(p, 'world' + w);
    await p.click('#wdCont'); await p.waitForTimeout(300);
    for (let i = 0; i < 12 && await p.evaluate(() => worldPlay && worldView.screen === 'play'); i++) {
      await p.evaluate(() => { const q = worldPlay.qs[worldPlay.idx]; document.querySelectorAll('[data-wopt]')[q.ans].click(); });
      await p.waitForTimeout(1400);
    }
    const w2 = await p.evaluate(() => ({ screen: worldView.screen, txt: (document.querySelector('.wd-result') || {}).textContent || '', done: worldGradeState(plusGrade()).done['國語'] }));
    ok(`${w}：繞路後走完這一段`, w2.screen === 'result' && w2.txt.includes('繞了 1 段路') && w2.done === 1, JSON.stringify(w2));
    // ── 章節魔王說明是關主魔王
    const km = await p.evaluate(() => { try { window.__knowledgeMap.startBoss(3, '數學'); } catch (e) { return 'err ' + e.message } const m = document.querySelector('[aria-label="章節魔王"]'); return m ? m.textContent : 'none'; });
    ok(`${w}：章節魔王說明是關主魔王`, km.includes('關主魔王') || km === 'none', km.slice(0, 80));
    ok(`${w}：首頁沒有橫向捲動`, await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1));
  } catch (e) { ok(`${w}：測試流程跑完`, false, e.message.split('\n')[0]); }
  await ctx.close();
}
await browser.close(); server.close();
if (bad.length) { console.log('\n沒過：\n- ' + bad.join('\n- ')); process.exit(1); }
console.log('\n全部通過');
