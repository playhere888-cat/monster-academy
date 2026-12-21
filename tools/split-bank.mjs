// 題庫年級分檔維護（2026-12-21）：node tools/split-bank.mjs [--check]
// 讀 js/bank-g1.js … bank-g6.js，驗證格式/去重/總數，更新 js/01-question-bank.js 的
// BANK_MANIFEST（各年級科目題數、總題數、難度分布）。--check 只驗證不寫檔。
// 新增題目：把 [題目,[選項],正解索引,解析,難度] 加進對應年級檔的科目陣列後跑本工具，
// 再跑 node tools/build.mjs 更新版號。
import fs from 'node:fs';
import vm from 'node:vm';
import zlib from 'node:zlib';

const CHECK = process.argv.includes('--check');
const data = {};
const ctx = { window: { __registerBankGrade: (g, d) => { data[g] = d; } }, console };
vm.createContext(ctx);
const bad = [];
const counts = {}, byDiff = { 1: 0, 2: 0, 3: 0 };
let total = 0;
for (let g = 1; g <= 6; g++) {
  const f = `js/bank-g${g}.js`;
  if (!fs.existsSync(f)) { bad.push(`缺少 ${f}`); continue; }
  const src = fs.readFileSync(f, 'utf8');
  try { vm.runInContext(src, ctx, { filename: f }); } catch (e) { bad.push(`${f} 執行錯誤：${e.message}`); continue; }
  if (!data[g]) { bad.push(`${f} 沒有註冊題庫`); continue; }
  counts[g] = {};
  for (const s of Object.keys(data[g])) {
    const rows = data[g][s], seen = new Set();
    counts[g][s] = rows.length; total += rows.length;
    for (const q of rows) {
      if (!Array.isArray(q) || q.length < 4 || !q[0] || !Array.isArray(q[1]) || q[1].length < 3 ||
          typeof q[2] !== 'number' || q[2] < 0 || q[2] >= q[1].length || !q[3])
        bad.push(`${g}|${s} 格式錯誤：${String(q && q[0]).slice(0, 40)}`);
      else if (new Set(q[1]).size !== q[1].length) bad.push(`${g}|${s} 選項重複：${q[0].slice(0, 40)}`);
      if (seen.has(q[0])) bad.push(`${g}|${s} 題幹重複：${q[0].slice(0, 40)}`);
      seen.add(q[0]);
      byDiff[q[4] >= 1 && q[4] <= 3 ? q[4] : 2]++;
    }
  }
  console.log(`${f}：${Object.values(counts[g]).reduce((a, b) => a + b, 0)} 題，${Math.round(Buffer.byteLength(src) / 1024)} KB（gzip ${Math.round(zlib.gzipSync(src).length / 1024)} KB）`);
}
console.log(`總計 ${total} 題（易 ${byDiff[1]}／中 ${byDiff[2]}／難 ${byDiff[3]}）`);
if (bad.length) { console.log('有問題：\n- ' + bad.slice(0, 30).join('\n- ')); process.exit(1); }

const core = fs.readFileSync('js/01-question-bank.js', 'utf8');
const manifest = `/*BANK_MANIFEST_START*/\nwindow.BANK_COUNTS=${JSON.stringify(counts)};\nwindow.__bankTotal=${total};\nwindow.__bankByDiff=${JSON.stringify(byDiff)};\n/*BANK_MANIFEST_END*/`;
const next = core.replace(/\/\*BANK_MANIFEST_START\*\/[\s\S]*?\/\*BANK_MANIFEST_END\*\//, manifest);
if (next === core) console.log('manifest 已是最新');
else if (CHECK) { console.log('manifest 需要更新：請跑 node tools/split-bank.mjs'); process.exit(1); }
else { fs.writeFileSync('js/01-question-bank.js', next); console.log('manifest 已更新，請再跑 node tools/build.mjs'); }
