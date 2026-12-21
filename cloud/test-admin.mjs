// 本機測試：假 D1 跑站長監測後台完整流程，不連外網（siteMeta 會 fetch 正式站，
// 失敗時用備援題數，測試不依賴它）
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
const env = {
  ADMIN_PASSWORD: 'test-admin-pass',
  DB: { prepare: stmt, async batch(list) { for (const s of list) await s.run(); } },
};
const H = { 'Content-Type': 'application/json', Origin: 'https://monster-academy.onrender.com' };
async function call(method, path, token, body) {
  const r = await worker.fetch(new Request('https://x' + path, {
    method, headers: { ...H, ...(token ? { Authorization: 'Bearer ' + token } : {}) },
    body: body ? JSON.stringify(body) : undefined,
  }), env);
  const text = await r.text();
  let data; try { data = JSON.parse(text); } catch { data = text; }
  return { status: r.status, data, headers: r.headers };
}
let pass = 0, fail = 0;
function ok(cond, name) { if (cond) { pass++; console.log('✓', name); } else { fail++; console.log('✗', name); } }

const page = await call('GET', '/admin');
ok(page.status === 200 && String(page.data).includes('怪獸學院監測後台'), '後台頁面可開');
ok(String(page.data).includes('noindex'), '後台頁面 noindex');
const noAuth = await call('GET', '/api/admin/overview');
ok(noAuth.status === 401, '未登入不能看總覽');
const wrong = await call('POST', '/api/admin/login', null, { password: 'wrong-pass' });
ok(wrong.status === 401, '密碼錯誤擋下');
const login = await call('POST', '/api/admin/login', null, { password: 'test-admin-pass' });
ok(login.status === 200 && login.data.token, '管理員登入');
const admin = login.data.token;
const setCookie = login.headers.get('set-cookie') || '';
ok(setCookie.includes('ma-admin=') && setCookie.includes('HttpOnly') &&
  setCookie.includes('Secure') && setCookie.includes('SameSite=Lax') &&
  setCookie.includes('Max-Age=2592000'), '登入發 30 天 HttpOnly 記住裝置 cookie');
const cookiePair = setCookie.split(';')[0];
async function callCookie(method, path, cookie, body) {
  const r = await worker.fetch(new Request('https://x' + path, {
    method, headers: { ...H, Cookie: cookie },
    body: body ? JSON.stringify(body) : undefined,
  }), env);
  const text = await r.text();
  let data; try { data = JSON.parse(text); } catch { data = text; }
  return { status: r.status, data, headers: r.headers };
}
const cookieOv = await callCookie('GET', '/api/admin/overview', cookiePair);
ok(cookieOv.status === 200, '只帶 cookie 可看總覽（重開免登入）');
const tampered = await callCookie('GET', '/api/admin/overview', cookiePair.slice(0, -2) + 'xx');
ok(tampered.status === 401, '竄改 cookie 簽章擋下');
const expired = await callCookie('GET', '/api/admin/overview',
  'ma-admin=' + (Date.now() - 1000) + '.' + cookiePair.split('.')[1]);
ok(expired.status === 401, '過期 cookie 擋下');

// 未設定密碼時停用
const envNoPw = { DB: env.DB };
const r2 = await worker.fetch(new Request('https://x/api/admin/login', {
  method: 'POST', headers: H, body: JSON.stringify({ password: 'x' }),
}), envNoPw);
ok(r2.status === 503, '未設 ADMIN_PASSWORD 時後台停用');

const a = await call('POST', '/api/register', null, { email: 'a@test.tw', password: 'password1' });
const b = await call('POST', '/api/register', null, { email: 'b@test.tw', password: 'password2' });
const pa = await call('POST', '/api/friends/profile', a.data.token,
  { nickname: '小明怪獸', grade: 3, level: 12, weekTotal: 80, weekCorrect: 65, todayTotal: 12, todayCorrect: 9, streak: 5 });
const pb = await call('POST', '/api/friends/profile', b.data.token,
  { nickname: '阿花', grade: 3, level: 9, weekTotal: 60, weekCorrect: 40, todayTotal: 8, todayCorrect: 5, streak: 3 });
await call('POST', '/api/friends/request', a.data.token, { code: pb.data.me.code });
const listB = await call('GET', '/api/friends', b.data.token);
await call('POST', '/api/friends/respond', b.data.token,
  { friendshipId: listB.data.incoming[0].friendshipId, accept: true });
await call('POST', '/api/team/create', a.data.token, {});
await call('POST', '/api/team/add', a.data.token, { code: pb.data.me.code });

const rep1 = await call('POST', '/api/report', null,
  { type: 'error', name: '錯誤回報', message: '測試錯誤 a@test.tw', version: 'test' });
ok(rep1.status === 201, '錯誤回報寫入');
const rep2 = await call('POST', '/api/report', null,
  { type: 'message', name: '家長', message: '測試留言' });
ok(rep2.status === 201, '留言寫入');

const ov = await call('GET', '/api/admin/overview', admin);
ok(ov.status === 200 && ov.data.overview.users === 2, '總覽註冊數 2');
ok(ov.data.overview.answersToday === 20 && ov.data.overview.correctToday === 14, '今日答題 20／答對 14');
ok(ov.data.overview.questionBank >= 30005, '題庫數 ' + ov.data.overview.questionBank);
ok(ov.data.friends.acceptedPairs === 1 && ov.data.friends.teamsThisWeek === 1, '好友對與隊伍統計');
ok(ov.data.system.unresolvedErrors === 1 && ov.data.system.unresolvedMessages === 1, '未處理錯誤/留言各 1');

// 模式使用統計：只存日期×模式×次數
const mh1 = await call('POST', '/api/mode-hit', null, { mode: 'quiz' });
const mh2 = await call('POST', '/api/mode-hit', null, { mode: 'quiz' });
const mh3 = await call('POST', '/api/mode-hit', null, { mode: 'micro' });
const mhBad = await call('POST', '/api/mode-hit', null, { mode: 'hack' });
ok(mh1.status === 200 && mh2.status === 200 && mh3.status === 200, '模式統計寫入');
ok(mhBad.status === 400, '未知模式擋下');
const ovM = await call('GET', '/api/admin/overview', admin);
const qMode = (ovM.data.modes || []).find((m) => m.mode === 'quiz');
const miMode = (ovM.data.modes || []).find((m) => m.mode === 'micro');
ok(qMode && qMode.today === 2 && qMode.week === 2 && qMode.total === 2, '後台模式統計 quiz 今日/7日/累計=2');
ok(miMode && miMode.total === 1 && ovM.data.modes.length === 16, '後台模式統計 16 個模式齊全');
const modeRows = db.prepare('SELECT * FROM mode_daily').all();
ok(modeRows.length === 2 && modeRows.every((r) => Object.keys(r).sort().join() === 'count,day,mode'), 'mode_daily 只存 day/mode/count');

const users = await call('GET', '/api/admin/users', admin);
ok(users.data.users.length === 2 && !JSON.stringify(users.data).includes('password'), '用戶清單不含密碼');
ok(users.data.users.some((u) => u.todayTotal === 12), '用戶今日答題');

const ann = await call('POST', '/api/admin/announcements', admin,
  { title: '測試公告', body: '大家好', enabled: true });
ok(ann.status === 201, '發布公告');
const pub = await call('GET', '/api/announcement');
ok(pub.data.announcement && pub.data.announcement.title === '測試公告', '網站讀得到公告');
await call('POST', '/api/admin/announcements', admin,
  { id: ann.data.id, title: '測試公告', body: '大家好', enabled: false });
const pub2 = await call('GET', '/api/announcement');
ok(pub2.data.announcement === null, '公告下架後讀不到');

// 留言附圖：只收壓縮 JPEG data URL，後台看得到，壞格式擋下
const tinyJpeg = 'data:image/jpeg;base64,/9j/4AAQSkZJRgABAQAAAQABAAD/2wBDAP//////////////////////////////////////////////////////////////////////////////////////2wBDAf//////////////////////////////////////////////////////////////////////////////////////wAARCAABAAEDASIAAhEBAxEB/8QAFAABAAAAAAAAAAAAAAAAAAAACf/EABQQAQAAAAAAAAAAAAAAAAAAAAD/xAAUAQEAAAAAAAAAAAAAAAAAAAAA/8QAFBEBAAAAAAAAAAAAAAAAAAAAAP/aAAwDAQACEQMRAD8AvwH/2Q==';
const repImg = await call('POST', '/api/report', null,
  { type: 'message', name: '家長', message: '附圖留言', image: tinyJpeg });
ok(repImg.status === 201 && repImg.data.image === true, '留言附圖寫入');
const repBadImg = await call('POST', '/api/report', null,
  { type: 'message', name: '家長', message: '壞圖', image: 'data:image/png;base64,iVBORw0KGgo=' });
ok(repBadImg.status === 400, '非 JPEG 附圖擋下');
const msgReports = await call('GET', '/api/admin/reports?type=message', admin);
ok(msgReports.data.reports.some((r) => r.image === tinyJpeg), '後台留言看得到附圖');

const reports = await call('GET', '/api/admin/reports?type=error', admin);
ok(reports.data.reports.length === 1 && !reports.data.reports[0].message.includes('a@test.tw'),
  '錯誤清單且信箱已遮蔽');
await call('POST', '/api/admin/reports', admin, { id: reports.data.reports[0].id, resolved: true });
const ov2 = await call('GET', '/api/admin/overview', admin);
ok(ov2.data.system.unresolvedErrors === 0, '標記已處理');

const resetNoMail = await call('POST', '/api/admin/users/reset-password', admin, { email: 'a@test.tw' });
ok(resetNoMail.status === 503, '未設寄信時重設回 503（正式站已設 Brevo）');

const delBad = await call('POST', '/api/admin/users/delete', admin,
  { email: 'b@test.tw', confirmEmail: 'a@test.tw' });
ok(delBad.status === 400, '刪除需二次輸入相同 Email');
const del = await call('POST', '/api/admin/users/delete', admin,
  { email: 'b@test.tw', confirmEmail: 'b@test.tw' });
ok(del.status === 200, '後台刪除帳號');
const loginB = await call('POST', '/api/login', null, { email: 'b@test.tw', password: 'password2' });
ok(loginB.status === 401, '被刪帳號無法登入');
const ov3 = await call('GET', '/api/admin/overview', admin);
ok(ov3.data.overview.users === 1 && ov3.data.friends.acceptedPairs === 0, '刪除後統計更新');

const logout = await callCookie('POST', '/api/admin/logout', cookiePair, {});
ok((logout.headers.get('set-cookie') || '').includes('Max-Age=0'), '登出清除 cookie');
await call('POST', '/api/admin/logout', admin, {});
const afterLogout = await call('GET', '/api/admin/overview', admin);
ok(afterLogout.status === 401, '登出後 token 失效');

console.log(`\n${pass} 通過 / ${fail} 失敗`);
process.exit(fail ? 1 : 0);
