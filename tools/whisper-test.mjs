// 暫時測試（不進 main）：歡迎信、每週悄悄話、新手畫面截圖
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
const shot = async (p, name, opts = {}) => { const b = await p.screenshot({ type: 'jpeg', quality: 55, ...opts }); console.log(`SHOT:${name}:${b.toString('base64')}`); };
const closeModals = p => p.evaluate(() => { for (const id of ['levelupOk', 'rewardModalOk', 'streakPopOk', 'a2hsOk', 'cloudGuideSkip']) { const e = document.getElementById(id); if (e && e.getClientRects().length) e.click(); } });
for (const [w, h] of [[390, 844], [320, 640], [1280, 800]]) {
  const ctx = await browser.newContext({ viewport: { width: w, height: h }, locale: 'zh-TW', timezoneId: 'Asia/Taipei', reducedMotion: 'reduce', userAgent: w < 500 ? iphoneUA : undefined, isMobile: w < 500, hasTouch: w < 500 });
  await ctx.route(u => !u.href.startsWith(url), r => r.abort());
  const p = await ctx.newPage(); p.setDefaultTimeout(8000);
  p.on('pageerror', e => ok(`${w}：沒有程式錯誤`, false, e.message));
  try {
    await p.goto(url); await p.waitForFunction(() => window.__entryReady);
    if (w === 390) await shot(p, 'entry390');
    await p.click('#formalStart'); await p.waitForTimeout(700);
    if (w === 390) { await shot(p, 'gate390a'); await p.evaluate(() => document.querySelector('#gateStart').scrollIntoView({ block: 'end' })); await shot(p, 'gate390b'); await p.evaluate(() => window.scrollTo(0, 0)); }
    await p.click('#gateGrades button:nth-child(3)'); await p.fill('#gateName', '小星星'); await p.click('#gatePets button:nth-child(2)'); await p.click('#gateStart');
    await p.waitForTimeout(1200);
    if (w === 390) await shot(p, 'afterjoin390');
    ok(`${w}：新同學收到歡迎信`, await p.evaluate(() => window.__letters.list().some(l => l.id === 'welcome' && !l.read)));
    ok(`${w}：獎勵視窗開著時歡迎信通知先等`, await p.evaluate(() => { const r = document.getElementById('rewardModal'); const open = r && !r.classList.contains('hidden'); return !open || !document.getElementById('letterNote').classList.contains('show'); }));
    for (let k = 0; k < 6; k++) { await closeModals(p); await p.waitForTimeout(700); }
    await p.waitForFunction(() => document.getElementById('letterNote').classList.contains('show'), null, { timeout: 12000 }).catch(() => {});
    ok(`${w}：首頁跳出歡迎信通知`, await p.evaluate(() => document.getElementById('letterNote').classList.contains('show')));
    if (w === 390) await shot(p, 'note390');
    const noteTxt = await p.evaluate(() => document.getElementById('letterNote').innerText);
    ok(`${w}：通知寫來自怪獸學院`, noteTxt.includes('怪獸學院'), noteTxt.replace(/\s+/g, ' ').slice(0, 60));
    await p.click('#letterNoteOpen'); await p.waitForTimeout(400);
    const m = await p.evaluate(() => { const pp = document.querySelector('#letterModal .ltr-paper'), r = pp.getBoundingClientRect(); return { title: document.getElementById('letterTitle').textContent, to: pp.querySelector('.lp-to').textContent, sign: pp.querySelector('.lp-sign').textContent, fits: r.left >= 0 && r.right <= innerWidth + 1 && r.top >= 0 && r.bottom <= innerHeight + 1, scroll: pp.scrollHeight > pp.clientHeight, hscroll: pp.scrollWidth > pp.clientWidth + 1 }; });
    ok(`${w}：歡迎信從開頭顯示`, await p.evaluate(() => document.querySelector('#letterModal .ltr-paper').scrollTop === 0));
    ok(`${w}：歡迎信標題與稱呼`, m.title === '歡迎來到怪獸學院！' && m.to.includes('小星星') && m.to.includes('家長') && m.sign.includes('怪獸學院'), JSON.stringify(m));
    ok(`${w}：信紙在畫面內、沒有橫向捲動`, m.fits && !m.hscroll, JSON.stringify(m));
    if (w === 390 || w === 1280) await shot(p, `letter${w}`);
    if (w === 390) { await p.evaluate(() => { const pp = document.querySelector('#letterModal .ltr-paper'); pp.scrollTop = pp.scrollHeight; }); await shot(p, 'letter390end'); }
    await p.click('#letterModal .lp-close'); await p.waitForTimeout(300);
    ok(`${w}：讀過就標已讀`, await p.evaluate(() => window.__letters.list().find(l => l.id === 'welcome').read > 0));
    // 重新整理：不會再寄一封，信還在
    await p.waitForTimeout(3300);
    await p.reload(); await p.waitForFunction(() => window.__entryReady); await p.waitForTimeout(1500); await closeModals(p);
    ok(`${w}：重新整理後只有一封歡迎信`, await p.evaluate(() => window.__letters.list().filter(l => l.id === 'welcome').length === 1));
    // 每週悄悄話：模擬上週與前一週紀錄
    const weekly = await p.evaluate(() => {
      const mon = (() => { const d = new Date(); const day = (d.getDay() + 6) % 7; return new Date(d.getFullYear(), d.getMonth(), d.getDate() - day); })();
      const add = n => new Date(mon.getFullYear(), mon.getMonth(), mon.getDate() + n);
      LS.days = {}; [-12, -10].forEach(n => LS.days[dayKeyOf(add(n))] = 12); [-7, -5, -4, -2].forEach(n => LS.days[dayKeyOf(add(n))] = 15);
      const bank = BANK[3]; const pickQ = (s, i) => { const all = [].concat(...Object.values(bank[s] || {})); return all[i % all.length]; };
      const log = [];
      const put = (s, n, right, off) => { for (let i = 0; i < n; i++) { const q = pickQ(s, i * 7 + off); const t = add(-6).getTime() + 3600e3 * (i + off); log.push({ t, subj: s, unit: s + '複習', source: '練習', q: Array.isArray(q) ? q[0] : q.q, given: '', correct: Array.isArray(q) ? q[1][q[2]] : '', ex: Array.isArray(q) ? q[3] : '', right, grade: 3 }); } };
      put('數學', 18, true, 0); put('數學', 1, false, 50); put('國語', 14, true, 3); put('國語', 4, false, 20); put('英文', 6, true, 9); put('英文', 7, false, 30);
      LS.answerLog = log.sort((a, b) => b.t - a.t);
      LS.wrong = LS.answerLog.filter(a => !a.right).slice(0, 5).map(a => ({ q: a.q, opts: [a.correct], ans: 0, ex: a.ex, subj: a.subj, grade: 3, misses: 1, last: a.t }));
      window.__whisper.check();
      const l = window.__letters.list().find(x => x.kind === 'weekly');
      return l ? { title: l.title, meta: l.meta, to: l.to, sign: l.sign, text: l.text } : null;
    });
    ok(`${w}：每週悄悄話寄出`, !!weekly, '');
    if (weekly) {
      console.log('WEEKLY_SAMPLE:' + JSON.stringify(weekly));
      ok(`${w}：悄悄話數字正確`, weekly.text.includes('練習了 4 天、答了 60 題') && weekly.text.includes('最棒的：數學答對 95%') && weekly.text.includes('再加油：英文') && weekly.text.includes('這週小目標') && weekly.text.split('\n').filter(l => l.startsWith('・')).length === 3, weekly.text.replace(/\n/g, ' / '));
    }
    await p.evaluate(() => window.__whisper.check());
    ok(`${w}：同一週只寄一封`, await p.evaluate(() => window.__letters.list().filter(l => l.kind === 'weekly').length === 1));
    await p.waitForFunction(() => document.getElementById('letterNote').classList.contains('show'), null, { timeout: 12000 }).catch(() => {});
    ok(`${w}：悄悄話在首頁跳通知`, await p.evaluate(() => document.getElementById('letterNote').classList.contains('show')));
    // 換到練習頁：自動信的提示條收起
    await p.click('.nav-in a[href="#quiz"]'); await p.waitForTimeout(800);
    ok(`${w}：離開首頁通知收起`, await p.evaluate(() => !document.getElementById('letterNote').classList.contains('show')));
    await p.click('.nav-in a[href="#top"]'); await p.waitForTimeout(5000);
    await closeModals(p); await p.waitForTimeout(400);
    await p.evaluate(() => window.__letters.open(true)); await p.waitForTimeout(400);
    const wm = await p.evaluate(() => { const pp = document.querySelector('#letterModal .ltr-paper'), r = pp.getBoundingClientRect(); return { top: pp.scrollTop, title: document.getElementById('letterTitle').textContent, fits: r.left >= 0 && r.right <= innerWidth + 1 && r.bottom <= innerHeight + 1, hscroll: pp.scrollWidth > pp.clientWidth + 1 }; });
    ok(`${w}：悄悄話信紙在畫面內、從開頭顯示`, wm.top === 0 && wm.fits && !wm.hscroll && wm.title.includes('悄悄話'), JSON.stringify(wm));
    if (w === 390) await shot(p, 'weekly390');
    await p.click('#letterModal .lp-close'); await p.waitForTimeout(300);
    // 沒練習的週
    const idle = await p.evaluate(() => { LS.days = { '2020-1-6': 3 }; LS.answerLog = []; return window.__whisper.text(window.__whisper.data()); });
    console.log('IDLE_SAMPLE:' + JSON.stringify(idle));
    ok(`${w}：沒練習的週也溫和鼓勵`, idle.includes('沒有一起練習') && idle.includes('小目標'), '');
    // 家長端寄件清單標示自動寄出
    ok(`${w}：雲端引導不蓋在信上`, await p.evaluate(() => { window.__letters.open(true); const g = document.getElementById('cloudGuideBox'); const r = !g; document.querySelector('#letterModal .lp-close').click(); return r; }));
    ok(`${w}：家長清單標示自動寄出`, await p.evaluate(() => { const ul = document.getElementById('letterList'); return !ul || ul.textContent.includes('怪獸學院自動寄出'); }));
    ok(`${w}：首頁沒有橫向捲動`, await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1));
  } catch (e) { ok(`${w}：測試流程跑完`, false, e.message.split('\n')[0]); }
  await ctx.close();
}
// 回來的舊用戶：不寄歡迎信
{
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, locale: 'zh-TW', timezoneId: 'Asia/Taipei', reducedMotion: 'reduce' });
  await ctx.route(u => !u.href.startsWith(url), r => r.abort());
  const p = await ctx.newPage(); p.setDefaultTimeout(8000);
  try {
    await p.goto(url); await p.waitForFunction(() => window.__entryReady);
    await p.click('#previewStart'); await p.waitForTimeout(3000);
    ok('預覽模式不寄信', await p.evaluate(() => window.__letters.list().length === 0));
  } catch (e) { ok('舊用戶流程跑完', false, e.message.split('\n')[0]); }
  await ctx.close();
}
await browser.close(); server.close();
if (bad.length) { console.log('\n沒過：\n- ' + bad.join('\n- ')); process.exit(1); }
console.log('\n全部通過');
