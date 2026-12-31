import express from 'express';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';
import {
  initDb,
  all,
  get,
  run,
  insert,
  getSetting,
  getNumberSetting,
  getTexts,
  getBanner,
  persist,
  flushSnapshot,
} from './db.js';
import {
  hashPassword,
  verifyPassword,
  createSession,
  destroySession,
  sessionFromRequest,
  setSessionCookie,
  clearSessionCookie,
  cleanupSessions,
} from './auth.js';
import * as logic from './logic.js';
import { ApiError, clean, mobileOk, trxOk, usernameOk, r2, dhakaDay, nowISO, fail } from './util.js';
import { adminRouter } from './admin.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PUBLIC_DIR = path.join(__dirname, '..', 'public');
const PORT = Number(process.env.PORT || 3000);

const app = express();
app.disable('x-powered-by');
app.set('trust proxy', 1);
app.use(express.json({ limit: '8mb' }));

/* ---------------- helpers ---------------- */

const loginAttempts = new Map();
function throttle(ip, key) {
  const id = `${ip}:${key}`;
  const now = Date.now();
  const entry = loginAttempts.get(id) || { count: 0, first: now };
  if (now - entry.first > 10 * 60 * 1000) {
    entry.count = 0;
    entry.first = now;
  }
  entry.count += 1;
  loginAttempts.set(id, entry);
  if (entry.count > 12) fail(429, 'অনেকবার চেষ্টা হয়েছে, কিছুক্ষণ পর আবার চেষ্টা করুন।');
}
function resetThrottle(ip, key) {
  loginAttempts.delete(`${ip}:${key}`);
}

function publicConfig() {
  return {
    site_name: getSetting('site_name', 'TOP EARN BD'),
    site_version: getSetting('site_version', '2.0'),
    texts: getTexts(),
    banner: getBanner(),
    banner_link: getSetting('banner_link', ''),
    telegram_link: getSetting('telegram_link', ''),
    support_subtitle: getSetting('support_subtitle', ''),
    notice_ticker: getSetting('notice_ticker', ''),
    bkash_number: getSetting('bkash_number', ''),
    nagad_number: getSetting('nagad_number', ''),
    usdt_address: getSetting('usdt_address', ''),
    usdt_rate: getNumberSetting('usdt_rate', 120),
    usdt_enabled: getSetting('usdt_enabled', '1') === '1',
    activation_fee: getNumberSetting('activation_fee', 200),
    referral_bonus: getNumberSetting('referral_bonus', 50),
    fixed_unlock_days: getNumberSetting('fixed_unlock_days', 30),
    min_withdraw: getNumberSetting('min_withdraw', 100),
    splash_ms: getNumberSetting('splash_ms', 2200),
    notices: all('SELECT id, title, body, created_at FROM notices ORDER BY id DESC LIMIT 10'),
  };
}

function genRefCode() {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  for (let attempt = 0; attempt < 30; attempt += 1) {
    let code = '';
    const bytes = crypto.randomBytes(6);
    for (let i = 0; i < 6; i += 1) code += chars[bytes[i] % chars.length];
    if (!get('SELECT id FROM users WHERE ref_code = ?', [code])) return code;
  }
  throw new Error('could not generate referral code');
}

function genUid() {
  for (let attempt = 0; attempt < 30; attempt += 1) {
    const uid = '20' + String(crypto.randomInt(100000, 999999));
    if (!get('SELECT id FROM users WHERE uid = ?', [uid])) return uid;
  }
  throw new Error('could not generate uid');
}

function suspendMessage(user) {
  const why = user && user.suspend_reason ? ' কারণ: ' + user.suspend_reason : '';
  return 'আপনার অ্যাকাউন্ট সাসপেন্ড করা হয়েছে। সাপোর্টে যোগাযোগ করুন।' + why;
}

function requireUser(req, res, next) {
  const sess = sessionFromRequest(req);
  if (!sess || !sess.userId || sess.isAdmin) return res.status(401).json({ error: 'আগে লগইন করুন।' });
  const user = get('SELECT * FROM users WHERE id = ?', [sess.userId]);
  if (!user) return res.status(401).json({ error: 'সেশন শেষ হয়েছে, আবার লগইন করুন।' });
  if (Number(user.suspended) === 1) {
    return res.status(403).json({ error: suspendMessage(user), suspended: true });
  }
  req.user = user;
  req.session = sess;
  next();
}

function paymentTargets() {
  return {
    bkash: getSetting('bkash_number', ''),
    nagad: getSetting('nagad_number', ''),
    usdt_address: getSetting('usdt_address', ''),
    usdt_rate: getNumberSetting('usdt_rate', 120),
  };
}

/* ---------------- public endpoints ---------------- */

app.get('/api/config', (req, res) => {
  res.json(publicConfig());
});

app.get('/api/plans', (req, res) => {
  logic.runMaintenance();
  res.json({ plans: logic.listPlans().filter((p) => p.active) });
});

app.post('/api/auth/register', (req, res) => {
  const username = clean(req.body.username, 20);
  const mobile = clean(req.body.mobile, 20).replace(/\D/g, '');
  const password = String(req.body.password || '');
  const refRaw = clean(req.body.ref, 12).toUpperCase();

  if (!usernameOk(username)) fail(400, 'ইউজারনেম ৩-২০ অক্ষরের হতে হবে (ইংরেজি অক্ষর, সংখ্যা, _ বা .)।');
  if (!mobileOk(mobile)) fail(400, 'সঠিক ১১ ডিজিটের মোবাইল নম্বর দিন (যেমন 017XXXXXXXX)।');
  if (password.length < 6) fail(400, 'পাসওয়ার্ড কমপক্ষে ৬ অক্ষরের হতে হবে।');
  if (get('SELECT id FROM users WHERE mobile = ?', [mobile])) fail(409, 'এই মোবাইল নম্বরে ইতিমধ্যে একটি অ্যাকাউন্ট আছে।');
  if (get('SELECT id FROM users WHERE username = ?', [username])) fail(409, 'এই ইউজারনেমটি ইতিমধ্যে নেওয়া হয়েছে।');

  let referrer = null;
  if (refRaw) {
    referrer = get('SELECT id, username FROM users WHERE ref_code = ?', [refRaw]);
    if (!referrer) fail(400, 'রেফারেল কোড সঠিক নয়।');
  }

  const now = nowISO();
  const id = insert(
    `INSERT INTO users (uid, username, mobile, password_hash, referrer_id, ref_code, is_active, created_at)
     VALUES (?, ?, ?, ?, ?, ?, 0, ?)`,
    [genUid(), username, mobile, hashPassword(password), referrer ? referrer.id : null, genRefCode(), now]
  );

  const token = createSession(id, 0);
  setSessionCookie(res, token);
  const user = get('SELECT * FROM users WHERE id = ?', [id]);
  res.json({ ok: true, user: logic.publicUser(user), referred_by: referrer ? referrer.username : null });
});

app.post('/api/auth/login', (req, res) => {
  const identifier = clean(req.body.identifier, 40);
  const password = String(req.body.password || '');
  if (!identifier || !password) fail(400, 'মোবাইল নম্বর/ইউজারনেম ও পাসওয়ার্ড দিন।');
  throttle(req.ip, identifier.toLowerCase());

  const user = /^\d{11}$/.test(identifier)
    ? get('SELECT * FROM users WHERE mobile = ?', [identifier])
    : get('SELECT * FROM users WHERE username = ?', [identifier]);
  if (!user || !verifyPassword(password, user.password_hash)) fail(401, 'মোবাইল নম্বর/ইউজারনেম অথবা পাসওয়ার্ড সঠিক নয়।');
  if (Number(user.suspended) === 1) {
    return res.status(403).json({ error: suspendMessage(user), suspended: true });
  }

  resetThrottle(req.ip, identifier.toLowerCase());
  run('UPDATE users SET last_login = ? WHERE id = ?', [nowISO(), user.id]);
  const token = createSession(user.id, 0);
  setSessionCookie(res, token);
  logic.runMaintenance();
  const fresh = get('SELECT * FROM users WHERE id = ?', [user.id]);
  res.json({ ok: true, user: logic.publicUser(fresh) });
});

app.post('/api/auth/logout', (req, res) => {
  const sess = sessionFromRequest(req);
  if (sess) destroySession(sess.token);
  clearSessionCookie(res);
  res.json({ ok: true });
});

/* ---------------- user endpoints ---------------- */

app.get('/api/me', requireUser, (req, res) => {
  logic.runMaintenance();
  const user = get('SELECT * FROM users WHERE id = ?', [req.user.id]);
  const referrer = user.referrer_id ? get('SELECT username FROM users WHERE id = ?', [user.referrer_id]) : null;
  const net = logic.networkOf(user.id);
  const unread = get('SELECT COUNT(*) AS c FROM notifications WHERE user_id = ? AND is_read = 0', [user.id]);
  res.json({
    user: { ...logic.publicUser(user), referred_by: referrer ? referrer.username : null },
    tasks: logic.tasksToday(user.id),
    orders: logic.myOrders(user.id),
    network: { total: net.total, active: net.active, inactive: net.inactive },
    unread_notifications: Number(unread ? unread.c : 0),
  });
});

app.get('/api/home', requireUser, (req, res) => {
  logic.runMaintenance();
  const user = get('SELECT * FROM users WHERE id = ?', [req.user.id]);
  const tasks = logic.tasksToday(user.id);
  const orders = logic.myOrders(user.id).filter((o) => o.status === 'active');
  res.json({
    balances: logic.balancesOf(user),
    today_earning: logic.todayEarning(user.id),
    tasks,
    active_plans: orders,
    is_active: Number(user.is_active) === 1,
    ref_code: user.ref_code,
    pending_payments: Number(
      (get("SELECT COUNT(*) AS c FROM payments WHERE user_id = ? AND status = 'pending'", [user.id]) || {}).c || 0
    ),
  });
});

app.get('/api/wallet', requireUser, (req, res) => {
  logic.runMaintenance();
  const user = get('SELECT * FROM users WHERE id = ?', [req.user.id]);
  res.json({
    balances: logic.balancesOf(user),
    today_earning: logic.todayEarning(req.user.id),
    history: logic.earningHistory(req.user.id),
    payments: all('SELECT * FROM payments WHERE user_id = ? ORDER BY id DESC LIMIT 5', [req.user.id]),
    withdrawals: all('SELECT * FROM withdrawals WHERE user_id = ? ORDER BY id DESC LIMIT 5', [req.user.id]),
    leaderboard: logic.leaderboard(10),
    usdt_rate: getNumberSetting('usdt_rate', 120),
  });
});

app.get('/api/tasks', requireUser, (req, res) => {
  const user = get('SELECT is_active FROM users WHERE id = ?', [req.user.id]);
  res.json({ ...logic.tasksToday(req.user.id), is_active: Number(user.is_active) === 1 });
});

app.post('/api/tasks/:id/complete', requireUser, (req, res) => {
  const user = get('SELECT * FROM users WHERE id = ?', [req.user.id]);
  if (Number(user.is_active) !== 1) fail(403, 'টাস্ক করার আগে অ্যাকাউন্ট অ্যাক্টিভ করুন (৳' + logic.activationFee() + ')।');
  const result = logic.completeTask(user.id, Number(req.params.id));
  const fresh = get('SELECT * FROM users WHERE id = ?', [user.id]);
  res.json({ ok: true, reward: result.reward, balances: logic.balancesOf(fresh), tasks: logic.tasksToday(user.id) });
});

app.post('/api/payments', requireUser, (req, res) => {
  const user = get('SELECT * FROM users WHERE id = ?', [req.user.id]);
  const purpose = clean(req.body.purpose, 20);
  const method = clean(req.body.method, 10).toLowerCase();
  const trx = clean(req.body.trx_id, 60).toUpperCase();
  const sender = clean(req.body.sender_number, 40).replace(/\s+/g, '');

  if (!['activation', 'plan'].includes(purpose)) fail(400, 'পেমেন্টের ধরন সঠিক নয়।');
  if (!['bkash', 'nagad', 'usdt'].includes(method)) fail(400, 'পেমেন্ট মাধ্যম নির্বাচন করুন।');
  if (!trxOk(trx)) fail(400, 'সঠিক TrxID দিন (কমপক্ষে ৬ অক্ষর, শুধু ইংরেজি অক্ষর/সংখ্যা)।');
  if (get('SELECT id FROM payments WHERE trx_id = ?', [trx])) fail(409, 'এই TrxID আগেই জমা দেওয়া হয়েছে। একই TrxID দুইবার ব্যবহার করা যাবে না।');

  const targets = paymentTargets();
  if (method === 'bkash' && !targets.bkash) fail(400, 'বিকাশ নম্বর এখনো সেট করা হয়নি, অ্যাডমিনের সাথে যোগাযোগ করুন।');
  if (method === 'nagad' && !targets.nagad) fail(400, 'নগদ নম্বর এখনো সেট করা হয়নি, অ্যাডমিনের সাথে যোগাযোগ করুন।');
  if (method === 'usdt' && !targets.usdt_address) fail(400, 'USDT ঠিকানা এখনো সেট করা হয়নি, অ্যাডমিনের সাথে যোগাযোগ করুন।');
  if (method !== 'usdt' && !mobileOk(sender)) fail(400, 'যে নম্বর থেকে টাকা পাঠিয়েছেন সেই সঠিক ১১ ডিজিটের নম্বর দিন।');

  let amount = 0;
  let planId = null;
  if (purpose === 'activation') {
    if (Number(user.is_active) === 1) fail(409, 'আপনার অ্যাকাউন্ট ইতিমধ্যে অ্যাক্টিভ।');
    amount = logic.activationFee();
  } else {
    if (Number(user.is_active) !== 1) fail(403, 'প্ল্যান নেওয়ার আগে অ্যাকাউন্ট অ্যাক্টিভ করুন।');
    const plan = get('SELECT * FROM plans WHERE id = ? AND active = 1', [Number(req.body.plan_id)]);
    if (!plan) fail(404, 'প্ল্যান পাওয়া যায়নি।');
    if (Number(plan.stock) > 0 && Number(plan.sold) >= Number(plan.stock)) fail(409, 'এই প্ল্যানের স্টক শেষ হয়ে গেছে।');
    amount = r2(plan.price);
    planId = Number(plan.id);
  }

  const id = insert(
    `INSERT INTO payments (user_id, purpose, plan_id, amount, method, sender_number, trx_id, status, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, 'pending', ?)`,
    [user.id, purpose, planId, amount, method, sender, trx, nowISO()]
  );
  logic.notifyUser(
    user.id,
    'পেমেন্ট জমা হয়েছে — যাচাই চলছে ⏳',
    `৳${r2(amount)} (${method.toUpperCase()}, TrxID: ${trx}) জমা হয়েছে। অ্যাডমিন যাচাই করলেই${purpose === 'activation' ? ' অ্যাকাউন্ট অ্যাক্টিভ' : ' প্ল্যান চালু'} হবে।`
  );
  persist();
  res.json({ ok: true, payment: get('SELECT * FROM payments WHERE id = ?', [id]) });
});

app.get('/api/payments/mine', requireUser, (req, res) => {
  res.json({
    payments: all('SELECT * FROM payments WHERE user_id = ? ORDER BY id DESC LIMIT 50', [req.user.id]),
  });
});

app.post('/api/activate', requireUser, (req, res) => {
  const user = get('SELECT * FROM users WHERE id = ?', [req.user.id]);
  if (Number(user.is_active) === 1) fail(409, 'আপনার অ্যাকাউন্ট ইতিমধ্যে অ্যাক্টিভ।');
  const fee = logic.activationFee();
  if (r2(user.bal_main) < fee) fail(400, `ব্যালেন্সে পর্যাপ্ত টাকা নেই। দরকার ৳${fee}, আছে ৳${r2(user.bal_main)}।`);
  logic.debit(user.id, 'bal_main', fee);
  const result = logic.activateUser(user.id, 'balance');
  const fresh = get('SELECT * FROM users WHERE id = ?', [user.id]);
  res.json({ ok: true, ...result, user: logic.publicUser(fresh) });
});

app.get('/api/network', requireUser, (req, res) => {
  const user = get('SELECT ref_code FROM users WHERE id = ?', [req.user.id]);
  res.json({ ref_code: user.ref_code, ...logic.networkOf(req.user.id) });
});

app.post('/api/withdrawals', requireUser, (req, res) => {
  const user = get('SELECT * FROM users WHERE id = ?', [req.user.id]);
  if (Number(user.is_active) !== 1) fail(403, 'উইথড্র করার আগে অ্যাকাউন্ট অ্যাক্টিভ করুন।');
  const amount = r2(req.body.amount);
  const method = clean(req.body.method, 10).toLowerCase();
  const number = clean(req.body.number, 60).replace(/\s+/g, '');
  const min = getNumberSetting('min_withdraw', 100);

  if (!Number.isFinite(amount) || amount <= 0) fail(400, 'সঠিক পরিমাণ লিখুন।');
  if (amount < min) fail(400, `সর্বনিম্ন ৳${min} উইথড্র করা যাবে।`);
  if (r2(user.bal_main) < amount) fail(400, `মেইন ব্যালেন্সে পর্যাপ্ত টাকা নেই (আছে ৳${r2(user.bal_main)})।`);
  if (!['bkash', 'nagad', 'usdt'].includes(method)) fail(400, 'উইথড্র মাধ্যম নির্বাচন করুন।');
  if (method === 'usdt') {
    if (!/^T[1-9A-HJ-NP-Za-km-z]{33}$/.test(number)) fail(400, 'সঠিক TRC20 (T...) ঠিকানা দিন।');
  } else if (!mobileOk(number)) {
    fail(400, 'সঠিক ১১ ডিজিটের মোবাইল নম্বর দিন।');
  }

  logic.debit(user.id, 'bal_main', amount);
  logic.addLedger(user.id, 'withdraw', amount, `উইথড্র রিকোয়েস্ট (${method.toUpperCase()})`);
  const id = insert(
    `INSERT INTO withdrawals (user_id, amount, method, number, status, created_at) VALUES (?, ?, ?, ?, 'pending', ?)`,
    [user.id, amount, method, number, nowISO()]
  );
  logic.notifyUser(
    user.id,
    'উইথড্র রিকোয়েস্ট জমা হয়েছে ⏳',
    `৳${amount} (${method.toUpperCase()}, ${number}) উইথড্র রিকোয়েস্ট জমা হয়েছে। অ্যাডমিন প্রসেস করলে জানিয়ে দেওয়া হবে।`
  );
  persist();
  res.json({ ok: true, withdrawal: get('SELECT * FROM withdrawals WHERE id = ?', [id]), balances: logic.balancesOf(get('SELECT * FROM users WHERE id = ?', [user.id])) });
});

app.get('/api/withdrawals/mine', requireUser, (req, res) => {
  res.json({ withdrawals: all('SELECT * FROM withdrawals WHERE user_id = ? ORDER BY id DESC LIMIT 50', [req.user.id]) });
});

app.get('/api/ledger', requireUser, (req, res) => {
  res.json({
    entries: all('SELECT kind, amount, title, day, created_at FROM ledger WHERE user_id = ? ORDER BY id DESC LIMIT 100', [
      req.user.id,
    ]),
  });
});

app.get('/api/notifications', requireUser, (req, res) => {
  res.json({
    notifications: all('SELECT id, title, body, image, is_read, created_at FROM notifications WHERE user_id = ? ORDER BY id DESC LIMIT 40', [
      req.user.id,
    ]),
  });
});

app.post('/api/notifications/read', requireUser, (req, res) => {
  run('UPDATE notifications SET is_read = 1 WHERE user_id = ? AND is_read = 0', [req.user.id]);
  res.json({ ok: true });
});

/* ---------------- admin ---------------- */

app.use('/api/admin', adminRouter);

/* ---------------- static ---------------- */

app.use(express.static(PUBLIC_DIR, { index: false, maxAge: '1h' }));
app.get('/admin', (req, res) => res.sendFile(path.join(PUBLIC_DIR, 'admin.html')));
app.get('/', (req, res) => res.sendFile(path.join(PUBLIC_DIR, 'index.html')));
app.get('/{*splat}', (req, res, next) => {
  if (req.path.startsWith('/api/')) return res.status(404).json({ error: 'রুট পাওয়া যায়নি।' });
  return res.sendFile(path.join(PUBLIC_DIR, 'index.html'));
});

/* ---------------- error handler ---------------- */

app.use((err, req, res, next) => {
  if (res.headersSent) return next(err);
  if (err instanceof ApiError) return res.status(err.status).json({ error: err.message });
  if (err && err.type === 'entity.too.large') return res.status(413).json({ error: 'ফাইল অনেক বড় (সর্বোচ্চ ৮MB)।' });
  console.error('unhandled error', err);
  return res.status(500).json({ error: 'সার্ভারে সমস্যা হয়েছে, একটু পর আবার চেষ্টা করুন।' });
});

/* ---------------- boot ---------------- */

initDb()
  .then(() => {
    logic.runMaintenance();
    cleanupSessions();
    setInterval(() => {
      logic.runMaintenance();
      if (Math.random() < 0.05) cleanupSessions();
    }, 60 * 1000);
    app.listen(PORT, '0.0.0.0', () => {
      console.log(`TOP EARN BD listening on http://0.0.0.0:${PORT}`);
    });
    const shutdown = (sig) => {
      flushSnapshot()
        .catch(() => {})
        .finally(() => process.exit(0));
      setTimeout(() => process.exit(0), 4000).unref();
    };
    process.on('SIGTERM', () => shutdown('SIGTERM'));
    process.on('SIGINT', () => shutdown('SIGINT'));
  })
  .catch((err) => {
    console.error('failed to start', err);
    process.exit(1);
  });
