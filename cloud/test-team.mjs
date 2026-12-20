// 本機測試：假 D1（node:sqlite）跑組隊獎勵與好友碼限流，不連外網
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
async function user(email, nick) {
  const r = await call('POST', '/api/register', null, { email, password: 'password1' });
  const p = await call('POST', '/api/friends/profile', r.data.token, { nickname: nick, grade: 3, level: 5 });
  return { t: r.data.token, code: p.data.me.code };
}
async function befriend(x, y) {
  await call('POST', '/api/friends/request', x.t, { code: y.code });
  const l = await call('GET', '/api/friends', y.t);
  await call('POST', '/api/friends/respond', y.t, { friendshipId: l.data.incoming[0].friendshipId, accept: true });
}
const A = await user('a@t.tw', '小A'), B = await user('b@t.tw', '小B'), C = await user('c@t.tw', '小C');
await befriend(A, B); await befriend(A, C);
await call('POST', '/api/team/create', A.t, {});
await call('POST', '/api/team/add', A.t, { code: B.code });
await call('POST', '/api/team/add', A.t, { code: C.code });
const dup = await call('POST', '/api/team/add', A.t, { code: B.code });
ok(dup.status === 409, '同一人不能重複邀');
const lc = await call('GET', '/api/friends', C.t);
const dec = await call('POST', '/api/team/respond', C.t, { inviteId: lc.data.teamInvites[0].id, accept: false });
ok(dec.status === 200 && !dec.data.joined, '可以婉拒');
const again = await call('POST', '/api/team/add', A.t, { code: C.code });
ok(again.status === 409, '婉拒後本週不再重複邀');
const lb = await call('GET', '/api/friends', B.t);
await call('POST', '/api/team/respond', B.t, { inviteId: lb.data.teamInvites[0].id, accept: true });
const c0 = await call('POST', '/api/team/claim', A.t, {});
ok(c0.data.granted === false, '魔王還沒倒不能領');
await call('POST', '/api/team/hit', A.t, { correct: 3 });
db.prepare("UPDATE teams SET boss_hp=2").run();
const h = await call('POST', '/api/team/hit', A.t, { correct: 5 });
ok(h.data.defeated, '打倒魔王');
const c1 = await call('POST', '/api/team/claim', A.t, {});
ok(c1.data.granted === true, '有出手的隊員領到獎勵');
const c2 = await call('POST', '/api/team/claim', A.t, {});
ok(c2.data.granted === false, '同一週不能再領第二次');
const cb = await call('POST', '/api/team/claim', B.t, {});
ok(cb.data.granted === false, '沒出手的隊員不能領');
const lateAdd = await call('POST', '/api/team/add', A.t, { code: C.code });
ok(lateAdd.status === 409, '魔王倒了不能再拉人進隊');
const la = await call('GET', '/api/friends', A.t);
ok(la.data.team.claimed === true, '清單標示已領');
// 好友碼限流：每小時 10 次
const D = await user('d@t.tw', '小D');
let last;
for (let i = 0; i < 11; i++) last = await call('POST', '/api/friends/request', D.t, { code: 'MON-ZZ' + String(i).padStart(2, '0').replace(/\d/g, (d) => 'ABCDEFGHIJ'[d]) });
ok(last.status === 429, '亂猜好友碼第 11 次被擋（' + last.status + '）');
console.log(`通過 ${pass}，失敗 ${fail}`);
process.exit(fail ? 1 : 0);
