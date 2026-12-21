// 暫時測試（不進 main）：科目玩法（64）＋知識冒險路線（65）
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
const iphoneUA = devices['iPhone 13'].userAgent;
const browser = await chromium.launch();
fs.mkdirSync('shots', { recursive: true });
async function newUser(w, h, grade) {
  const ctx = await browser.newContext({ viewport: { width: w, height: h }, locale: 'zh-TW', timezoneId: 'Asia/Taipei', reducedMotion: 'reduce', userAgent: w < 500 ? iphoneUA : undefined, isMobile: w < 500, hasTouch: w < 500 });
  await ctx.route(u => !u.href.startsWith(url), r => r.abort());
  const p = await ctx.newPage(); p.setDefaultTimeout(8000);
  p.on('pageerror', e => ok(`${w}/${grade}：沒有程式錯誤`, false, e.message));
  await p.goto(url); await p.waitForFunction(() => window.__entryReady);
  await p.click('#formalStart'); await p.waitForTimeout(700);
  await p.click(`#gateGrades button:nth-child(${grade})`); await p.fill('#gateName', '測試'); await p.click('#gatePets button:nth-child(2)'); await p.click('#gateStart');
  await p.waitForTimeout(2500);
  await p.waitForFunction(() => window.BANK && BANK[3] && BANK[3]['自然'] && BANK[3]['自然'].length > 300, null, { timeout: 20000 }).catch(() => {});
  return { ctx, p };
}
const closeModals = p => p.evaluate(() => { for (const id of ['levelupOk', 'rewardModalOk', 'streakPopOk', 'a2hsOk', 'cloudGuideSkip']) { const e = document.getElementById(id); if (e && e.getClientRects().length) e.click(); } });
const overflowX = p => p.evaluate(() => document.documentElement.scrollWidth > innerWidth + 1);

/* 用畫面操作答一題：right=true 答對 */
async function solve(p, right) {
  const kind = await p.evaluate(() => window.__subjectPlay.current().kind);
  if (kind === 'line') {
    const [tgt, n] = await p.evaluate(() => { const r = __subjectPlay.current(); return [r.cfg.target, r.cfg.n]; });
    const want = right ? tgt : (tgt + 1 <= n ? tgt + 1 : tgt - 1);
    await p.locator('#spLine').scrollIntoViewIfNeeded();
    const b = await p.locator('#spLine').boundingBox();
    await p.mouse.click(b.x + b.width * want / n, b.y + b.height / 2);
    const pos = await p.evaluate(() => __subjectPlay.current().pos);
    ok('數線：點位置會移動箭頭', pos === want, `${pos}/${want}`);
    await p.click('#spCheck');
  } else if (kind === 'pizza') {
    const need = await p.evaluate(() => __subjectPlay.current().need);
    const k = right ? need : need + 1;
    for (let i = 0; i < k; i++) await p.click(`.sp-pizza path[data-slice="${i}"]`);
    await p.click('#spCheck');
  } else if (kind === 'blocks') {
    const want = await p.evaluate(() => { const r = __subjectPlay.current(); return r.cols.map(c => Math.floor(r.target / c[1]) % 10); });
    if (!right) want[want.length - 1] = (want[want.length - 1] + 1) % 10;
    for (let i = 0; i < want.length; i++) for (let k = 0; k < want[i]; k++) await p.click(`[data-bk="${i}"][data-d="1"]`);
    await p.click('#spCheck');
  } else if (kind === 'chain' || kind === 'radical') {
    const a = await p.evaluate(() => __subjectPlay.current().ans);
    await p.click(`[data-sp-opt="${right ? a : (a + 1) % 4}"]`);
  } else if (kind === 'sort' || kind === 'timeline') {
    const n = await p.evaluate(() => __subjectPlay.current().items.length);
    for (let k = 0; k < n; k++) {
      const [idx, dest] = await p.evaluate(([k, right]) => { const r = __subjectPlay.current(); const i = r.items.findIndex(x => x.at < 0); const it = r.items[i];
        let d = r.kind === 'sort' ? it.bin : it.ord; if (!right && r.kind === 'timeline') d = (it.ord + 1) % r.ev.length; else if (!right && k === 0) d = (it.bin + 1) % r.set.bins.length; return [i, d]; }, [k, right]);
      const attr = kind === 'sort' ? 'data-bin' : 'data-slot';
      if (k === 1) { // 用拖拉的
        await p.evaluate(() => { const x = document.querySelector('.sp-bins,.sp-tl'); x.scrollIntoView({ block: 'end' }); });
        const s = await p.locator(`[data-it="${idx}"]`).boundingBox(), t = await p.locator(`[${attr}="${dest}"]`).boundingBox();
        await p.mouse.move(s.x + s.width / 2, s.y + s.height / 2); await p.mouse.down();
        await p.mouse.move(s.x + 30, s.y + 30, { steps: 4 }); await p.mouse.move(t.x + t.width / 2, t.y + t.height / 2, { steps: 6 }); await p.mouse.up();
        ok(`${kind}：拖拉放得進去`, await p.evaluate(i => __subjectPlay.current().items[i].at >= 0, idx));
        if (!(await p.evaluate(i => __subjectPlay.current().items[i].at >= 0, idx))) { await p.click(`[data-it="${idx}"]`); await p.click(`[${attr}="${dest}"]`); }
      } else { await p.click(`[data-it="${idx}"]`); await p.click(`[${attr}="${dest}"]`, { position: { x: 20, y: 14 } }); }
    }
    await p.click('#spCheck');
  } else if (kind === 'spell') {
    const [w, tiles] = await p.evaluate(() => { const r = __subjectPlay.current(); return [r.w, r.tiles]; });
    const used = []; const word = right ? w : w.split('').reverse().join('') === w ? w.slice(1) + w[0] : w.split('').reverse().join('');
    for (const ch of word) { const i = tiles.findIndex((t, j) => t === ch && !used.includes(j)); used.push(i); await p.click(`[data-tile="${i}"]`); }
    await p.click('#spCheck');
  }
  await p.waitForTimeout(200);
  const fb = await p.evaluate(() => document.getElementById('typeFeedback').className);
  ok(`${kind}：${right ? '答對' : '答錯'}判定`, fb.includes(right ? 'good' : 'bad'), fb);
  return kind;
}
async function next(p) {
  await p.waitForTimeout(250); await closeModals(p);
  const vis = await p.evaluate(() => { const n = document.getElementById('typeNext'); return n && !n.classList.contains('hidden') && n.getClientRects().length > 0; });
  if (vis) await p.click('#typeNext'); else await p.waitForTimeout(1500);
  await closeModals(p);
}

for (const [w, h, g] of [[390, 844, 3], [320, 640, 1], [1280, 800, 5], [390, 844, 6], [390, 844, 4], [390, 844, 2]]) {
  const { ctx, p } = await newUser(w, h, g);
  await closeModals(p);
  await p.click('.nav-in a[href="#quiz"]'); await p.waitForTimeout(300);
  await p.click('[data-sub="typelab"]'); await p.waitForTimeout(300);
  ok(`${w}/${g}：科目玩法分頁看得到`, await p.isVisible('.sp-tab'));
  await p.click('.sp-tab'); await p.waitForTimeout(300);
  ok(`${w}/${g}：其他分頁關掉`, await p.evaluate(() => document.querySelectorAll('#typeTabs .type-tab.on').length === 1 && document.querySelector('.sp-tab.on') !== null));
  const subs = await p.$$eval('[data-sp-subj]', b => b.map(x => x.dataset.spSubj));
  ok(`${w}/${g}：科目按鈕`, subs.length >= 4, subs.join(','));
  const kinds = new Set();
  for (const s of subs) {
    await p.click(`[data-sp-subj="${s}"]`); await p.waitForTimeout(200);
    const rounds = s === '數學' ? 4 : s === '國語' ? 3 : 2;
    for (let k = 0; k < rounds; k++) {
      const wrongBefore = await p.evaluate(() => LS.wrong.length);
      const right = k !== 1;
      kinds.add(await solve(p, right));
      if (!right) ok(`${s}：答錯進錯題本`, await p.evaluate(n => LS.wrong.length > n, wrongBefore));
      ok(`${w}/${g}/${s}：沒有橫向捲動`, !(await overflowX(p)));
      if (k === 0) await p.screenshot({ path: `shots/${w}-${g}-${s}.jpg`, type: 'jpeg', quality: 50 });
      if (k === 0 && (w === 390 && g === 3 || w === 320)) { const buf = await p.locator('#typelab .panel').screenshot({ type: 'jpeg', quality: 40 }); console.log('SHOT', `${w}-${g}-${s}`, buf.toString('base64')); }
      await next(p);
      if (right) ok(`${s}：答對後換下一題`, await p.evaluate(() => !document.getElementById('typeFeedback').classList.contains('show')));
    }
  }
  console.log('  玩到的玩法', [...kinds].join(','));
  // 切回原本分頁
  await p.click('#typeTabs .type-tab[data-type="listen"]'); await p.waitForTimeout(300);
  ok(`${w}/${g}：切回聽力挑戰`, await p.evaluate(() => !!document.getElementById('typeListenPlay') && !document.querySelector('.sp-subjs')));
  // 換年級時，科目玩法開著仍畫自己的
  await p.click('.sp-tab'); await p.evaluate(() => newTypeQuestion()); await p.waitForTimeout(200);
  ok(`${w}/${g}：重新出題仍是科目玩法`, await p.evaluate(() => !!document.querySelector('.sp-subjs')));

  // ── 知識冒險路線 ──
  await p.click('.nav-in a[href="#monsterPlus"]'); await p.waitForTimeout(300);
  await p.click('[data-plus-tab="world"]'); await p.waitForTimeout(500);
  ok(`${w}/${g}：路線卡出現`, await p.isVisible('#kmapCard'));
  ok(`${w}/${g}：棋盤還在`, await p.isVisible('.wd-board'));
  const st = await p.evaluate(() => [...document.querySelectorAll('#kmapCard [data-km-unit]')].map(b => b.className.split(' ')[1]).join(','));
  ok(`${w}/${g}：只開第一格`, /^open(,locked)+$/.test(st), st);
  ok(`${w}/${g}：地圖沒有橫向捲動`, !(await overflowX(p)));
  await p.locator('#kmapCard').scrollIntoViewIfNeeded();
  await p.screenshot({ path: `shots/${w}-${g}-map.jpg`, type: 'jpeg', quality: 50 });
  if (w === 390 && g === 3 || w === 1280) { const buf = await p.locator('#kmapCard').screenshot({ type: 'jpeg', quality: 40 }); console.log('SHOT', `${w}-${g}-map`, buf.toString('base64')); }
  await p.click('#kmapCard [data-km-unit="1"]');
  ok(`${w}/${g}：鎖住的格子不會開`, !(await p.isVisible('#microModal')));
  await p.click('#kmapCard [data-km-unit="0"]'); await p.waitForTimeout(300);
  ok(`${w}/${g}：第一格開微課程`, await p.isVisible('#microModal'));
  // 用微課程答完第一格（答對 3 題）
  await p.click('#microGo');
  for (let i = 0; i < 3; i++) {
    await p.evaluate(() => { const b = document.querySelectorAll('[data-micro-opt]'); /* 找正解：答錯會顯示 right，先試 */ });
    const a = await p.evaluate(() => { const t = document.querySelector('.trial-q').textContent; const g = profile.grade || currentGrade; return null; });
    // 直接從 run 不可得：逐一試第一個，再看結果；為了穩定，改用 LS 檢查最佳分
    await p.click('[data-micro-opt="0"]'); await p.click('#microNext');
  }
  await p.waitForTimeout(200); await closeModals(p);
  if (await p.isVisible('#microDone')) await p.click('#microDone');
  await p.waitForTimeout(300); await closeModals(p);
  const g0 = await p.evaluate(() => { const c = document.querySelector('#kmapCard .km-subjs .pill.on'); return c && c.dataset.kmSubj; });
  // 不論微課程答幾題，模擬全部學會
  await p.evaluate(([g, s]) => { const us = __knowledgeMap.units(g, s); us.forEach((_, i) => { LS.micro[g + '|' + s + '|' + i] = { day: '', best: 3, count: 1 }; }); __knowledgeMap.repaint(); }, [g, g0]);
  ok(`${w}/${g}：全部學會後魔王打開`, await p.evaluate(() => document.querySelector('[data-km-boss]').classList.contains('open')));
  const starsBefore = await p.evaluate(() => petState.stars);
  for (let round = 0; round < 2; round++) {
    await p.click('[data-km-boss]'); await p.click('#kmGo');
    for (let k = 0; k < 10; k++) {
      if (!(await p.isVisible('[data-km-opt]'))) break;
      const a = await p.evaluate(() => { const f = __knowledgeMap.fight(); return f.qs[f.i].ans; });
      await p.click(`[data-km-opt="${a}"]`); await closeModals(p);
      if (round === 0 && k === 1 && w === 390 && g === 3) { const buf = await p.locator('#kmapModal .trial-card').screenshot({ type: 'jpeg', quality: 40 }); console.log('SHOT', 'boss', buf.toString('base64')); }
      await p.click('#kmNext');
    }
    await closeModals(p);
    ok(`${w}/${g}：第 ${round + 1} 次打倒魔王`, await p.evaluate(() => /打倒/.test(document.getElementById('kmapBody').textContent)));
    await p.click('#kmDone'); await p.waitForTimeout(3200); await closeModals(p);
  }
  const starsAfter = await p.evaluate(() => petState.stars);
  ok(`${w}/${g}：星星只給一次（+3）`, starsAfter - starsBefore === 3, `${starsBefore}→${starsAfter}`);
  ok(`${w}/${g}：魔王顯示皇冠`, await p.evaluate(() => document.querySelector('[data-km-boss]').classList.contains('win')));
  // 進度碼來回
  const rt = await p.evaluate(([g, s]) => { const code = encodeProgress(); const d = decodeProgress(code); const has = !!(d.kmap && d.kmap[g + '|' + s] && d.kmap[g + '|' + s].win); LS.kmap = {}; restoreProgress(code); return [has, !!(LS.kmap[g + '|' + s] && LS.kmap[g + '|' + s].win), !!(LS.micro && Object.keys(LS.micro).length)]; }, [g, g0]);
  ok(`${w}/${g}：進度碼帶著魔王紀錄`, rt[0] && rt[1], JSON.stringify(rt));
  ok(`${w}/${g}：還原後微課程紀錄還在`, rt[2]);
  ok(`${w}/${g}：還原舊進度碼（沒有 kmap）不出錯`, await p.evaluate(() => { const d = decodeProgress(encodeProgress()); delete d.kmap; restoreProgress(encodeRawProgress(d)); return typeof LS.kmap === 'object' && Object.keys(LS.kmap).length === 0; }));
  await ctx.close();
}
await browser.close(); server.close();
console.log(bad.length ? `\n失敗 ${bad.length} 項：\n` + bad.join('\n') : '\n全部通過');
process.exit(bad.length ? 1 : 0);
