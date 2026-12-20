// 題庫分年級拆檔（tools/build.mjs 會呼叫，不需安裝套件）
// 來源：js/01b-question-bank-extra.js（照舊在檔尾加新的一輪 mergeBankRound）
// 產生：js/bank/g1.js～g6.js（各年級的題庫擴充）與 js/01c-question-bank-loader.js（載入程式＋全部題數）
// 每個年級檔各自依內容算版號，某一輪只動到部分年級時，其他年級的孩子不用重新下載。
import fs from 'node:fs';
import vm from 'node:vm';
import crypto from 'node:crypto';

export const SOURCE = 'js/01b-question-bank-extra.js';
export const LOADER = 'js/01c-question-bank-loader.js';
export const gradeFile = g => `js/bank/g${g}.js`;
const sha = s => crypto.createHash('sha1').update(s).digest('hex').slice(0, 10);
const read = f => fs.readFileSync(f, 'utf8');
const empty = o => !o || !Object.keys(o).length;

// 執行 01b，只記錄每一輪交給 mergeBankRound 的資料（不真的併入）
function readRounds() {
  const rounds = [];
  const ctx = { console, Event: class {}, CustomEvent: class {} };
  ctx.window = ctx; ctx.self = ctx; ctx.dispatchEvent = () => {};
  ctx.mergeBankRound = (ZH, EN, FACT, MATH) => { rounds.push([ZH || {}, EN || {}, FACT || {}, MATH || {}]); return 0; };
  vm.createContext(ctx);
  vm.runInContext(read(SOURCE), ctx, { filename: SOURCE });
  for (const [ZH, EN, , MATH] of rounds) {
    if (!empty(ZH) || !empty(EN) || !empty(MATH))
      throw new Error('01b 只能放 FACT 格式的題目（國語／英文詞語對、數學出題資料請放 js/01-question-bank.js）');
  }
  return rounds.map(r => JSON.parse(JSON.stringify(r[2])));
}

// 01＋全部年級併入後的最終題數（給家長專區題數總覽與 __bankTotal）
function finalStats(rounds) {
  const ctx = { console };
  ctx.window = ctx; ctx.self = ctx;
  vm.createContext(ctx);
  vm.runInContext(read('js/01-question-bank.js'), ctx, { filename: 'js/01-question-bank.js' });
  for (const fact of rounds) ctx.mergeBankRound({}, {}, fact, {});
  const BANK = vm.runInContext('BANK', ctx);
  const counts = {};
  for (const g of Object.keys(BANK)) {
    counts[g] = {};
    for (const s of Object.keys(BANK[g])) counts[g][s] = new Set(BANK[g][s].map(q => q[0])).size;
  }
  return { total: ctx.__bankTotal, byDiff: { ...ctx.__bankByDiff }, counts };
}

export function splitBank() {
  const rounds = readRounds();
  const out = {}, hashes = {};
  for (let g = 1; g <= 6; g++) {
    const mine = rounds.map(f => Object.fromEntries(Object.entries(f).filter(([k]) => k.split('|')[0] === String(g))))
      .filter(f => !empty(f));
    const body = '"use strict";\n/* ' + g + ' 年級題庫擴充：由 tools/build.mjs 從 ' + SOURCE + ' 產生，請勿手改 */\n' +
      '__bankGradeData(' + g + ',' + JSON.stringify(mine) + ');\n';
    out[gradeFile(g)] = body;
    hashes[g] = sha(body);
  }
  const stats = finalStats(rounds);
  out[LOADER] = read('tools/bank-loader.template.js').replace('/*STATS*/null', JSON.stringify(stats));
  return { files: out, hashes, stats };
}

// index.html 內嵌：各年級檔網址（含各自版號）＋依存檔年級把該年級排在所有程式之後
export const BOOT_START = '<!-- 題庫分年級載入：開始（由 tools/build.mjs 產生，請勿手改） -->';
export const BOOT_END = '<!-- 題庫分年級載入：結束 -->';
export function bootBlock(hashes) {
  const list = [1, 2, 3, 4, 5, 6].map(g => `"${gradeFile(g)}?v=${hashes[g]}"`).join(',');
  return BOOT_START + '\n<script>(function(){var F=window.__bankFiles=[' + list + '];' +
    'try{var c=localStorage.getItem("monster-academy-progress-v1")||"",m;' +
    'if(c.indexOf("MA1.")===0&&(m=atob(c.slice(4,404)).match(/"grade":"?([1-6])\\b/))){' +
    'window.__bankBoot=+m[1];document.write(\'<script defer src="\'+F[m[1]-1]+\'"><\\/script>\')}' +
    '}catch(e){}})();</script>\n' + BOOT_END;
}
