/* TOP EARN BD — end-to-end API smoke test
 * Starts the server on an isolated temp DATA_DIR + port, then runs the full
 * user + admin flow: register -> activation payment -> approve -> tasks ->
 * plan payment -> approve -> plan income -> withdrawal -> paid -> referral
 * -> broadcast notify -> suspend/unsuspend -> settings validation.
 */
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const PORT = Number(process.env.SMOKE_PORT || 4599);
const BASE = `http://127.0.0.1:${PORT}`;
const ADMIN_KEY = process.env.SMOKE_ADMIN_KEY || '42977181249C';

const dataDir = fs.mkdtempSync(path.join(os.tmpdir(), 'tebd-smoke-'));
let serverLog = '';
const child = spawn(process.execPath, ['server/index.js'], {
  cwd: ROOT,
  env: { ...process.env, PORT: String(PORT), DATA_DIR: dataDir, NODE_ENV: 'test' },
  stdio: ['ignore', 'pipe', 'pipe'],
});
child.stdout.on('data', (d) => (serverLog += d.toString()));
child.stderr.on('data', (d) => (serverLog += d.toString()));

let passed = 0;
const failures = [];
function ok(cond, label) {
  if (cond) {
    passed += 1;
    console.log('  ✓ ' + label);
  } else {
    failures.push(label);
    console.log('  ✗ ' + label);
  }
}

const jar = () => ({ c: {} });
function readCookies(res, store) {
  const list = typeof res.headers.getSetCookie === 'function' ? res.headers.getSetCookie() : [];
  for (const raw of list) {
    const pair = raw.split(';')[0];
    const i = pair.indexOf('=');
    if (i > 0) store.c[pair.slice(0, i).trim()] = pair.slice(i + 1).trim();
  }
}
async function req(method, url, { body, store } = {}) {
  const headers = {};
  if (body) headers['Content-Type'] = 'application/json';
  const cookie = store
    ? Object.entries(store.c)
        .filter(([, v]) => v)
        .map(([k, v]) => `${k}=${v}`)
        .join('; ')
    : '';
  if (cookie) headers.Cookie = cookie;
  const res = await fetch(BASE + url, {
    method,
    headers,
    body: body ? JSON.stringify(body) : undefined,
    redirect: 'manual',
  });
  if (store) readCookies(res, store);
  const text = await res.text();
  let json = null;
  try {
    json = JSON.parse(text);
  } catch {
    json = null;
  }
  return { status: res.status, json, text, headers: res.headers };
}

async function waitReady() {
  for (let i = 0; i < 80; i += 1) {
    if (child.exitCode !== null) throw new Error('server exited early:\n' + serverLog);
    try {
      const r = await req('GET', '/api/config');
      if (r.status === 200) return;
    } catch {
      /* not up yet */
    }
    await new Promise((r) => setTimeout(r, 150));
  }
  throw new Error('server did not become ready:\n' + serverLog);
}

async function main() {
  await waitReady();

  /* ---- config ---- */
  const cfg = await req('GET', '/api/config');
  ok(cfg.status === 200 && !!cfg.json.site_name, 'GET /api/config returns site config');
  ok(Number(cfg.json.activation_fee) === 200, 'default activation fee is 200');

  /* ---- admin login ---- */
  const admin = jar();
  const badAdmin = await req('POST', '/api/admin/login', { body: { key: 'wrongkey' }, store: jar() });
  ok(badAdmin.status === 401, 'admin login rejects wrong key');
  const admLogin = await req('POST', '/api/admin/login', { body: { key: ADMIN_KEY }, store: admin });
  ok(admLogin.status === 200, 'admin login with admin key succeeds');
  const guard = await req('GET', '/api/admin/overview', { store: jar() });
  ok(guard.status === 401, 'admin API rejects unauthenticated request');

  /* ---- payment settings (bkash/nagad validation) ---- */
  const badNum = await req('POST', '/api/admin/settings', {
    body: { settings: { bkash_number: '12345', nagad_number: '01700000002' } },
    store: admin,
  });
  ok(badNum.status === 400, 'rejects non 11-digit payment number');
  const sameNum = await req('POST', '/api/admin/settings', {
    body: { settings: { bkash_number: '01700000001', nagad_number: '01700000001' } },
    store: admin,
  });
  ok(sameNum.status === 400, 'rejects identical bkash/nagad number');
  const goodSet = await req('POST', '/api/admin/settings', {
    body: {
      settings: {
        bkash_number: '01700000001',
        nagad_number: '01700000002',
        usdt_address: 'TR7NHqjeKQxGTCi8q8ZY4pL8otSzgjLj6t',
        telegram_link: 'https://t.me/topearnbd_support',
        referral_bonus: 50,
        activation_fee: 200,
        min_withdraw: 100,
      },
    },
    store: admin,
  });
  ok(goodSet.status === 200, 'saves payment numbers, USDT address and telegram link');

  /* ---- register ---- */
  const ua = jar();
  const reg = await req('POST', '/api/auth/register', {
    body: { username: 'rahim24', mobile: '01711111111', password: 'secret123' },
    store: ua,
  });
  ok(reg.status === 200 && !!reg.json.user, 'user A registers');
  ok(reg.json.user.is_active === false || Number(reg.json.user.is_active) === 0, 'new account starts not active');
  const refCodeA = reg.json.user.ref_code;
  ok(/^[A-Z0-9]{4,}$/.test(refCodeA || ''), 'user A gets a referral code');

  const dup = await req('POST', '/api/auth/register', {
    body: { username: 'othername', mobile: '01711111111', password: 'secret123' },
    store: jar(),
  });
  ok(dup.status === 409, 'same mobile cannot register twice');

  /* ---- login (mobile + username) + login log saved ---- */
  const login = await req('POST', '/api/auth/login', {
    body: { identifier: '01711111111', password: 'secret123' },
    store: ua,
  });
  ok(login.status === 200 && login.json.user.username === 'rahim24', 'login with mobile + password works');
  const loginByUser = await req('POST', '/api/auth/login', {
    body: { identifier: 'rahim24', password: 'secret123' },
    store: jar(),
  });
  ok(loginByUser.status === 200, 'login with username + password works');
  const badPw = await req('POST', '/api/auth/login', {
    body: { identifier: '01711111111', password: 'wrongpass' },
    store: jar(),
  });
  ok(badPw.status === 401, 'wrong password rejected');

  /* ---- activation payment ---- */
  const pay1 = await req('POST', '/api/payments', {
    body: { purpose: 'activation', method: 'bkash', trx_id: 'TESTTRX001', sender_number: '01711111111' },
    store: ua,
  });
  ok(pay1.status === 200 && pay1.json.payment.status === 'pending', 'activation payment submitted as pending');
  const pay1dup = await req('POST', '/api/payments', {
    body: { purpose: 'activation', method: 'bkash', trx_id: 'TESTTRX001', sender_number: '01711111111' },
    store: ua,
  });
  ok(pay1dup.status === 409, 'same TrxID cannot be submitted twice');
  const badSender = await req('POST', '/api/payments', {
    body: { purpose: 'activation', method: 'bkash', trx_id: 'TESTTRX0X9', sender_number: '12345' },
    store: ua,
  });
  ok(badSender.status === 400, 'rejects invalid sender number');

  const taskBefore = await req('POST', '/api/tasks/1/complete', { store: ua });
  ok(taskBefore.status === 403, 'inactive user cannot complete tasks');

  /* ---- admin approves activation ---- */
  const pend = await req('GET', '/api/admin/payments?status=pending', { store: admin });
  const payRow = (pend.json.payments || []).find((p) => p.trx_id === 'TESTTRX001');
  ok(!!payRow, 'admin payment list shows pending activation payment');
  const approve = await req('POST', `/api/admin/payments/${payRow.id}/approve`, { body: {}, store: admin });
  ok(approve.status === 200, 'admin approves activation payment');
  const meAfter = await req('GET', '/api/me', { store: ua });
  ok(meAfter.json.user.is_active === true, 'approval activates the user');

  /* ---- tasks: 3 tasks, 40 total, once per day ---- */
  const tasks = await req('GET', '/api/tasks', { store: ua });
  ok(tasks.json.tasks.length === 3, 'three daily tasks available');
  ok(Number(tasks.json.daily_total) === 40, 'daily task total is 40');
  const t1 = await req('POST', `/api/tasks/${tasks.json.tasks[0].id}/complete`, { store: ua });
  ok(t1.status === 200 && Number(t1.json.reward) > 0, 'completing a task credits reward');
  const t1again = await req('POST', `/api/tasks/${tasks.json.tasks[0].id}/complete`, { store: ua });
  ok(t1again.status === 409, 'same task cannot be completed twice in one day');

  /* ---- notification created on task completion ---- */
  const notes = await req('GET', '/api/notifications', { store: ua });
  ok((notes.json.notifications || []).some((n) => /টাস্ক সম্পন্ন/.test(n.title)), 'task completion notification saved');
  ok((notes.json.notifications || []).some((n) => /পেমেন্ট জমা/.test(n.title)), 'payment submitted notification saved');

  /* ---- admin adds balance, user buys plan via payment ---- */
  const userId = reg.json.user.id;
  const addBal = await req('POST', `/api/admin/users/${userId}/balance`, {
    body: { field: 'bal_main', mode: 'add', amount: 5000 },
    store: admin,
  });
  ok(addBal.status === 200 && Number(addBal.json.user.balances.main) >= 5000, 'admin adds balance to user');

  const plans = await req('GET', '/api/plans');
  ok((plans.json.plans || []).length >= 2, 'FAST + ELITE plans seeded');
  const fast = plans.json.plans.find((p) => p.code === 'FAST') || plans.json.plans[0];
  ok(Number(fast.daily_income) > 0 && Number(fast.duration_days) > 0, 'plan has editable daily income and duration');

  const pay2 = await req('POST', '/api/payments', {
    body: { purpose: 'plan', plan_id: fast.id, method: 'nagad', trx_id: 'TESTTRX002', sender_number: '01711111111' },
    store: ua,
  });
  ok(pay2.status === 200, 'plan payment submitted');
  const pend2 = await req('GET', '/api/admin/payments?status=pending', { store: admin });
  const planPay = (pend2.json.payments || []).find((p) => p.trx_id === 'TESTTRX002');
  const approve2 = await req('POST', `/api/admin/payments/${planPay.id}/approve`, { body: {}, store: admin });
  ok(approve2.status === 200, 'admin approves plan payment');
  const mePlan = await req('GET', '/api/me', { store: ua });
  ok((mePlan.json.orders || []).some((o) => o.status === 'active'), 'approved plan payment creates active order');
  ok(Number(mePlan.json.user.balances.fixed) >= Number(fast.price), 'plan price moves into fixed deposit');

  /* ---- withdrawal ---- */
  const lowWd = await req('POST', '/api/withdrawals', {
    body: { amount: 50, method: 'bkash', number: '01711111111' },
    store: ua,
  });
  ok(lowWd.status === 400, 'withdrawal below minimum rejected');
  const wd = await req('POST', '/api/withdrawals', {
    body: { amount: 100, method: 'bkash', number: '01711111111' },
    store: ua,
  });
  ok(wd.status === 200 && wd.json.withdrawal.status === 'pending', 'withdrawal request created');
  const wdList = await req('GET', '/api/admin/withdrawals?status=pending', { store: admin });
  const wdRow = (wdList.json.withdrawals || [])[0];
  ok(!!wdRow && !!wdRow.user, 'admin withdrawal list shows requesting user');
  const paid = await req('POST', `/api/admin/withdrawals/${wdRow.id}/paid`, { body: {}, store: admin });
  ok(paid.status === 200, 'admin marks withdrawal paid');
  const wdMine = await req('GET', '/api/withdrawals/mine', { store: ua });
  ok((wdMine.json.withdrawals || [])[0].status === 'paid', 'user sees paid withdrawal record');

  /* ---- wallet shows payment + withdraw records ---- */
  const wallet = await req('GET', '/api/wallet', { store: ua });
  ok((wallet.json.payments || []).length >= 2, 'wallet returns payment records');
  ok((wallet.json.withdrawals || []).length >= 1, 'wallet returns withdrawal records');
  ok(Array.isArray(wallet.json.history) && Array.isArray(wallet.json.leaderboard), 'wallet returns earning history + leaderboard');

  /* ---- refund on rejected withdrawal ---- */
  const wd2 = await req('POST', '/api/withdrawals', {
    body: { amount: 100, method: 'bkash', number: '01711111111' },
    store: ua,
  });
  ok(wd2.status === 200, 'second withdrawal request created');
  const wdPending2 = await req('GET', '/api/admin/withdrawals?status=pending', { store: admin });
  const row2 = (wdPending2.json.withdrawals || [])[0];
  const mainBefore = wd2.json.balances.main;
  const rej = await req('POST', `/api/admin/withdrawals/${row2.id}/reject`, {
    body: { note: 'ভুল নম্বর' },
    store: admin,
  });
  ok(rej.status === 200, 'admin rejects withdrawal');
  const wdRejMe = await req('GET', '/api/withdrawals/mine', { store: ua });
  ok((wdRejMe.json.withdrawals || []).some((w) => w.status === 'rejected'), 'rejected withdrawal visible to user');
  const meRefund = await req('GET', '/api/me', { store: ua });
  ok(Number(meRefund.json.user.balances.main) >= Number(mainBefore), 'rejecting withdrawal refunds main balance');

  /* ---- referral: B registers with A's code, activates, A gets bonus ---- */
  const ub = jar();
  const regB = await req('POST', '/api/auth/register', {
    body: { username: 'karim99', mobile: '01722222222', password: 'secret123', ref: refCodeA },
    store: ub,
  });
  ok(regB.status === 200, 'user B registers with referral code');
  ok(Number(regB.json.user.balances.referral) === 0, 'new referral starts at 0 until active');
  const netBefore = await req('GET', '/api/network', { store: ua });
  ok(netBefore.json.total === 1 && netBefore.json.inactive === 1, 'A sees B as Not Active in My Network');
  const actB = await req('POST', `/api/admin/users/${regB.json.user.id}/activate`, { body: {}, store: admin });
  ok(actB.status === 200, 'admin activates user B');
  const netAfter = await req('GET', '/api/network', { store: ua });
  ok(netAfter.json.active === 1, 'A sees B as Active after activation');
  const meBonus = await req('GET', '/api/me', { store: ua });
  const referralBal = Number(meBonus.json.user.balances.referral);
  ok(referralBal >= 50, 'referrer receives referral bonus (>=50)');

  /* ---- broadcast notification to all users ---- */
  const cast = await req('POST', '/api/admin/notify', {
    body: { title: 'গুরুত্বপূর্ণ নোটিশ', body: 'সব ইউজারকে জানানো হচ্ছে — নতুন ইভেন্ট শুরু হয়েছে।', all_users: true },
    store: admin,
  });
  ok(cast.status === 200 && cast.json.sent >= 2, 'admin broadcast reaches all users');
  const notesB = await req('GET', '/api/notifications', { store: ub });
  ok((notesB.json.notifications || []).some((n) => n.title === 'গুরুত্বপূর্ণ নোটিশ'), 'user B received broadcast notification');
  const readAll = await req('POST', '/api/notifications/read', { store: ub });
  ok(readAll.status === 200, 'notifications can be marked read');

  /* ---- notice CRUD ---- */
  const notice = await req('POST', '/api/admin/notices', {
    body: { title: 'নতুন অফার', body: 'FAST প্ল্যানে今天是 অফার চলছে।' },
    store: admin,
  });
  ok(notice.status === 200, 'admin creates notice');
  const cfg2 = await req('GET', '/api/config');
  ok((cfg2.json.notices || []).some((n) => n.title === 'নতুন অফার'), 'notice visible in user app config');

  /* ---- suspend / unsuspend ---- */
  const sus = await req('POST', `/api/admin/users/${regB.json.user.id}/suspend`, {
    body: { reason: 'নিয়ম ভঙ্গ' },
    store: admin,
  });
  ok(sus.status === 200, 'admin suspends user B');
  const loginB = await req('POST', '/api/auth/login', {
    body: { identifier: '01722222222', password: 'secret123' },
    store: jar(),
  });
  ok(loginB.status === 403 && loginB.json.suspended === true, 'suspended user is blocked at login');
  const uns = await req('POST', `/api/admin/users/${regB.json.user.id}/unsuspend`, { body: {}, store: admin });
  ok(uns.status === 200, 'admin lifts suspension');
  const loginB2 = await req('POST', '/api/auth/login', {
    body: { identifier: '01722222222', password: 'secret123' },
    store: jar(),
  });
  ok(loginB2.status === 200, 'user B can login again after unsuspend');

  /* ---- admin overview ---- */
  const ov = await req('GET', '/api/admin/overview', { store: admin });
  ok(ov.status === 200 && ov.json.users.total >= 2, 'admin overview counts users');
  ok(Number(ov.json.payments.approved) === 2, 'admin overview shows approved payments');
  ok(Number(ov.json.withdrawals.paid) === 1, 'admin overview shows paid withdrawals');

  /* ---- user settings: banner + texts + admin key rotate ---- */
  const texts = await req('POST', '/api/admin/settings', {
    body: { texts: { home_event_title: 'বিশেষ ইভেন্ট চলছে', splash_tagline: 'প্রতিদিন আয়ের সহজ ঠিকানা' } },
    store: admin,
  });
  ok(texts.status === 200, 'admin edits app texts');
  const cfg3 = await req('GET', '/api/config');
  ok(cfg3.json.texts.home_event_title === 'বিশেষ ইভেন্ট চলছে', 'edited text appears in app config');

  const banner = await req('POST', '/api/admin/banner', {
    body: { image: 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==' },
    store: admin,
  });
  ok(banner.status === 200 && String(banner.json.banner_image || '').startsWith('data:image/png;base64,'), 'admin uploads banner image');
  const cfg4 = await req('GET', '/api/config');
  ok(String(cfg4.json.banner || '').startsWith('data:image/png;base64,'), 'uploaded banner served to app config');

  /* ---- pages ---- */
  const idx = await req('GET', '/');
  ok(idx.status === 200 && /TOP EARN BD/.test(idx.text), 'user app page served');
  const admPage = await req('GET', '/admin');
  ok(admPage.status === 200 && /Admin/i.test(admPage.text), 'admin panel page served');
  const appJs = await req('GET', '/app.js');
  ok(appJs.status === 200 && /playLoginAnim/.test(appJs.text), 'app.js served with login animation');
  const admJs = await req('GET', '/admin.js');
  ok(admJs.status === 200 && admJs.text.length > 1000, 'admin.js served');
}

try {
  await main();
} catch (err) {
  failures.push('unexpected error: ' + err.message);
  console.error(err);
  console.error('--- server log ---\n' + serverLog.slice(-3000));
} finally {
  child.kill('SIGTERM');
  try {
    fs.rmSync(dataDir, { recursive: true, force: true });
  } catch {
    /* ignore */
  }
}

console.log(`\n${passed} passed, ${failures.length} failed`);
if (failures.length) {
  console.error('FAILED:\n' + failures.map((f) => ' - ' + f).join('\n'));
  process.exit(1);
}
