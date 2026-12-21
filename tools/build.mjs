// 組版工具（不需安裝套件）：node tools/build.mjs
// 1. 更新紀錄：把 changelog/*.html（每個檔案一行 <li>…</li>）依檔名新到舊組進 index.html 的自動區塊。
// 2. 版號：依檔案內容算雜湊，寫進所有 ?v= 與 <meta name="ma-version">。
//    內容一樣版號就一樣，誰來跑結果都相同，兩個對話不會因為「各自換版號」而衝突。
//    題庫組（01／01b）只看題庫檔內容；程式組看其他 JS、CSS 與 index.html（不含版號本身）。
// 3. 連續的程式檔引用依檔名排序（延後題庫 01-question-bank2… 接在程式後、01b 最後），重複的只留一行。
// 加 --check：只檢查是否需要重組，不寫檔（需要時結束碼 1）。
import fs from 'node:fs';
import crypto from 'node:crypto';

const CHECK = process.argv.includes('--check');
const read = f => fs.readFileSync(f, 'utf8');
const orig = read('index.html');
let html = orig;

// ── 1. 更新紀錄 ──
const START = '<!-- 自動更新紀錄：開始（由 tools/build.mjs 從 changelog/ 產生，請勿手改） -->';
const END = '<!-- 自動更新紀錄：結束 -->';
if (!html.includes(START)) {
  html = html.replace('<ul class="update-list">', `<ul class="update-list">\n${START}\n${END}`);
}
const dir = 'changelog';
const items = fs.existsSync(dir)
  ? fs.readdirSync(dir).filter(f => f.endsWith('.html')).sort().reverse()
      .map(f => read(`${dir}/${f}`).trim()).filter(Boolean)
  : [];
for (const it of items) if (!/^<li>[\s\S]*<\/li>$/.test(it) || it.includes('\n')) {
  console.log('changelog 檔案格式不對（要一行 <li>…</li>）：' + it.slice(0, 60));
  process.exit(1);
}
const a = html.indexOf(START), b = html.indexOf(END);
html = html.slice(0, a + START.length) + '\n' + items.map(x => '        ' + x + '\n').join('') + html.slice(b);

// ── 2. 程式檔順序：連續的 <script defer src="js/…"> 依檔名排序（01b 題庫擴充檔固定最後），合併後不會亂 ──
html = html.replace(/((?:<script defer src="js\/[^"]+"><\/script>\n)+<script defer src="js\/[^"]+"><\/script>)/g, blk => {
  const tags = blk.split('\n');
  const name = t => t.match(/js\/([^"?]+)/)[1];
  const seen = new Set();
  return tags.filter(t => !seen.has(name(t)) && seen.add(name(t))).sort((x, y) => {
    const a = name(x), b = name(y);
    /* 延後載入的題庫（不擋首屏）：01-question-bank2、3… 排在程式後面，01b 永遠最後 */
    const rank = n => n.startsWith('01b-') ? 2 : /^01-question-bank\d/.test(n) ? 1 : 0;
    if (rank(a) !== rank(b)) return rank(a) - rank(b);
    return a < b ? -1 : a > b ? 1 : 0;
  }).join('\n');
});

// ── 2b. js/ 裡有、index.html 沒引用的程式檔自動補上（放在 01b 前面），避免別的對話用舊版 index.html 推送時漏掉新檔 ──
{
  const have = new Set([...html.matchAll(/src="js\/([^"?]+)/g)].map(m => m[1]));
  /* 延後題庫（01-question-bank2…）移到 01b 前面 */
  const lateTags = [...html.matchAll(/<script defer src="js\/01-question-bank\d[^"]*"><\/script>\n/g)].map(m => m[0]);
  const a01b = html.match(/<script defer src="js\/01b-[^"]+"><\/script>/);
  if (lateTags.length && a01b) { for (const t of lateTags) html = html.replace(t, ''); html = html.replace(a01b[0], lateTags.join('') + a01b[0]); }
  const miss = fs.readdirSync('js').filter(f => f.endsWith('.js') && !have.has(f)).sort();
  /* 新程式檔要放在延後題庫前面（2026-12-21 修：原本會插在延後題庫後面，健檢不過） */
  const anchor = html.match(/<script defer src="js\/01-question-bank\d[^"]*"><\/script>/) || html.match(/<script defer src="js\/01b-[^"]+"><\/script>/);
  if (miss.length && anchor) {
    html = html.replace(anchor[0], miss.map(f => `<script defer src="js/${f}?v="></script>`).join('\n') + '\n' + anchor[0]);
    console.log('補上沒被引用的程式檔：' + miss.join('、'));
  }
}

// ── 3. 版號 ──
const hash = parts => crypto.createHash('sha1').update(parts.join('\0')).digest('hex').slice(0, 10);
const refs = [...html.matchAll(/(?:src|href)="((?:js|css)\/[^"?]+)\?v=[^"]*"/g)].map(m => m[1]);
const isBank = f => /^js\/01b?-question-bank/.test(f);
const bankFiles = [...new Set(refs.filter(isBank))].sort();
const appFiles = [...new Set(refs.filter(f => !isBank(f)))].sort();
const skeleton = html.replace(/\?v=[0-9a-z]+"/g, '?v="').replace(/(name="ma-version" content=")[^"]*"/, '$1"');
const bankVer = 'b' + hash(bankFiles.map(f => f + '\n' + read(f)));
const appVer = 'a' + hash([skeleton, ...appFiles.map(f => f + '\n' + read(f))]);
html = html.replace(/((?:src|href)="((?:js|css)\/[^"?]+)\?v=)[0-9a-z]*"/g, (m, pre, f) => pre + (isBank(f) ? bankVer : appVer) + '"');
html = html.replace(/(name="ma-version" content=")[^"]*"/, '$1' + appVer + '"');

if (CHECK) {
  if (html !== orig) { console.log('index.html 需要重組：請跑 node tools/build.mjs'); process.exit(1); }
  console.log('組版已是最新'); process.exit(0);
}
if (html !== orig) fs.writeFileSync('index.html', html);
console.log(`組版完成：程式 ${appVer}、題庫 ${bankVer}、自動更新紀錄 ${items.length} 則${html === orig ? '（沒有變動）' : ''}`);
