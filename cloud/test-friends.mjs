// 本機測試：假 D1（node:sqlite）跑完整好同學流程，不連外網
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

const a = await call('POST', '/api/register', null, { email: 'a@test.tw', password: 'password1' });
const b = await call('POST', '/api/register', null, { email: 'b@test.tw', password: 'password2' });
ok(a.status === 201 && b.status === 201, '兩帳號註冊');

const pa = await call('POST', '/api/friends/profile', a.data.token,
  { nickname: '小明怪獸', petName: '姊姊', grade: 3, level: 12, weekTotal: 80, weekCorrect: 65, weekDays: 3, streak: 5 });
const pb = await call('POST', '/api/friends/profile', b.data.token,
  { nickname: '阿花', petName: '三三', grade: 3, level: 9, weekTotal: 60, weekCorrect: 40, weekDays: 2, streak: 3 });
ok(/^MON-[A-Z0-9]{4}$/.test(pa.data.me.code), '自動生成好友碼 ' + pa.data.me.code);
ok(pa.data.me.code !== pb.data.me.code, '好友碼不重複');

const selfReq = await call('POST', '/api/friends/request', a.data.token, { code: pa.data.me.code });
ok(selfReq.status === 400, '不能加自己');
const req = await call('POST', '/api/friends/request', a.data.token, { code: pb.data.me.code });
ok(req.status === 200, '送出邀請');
const listB = await call('GET', '/api/friends', b.data.token);
ok(listB.data.incoming.length === 1 && listB.data.friends.length === 0, '對方看到邀請、尚未成為好友');
const fid = listB.data.incoming[0].friendshipId;
const selfAccept = await call('POST', '/api/friends/respond', a.data.token, { friendshipId: fid, accept: true });
ok(selfAccept.status === 400, '邀請者不能自己同意');
await call('POST', '/api/friends/respond', b.data.token, { friendshipId: fid, accept: true });
const listA = await call('GET', '/api/friends', a.data.token);
ok(listA.data.friends.length === 1 && listA.data.friends[0].nickname === '阿花', '同意後監督牆出現好友');
ok(!JSON.stringify(listA.data).includes('b@test.tw'), '不洩漏 Email');
ok(listA.data.me.weekDays === 3 && listA.data.friends[0].weekDays === 2, '合作週目標天數合計 5 天');

const star = await call('POST', '/api/friends/star', a.data.token, { code: pb.data.me.code, msg: 0 });
ok(star.status === 200, '送星星');
const star2 = await call('POST', '/api/friends/star', a.data.token, { code: pb.data.me.code, msg: 1 });
ok(star2.status === 409, '每天每位好友只能送一次');
const listB2 = await call('GET', '/api/friends', b.data.token);
ok(listB2.data.gifts.length === 1, '對方收到星星');

const team = await call('POST', '/api/team/create', a.data.token, {});
ok(team.status === 200, '建立隊伍');
const add = await call('POST', '/api/team/add', a.data.token, { code: pb.data.me.code });
ok(add.status === 200, '邀好友進隊伍');
ok(add.data.invited === true, '邀請先送出、等對方同意');
const pendA = await call('GET', '/api/friends', a.data.token);
ok(pendA.data.team.members.length === 1 && pendA.data.team.pending.length === 1, '對方同意前不在隊伍裡');
const hitEarly = await call('POST', '/api/team/hit', a.data.token, { correct: 5 });
ok(hitEarly.status === 409, '只有 1 人時不能打');
const invB = await call('GET', '/api/friends', b.data.token);
ok(invB.data.teamInvites.length === 1, '對方看到組隊邀請');
const wrongResp = await call('POST', '/api/team/respond', a.data.token, { inviteId: invB.data.teamInvites[0].id, accept: true });
ok(wrongResp.status === 404, '邀請者不能替對方同意');
const join = await call('POST', '/api/team/respond', b.data.token, { inviteId: invB.data.teamInvites[0].id, accept: true });
ok(join.status === 200 && join.data.joined, '對方同意後入隊');
const before = await call('GET', '/api/friends', a.data.token);
const bossMax = before.data.team.bossMax;
ok(bossMax >= 120 && bossMax <= 260, '魔王血量依週變強（' + bossMax + '）');
const hit = await call('POST', '/api/team/hit', a.data.token, { correct: 10 });
ok(hit.data.damage === 10 && hit.data.bossHp === bossMax - 10, '打魔王扣血 -10');
const hit2 = await call('POST', '/api/team/hit', b.data.token, { correct: 20 });
ok(hit2.data.bossHp === bossMax - 30, '隊友接著打再扣 20');
const listA2 = await call('GET', '/api/friends', a.data.token);
ok(listA2.data.team.members.length === 2, '隊伍 2 人');

await call('POST', '/api/friends/profile', b.data.token,
  { nickname: '阿花', grade: 3, level: 9, weekTotal: 60, weekCorrect: 40, streak: 3, enabled: false });
const listA3 = await call('GET', '/api/friends', a.data.token);
ok(listA3.data.friends.length === 0, '家長關閉後監督牆看不到');
const reqClosed = await call('POST', '/api/friends/request', a.data.token, { code: pb.data.me.code });
ok(reqClosed.status === 409 || reqClosed.status === 404, '關閉後加不了（已是好友或找不到）');

await call('POST', '/api/friends/remove', a.data.token, { friendshipId: fid });
const listB3 = await call('GET', '/api/friends', b.data.token);
ok(listB3.data.friends.length === 0, '移除好友');

console.log(`\n${pass} 通過 / ${fail} 失敗`);
process.exit(fail ? 1 : 0);
