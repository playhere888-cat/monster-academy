// 新一輪題庫檢查（2026-12-21）：node tools/bank-check.mjs 新題檔.js [--write=過濾後.js]
// 新題檔內容：var BANK_Vn_FACT={"年級|科目":"題目|正解|錯1|錯2|錯3|解析|難度\n…"};
// 檢查：每題 7 欄、4 個選項不重複不空白、難度 1–3、本輪不重複、和舊題完全相同或字詞相似度 ≥0.6（同概念或只換數字）。
// --write 會把有問題的題目剔除後另存；通過的題目再加進對應 js/bank-g{年級}.js 科目陣列，跑 tools/split-bank.mjs 更新 manifest。
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
const { chromium } = createRequire(import.meta.url)(process.env.PLAYWRIGHT || 'playwright');
const file = process.argv[2];
if (!file) { console.log('用法：node tools/bank-check.mjs 新題檔.js [--write=過濾後.js]'); process.exit(2); }
const out = (process.argv.find(a => a.startsWith('--write=')) || '').slice(8);
const SRC = fs.readFileSync(file, 'utf8');
const root = process.cwd();
const server = http.createServer((q, r) => {
  const p = path.join(root, decodeURIComponent(new URL(q.url, 'http://x').pathname).replace(/\/$/, '/index.html'));
  if (!p.startsWith(root + path.sep) || !fs.existsSync(p)) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { 'content-type': { html: 'text/html', js: 'text/javascript', css: 'text/css' }[p.split('.').pop()] || 'application/octet-stream' }); fs.createReadStream(p).pipe(r);
}).listen(0);
await new Promise(r => server.once('listening', r));
const url = `http://localhost:${server.address().port}/`;
const browser = await chromium.launch();
const ctx = await browser.newContext(); await ctx.route(u => !u.href.startsWith(url), r => r.abort());
const page = await ctx.newPage(); await page.goto(url); await page.waitForFunction(() => window.ensureBankGrade, null, { timeout: 90000 });
await page.evaluate(async () => { for (let g = 1; g <= 6; g++) await window.ensureBankGrade(g); });
const r = await page.evaluate(src => {
  eval(src.replace(/^\s*var (BANK_V\d+_FACT)\s*=/m, 'window.__NEWF='));
  const F = window.__NEWF, bad = [], drop = new Set(), per = {}; let n = 0, total = 0;
  for (const g in BANK) for (const s in BANK[g]) total += BANK[g][s].length;
  const big = s => { const o = new Set(); s = s.replace(/[\s，。？！、「」（）()_：:?]/g, ''); for (let i = 0; i < s.length - 1; i++) o.add(s.slice(i, i + 2)); return o; };
  const jac = (a, b) => { let x = 0; for (const v of a) if (b.has(v)) x++; return x / ((a.size + b.size - x) || 1); };
  const seen = new Set();
  for (const key in F) {
    const [g, s] = key.split('|'); const old = (BANK[g] && BANK[g][s]) || []; const oldB = old.map(q => [q[0], big(q[0])]);
    if (!BANK[g]) bad.push(`${key} 年級不存在`);
    F[key].trim().split('\n').forEach(line => {
      n++; const f = line.split('|'), q = f[0], why = [];
      if (f.length !== 7) why.push('欄位數 ' + f.length);
      const opts = f.slice(1, 5); if (new Set(opts).size !== 4 || opts.some(o => !o || !o.trim())) why.push('選項重複或空白');
      if (!/^[123]$/.test(f[6])) why.push('難度不是 1–3');
      if (seen.has(q)) why.push('本輪重複'); seen.add(q);
      if (old.some(o => o[0] === q)) why.push('與舊題相同');
      const nb = big(q); let best = 0, bq = ''; for (const [t, ob] of oldB) { const j = jac(nb, ob); if (j > best) { best = j; bq = t; } }
      if (best >= 0.6) why.push(`和舊題相似 ${best.toFixed(2)}：${bq}`);
      if (why.length) { bad.push(`${key}｜${q}｜${why.join('；')}`); drop.add(key + '\u0001' + line); }
      else per[key] = (per[key] || 0) + 1;
    });
  }
  return { n, total, bad, drop: [...drop], per };
}, SRC);
await browser.close(); server.close();
console.log(`新題 ${r.n} 題；有問題 ${r.bad.length} 題；可加入 ${r.n - r.bad.length} 題；目前題庫 ${r.total} 題`);
r.bad.forEach(x => console.log('  ✗ ' + x));
console.log('各年級科目可加入：' + Object.entries(r.per).map(([k, v]) => `${k} ${v}`).join('、'));
if (out) {
  const drop = new Set(r.drop);
  const res = SRC.replace(/"([1-6]\|[^"]+)"\s*:\s*"((?:[^"\\]|\\.)*)"/g, (m, key, body) =>
    `"${key}":"${body.split('\\n').filter(l => !drop.has(key + '\u0001' + l.replace(/\\"/g, '"'))).join('\\n')}"`);
  fs.writeFileSync(out, res); console.log('已寫入 ' + out);
}
process.exit(0);
