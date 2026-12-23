// 暫時測試（不進 main）：練習跟著單元出、主題標籤
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
const { chromium } = createRequire(import.meta.url)(process.env.PLAYWRIGHT || 'playwright');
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
const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, locale: 'zh-TW', timezoneId: 'Asia/Taipei', reducedMotion: 'reduce' });
await ctx.route(u => !u.href.startsWith(url), r => r.abort());
const p = await ctx.newPage(); p.setDefaultTimeout(10000);
p.on('pageerror', e => ok('沒有程式錯誤', false, e.message));
for (const id of ['#levelupOk', '#a2hsOk', '#cloudGuideSkip', '#letterNoteLater']) await p.addLocatorHandler(p.locator(id + ':visible'), () => p.evaluate(s => { const e = document.querySelector(s); if (e) e.click(); }, id));
try {
  await p.goto(url); await p.waitForFunction(() => window.__entryReady);
  await p.click('#formalStart'); await p.waitForTimeout(800);
  await p.click('#gateGrades button:nth-child(4)'); await p.fill('#gateName', '測試'); await p.click('#gatePets button:nth-child(1)'); await p.click('#gateStart');
  await p.waitForTimeout(1500);
  await p.evaluate(() => window.ensureBankGrade(4)); await p.waitForFunction(() => window.bankGradeReady(4));
  const r = await p.evaluate(() => {
    const out = {};
    out.grade = profile.grade;
    const sci = BANK[4]['自然'];
    out.tagged = sci.filter(q => q[5]).length; out.total = sci.length;
    const curCount = list => list.filter(q => { const t = window.__qTopicInfo(q[0]); return t && t.cur; }).length;
    // 沒選版本：三家本週單元
    profile.versions = profile.versions || {}; delete profile.versions['自然科學'];
    out.autoRound = curCount(preferFresh(sci.slice()).slice(0, 10));
    // 選康軒、指定 4上 第 4 單元 好玩的電路
    profile.versions['自然科學'] = '康軒'; profile.versions['自然科學進度'] = '4-1-4';
    const round = preferFresh(sci.slice()).slice(0, 10);
    out.kangRound = curCount(round);
    out.kangStems = round.map(q => q[0].slice(0, 20) + '｜' + (window.__qTopicInfo(q[0]) || {}).name);
    const cur = sci.find(q => { const t = window.__qTopicInfo(q[0]); return t && t.cur; });
    out.curTag = window.unitTagText({ subj: '自然', q: cur[0] });
    const zh = BANK[4]['國語'].find(q => q[5]);
    out.zhTag = window.unitTagText({ subj: '國語', q: zh[0] });
    const generic = ['國語', '英文', '自然', '社會'].reduce((n, s) => n + BANK[4][s].filter(q => /綜合複習/.test(window.unitTagText({ subj: s, q: q[0] }))).length, 0);
    const all = ['國語', '英文', '自然', '社會'].reduce((n, s) => n + BANK[4][s].length, 0);
    out.genericPct = Math.round(generic / all * 100);
    out.mathOk = preferFresh(BANK[4]['數學'].slice()).length === BANK[4]['數學'].length;
    return out;
  });
  console.log(JSON.stringify(r, null, 1));
  ok('四年級自然幾乎都有主題', r.tagged / r.total > 0.9, `${r.tagged}/${r.total}`);
  ok('沒選版本時一輪也有目前單元', r.autoRound >= 3, r.autoRound);
  ok('選康軒好玩的電路：一輪 10 題約一半是電路單元', r.kangRound >= 4 && r.kangRound <= 6, r.kangRound);
  ok('目前單元的標籤顯示單元名稱', /^目前單元・康軒 4上 第 4 單元 好玩的電路/.test(r.curTag), r.curTag);
  ok('國語標籤顯示主題', /^108課綱・國語・/.test(r.zhTag) && !/綜合複習/.test(r.zhTag), r.zhTag);
  ok('顯示綜合複習的比例降到兩成以下', r.genericPct < 20, r.genericPct + '%');
  ok('數學抽題不受影響', r.mathOk);
  // 實際開練習：自然科，看題目下方標籤
  await p.evaluate(() => { profile.versions['自然科學'] = '康軒'; profile.versions['自然科學進度'] = '4-1-4'; });
  await p.click('.nav-in a[href="#quiz"]'); await p.waitForTimeout(500);
  await p.evaluate(() => { const b = [...document.querySelectorAll('#quizSubjects button')].find(x => x.textContent.includes('自然')); if (b) b.click(); });
  await p.click('#startQuiz'); await p.waitForTimeout(1200);
  const tags = [];
  for (let i = 0; i < 4; i++) {
    tags.push(await p.evaluate(() => { const t = document.querySelector('#qText + .ver-tag, #qText ~ .unit-tag'); return (document.getElementById('qMeta') || {}).textContent + '｜' + (t ? t.textContent : '(無)'); }));
    const btn = await p.$('#qOpts button'); if (btn) await btn.click(); await p.waitForTimeout(400);
    const nx = await p.$('#qNext:visible'); if (nx) await nx.click(); await p.waitForTimeout(1400);
  }
  console.log(tags.join('\n'));
  ok('練習時題目下方有標籤', tags.some(t => !t.endsWith('(無)')), '');
} catch (e) { ok('流程跑完', false, e.message); }
await browser.close(); server.close();
if (bad.length) { console.log('\n沒過：\n- ' + bad.join('\n- ')); process.exit(1); }
console.log('\n全部通過');
