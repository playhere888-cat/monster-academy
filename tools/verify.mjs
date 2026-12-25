// 改完自查，一個指令跑完現有檢查：node tools/verify.mjs [--full]
// 需要 Node 22 以上。不改任何檔案、不送出資料、不需要 AI（test-admin 會讀一次正式站首頁，連不到也照常通過）。
// 只呼叫既有測試，這裡另外補「sw.js 語法」和「設定與機密」兩項。
//   預設：健檢、組版、題庫、主題標記、雲端後端、設定與機密；裝得到瀏覽器時再跑操作測試。
//   --full：再加全站掃描 sweep.mjs（約 10 分鐘，改版面或按鍵時跑）。
// 結束碼 1＝有沒過的。沒有瀏覽器時操作測試會列成「沒測」，不算通過，回報時要照實說。
import fs from 'node:fs';
import { execFileSync, spawnSync } from 'node:child_process';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';

process.chdir(fileURLToPath(new URL('..', import.meta.url)));
const FULL = process.argv.includes('--full');
const passed = [], failed = [], skipped = [];

function run(name, args) {
  const r = spawnSync(process.execPath, args, { encoding: 'utf8', maxBuffer: 1 << 28 });
  const out = ((r.stdout || '') + (r.stderr || '')).trim();
  if (r.status === 0) { passed.push(name); console.log(`✓ ${name}`); return; }
  failed.push(name);
  console.log(`✗ ${name}（node ${args.join(' ')}）\n${out.slice(-3000)}\n`);
}
function report(name, problems) {
  if (!problems.length) { passed.push(name); console.log(`✓ ${name}`); return; }
  failed.push(name);
  console.log(`✗ ${name}\n- ${problems.join('\n- ')}\n`);
}
function skip(name, why) { skipped.push(name); console.log(`－ ${name}：沒測，${why}`); }

// 設定與機密：改錯會讓孩子進度不見、後端部署到別的地方，或把密鑰公開
function settings() {
  const bad = [], read = f => fs.readFileSync(f, 'utf8');
  if (!read('js/21-autosave.js').includes('"monster-academy-progress-v1"'))
    bad.push('js/21-autosave.js 的存檔鍵不是 monster-academy-progress-v1，現有孩子的進度會讀不到');
  const toml = read('cloud/wrangler.toml').replace(/^\s*#.*$/gm, '');
  if (!/^name = "monster-academy"$/m.test(toml)) bad.push('cloud/wrangler.toml 的 name 要維持 monster-academy，否則會部署到另一個 Worker');
  if (!/^database_name = "monster-academy"$/m.test(toml)) bad.push('cloud/wrangler.toml 的 database_name 被改過，後端會連到別的資料庫');
  const setKey = toml.match(/^\s*\w*(PASSWORD|SECRET|PEPPER|TOKEN|API_KEY)\w*\s*=/im);
  if (setKey) bad.push('cloud/wrangler.toml 寫了密鑰欄位，密鑰只能放 Cloudflare secret');
  const KEYS = /sk-[A-Za-z0-9_-]{20,}|gh[pousr]_[A-Za-z0-9]{30,}|github_pat_\w{30,}|xkeysib-\w{20,}|AIza[\w-]{35}|\bre_[A-Za-z0-9]{8,}_[A-Za-z0-9]{16,}|\b\d{8,10}:AA[\w-]{30,}|-----BEGIN [A-Z ]*PRIVATE KEY-----/;
  const files = execFileSync('git', ['ls-files', '-z', '--cached', '--others', '--exclude-standard'], { encoding: 'utf8' }).split('\0');
  for (const f of files) {
    if (!f || !fs.existsSync(f) || !/\.(m?js|json|html|css|md|toml|ya?ml|sh|sql|txt|webmanifest|env)$|(^|\/)\.[^/]+$/i.test(f)) continue;
    if (/(^|\/)\.(env|dev\.vars)(\.|$)/.test(f)) bad.push(`${f} 是放密鑰的檔案，不可進 repo`);
    if (KEYS.test(read(f))) bad.push(`${f} 裡有像密鑰的字串（內容不顯示）`); // 只報檔名，避免密鑰進到紀錄
  }
  return bad;
}

function hasBrowser() {
  try {
    const { chromium } = createRequire(import.meta.url)(process.env.PLAYWRIGHT || 'playwright');
    return fs.existsSync(chromium.executablePath());
  } catch { return false; }
}

run('網站健檢', ['tools/check.mjs']);
run('組版是最新的', ['tools/build.mjs', '--check']);
run('題庫格式與題數', ['tools/split-bank.mjs', '--check']);
run('題目主題標記', ['tools/tag-topics.mjs', '--check']);
run('離線快取 sw.js 語法', ['--check', 'sw.js']);
for (const f of fs.readdirSync('cloud').filter(f => /^test-.*\.mjs$/.test(f)).sort()) run(`雲端後端 ${f}`, [`cloud/${f}`]);
report('設定與機密', settings());

const browser = hasBrowser(), why = '這個環境沒有 Playwright 瀏覽器';
if (browser) run('操作測試（手機與電腦）', ['tools/smoke.mjs']); else skip('操作測試（手機與電腦）', why);
if (!FULL) skip('全站掃描', '要加 --full 才跑');
else if (browser) run('全站掃描', ['tools/sweep.mjs']); else skip('全站掃描', why);

console.log(`\n通過 ${passed.length}、沒過 ${failed.length}、沒測 ${skipped.length}`);
if (failed.length) console.log('沒過：' + failed.join('、'));
if (skipped.length) console.log('沒測：' + skipped.join('、') + '（回報時要照實寫，不可說全部通過）');
process.exit(failed.length ? 1 : 0);
