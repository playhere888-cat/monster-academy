// 實際開瀏覽器操作主要流程：node tools/smoke.mjs（需先安裝 playwright）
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

const browser = await chromium.launch();
for (const [w, h] of [[320, 640], [390, 844]]) {
  const ctx = await browser.newContext({ viewport: { width: w, height: h }, locale: 'zh-TW', timezoneId: 'Asia/Taipei', reducedMotion: 'reduce' });
  await ctx.route(u => !u.href.startsWith(url), r => r.abort());
  const p = await ctx.newPage(); p.setDefaultTimeout(8000);
  p.on('pageerror', e => ok('沒有程式錯誤', false, e.message));
  try {
    await p.goto(url); await p.waitForFunction(() => window.__entryReady);
    await p.click('#formalStart'); await p.waitForTimeout(900);
    await p.click('#gateGrades button:nth-child(3)'); await p.fill('#gateName', '測試'); await p.click('#gatePets button:nth-child(1)'); await p.click('#gateStart');
    await p.waitForTimeout(1500);
    for (const id of ['a2hsOk', 'letterNoteLater', 'cloudGuideSkip']) await p.evaluate(id => { const e = document.getElementById(id); if (e && e.getClientRects().length) e.click(); }, id);
    await p.evaluate(() => { location.hash = '#quiz'; const a = document.querySelector('.nav-in a[href="#quiz"]'); a.click(); });
    let n = 0, wide = 0, miss = 0; const ex = [];
    for (let g = 1; g <= 6; g++) {
      const r = await p.evaluate(async g => {
        await ensureBankGrade(g); const out = { n: 0, wide: 0, miss: 0, ex: [] };
        for (const s of Object.keys(BANK[g])) {
          const all = BANK[g][s].slice().sort((a, b) => b[3].length - a[3].length);
          const pick = all.slice(0, 6).concat([200, 600, 1000].map(i => all[i]).filter(Boolean));
          for (const q of pick) {
            const f = finalizeBankQ({ q: q[0], opts: q[1], ans: q[2], ex: q[3], subj: s, diff: 2 }, g);
            if (f.opts[f.ans] == null) { out.miss++; out.ex.push('答案不見 ' + q[0]); continue; }
            quizQs = [f, f]; quizIdx = 0; quizScore = 0; quizWrong = [];
            document.getElementById('quizSetup').classList.add('hidden'); document.getElementById('quizResult').classList.add('hidden'); document.getElementById('quizPlay').classList.remove('hidden');
            showQuestion(); document.querySelectorAll('#qOpts .opt')[(f.ans + 1) % f.opts.length].click();
            const fb = document.getElementById('qFeedback'); out.n++;
            if (!fb.textContent.includes(f.ex)) { out.miss++; out.ex.push('沒顯示 ' + q[0]); }
            if (!fb.getClientRects().length || fb.scrollWidth > fb.clientWidth + 1 || document.documentElement.scrollWidth > innerWidth) { out.wide++; out.ex.push('超寬 ' + q[0]); }
          }
        }
        return out;
      }, g);
      n += r.n; wide += r.wide; miss += r.miss; ex.push(...r.ex);
    }
    ok(`寬 ${w}：答錯後完整顯示解析、不超出畫面`, n > 200 && !wide && !miss, `測 ${n} 題 超寬 ${wide} 缺 ${miss} ${ex.slice(0, 5).join('；')}`);
  } catch (e) { ok(`流程中斷（寬 ${w}）`, false, e.message.split('\n').slice(0, 3).join(' ')); }
  await ctx.close();
}
await browser.close(); server.close();
if (bad.length) { console.log('沒過：' + bad.join('\n')); process.exit(1); }
console.log('解析顯示測試全部通過');
