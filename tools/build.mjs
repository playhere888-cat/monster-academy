// 組版工具（不需安裝套件）：node tools/build.mjs
// 1. 更新紀錄：把 changelog/*.html（每個檔案一行 <li>…</li>）依檔名新到舊組進 index.html 的自動區塊。
// 2. 版號：依檔案內容算雜湊，寫進所有 ?v= 與 <meta name="ma-version">。
//    內容一樣版號就一樣，誰來跑結果都相同，兩個對話不會因為「各自換版號」而衝突。
//    題庫組（01／01b）只看題庫檔內容；程式組看其他 JS、CSS 與 index.html（不含版號本身）。
// 3. 連續的程式檔引用依檔名排序，重複的只留一行。
// 4. 題庫分年級（2026-12-20）：把 js/01b-question-bank-extra.js 拆成 js/bank/g1～g6.js，
//    產生 js/01c-question-bank-loader.js，並在 index.html 寫入依存檔年級載入的內嵌程式（tools/bank-split.mjs）。
//    01b 仍是題庫擴充的原始檔，但不再直接被 index.html 載入（引用會被自動移除）。
// 加 --check：只檢查是否需要重組，不寫檔（需要時結束碼 1）。
import fs from 'node:fs';
import crypto from 'node:crypto';
import { splitBank, bootBlock, BOOT_START, BOOT_END, LOADER } from './bank-split.mjs';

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

// ── 2. 題庫分年級：01b 不直接載入，改載 01c 載入程式；內嵌程式放在程式檔清單之後 ──
const bank = splitBank();
html = html.replace(/<script defer src="js\/01b-question-bank-extra\.js[^"]*"><\/script>(\n)?/g, '');
if (!html.includes(`src="${LOADER}`)) {
  html = html.replace(/(<script defer src="js\/01-question-bank\.js[^"]*"><\/script>)/, `$1\n<script defer src="${LOADER}?v="></script>`);
}
if (html.includes(BOOT_START)) {
  html = html.slice(0, html.indexOf(BOOT_START)) + bootBlock(bank.hashes) + html.slice(html.indexOf(BOOT_END) + BOOT_END.length);
} else {
  const tags = [...html.matchAll(/<script defer src="js\/[^"]+"><\/script>/g)];
  const last = tags[tags.length - 1];
  const at = last.index + last[0].length;
  html = html.slice(0, at) + '\n' + bootBlock(bank.hashes) + html.slice(at);
}
let filesChanged = false;
for (const [f, body] of Object.entries(bank.files)) {
  if (fs.existsSync(f) && read(f) === body) continue;
  filesChanged = true;
  if (!CHECK) { fs.mkdirSync(f.replace(/\/[^/]+$/, ''), { recursive: true }); fs.writeFileSync(f, body); }
}

// ── 3. 程式檔順序：連續的 <script defer src="js/…"> 依檔名排序，合併後不會亂 ──
html = html.replace(/((?:<script defer src="js\/[^"]+"><\/script>\n)+<script defer src="js\/[^"]+"><\/script>)/g, blk => {
  const tags = blk.split('\n');
  const name = t => t.match(/js\/([^"?]+)/)[1];
  const seen = new Set();
  return tags.filter(t => !seen.has(name(t)) && seen.add(name(t))).sort((x, y) => {
    const a = name(x), b = name(y);
    return a < b ? -1 : a > b ? 1 : 0;
  }).join('\n');
});

// ── 4. 版號 ──
const hash = parts => crypto.createHash('sha1').update(parts.join('\0')).digest('hex').slice(0, 10);
const refs = [...html.matchAll(/(?:src|href)="((?:js|css)\/[^"?]+)\?v=[^"]*"/g)].map(m => m[1]);
const isBank = f => /^js\/01[a-z]?-question-bank/.test(f);
const bankFiles = [...new Set(refs.filter(isBank))].sort();
const appFiles = [...new Set(refs.filter(f => !isBank(f)))].sort();
const skeleton = html.replace(/\?v=[0-9a-z]+"/g, '?v="').replace(/(name="ma-version" content=")[^"]*"/, '$1"');
const bankVer = 'b' + hash(bankFiles.map(f => f + '\n' + (bank.files[f] ?? read(f))));
const appVer = 'a' + hash([skeleton, ...appFiles.map(f => f + '\n' + read(f))]);
html = html.replace(/((?:src|href)="((?:js|css)\/[^"?]+)\?v=)[0-9a-z]*"/g, (m, pre, f) => pre + (isBank(f) ? bankVer : appVer) + '"');
html = html.replace(/(name="ma-version" content=")[^"]*"/, '$1' + appVer + '"');

if (CHECK) {
  if (html !== orig || filesChanged) { console.log('index.html 或題庫分年級檔需要重組：請跑 node tools/build.mjs'); process.exit(1); }
  console.log('組版已是最新'); process.exit(0);
}
if (html !== orig) fs.writeFileSync('index.html', html);
console.log(`組版完成：程式 ${appVer}、題庫 ${bankVer}（共 ${bank.stats.total} 題，分 6 個年級檔）、自動更新紀錄 ${items.length} 則${html === orig && !filesChanged ? '（沒有變動）' : ''}`);
