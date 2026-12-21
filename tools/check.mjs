// 網站健檢（不需安裝套件）：node tools/check.mjs
// 結束碼 0＝正常；2＝被舊版單一檔案覆蓋（可自動還原）；1＝其他錯誤（要人處理）
import fs from 'node:fs';
import vm from 'node:vm';

const bad = [], read = f => fs.readFileSync(f, 'utf8');
const html = fs.existsSync('index.html') ? read('index.html') : '';

const size = Buffer.byteLength(html);
// 舊單檔 1.6–3.7 MB 且不引用 js/、css/；拆檔版每天會長（12/18 約 230 KB、12/20 約 320 KB），
// 上限放寬到 1.5 MB，避免正常內容變多時被誤判成舊檔而被「還原」掉
const overwritten = size < 20_000 || size > 1_500_000 || !html.includes('js/01-question-bank.js') || !html.includes('css/style.css');
if (overwritten) {
  console.log(`index.html 不是拆檔版（${Math.round(size / 1024)} KB），研判被舊檔覆蓋`);
  process.exit(2);
}

// 1. 引用的檔案都要存在
const refs = [...html.matchAll(/(?:src|href|data-xmas-src)="((?:js|css|img)\/[^"?]+|manifest\.webmanifest)/g)].map(m => m[1]);
for (const f of new Set(refs)) if (!fs.existsSync(f)) bad.push(`缺少檔案：${f}`);

// 2. 每個 JS 都要被載入、語法正確、順序由小到大
const loaded = refs.filter(f => f.endsWith('.js'));
for (const f of fs.readdirSync('js').filter(f => f.endsWith('.js'))) if (!loaded.includes('js/' + f)) bad.push(`js/${f} 沒有被 index.html 載入`);
const late = f => /^js\/01-question-bank\d/.test(f); /* 延後題庫：接在程式後、01b 前，不擋首屏 */
const order = loaded.filter(f => f !== 'js/01b-question-bank-extra.js' && !late(f));
const lateIdx = loaded.map((f, i) => late(f) ? i : -1).filter(i => i >= 0);
if (lateIdx.length && (lateIdx[0] !== loaded.length - 1 - lateIdx.length || lateIdx.some((v, i) => i && v !== lateIdx[i - 1] + 1))) bad.push('延後題庫（01-question-bank2…）要接在程式檔後面、01b 前面');
if (order.join() !== [...order].sort().join()) bad.push('JS 載入順序和檔名編號不一致');
if (loaded[loaded.length-1] !== 'js/01b-question-bank-extra.js') bad.push('01b 題庫擴充檔必須最後載入（defer 順序）');
let all = '';
for (const f of loaded) if (fs.existsSync(f)) {
  const code = read(f); all += code + '\n';
  try { new vm.Script(code, { filename: f }); } catch (e) { bad.push(`語法錯誤 ${f}：${e.message}`); }
}

// 3. 版本號要一致，否則使用者可能拿到新舊混用的檔案
const bankVers = new Set([...html.matchAll(/js\/01b?-question-bank[^"?]*\?v=([^"]+)"/g)].map(m => m[1]));
const appVers = new Set([...html.matchAll(/(?:js\/(?!01b?-question-bank)[^"?]+|css\/[^"?]+)\?v=([^"]+)"/g)].map(m => m[1]));
const vers = appVers;
if (bankVers.size !== 1) bad.push(`題庫 ?v= 版本號不一致：${[...bankVers].join('、') || '沒有版本號'}`);
if (appVers.size !== 1) bad.push(`程式 ?v= 版本號不一致：${[...appVers].join('、') || '沒有版本號'}`);
const metaVer = (html.match(/name="ma-version" content="([^"]+)"/) || [])[1];
if (metaVer !== [...appVers][0]) bad.push('ma-version 與程式 ?v= 不一致');

// 4. HTML 的 id 不重複；程式用 $("id") 找的元素要存在
const ids = [...html.replace(/<script[\s\S]*?<\/script>/g, '').matchAll(/\sid="([^"]+)"/g)].map(m => m[1]);
const dup = [...new Set(ids.filter((x, i) => ids.indexOf(x) !== i))];
if (dup.length) bad.push(`id 重複：${dup.join('、')}`);
const made = new Set([...ids, ...[...all.matchAll(/\bid=\\?["']([\w-]+)/g)].map(m => m[1]), ...[...all.matchAll(/\.id\s*=\s*"([\w-]+)"/g)].map(m => m[1])]);
const prefixes = [...all.matchAll(/\.id\s*=\s*"([\w-]+-)"\s*\+/g)].map(m => m[1]);
const missing = [...new Set([...all.matchAll(/\$\("([\w-]+)"\)/g)].map(m => m[1]))].filter(x => !made.has(x) && !prefixes.some(p => x.startsWith(p)));
if (missing.length) bad.push(`程式找不到這些元素：${missing.join('、')}`);

// 5. 大括號成對，避免整份樣式失效
const css = fs.existsSync('css/style.css') ? read('css/style.css').replace(/\/\*[\s\S]*?\*\//g, '') : '';
if (css.split('{').length !== css.split('}').length) bad.push('css/style.css 大括號不成對');

if (bad.length) { console.log('健檢沒過：\n- ' + bad.join('\n- ')); process.exit(1); }
console.log(`健檢通過：${loaded.length} 個 JS、${ids.length} 個元素、版本 ${[...vers][0]}`);
if (size > 900_000) console.log(`提醒：index.html 已 ${Math.round(size / 1024)} KB，超過 1.5 MB 會被當成舊檔還原，請把內容搬到 js/ 或 changelog/`);
