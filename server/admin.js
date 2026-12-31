import express from 'express';
import crypto from 'node:crypto';
import { all, get, run, insert, getSetting, setSetting, persist, SETTING_DEFAULTS, TEXT_DEFAULTS } from './db.js';
import { createSession, destroySession, parseCookies, safeCompare } from './auth.js';
import * as logic from './logic.js';
import { ApiError, clean, mobileOk, r2, nowISO, fail, dhakaDay } from './util.js';

export const ADMIN_COOKIE = 'tebd_adm';

const router = express.Router();

function adminSession(req) {
  const cookies = parseCookies(req.headers.cookie || '');
  const token = cookies[ADMIN_COOKIE];
  if (!token) return null;
  const sess = get('SELECT token, user_id, is_admin FROM sessions WHERE token = ?', [token]);
  if (!sess || Number(sess.is_admin) !== 1) return null;
  return { token };
}

function setAdminCookie(res, token) {
  const maxAge = 7 * 24 * 60 * 60;
  res.setHeader(
    'Set-Cookie',
    `${ADMIN_COOKIE}=${encodeURIComponent(token)}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${maxAge}`
  );
}

function clearAdminCookie(res) {
  res.setHeader('Set-Cookie', `${ADMIN_COOKIE}=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0`);
}

router.use((req, res, next) => {
  if (req.path === '/login' || req.path === '/session') return next();
  const sess = adminSession(req);
  if (!sess) return res.status(401).json({ error: 'অ্যাডমিন কী দিয়ে লগইন করুন।' });
  req.adminSession = sess;
  next();
});

/* ---- auth ---- */

router.post('/login', (req, res) => {
  const key = String(req.body.key || '').trim();
  if (!key) fail(400, 'অ্যাডমিন কী লিখুন।');
  const expected = getSetting('admin_key', SETTING_DEFAULTS.admin_key);
  if (!safeCompare(key, expected)) fail(401, 'অ্যাডমিন কী সঠিক নয়।');
  const token = createSession(null, 1);
  setAdminCookie(res, token);
  res.json({ ok: true });
});

router.get('/session', (req, res) => {
  res.json({ ok: !!adminSession(req) });
});

router.post('/logout', (req, res) => {
  const sess = adminSession(req);
  if (sess) destroySession(sess.token);
  clearAdminCookie(res);
  res.json({ ok: true });
});

/* ---- overview ---- */

router.get('/overview', (req, res) => {
  logic.runMaintenance();
  const users = get('SELECT COUNT(*) AS c, SUM(is_active) AS active, SUM(CASE WHEN suspended = 1 THEN 1 ELSE 0 END) AS suspended FROM users');
  const balances = get(
    'SELECT ROUND(COALESCE(SUM(bal_main),0),2) AS main, ROUND(COALESCE(SUM(bal_fixed),0),2) AS fixed, ROUND(COALESCE(SUM(bal_salary),0),2) AS salary, ROUND(COALESCE(SUM(bal_referral),0),2) AS referral, ROUND(COALESCE(SUM(bal_main+bal_fixed+bal_salary+bal_referral),0),2) AS total FROM users'
  );
  const payments = get(
    `SELECT
       COALESCE(SUM(CASE WHEN status='pending' THEN 1 ELSE 0 END),0) AS pending,
       COALESCE(SUM(CASE WHEN status='approved' THEN 1 ELSE 0 END),0) AS approved,
       COALESCE(SUM(CASE WHEN status='approved' THEN amount ELSE 0 END),0) AS approved_amount
     FROM payments`
  );
  const withdrawals = get(
    `SELECT
       COALESCE(SUM(CASE WHEN status='pending' THEN 1 ELSE 0 END),0) AS pending,
       COALESCE(SUM(CASE WHEN status='paid' THEN 1 ELSE 0 END),0) AS paid,
       COALESCE(SUM(CASE WHEN status='paid' THEN amount ELSE 0 END),0) AS paid_amount
     FROM withdrawals`
  );
  const today = get("SELECT ROUND(COALESCE(SUM(amount),0),2) AS c FROM ledger WHERE day = ? AND kind IN ('task','plan','referral')", [
    dhakaDay(),
  ]);
  res.json({
    users: {
      total: Number(users.c || 0),
      active: Number(users.active || 0),
      suspended: Number(users.suspended || 0),
    },
    balances,
    payments,
    withdrawals,
    today_paid_out: r2(today ? today.c : 0),
    recent_users: all('SELECT id, uid, username, mobile, is_active, created_at FROM users ORDER BY id DESC LIMIT 8'),
    recent_payments: all('SELECT * FROM payments ORDER BY id DESC LIMIT 8'),
  });
});

/* ---- users ---- */

router.get('/users', (req, res) => {
  const q = clean(req.query.q, 40);
  let rows;
  if (q) {
    const like = `%${q}%`;
    rows = all(
      `SELECT * FROM users WHERE username LIKE ? OR mobile LIKE ? OR uid LIKE ? OR ref_code LIKE ? ORDER BY id DESC LIMIT 100`,
      [like, like, like, like]
    );
  } else {
    rows = all('SELECT * FROM users ORDER BY id DESC LIMIT 100');
  }
  res.json({
    users: rows.map((u) => ({
      ...logic.publicUser(u),
      last_login: u.last_login,
      referrer_id: u.referrer_id ? Number(u.referrer_id) : null,
      referrer: u.referrer_id ? (get('SELECT username FROM users WHERE id = ?', [u.referrer_id]) || {}).username : null,
      network_count: Number((get('SELECT COUNT(*) AS c FROM users WHERE referrer_id = ?', [u.id]) || {}).c || 0),
    })),
  });
});

router.post('/users/:id/activate', (req, res) => {
  const id = Number(req.params.id);
  logic.activateUser(id, 'admin');
  res.json({ ok: true, user: logic.publicUser(get('SELECT * FROM users WHERE id = ?', [id])) });
});

router.post('/users/:id/deactivate', (req, res) => {
  const id = Number(req.params.id);
  run('UPDATE users SET is_active = 0 WHERE id = ?', [id]);
  res.json({ ok: true, user: logic.publicUser(get('SELECT * FROM users WHERE id = ?', [id])) });
});

router.post('/users/:id/suspend', (req, res) => {
  const id = Number(req.params.id);
  const user = get('SELECT * FROM users WHERE id = ?', [id]);
  if (!user) fail(404, 'ইউজার পাওয়া যায়নি।');
  const reason = clean(req.body.reason, 200);
  run('UPDATE users SET suspended = 1, suspended_at = ?, suspend_reason = ? WHERE id = ?', [nowISO(), reason, id]);
  run('DELETE FROM sessions WHERE user_id = ?', [id]);
  logic.notifyUser(
    id,
    'অ্যাকাউন্ট সাসপেন্ড',
    'আপনার অ্যাকাউন্ট সাসপেন্ড করা হয়েছে।' + (reason ? ' কারণ: ' + reason : '') + ' বিস্তারিত জানতে সাপোর্টে যোগাযোগ করুন।'
  );
  res.json({ ok: true, user: logic.publicUser(get('SELECT * FROM users WHERE id = ?', [id])) });
});

router.post('/users/:id/unsuspend', (req, res) => {
  const id = Number(req.params.id);
  const user = get('SELECT * FROM users WHERE id = ?', [id]);
  if (!user) fail(404, 'ইউজার পাওয়া যায়নি।');
  run('UPDATE users SET suspended = 0, suspended_at = NULL, suspend_reason = NULL WHERE id = ?', [id]);
  logic.notifyUser(id, 'অ্যাকাউন্ট পুনরায় চালু', 'আপনার অ্যাকাউন্টের সাসপেনশন তুলে নেওয়া হয়েছে। এখন আবার লগইন করতে পারবেন।');
  res.json({ ok: true, user: logic.publicUser(get('SELECT * FROM users WHERE id = ?', [id])) });
});

router.post('/users/:id/balance', (req, res) => {
  const id = Number(req.params.id);
  const user = get('SELECT * FROM users WHERE id = ?', [id]);
  if (!user) fail(404, 'ইউজার পাওয়া যায়নি।');
  const field = clean(req.body.field, 20);
  const mode = clean(req.body.mode, 10);
  const amount = r2(req.body.amount);
  if (!['bal_main', 'bal_fixed', 'bal_salary', 'bal_referral'].includes(field)) fail(400, 'ব্যালেন্স ফিল্ড সঠিক নয়।');
  if (!Number.isFinite(amount) || amount < 0) fail(400, 'সঠিক পরিমাণ লিখুন।');

  let next = r2(user[field]);
  if (mode === 'add') next = r2(next + amount);
  else if (mode === 'sub') next = r2(next - amount);
  else if (mode === 'set') next = amount;
  else fail(400, 'মোড সঠিক নয়।');
  if (next < 0) fail(400, 'ব্যালেন্স ঋণাত্মক হতে পারবে না।');

  run(`UPDATE users SET ${field} = ? WHERE id = ?`, [next, id]);
  logic.addLedger(id, 'adjust', mode === 'sub' ? -amount : amount, `অ্যাডমিন অ্যাডজাস্ট (${field})`);
  const fieldNames = { bal_main: 'মেইন ব্যালেন্স', bal_fixed: 'ফিক্সড ডিপোজিট', bal_salary: 'স্যালারি', bal_referral: 'রেফারেল' };
  const label = fieldNames[field] || field;
  logic.notifyUser(
    id,
    mode === 'sub' ? 'ব্যালেন্স অ্যাডজাস্ট (কাটা হয়েছে)' : 'ব্যালেন্স অ্যাডজাস্ট (যোগ হয়েছে)',
    mode === 'set'
      ? `আপনার ${label} ৳${next} হিসেবে সেট করা হয়েছে।`
      : mode === 'sub'
        ? `আপনার ${label} থেকে ৳${amount} কাটা হয়েছে। এখন আছে ৳${next}।`
        : `আপনার ${label}-এ ৳${amount} যোগ করা হয়েছে। এখন আছে ৳${next}।`
  );
  persist();
  res.json({ ok: true, user: logic.publicUser(get('SELECT * FROM users WHERE id = ?', [id])) });
});

router.post('/users/:id/password', (req, res) => {
  const id = Number(req.params.id);
  const { hashPassword } = req.app.locals.auth;
  const password = String(req.body.password || '');
  if (password.length < 6) fail(400, 'পাসওয়ার্ড কমপক্ষে ৬ অক্ষরের হতে হবে।');
  if (!get('SELECT id FROM users WHERE id = ?', [id])) fail(404, 'ইউজার পাওয়া যায়নি।');
  run('UPDATE users SET password_hash = ? WHERE id = ?', [hashPassword(password), id]);
  run('DELETE FROM sessions WHERE user_id = ?', [id]);
  res.json({ ok: true });
});

router.delete('/users/:id', (req, res) => {
  const id = Number(req.params.id);
  if (!get('SELECT id FROM users WHERE id = ?', [id])) fail(404, 'ইউজার পাওয়া যায়নি।');
  run('UPDATE users SET referrer_id = NULL WHERE referrer_id = ?', [id]);
  run('DELETE FROM task_logs WHERE user_id = ?', [id]);
  run('DELETE FROM plan_orders WHERE user_id = ?', [id]);
  run('DELETE FROM payments WHERE user_id = ?', [id]);
  run('DELETE FROM withdrawals WHERE user_id = ?', [id]);
  run('DELETE FROM ledger WHERE user_id = ?', [id]);
  run('DELETE FROM notifications WHERE user_id = ?', [id]);
  run('DELETE FROM sessions WHERE user_id = ?', [id]);
  run('DELETE FROM users WHERE id = ?', [id]);
  persist();
  res.json({ ok: true });
});

/* ---- payments ---- */

router.get('/payments', (req, res) => {
  const status = clean(req.query.status, 20);
  const rows = status
    ? all('SELECT * FROM payments WHERE status = ? ORDER BY id DESC LIMIT 200', [status])
    : all('SELECT * FROM payments ORDER BY id DESC LIMIT 200');
  res.json({
    payments: rows.map((p) => ({
      ...p,
      id: Number(p.id),
      user: get('SELECT username, mobile, uid FROM users WHERE id = ?', [p.user_id]) || null,
      plan: p.plan_id ? get('SELECT name, price FROM plans WHERE id = ?', [p.plan_id]) : null,
    })),
  });
});

router.post('/payments/:id/approve', (req, res) => {
  const id = Number(req.params.id);
  const payment = get('SELECT * FROM payments WHERE id = ?', [id]);
  if (!payment) fail(404, 'পেমেন্ট পাওয়া যায়নি।');
  if (payment.status !== 'pending') fail(409, 'এই পেমেন্ট আগেই প্রসেস হয়েছে।');
  run("UPDATE payments SET status = 'approved', reviewed_at = ?, note = ? WHERE id = ?", [
    nowISO(),
    clean(req.body.note, 200),
    id,
  ]);
  if (payment.purpose === 'activation') {
    const user = get('SELECT * FROM users WHERE id = ?', [payment.user_id]);
    if (user && Number(user.is_active) !== 1) logic.activateUser(user.id, 'payment');
  } else if (payment.purpose === 'plan') {
    logic.createPlanOrder(payment.user_id, payment.plan_id);
  }
  persist();
  res.json({ ok: true });
});

router.post('/payments/:id/reject', (req, res) => {
  const id = Number(req.params.id);
  const payment = get('SELECT * FROM payments WHERE id = ?', [id]);
  if (!payment) fail(404, 'পেমেন্ট পাওয়া যায়নি।');
  if (payment.status !== 'pending') fail(409, 'এই পেমেন্ট আগেই প্রসেস হয়েছে।');
  run("UPDATE payments SET status = 'rejected', reviewed_at = ?, note = ? WHERE id = ?", [
    nowISO(),
    clean(req.body.note, 200),
    id,
  ]);
  insert('INSERT INTO notifications (user_id, title, body, created_at) VALUES (?, ?, ?, ?)', [
    payment.user_id,
    'পেমেন্ট বাতিল হয়েছে',
    `আপনার ৳${r2(payment.amount)} পেমেন্ট (TrxID: ${payment.trx_id}) বাতিল করা হয়েছে।${req.body.note ? ' কারণ: ' + clean(req.body.note, 200) : ''}`,
    nowISO(),
  ]);
  persist();
  res.json({ ok: true });
});

/* ---- withdrawals ---- */

router.get('/withdrawals', (req, res) => {
  const status = clean(req.query.status, 20);
  const rows = status
    ? all('SELECT * FROM withdrawals WHERE status = ? ORDER BY id DESC LIMIT 200', [status])
    : all('SELECT * FROM withdrawals ORDER BY id DESC LIMIT 200');
  res.json({
    withdrawals: rows.map((w) => ({
      ...w,
      id: Number(w.id),
      user: get('SELECT username, mobile, uid FROM users WHERE id = ?', [w.user_id]) || null,
    })),
  });
});

router.post('/withdrawals/:id/paid', (req, res) => {
  const id = Number(req.params.id);
  const w = get('SELECT * FROM withdrawals WHERE id = ?', [id]);
  if (!w) fail(404, 'রিকোয়েস্ট পাওয়া যায়নি।');
  if (w.status !== 'pending') fail(409, 'এই রিকোয়েস্ট আগেই প্রসেস হয়েছে।');
  run("UPDATE withdrawals SET status = 'paid', reviewed_at = ?, note = ? WHERE id = ?", [
    nowISO(),
    clean(req.body.note, 200),
    id,
  ]);
  insert('INSERT INTO notifications (user_id, title, body, created_at) VALUES (?, ?, ?, ?)', [
    w.user_id,
    'উইথড্র পেমেন্ট সম্পন্ন ✅',
    `৳${r2(w.amount)} আপনার ${String(w.method).toUpperCase()} নম্বরে পাঠানো হয়েছে।`,
    nowISO(),
  ]);
  persist();
  res.json({ ok: true });
});

router.post('/withdrawals/:id/reject', (req, res) => {
  const id = Number(req.params.id);
  const w = get('SELECT * FROM withdrawals WHERE id = ?', [id]);
  if (!w) fail(404, 'রিকোয়েস্ট পাওয়া যায়নি।');
  if (w.status !== 'pending') fail(409, 'এই রিকোয়েস্ট আগেই প্রসেস হয়েছে।');
  run("UPDATE withdrawals SET status = 'rejected', reviewed_at = ?, note = ? WHERE id = ?", [
    nowISO(),
    clean(req.body.note, 200),
    id,
  ]);
  logic.credit(w.user_id, 'bal_main', r2(w.amount));
  logic.addLedger(w.user_id, 'withdraw_refund', r2(w.amount), 'উইথড্র বাতিল — টাকা ফেরত');
  insert('INSERT INTO notifications (user_id, title, body, created_at) VALUES (?, ?, ?, ?)', [
    w.user_id,
    'উইথড্র বাতিল ও টাকা ফেরত',
    `৳${r2(w.amount)} আবার আপনার মেইন ব্যালেন্সে যোগ করা হয়েছে।${req.body.note ? ' কারণ: ' + clean(req.body.note, 200) : ''}`,
    nowISO(),
  ]);
  persist();
  res.json({ ok: true });
});

/* ---- plans ---- */

router.get('/plans', (req, res) => {
  res.json({ plans: logic.listPlans() });
});

function planPayload(body) {
  const price = r2(body.price);
  const daily = r2(body.daily_income);
  const days = Math.max(1, Math.floor(Number(body.duration_days) || 1));
  const tasks = Math.max(0, Math.floor(Number(body.daily_tasks) || 0));
  const total = r2(body.total_return) || r2(daily * days);
  return {
    code: clean(body.code, 20).toUpperCase() || 'PLAN',
    name: clean(body.name, 60) || 'NEW PLAN',
    badge: clean(body.badge, 40),
    price,
    daily_income: daily,
    duration_days: days,
    daily_tasks: tasks,
    total_return: total,
    stock: Math.max(0, Math.floor(Number(body.stock) || 0)),
    sold: Math.max(0, Math.floor(Number(body.sold) || 0)),
    sort: Math.floor(Number(body.sort) || 0),
    active: body.active ? 1 : 0,
  };
}

router.post('/plans', (req, res) => {
  const p = planPayload(req.body);
  if (!(p.price > 0)) fail(400, 'প্ল্যানের দাম ০ এর বেশি হতে হবে।');
  const id = insert(
    `INSERT INTO plans (code, name, badge, price, daily_income, duration_days, daily_tasks, total_return, stock, sold, sort, active)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [p.code, p.name, p.badge, p.price, p.daily_income, p.duration_days, p.daily_tasks, p.total_return, p.stock, p.sold, p.sort, p.active]
  );
  res.json({ ok: true, id });
});

router.put('/plans/:id', (req, res) => {
  const id = Number(req.params.id);
  if (!get('SELECT id FROM plans WHERE id = ?', [id])) fail(404, 'প্ল্যান পাওয়া যায়নি।');
  const p = planPayload(req.body);
  if (!(p.price > 0)) fail(400, 'প্ল্যানের দাম ০ এর বেশি হতে হবে।');
  run(
    `UPDATE plans SET code=?, name=?, badge=?, price=?, daily_income=?, duration_days=?, daily_tasks=?, total_return=?, stock=?, sold=?, sort=?, active=? WHERE id=?`,
    [p.code, p.name, p.badge, p.price, p.daily_income, p.duration_days, p.daily_tasks, p.total_return, p.stock, p.sold, p.sort, p.active, id]
  );
  res.json({ ok: true });
});

router.delete('/plans/:id', (req, res) => {
  run('DELETE FROM plans WHERE id = ?', [Number(req.params.id)]);
  res.json({ ok: true });
});

/* ---- tasks ---- */

router.get('/tasks', (req, res) => {
  res.json({ tasks: all('SELECT * FROM tasks ORDER BY sort ASC, id ASC') });
});

router.post('/tasks', (req, res) => {
  const reward = r2(req.body.reward);
  const id = insert('INSERT INTO tasks (title, description, reward, sort, active) VALUES (?, ?, ?, ?, 1)', [
    clean(req.body.title, 60) || 'নতুন টাস্ক',
    clean(req.body.description, 160),
    Number.isFinite(reward) ? reward : 0,
    Math.floor(Number(req.body.sort) || 0),
  ]);
  res.json({ ok: true, id });
});

router.put('/tasks/:id', (req, res) => {
  const id = Number(req.params.id);
  if (!get('SELECT id FROM tasks WHERE id = ?', [id])) fail(404, 'টাস্ক পাওয়া যায়নি।');
  const reward = r2(req.body.reward);
  run('UPDATE tasks SET title = ?, description = ?, reward = ?, sort = ?, active = ? WHERE id = ?', [
    clean(req.body.title, 60) || 'টাস্ক',
    clean(req.body.description, 160),
    Number.isFinite(reward) ? reward : 0,
    Math.floor(Number(req.body.sort) || 0),
    req.body.active ? 1 : 0,
    id,
  ]);
  res.json({ ok: true });
});

router.delete('/tasks/:id', (req, res) => {
  run('DELETE FROM tasks WHERE id = ?', [Number(req.params.id)]);
  persist();
  res.json({ ok: true });
});

/* ---- notices & notifications ---- */

router.get('/notices', (req, res) => {
  res.json({
    notices: all('SELECT * FROM notices ORDER BY id DESC LIMIT 50'),
    sent: all('SELECT title, body, COUNT(*) AS count, MAX(created_at) AS created_at FROM notifications GROUP BY title, body ORDER BY MAX(id) DESC LIMIT 20'),
  });
});

router.post('/notices', (req, res) => {
  const title = clean(req.body.title, 120);
  const body = clean(req.body.body, 1000);
  if (!title) fail(400, 'নোটিশের শিরোনাম লিখুন।');
  const id = insert('INSERT INTO notices (title, body, created_at) VALUES (?, ?, ?)', [title, body, nowISO()]);
  res.json({ ok: true, id });
});

router.delete('/notices/:id', (req, res) => {
  run('DELETE FROM notices WHERE id = ?', [Number(req.params.id)]);
  res.json({ ok: true });
});

router.post('/notify', (req, res) => {
  const title = clean(req.body.title, 120);
  const body = clean(req.body.body, 1000);
  const image = clean(req.body.image, 2_000_000);
  const all_users = req.body.all_users !== false;
  const userId = Number(req.body.user_id || 0);
  if (!title) fail(400, 'নোটিফিকেশনের শিরোনাম লিখুন।');
  const targets = all_users
    ? all('SELECT id FROM users')
    : get('SELECT id FROM users WHERE id = ?', [userId])
      ? [{ id: userId }]
      : [];
  if (!targets.length) fail(404, 'কোনো ইউজার পাওয়া যায়নি।');
  const now = nowISO();
  for (const t of targets) {
    insert('INSERT INTO notifications (user_id, title, body, image, created_at) VALUES (?, ?, ?, ?, ?)', [
      t.id,
      title,
      body,
      image || null,
      now,
    ]);
  }
  persist();
  res.json({ ok: true, sent: targets.length });
});

/* ---- settings ---- */

const NUMERIC_KEYS = ['usdt_rate', 'activation_fee', 'referral_bonus', 'fixed_unlock_days', 'min_withdraw', 'splash_ms'];

function validateNumbers(bkash, nagad) {
  const b = String(bkash || '').replace(/\D/g, '');
  const n = String(nagad || '').replace(/\D/g, '');
  if (!b && !n) return { b: '', n: '' };
  if (!b || !n) fail(400, 'বিকাশ ও নগদ — দুটি নম্বরই দিতে হবে (অথবা দুটোই খালি রাখুন)।');
  if (!mobileOk(b) || !mobileOk(n)) fail(400, 'নম্বর অবশ্যই ১১ ডিজিটের হতে হবে (যেমন 017XXXXXXXX)।');
  if (b === n) fail(400, 'বিকাশ ও নগদ নম্বর একই হতে পারবে না।');
  return { b, n };
}

router.get('/settings', (req, res) => {
  const settings = {};
  for (const key of Object.keys(SETTING_DEFAULTS)) settings[key] = getSetting(key, SETTING_DEFAULTS[key]);
  res.json({ settings, texts: Object.fromEntries(Object.entries(TEXT_DEFAULTS).map(([k, v]) => [k, getSetting('text.' + k, v)])), text_labels: TEXT_DEFAULTS });
});

router.post('/settings', (req, res) => {
  const incoming = req.body.settings || {};
  const texts = req.body.texts || {};

  if ('bkash_number' in incoming || 'nagad_number' in incoming) {
    const { b, n } = validateNumbers(
      'bkash_number' in incoming ? incoming.bkash_number : getSetting('bkash_number', ''),
      'nagad_number' in incoming ? incoming.nagad_number : getSetting('nagad_number', '')
    );
    setSetting('bkash_number', b);
    setSetting('nagad_number', n);
  }

  if ('usdt_address' in incoming) {
    const addr = clean(incoming.usdt_address, 60);
    if (addr && !/^T[1-9A-HJ-NP-Za-km-z]{33}$/.test(addr)) fail(400, 'USDT (TRC20) ঠিকানা সঠিক নয় — T দিয়ে শুরু হওয়া ৩৪ অক্ষরের होবে।');
    setSetting('usdt_address', addr);
  }

  for (const key of NUMERIC_KEYS) {
    if (!(key in incoming)) continue;
    const value = Number(incoming[key]);
    if (!Number.isFinite(value) || value < 0) fail(400, `${key} এর মান সঠিক নয়।`);
    setSetting(key, String(r2(value)));
  }

  const textKeys = ['site_name', 'site_version', 'telegram_link', 'banner_link', 'banner_image', 'notice_ticker', 'support_subtitle', 'admin_key'];
  for (const key of textKeys) {
    if (!(key in incoming)) continue;
    let value = String(incoming[key] == null ? '' : incoming[key]).trim();
    if (key === 'telegram_link' && value && !/^https?:\/\/(t\.me|telegram\.me)\//i.test(value)) {
      fail(400, 'টেলিগ্রাম লিংক https://t.me/username ফরম্যাটে দিন।');
    }
    if (key === 'admin_key' && value.length < 6) fail(400, 'অ্যাডমিন কী কমপক্ষে ৬ অক্ষরের হতে হবে।');
    if (key === 'banner_image' && value && !/^(https?:\/\/|\/|data:image\/)/.test(value)) {
      fail(400, 'ব্যানার ইমেজের লিংক বা আপলোড সঠিক নয়।');
    }
    setSetting(key, value);
  }

  for (const key of ['usdt_enabled', 'auto_plan_income']) {
    if (key in incoming) setSetting(key, incoming[key] ? '1' : '0');
  }

  for (const [key, value] of Object.entries(texts)) {
    if (!(key in TEXT_DEFAULTS)) continue;
    setSetting('text.' + key, String(value == null ? '' : value).slice(0, 500));
  }

  persist();
  res.json({ ok: true });
});

/* ---- banner upload (base64 data URL) ---- */

router.post('/banner', (req, res) => {
  const image = String(req.body.image || '');
  const match = /^data:image\/(png|jpeg|jpg|webp|gif);base64,(.+)$/.exec(image);
  if (!match) fail(400, 'PNG/JPG/WEBP/GIF ইমেজ আপলোড করুন।');
  const buffer = Buffer.from(match[2], 'base64');
  if (buffer.length > 3 * 1024 * 1024) fail(413, 'ইমেজ সর্বোচ্চ ৩MB হতে পারবে।');
  setSetting('banner_image', image);
  persist();
  res.json({ ok: true, banner_image: image });
});

export { router as adminRouter };
