// 合併最新版（不需安裝套件）：node tools/merge.mjs
// 先 git fetch，再合併 origin/main。index.html 若只在「版號、程式檔引用、自動更新紀錄」衝突，
// 自動取兩邊聯集（同一個檔案只留一行），再跑 tools/build.mjs 重算版號並完成合併。
// 其他衝突（一般內容或其他檔案）不動，列出來請人處理。
import { execSync } from 'node:child_process';
import fs from 'node:fs';

const sh = (c, opt = {}) => execSync(c, { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'], ...opt });
const trySh = c => { try { return { ok: true, out: sh(c) }; } catch (e) { return { ok: false, out: (e.stdout || '') + (e.stderr || '') }; } };

if (sh('git status --porcelain --untracked-files=no').trim()) {
  console.log('還有沒提交的修改，請先 commit 再合併。');
  process.exit(1);
}
let f = trySh('git fetch -q origin main');
for (let i = 1; !f.ok && i < 4; i++) { sh(`sleep ${2 ** i}`); f = trySh('git fetch -q origin main'); }
if (!f.ok) { console.log('抓不到最新版：' + f.out); process.exit(1); }

const m = trySh('git merge --no-edit origin/main');
if (m.ok) {
  console.log(m.out.includes('Already up to date') ? '已經是最新版。' : '合併完成（沒有衝突）。');
  const b = trySh('node tools/build.mjs --check');
  if (!b.ok) {
    sh('node tools/build.mjs');
    sh('git add index.html js/bank js/01c-question-bank-loader.js');
    sh('git commit -q -m "合併後重新組版（版號、更新紀錄、題庫分年級檔）"');
    console.log('已重新組版並提交。');
  }
  process.exit(0);
}

const conflicted = sh('git diff --name-only --diff-filter=U').split('\n').filter(Boolean);
// build 產生的題庫分年級檔：先取我方，等一下 build 會依合併後的 01b 重新產生
const generated = x => /^js\/bank\/g\d\.js$/.test(x) || x === 'js/01c-question-bank-loader.js';
for (const x of conflicted.filter(generated)) sh(`git checkout --ours -- ${x}`);
const others = conflicted.filter(x => x !== 'index.html' && !generated(x));
// 只有版號／引用／更新紀錄的行可以自動處理
const safe = line => {
  const t = line.trim();
  return t === '' ||
    /^<script defer src="js\/[^"?]+\?v=[0-9a-z]*"><\/script>(<\/body><\/html>)?$/.test(t) ||
    /^<li><span class="update-date">.*<\/li>$/.test(t) ||
    /name="ma-version" content="/.test(t) ||
    /^<link [^>]*href="css\/[^"?]+\?v=[0-9a-z]*"[^>]*>$/.test(t);
};
const key = line => line.replace(/\?v=[0-9a-z]*"/g, '?v="').replace(/(name="ma-version" content=")[^"]*"/, '$1"').trim();
let left = 0;
if (conflicted.includes('index.html')) {
  const src = fs.readFileSync('index.html', 'utf8');
  const out = src.replace(/<<<<<<< [^\n]*\n([\s\S]*?)=======\n([\s\S]*?)>>>>>>> [^\n]*\n/g, (all, ours, theirs) => {
    const A = ours.split('\n').slice(0, -1), B = theirs.split('\n').slice(0, -1);
    // 兩邊只差在版號：直接取我方，等一下 build 會重算
    if (A.map(key).join('\n') === B.map(key).join('\n')) return A.map(l => l + '\n').join('');
    if (![...A, ...B].every(safe)) { left++; return all; }
    const seen = new Set(), res = [];
    // 程式檔照檔名排序；更新紀錄與其他行保持先我方再對方
    for (const l of [...A, ...B]) { const k = key(l); if (!seen.has(k)) { seen.add(k); res.push(l); } }
    const isScript = l => /^\s*<script defer src="js\//.test(l);
    if (res.every(isScript)) res.sort((x, y) => {
      const fx = x.match(/js\/([^"?]+)/)[1], fy = y.match(/js\/([^"?]+)/)[1];
      return fx < fy ? -1 : fx > fy ? 1 : 0;
    });
    return res.map(l => l + '\n').join('');
  });
  fs.writeFileSync('index.html', out);
}
if (!left && !others.length) { sh('node tools/build.mjs'); sh('git add index.html js/bank js/01c-question-bank-loader.js'); }
if (left || others.length) {
  console.log('還有要人處理的衝突：' + [...(left ? [`index.html（${left} 處內容衝突）`] : []), ...others].join('、'));
  console.log('處理完後：node tools/build.mjs → git add → git commit。');
  process.exit(1);
}
sh('git commit -q --no-edit');
console.log('合併完成：版號與更新紀錄的衝突已自動處理，並重新組版。');
