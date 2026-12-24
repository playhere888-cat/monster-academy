// 全站偵錯掃描（2026-12-20）：程式錯誤、檔案 404、版面吃字／超出畫面、圖片圖示異常、按鍵沒反應／被蓋住，
// 加上出題檢查（數學學習單大量產題：負數、undefined、NaN）與學習單算式驗算（算式結果要等於答案）。
//   node tools/sweep.mjs            # 本機檔案（推送前）
//   node tools/sweep.mjs --live     # 正式站 https://monster-academy.onrender.com/ （上線後回測；外部網址一律擋掉，不算訪客數）
//   選項：--widths=390,320  --no-click  --only=quiz,parent
// 有問題時結束碼為 1。需要 playwright（與 smoke.mjs 相同）。
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
const { chromium } = createRequire(import.meta.url)(process.env.PLAYWRIGHT || 'playwright');
const arg = k => { const a = process.argv.find(x => x === '--' + k || x.startsWith('--' + k + '=')); return a ? (a.split('=')[1] ?? true) : null; };
const LIVE = !!arg('live');
const root = process.cwd();
const types = { html: 'text/html', js: 'text/javascript', css: 'text/css', webp: 'image/webp', png: 'image/png', svg: 'image/svg+xml', jpg: 'image/jpeg', json: 'application/json' };
let server = null, url = 'https://monster-academy.onrender.com/';
if (!LIVE) {
  server = http.createServer((q, r) => {
    const p = path.join(root, decodeURIComponent(new URL(q.url, 'http://x').pathname).replace(/\/$/, '/index.html'));
    if (!p.startsWith(root + path.sep) || !fs.existsSync(p)) { r.writeHead(404); return r.end(); }
    r.writeHead(200, { 'content-type': types[p.split('.').pop()] || 'application/octet-stream' }); fs.createReadStream(p).pipe(r);
  }).listen(0);
  await new Promise(r => server.once('listening', r));
  url = `http://localhost:${server.address().port}/`;
}
const WIDTHS = String(arg('widths') || '390,320').split(',').map(Number);
const CLICK = !arg('no-click');
const ONLY = arg('only') || '';
const out = { errors: [], layout: [], images: [], noreact: [], covered: [], skipped: new Set(), r404: [] };

const SECTIONS = [
  ['home', p => p.evaluate(() => __showPage('home'))],
  ...['quiz', 'typelab', 'flash', 'speaking', 'trace'].map(s => ['quiz:' + s, p => p.evaluate(s => { __showPage('quiz'); document.querySelector(`.pg-sub[data-sub="${s}"]`).click() }, s)]),
  ...['challenge', 'speed', 'contest', 'sprint'].map(s => ['challenge:' + s, p => p.evaluate(s => { __showPage('challenge'); document.querySelector(`.pg-sub[data-sub="${s}"]`).click() }, s)]),
  ...['grades', 'worksheet', 'calendar'].map(s => ['resource:' + s, p => p.evaluate(s => { __showPage('resource'); document.querySelector(`.pg-sub[data-sub="${s}"]`).click() }, s)]),
  ...['world', 'wrong', 'teach', 'cert'].map(s => ['adventure:' + s, p => p.evaluate(s => { __showPage('adventure'); document.querySelector(`[data-plus-tab="${s}"]`).click() }, s)]),
  ...['overview', 'detail', 'reward', 'letter', 'eye', 'msg'].map(s => ['parent:' + s, p => p.evaluate(s => { __openParentPage(s); document.querySelectorAll('details.pfold').forEach(d => d.open = true) }, s)]),
].filter(([n]) => !ONLY || ONLY.split(',').some(o => n.startsWith(o)));

const DANGER = /刪除|清除|重設|登出|切換|重置|移除|刪掉|還原|下載|列印|匯出|備份檔|找回|寄|送出|留言|開始學習|換年級|領養|全部重來|登入|註冊|上傳|同步/;

async function setup(browser, w) {
  const ctx = await browser.newContext({ viewport: { width: w, height: 844 }, locale: 'zh-TW', timezoneId: 'Asia/Taipei', reducedMotion: 'reduce' });
  await ctx.route(u => !u.href.startsWith(url), r => r.abort());
  const p = await ctx.newPage(); p.setDefaultTimeout(8000);
  await p.goto(url); await p.waitForFunction(() => window.__entryReady);
  await p.click('#formalStart'); await p.waitForTimeout(800);
  await p.click('#gateGrades button:nth-child(3)'); await p.fill('#gateName', '測試'); await p.click('#gatePets button:nth-child(1)'); await p.click('#gateStart');
  await p.waitForTimeout(1500);
  for (const id of ['levelupOk', 'rewardModalOk', 'a2hsOk', 'cloudGuideSkip']) await p.evaluate(id => { const e = document.getElementById(id); if (e && e.getClientRects().length) e.click(); }, id);
  await p.waitForTimeout(3500);
  const snap = await p.evaluate(() => JSON.stringify(Object.assign({}, localStorage)));
  await ctx.close();
  return snap;
}

async function freshPage(browser, w, snap, tag) {
  const ctx = await browser.newContext({ viewport: { width: w, height: 844 }, locale: 'zh-TW', timezoneId: 'Asia/Taipei', reducedMotion: 'reduce' });
  await ctx.route(u => !u.href.startsWith(url), r => r.abort());
  await ctx.addInitScript(s => { if (!sessionStorage.getItem('__seeded')) { const o = JSON.parse(s); for (const k in o) localStorage.setItem(k, o[k]); sessionStorage.setItem('__seeded', '1'); } }, snap);
  const p = await ctx.newPage(); p.setDefaultTimeout(8000);
  p.on('pageerror', e => out.errors.push(`[${w}] ${tag.v}: ${e.message}`));
  p.on('console', m => { if (m.type() === 'error' && !/net::ERR_FAILED|Failed to load resource/.test(m.text())) out.errors.push(`[${w}] ${tag.v} console: ${m.text().slice(0, 200)}`); });
  p.on('response', r => { if (r.status() >= 400 && r.url().startsWith(url) && !r.url().endsWith('favicon.ico')) out.r404.push(r.url().replace(url, '')); });
  p.on('dialog', d => d.dismiss().catch(() => {}));
  await p.goto(url + (LIVE ? '?nc=' + Date.now() : '')); await p.waitForFunction(() => window.__entryReady); await p.waitForTimeout(3200);
  await p.evaluate(() => { for (const id of ['levelupOk', 'rewardModalOk', 'a2hsOk', 'cloudGuideSkip']) { const e = document.getElementById(id); if (e && e.getClientRects().length) e.click(); } });
  return { p, ctx };
}

// 版面檢查（在頁面內執行）
const LAYOUT = () => {
  const vw = innerWidth, res = [];
  const vis = e => { const r = e.getBoundingClientRect(); if (!r.width || !r.height) return false; const s = getComputedStyle(e); return s.visibility !== 'hidden' && s.display !== 'none' && +s.opacity > 0.05; };
  const name = e => { let s = e.tagName.toLowerCase(); if (e.id) s += '#' + e.id; else if (e.className && typeof e.className === 'string') s += '.' + e.className.trim().split(/\s+/).slice(0, 2).join('.'); const par = e.closest('[id]'); return s + (par && par !== e ? ' in #' + par.id : ''); };
  const txt = e => (e.innerText || e.textContent || '').trim().replace(/\s+/g, ' ').slice(0, 30);
  const clipsX = e => { for (let a = e.parentElement; a && a !== document.body; a = a.parentElement) { const s = getComputedStyle(a); if (/(auto|scroll|hidden|clip)/.test(s.overflowX)) return a; } return null; };
  if (document.documentElement.scrollWidth > vw + 1) res.push(['頁面橫向溢出', 'html', `scrollWidth ${document.documentElement.scrollWidth} > ${vw}`]);
  const all = [...document.querySelectorAll('body *')].filter(e => !e.closest('svg') && !e.closest('.pet-tuck, #petWidget, .a2hs-track') && !['SCRIPT', 'STYLE', 'BR', 'OPTION'].includes(e.tagName));
  for (const e of all) {
    if (!vis(e)) continue;
    const r = e.getBoundingClientRect(), s = getComputedStyle(e);
    if (s.position === 'fixed' && (r.right < 0 || r.left > vw)) continue;
    // 超出螢幕右側且沒有可捲動祖先
    if ((r.right > vw + 2 || r.left < -2) && r.width < vw * 3) {
      const c = clipsX(e);
      if (!c) res.push(['超出螢幕', name(e), `${Math.round(r.left)}~${Math.round(r.right)} "${txt(e)}"`]);
      else { const cr = c.getBoundingClientRect(), cs = getComputedStyle(c); if (/hidden|clip/.test(cs.overflowX) && (r.right > cr.right + 2 || r.left < cr.left - 2) && cr.right <= vw + 2 && e.children.length === 0 && txt(e)) res.push(['被裁切', name(e), `"${txt(e)}"`]); }
    }
    // 文字被截：有直接文字節點
    const direct = [...e.childNodes].some(n => n.nodeType === 3 && n.textContent.trim());
    if (direct) {
      if (e.scrollWidth > e.clientWidth + 2 && e.clientWidth > 0 && !/(auto|scroll)/.test(s.overflowX) && s.display !== 'inline') {
        res.push([/hidden|clip/.test(s.overflowX) || s.textOverflow === 'ellipsis' ? '吃字(截斷)' : '文字溢出框', name(e), `${e.scrollWidth}>${e.clientWidth} "${txt(e)}"`]);
      }
      if (e.scrollHeight > e.clientHeight + 3 && e.clientHeight > 0 && /hidden|clip/.test(s.overflowY) && !/(auto|scroll)/.test(s.overflowY)) res.push(['吃字(上下截)', name(e), `${e.scrollHeight}>${e.clientHeight} "${txt(e)}"`]);
      // 按鈕標籤中文被拆成單字一行
      if (/BUTTON|A|LABEL/.test(e.tagName) || e.classList.contains('pill')) {
        const t = txt(e);
        if (t.length >= 2 && t.length <= 8 && s.display !== 'inline' && e.querySelectorAll('br,div,p,small').length === 0) {
          // 只看文字節點本身的行數（圖示在上、文字在下是設計，不算）
          const tops = new Set();
          const walk = document.createTreeWalker(e, NodeFilter.SHOW_TEXT);
          for (let tn; (tn = walk.nextNode());) { if (!tn.textContent.trim()) continue; const rg = document.createRange(); rg.selectNodeContents(tn); for (const x of rg.getClientRects()) if (x.width > 1) tops.add(Math.round(x.top / 4)); }
          if (tops.size >= 2) res.push(['短按鈕文字擠成多行', name(e), `${tops.size} 行 "${t}"`]);
        }
      }
    }
  }
  return res;
};
const IMAGES = () => {
  const res = [];
  const vis = e => { const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0 && getComputedStyle(e).visibility !== 'hidden'; };
  for (const im of document.querySelectorAll('img')) if (vis(im) && (!im.complete || im.naturalWidth === 0)) res.push(['圖片壞掉', im.getAttribute('src')?.slice(0, 80)]);
  for (const u of document.querySelectorAll('use')) { const h = u.getAttribute('href') || u.getAttribute('xlink:href'); if (h && h.startsWith('#') && !document.getElementById(h.slice(1))) res.push(['圖示找不到', h + ' in #' + (u.closest('[id]') || {}).id]); }
  for (const sv of document.querySelectorAll('svg')) {
    if (!vis(sv) || sv.closest('svg') !== sv) continue;
    let bb; try { bb = sv.getBBox(); } catch (e) { continue; }
    if (sv.querySelector('path,circle,rect,ellipse,polygon,use,text,g,line,polyline,image') && bb.width === 0 && bb.height === 0) res.push(['圖案是空的', 'svg in #' + (sv.closest('[id]') || {}).id + ' .' + (sv.parentElement.className || '')]);
  }
  // 背景圖
  for (const e of document.querySelectorAll('[style*="url("]')) { const m = e.getAttribute('style').match(/url\(["']?([^"')]+)/); if (m && !/^data:|^#/.test(m[1])) res.push(['背景圖待查', m[1]]); }
  return res;
};

const browser = await chromium.launch();
// 預覽→試玩彈窗 Esc→正式開始建檔流程（2026-12-21 新增：曾因預覽重置漏欄位讓口說跟讀出錯，正式建檔流程掃不到）
{
  const w = WIDTHS[0], tag = { v: 'preview-flow' };
  const ctx = await browser.newContext({ viewport: { width: w, height: 844 }, locale: 'zh-TW', timezoneId: 'Asia/Taipei', reducedMotion: 'reduce' });
  await ctx.route(u => !u.href.startsWith(url), r => r.abort());
  const p = await ctx.newPage(); p.setDefaultTimeout(8000);
  p.on('pageerror', e => out.errors.push(`[${w}] preview-flow: ${e.message}`));
  p.on('dialog', d => d.dismiss().catch(() => {}));
  try {
    await p.goto(url + (LIVE ? '?nc=' + Date.now() : '')); await p.waitForFunction(() => window.__entryReady); await p.waitForTimeout(800);
    await p.click('#previewStart'); await p.waitForTimeout(1200);
    const barH = await p.evaluate(() => document.getElementById('guestBar').getBoundingClientRect().height);
    if (w <= 560 && barH > 190) out.layout.push(`[${w}] preview-flow 預覽底列太高: ${Math.round(barH)}px`);
    await p.click('#guestBarTrial'); await p.waitForTimeout(600);
    await p.keyboard.press('Escape'); await p.waitForTimeout(300);
    if (await p.evaluate(() => !document.getElementById('trialModal').classList.contains('hidden'))) out.noreact.push('preview-flow: 試玩彈窗按 Esc 沒關閉');
    await p.click('#guestBarJoin'); await p.waitForTimeout(800);
    await p.click('#gateGrades button:nth-child(3)'); await p.fill('#gateName', '測試'); await p.click('#gatePets button:nth-child(1)'); await p.click('#gateStart');
    await p.waitForTimeout(2000);
    await p.evaluate(() => { __showPage('quiz'); document.querySelector('.pg-sub[data-sub="speaking"]').click(); });
    await p.waitForTimeout(800);
  } catch (e) { out.errors.push(`[${w}] preview-flow 掃描失敗: ${e.message.split('\n')[0]}`); }
  await ctx.close();
}
// 科目玩法（64 號檔）五科逐一切換＋知識冒險路線（65 號檔）卡片檢查（2026-12-21 新增）
{
  const w = WIDTHS[0], snap = await setup(browser, w), tag = { v: 'subject-play' };
  const { p, ctx } = await freshPage(browser, w, snap, tag);
  try {
    await p.evaluate(() => { __showPage('quiz'); document.querySelector('.pg-sub[data-sub="typelab"]').click(); });
    await p.waitForTimeout(600);
    if (!await p.evaluate(() => !!document.querySelector('[data-subject-play]'))) out.noreact.push('subject-play: 找不到科目玩法分頁');
    else {
      await p.evaluate(() => document.querySelector('[data-subject-play]').click()); await p.waitForTimeout(600);
      const subjs = await p.evaluate(() => [...document.querySelectorAll('[data-sp-subj]')].map(b => b.dataset.spSubj));
      if (subjs.length < 4) out.noreact.push('subject-play: 科目按鈕只有 ' + subjs.length + ' 個');
      for (const s of subjs) {
        await p.evaluate(s => document.querySelector(`[data-sp-subj="${s}"]`).click(), s); await p.waitForTimeout(500);
        for (const [k, n, i] of await p.evaluate(LAYOUT)) out.layout.push(`[${w}] subject-play:${s} ${k}: ${n} ${i || ''}`);
        for (const [k, i] of await p.evaluate(IMAGES)) out.images.push(`[${w}] subject-play:${s} ${k}: ${i}`);
      }
    }
    await p.evaluate(() => { __showPage('adventure'); document.querySelector('[data-plus-tab="world"]').click(); });
    await p.waitForTimeout(900);
    const km = await p.evaluate(() => ({ card: !!document.getElementById('kmapCard'), nodes: document.querySelectorAll('.km-node').length }));
    if (!km.card || km.nodes < 2) out.noreact.push('knowledge-map: 路線卡不存在或格子太少 ' + JSON.stringify(km));
    for (const [k, n, i] of await p.evaluate(LAYOUT)) out.layout.push(`[${w}] knowledge-map ${k}: ${n} ${i || ''}`);
  } catch (e) { out.errors.push(`[${w}] subject-play 掃描失敗: ${e.message.split('\n')[0]}`); }
  await ctx.close();
}
// 節慶主題字體檢查（2026-12-21 新增）：17 個節慶逐一切換，查吃字／溢出／重疊
for (const w of WIDTHS) {
  const snap = await setup(browser, w), tag = { v: 'festival' };
  const { p, ctx } = await freshPage(browser, w, snap, tag);
  try {
    await p.evaluate(() => __showPage('home')); await p.waitForTimeout(600);
    const ids = await p.evaluate(() => window.__festCal.ids);
    for (const id of ids) {
      await p.evaluate(id => { applyFest(id, { preview: true }); window.scrollTo(0, 0); }, id);
      await p.waitForTimeout(200);
      for (const [k, n, i] of await p.evaluate(LAYOUT)) out.layout.push(`[${w}] festival:${id} ${k}: ${n} ${i || ''}`);
    }
    await p.evaluate(() => applyFest(null));
  } catch (e) { out.errors.push(`[${w}] festival 掃描失敗: ${e.message.split('\n')[0]}`); }
  await ctx.close();
}
for (const w of WIDTHS) {
  const snap = await setup(browser, w);
  for (const [sec, go] of SECTIONS) {
    const tag = { v: sec };
    let { p, ctx } = await freshPage(browser, w, snap, tag);
    try {
      await go(p); await p.waitForTimeout(900);
      for (const [k, n, i] of await p.evaluate(LAYOUT)) out.layout.push(`[${w}] ${sec} ${k}: ${n} ${i || ''}`);
      for (const [k, i] of await p.evaluate(IMAGES)) out.images.push(`[${w}] ${sec} ${k}: ${i}`);
      if (CLICK && w === WIDTHS[0]) {
        // 收集本區可見按鍵
        const list = await p.evaluate(() => {
          const vis = e => { const r = e.getBoundingClientRect(); if (!r.width || !r.height) return false; for (let a = e; a; a = a.parentElement) { const s = getComputedStyle(a); if (s.display === 'none' || s.visibility === 'hidden') return false; } return true; };
          const els = [...document.querySelectorAll('button, [role=button], a[href^="#"], summary, .pill, .opt, [onclick]')].filter(e => vis(e) && !e.closest('nav, .nav-in, header, footer, .pg-subs, #pgSubs') && !e.disabled);
          let i = 0; return els.map(e => { e.dataset.swk = 'k' + (i++); return { k: e.dataset.swk, t: (e.innerText || e.getAttribute('aria-label') || e.title || e.id || '').trim().replace(/\s+/g, ' ').slice(0, 24), id: e.id, cls: (typeof e.className === 'string' ? e.className : '').slice(0, 40) }; });
        });
        for (const b of list) {
          if (DANGER.test(b.t)) { out.skipped.add(`${sec}: ${b.t}`); continue; }
          // 新同學的歡迎信通知會晚幾秒從下方跳出，先按「等一下再看」（和 smoke.mjs 一樣），才不會被當成蓋住按鍵
          if (!/^letterNote/.test(b.id)) await p.evaluate(() => { const n = document.getElementById('letterNote'), l = document.getElementById('letterNoteLater'); if (n && l && !n.hidden) { l.click(); n.hidden = true; } });
          const r = await p.evaluate(k => new Promise(res => {
            const e = document.querySelector(`[data-swk="${k}"]`);
            if (!e || !e.isConnected) return res({ gone: 1 });
            const vis = (() => { const r = e.getBoundingClientRect(); return r.width && r.height; })();
            if (!vis) return res({ gone: 1 });
            e.scrollIntoView({ block: 'center' });
            const rc = e.getBoundingClientRect(), cx = rc.left + rc.width / 2, cy = rc.top + rc.height / 2;
            const top = document.elementFromPoint(cx, cy);
            const covered = top && top !== e && !e.contains(top) && !top.contains(e) ? (top.id || top.className || top.tagName) : '';
            let n = 0; const mo = new MutationObserver(m => { n += m.filter(x => !(x.type === 'attributes' && x.attributeName === 'data-swk')).length; });
            mo.observe(document.documentElement, { subtree: true, childList: true, attributes: true, characterData: true });
            const h = location.hash, sy = scrollY, pg = document.documentElement.dataset.page; let dlg = 0;
            const oa = window.alert, oc = window.confirm, op = window.prompt, oo = window.open;
            window.alert = () => { dlg++ }; window.confirm = () => { dlg++; return false }; window.prompt = () => { dlg++; return null }; window.open = () => { dlg++; return null };
            let sp = 0; const osp = window.speechSynthesis && speechSynthesis.speak; if (osp) speechSynthesis.speak = () => { sp++ };
            try { e.click(); } catch (err) { }
            setTimeout(() => { mo.disconnect(); window.alert = oa; window.confirm = oc; window.prompt = op; window.open = oo; if (osp) speechSynthesis.speak = osp; res({ n, dlg, sp, moved: location.hash !== h || Math.abs(scrollY - sy) > 5 || document.documentElement.dataset.page !== pg, covered }); }, 500);
          }), b.k).catch(e => ({ err: e.message }));
          if (r.err && /closed|navigat|destroyed/.test(r.err)) { await ctx.close(); ({ p, ctx } = await freshPage(browser, w, snap, tag)); await go(p); await p.waitForTimeout(700); await p.evaluate(() => 0); break; }
          if (r.gone) continue;
          if (r.covered) out.covered.push(`${sec}: "${b.t}" #${b.id} 被 ${String(r.covered).slice(0, 40)} 蓋住`);
          if (!r.n && !r.dlg && !r.sp && !r.moved) out.noreact.push(`${sec}: "${b.t}" #${b.id} .${b.cls}`);
          // 若開了彈窗/切走頁面，關掉回本區
          out.tested = (out.tested || 0) + 1;
          await p.evaluate(() => { document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true })); const pp = document.getElementById('petPanel'); if (pp && !pp.classList.contains('hidden')) { window.__ppOpenBy = 1; pp.classList.add('hidden'); } });
        }
      }
    } catch (e) { out.errors.push(`[${w}] ${sec} 掃描失敗: ${e.message.split('\n')[0]}`); }
    await ctx.close();
  }
}

// 出題檢查：數學學習單（02 號檔出題器）與依單元出卷大量產題，答案不可負數／undefined／NaN；學習單算式要等於答案
{
  const ctx = await browser.newContext(); await ctx.route(u => !u.href.startsWith(url), r => r.abort());
  const p = await ctx.newPage(); p.on('pageerror', e => out.errors.push('出題檢查: ' + e.message));
  await p.goto(url + (LIVE ? '?nc=' + Date.now() : '')); await p.waitForFunction(() => window.__entryReady); await p.waitForTimeout(1500);
  const r = await p.evaluate(() => {
    const bad = new Set(), wrong = new Set(); let n = 0, withSteps = 0;
    const keep = wsKind, kg = wsGrade;
    for (const kind of ['math', 'unit']) for (let g = 1; g <= 6; g++) for (let t = 0; t < (kind === 'math' ? 120 : 30); t++) {
      wsKind = kind; setWsGrade(g); genWorksheet();
      for (const it of wsItems) {
        n++; const a = String(it.a);
        if (/undefined|NaN|null|Infinity/.test(a + it.q) || /^-\d/.test(a) || a === '') bad.add(`${kind}${g} ${it.q} → ${a}`);
        if (!window.__wsMathSteps) continue;
        const s = __wsMathSteps(it.q, it.a); if (!s) continue; withSteps++;
        if (!s.startsWith('算式') || s.includes('…')) continue;
        const m = s.replace(/（[^）]*）/g, '').match(/= ([\d.]+)(?!.*= [\d.])/), av = parseFloat(a.replace(/[,，]/g, ''));
        if (m && !isNaN(av) && Math.abs(parseFloat(m[1]) - av) > 1e-6) wrong.add(`${kind}${g} ${it.q} → ${a} ｜ ${s}`);
      }
    }
    wsKind = keep; setWsGrade(kg); genWorksheet();
    return { n, withSteps, bad: [...bad].slice(0, 20), wrong: [...wrong].slice(0, 20) };
  });
  out.gen = r.bad.map(x => '答案異常: ' + x).concat(r.wrong.map(x => '算式不等於答案: ' + x));
  out.genInfo = `產題 ${r.n} 題，有算式 ${r.withSteps} 題`;
  await ctx.close();
}
await browser.close(); if (server) server.close();
const uniq = a => [...new Set(a)];
let problems = 0;
console.log(`怪獸學院全站掃描（${LIVE ? '正式站' : '本機'}，寬度 ${WIDTHS.join('/')}）`);
for (const [k, label] of [['errors', '程式錯誤'], ['r404', '檔案載不到'], ['layout', '版面（吃字／超出畫面）'], ['images', '圖片圖示異常'], ['covered', '按鍵被蓋住'], ['noreact', '按鍵沒反應'], ['gen', '出題／算式']]) {
  const a = uniq(out[k] || []); problems += a.length;
  console.log(`\n${a.length ? '✗' : '✓'} ${label}：${a.length}`); a.forEach(x => console.log('  ' + x));
}
console.log(`\n點過按鍵 ${out.tested || 0} 個；為了不改動存檔而略過：${[...out.skipped].join('、') || '無'}`);
console.log(out.genInfo || '');
console.log(problems ? `\n共 ${problems} 個問題` : '\n全部通過');
process.exit(problems ? 1 : 0);
