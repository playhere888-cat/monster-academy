// 本機測試：假 D1（node:sqlite）跑雲端進度多裝置衝突檢查，不連外網
import { DatabaseSync } from 'node:sqlite';
import worker from './worker.js';

const db = new DatabaseSync(':memory:');
function stmt(sql) {
  return {
    _args: [],
    bind(...a) { this._args = a; return this; },
    async first() { return db.prepare(sql).get(...this._args) || null; },
    async all() { return { results: db.prepare(sql).all(...this._args) }; },
    async run() { db.prepare(sql).run(...this._args); return { success: true }; },
  };
}
const env = { DB: {
  prepare: stmt,
  async batch(list) { for (const s of list) await s.run(); },
}};
const H = { 'Content-Type': 'application/json', Origin: 'https://monster-academy.onrender.com' };
async function call(method, path, token, body) {
  const r = await worker.fetch(new Request('https://x' + path, {
    method, headers: { ...H, ...(token ? { Authorization: 'Bearer ' + token } : {}) },
    body: body ? JSON.stringify(body) : undefined,
  }), env);
  return { status: r.status, data: await r.json() };
}
let pass = 0, fail = 0;
function ok(cond, name) { if (cond) { pass++; console.log('✓', name); } else { fail++; console.log('✗', name); } }
const mk = n => 'MA1.' + Buffer.from(JSON.stringify({ profile: { grade: 3, name: n, petId: 'p1' } })).toString('base64');
const u = await call('POST', '/api/register', null, { email: 'sync@test.tw', password: 'password1' });
const t = u.data.token;
let m = await call('GET', '/api/progress?meta=1', t);
ok(m.status === 404, '沒有進度時 meta 回 404');
const p1 = await call('PUT', '/api/progress', t, { code: mk('A'), baseUpdatedAt: null });
ok(p1.status === 200 && p1.data.updatedAt, '第一次上傳（base=null）成功');
m = await call('GET', '/api/progress?meta=1', t);
ok(m.status === 200 && m.data.updatedAt === p1.data.updatedAt && !('code' in m.data), 'meta 只回時間');
await new Promise(r => setTimeout(r, 5));
const p2 = await call('PUT', '/api/progress', t, { code: mk('B'), baseUpdatedAt: p1.data.updatedAt });
ok(p2.status === 200, '裝置 B 依最新時間上傳成功');
const p3 = await call('PUT', '/api/progress', t, { code: mk('C'), baseUpdatedAt: p1.data.updatedAt });
ok(p3.status === 409 && p3.data.conflict && p3.data.updatedAt === p2.data.updatedAt, '裝置 A 用舊時間上傳被擋（409）');
const p4 = await call('PUT', '/api/progress', t, { code: mk('D'), baseUpdatedAt: null });
ok(p4.status === 409, '雲端已有進度時 base=null 也被擋');
const g = await call('GET', '/api/progress', t);
ok(g.status === 200 && g.data.code === mk('B'), '雲端保留 B，沒被覆蓋');
const p5 = await call('PUT', '/api/progress', t, { code: mk('E') });
ok(p5.status === 200, '舊版前端（不帶 base）照舊可上傳');
console.log(`通過 ${pass}，失敗 ${fail}`);
process.exit(fail ? 1 : 0);
