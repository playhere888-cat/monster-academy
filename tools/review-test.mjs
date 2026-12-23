// 暫時測試（不進 main）：校對與歡迎信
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
for (const [w, h] of [[390, 844], [320, 640], [320, 568], [1280, 800]]) {
  const ctx = await browser.newContext({ viewport: { width: w, height: h }, locale: 'zh-TW', timezoneId: 'Asia/Taipei', reducedMotion: 'reduce', userAgent: w < 500 ? iphoneUA : undefined, isMobile: w < 500, hasTouch: w < 500 });
  await ctx.route(u => !u.href.startsWith(url), r => r.abort());
  const p = await ctx.newPage(); p.setDefaultTimeout(8000);
  const tag = w + 'x' + h;
  p.on('pageerror', e => ok(`${tag}：沒有程式錯誤`, false, e.message));
  try {
    await p.goto(url); await p.waitForFunction(() => window.__entryReady);
    await p.click('#formalStart'); await p.waitForTimeout(700);
    await p.click('#gateGrades button:nth-child(3)'); await p.fill('#gateName', '小星星'); await p.click('#gatePets button:nth-child(2)');
    await p.evaluate(() => document.querySelector('#gateStart').scrollIntoView({ block: 'end' }));
    await p.click('#gateStart'); await p.waitForTimeout(900);
    for (let k = 0; k < 6; k++) { await closeModals(p); await p.waitForTimeout(600); }
    await p.waitForFunction(() => document.getElementById('letterNote').classList.contains('show'), null, { timeout: 12000 }).catch(() => {});
    await p.click('#letterNoteOpen'); await p.waitForTimeout(500);
    const fit = await p.evaluate(() => { const b = document.querySelector('#letterModal .lp-start').getBoundingClientRect(), pp = document.querySelector('#letterModal .ltr-paper'); const r = pp.getBoundingClientRect(); return { btnBottom: Math.round(b.bottom), paperBottom: Math.round(r.bottom), vh: innerHeight, scrollTop: pp.scrollTop }; });
    ok(`${tag}：歡迎信開始練習不用捲就看得到`, fit.btnBottom <= fit.paperBottom && fit.btnBottom <= fit.vh && fit.scrollTop === 0, JSON.stringify(fit));
    await shot(p, 'letter' + tag);
    if (w === 390) {
      const r = await p.evaluate(() => {
        const aabb = w => w[0] === w[1] && w[2] === w[3] && !['堂堂正正', '三三兩兩'].includes(w);
        let bad = [], chains = 0;
        for (let i = 0; i < 80; i++) { const x = window.__subjectPlay.makeRound('國語'); if (x && x.kind === 'chain') { chains++; [x.cur.w, x.right.w].concat(x.opts).forEach(w => { if (aabb(w)) bad.push(w) }) } }
        const tl = window.__subjectPlay.sets.TL[3][1].ev.map(e => e[1]).join(',');
        return { chains, bad, tl };
      });
      ok('成語接龍沒有疊字詞', r.chains > 10 && !r.bad.length, JSON.stringify(r));
      ok('時間軸 6 歲上小學', r.tl.includes('約 6 歲') && r.tl.includes('約 8 歲'), r.tl);
    }
    await p.click('#letterModal .lp-start'); await p.waitForTimeout(800);
    ok(`${tag}：按開始練習到練習頁`, await p.evaluate(() => document.documentElement.dataset.page === 'quiz'));
  } catch (e) { ok(`${tag}：測試流程跑完`, false, e.message.split('\n')[0]); }
  await ctx.close();
}
await browser.close(); server.close();
if (bad.length) { console.log('\n沒過：\n- ' + bad.join('\n- ')); process.exit(1); }
console.log('\n全部通過');
