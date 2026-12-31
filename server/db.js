import initSqlJs from 'sql.js';
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import pg from 'pg';

const require = createRequire(import.meta.url);

export const DATA_DIR = process.env.DATA_DIR || path.join(process.cwd(), 'data');
const DB_FILE = path.join(DATA_DIR, 'topearnbd.sqlite');

const DATABASE_URL = String(process.env.DATABASE_URL || '').trim();
const DB_CA_CERT = String(process.env.SUPABASE_DB_CA_CERT || '')
  .replace(/\\n/g, '\n')
  .trim();

let db = null;
let pool = null;
let pushTimer = null;
let pushChain = Promise.resolve();
let dirty = false;

function pgConfig() {
  if (!DATABASE_URL) return null;
  try {
    const u = new URL(DATABASE_URL);
    const sslmode = u.searchParams.get('sslmode');
    u.searchParams.delete('sslmode');
    const cfg = {
      connectionString: u.toString(),
      max: 2,
      idleTimeoutMillis: 15000,
      connectionTimeoutMillis: 15000,
    };
    if (sslmode === 'disable') cfg.ssl = false;
    else cfg.ssl = DB_CA_CERT ? { ca: DB_CA_CERT, rejectUnauthorized: true } : { rejectUnauthorized: true };
    return cfg;
  } catch (err) {
    console.error('invalid DATABASE_URL:', err.message);
    return null;
  }
}

async function initPg() {
  const cfg = pgConfig();
  if (!cfg) return null;
  const p = new pg.Pool(cfg);
  p.on('error', (err) => console.error('supabase pool error:', err.message));
  await p.query('SELECT 1');
  await p.query(
    `CREATE TABLE IF NOT EXISTS tebd_state (
       id INTEGER PRIMARY KEY,
       data BYTEA NOT NULL,
       updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
     )`
  );
  return p;
}

async function loadSnapshot(p) {
  if (!p) return null;
  try {
    const r = await p.query('SELECT data FROM tebd_state WHERE id = 1');
    if (r.rows.length && r.rows[0].data) return Buffer.from(r.rows[0].data);
  } catch (err) {
    console.error('supabase snapshot load failed:', err.message);
  }
  return null;
}

function schedulePush(delay = 400) {
  if (!pool) return;
  dirty = true;
  if (pushTimer) clearTimeout(pushTimer);
  pushTimer = setTimeout(() => {
    pushTimer = null;
    pushSnapshot().catch(() => {});
  }, delay);
  if (pushTimer.unref) pushTimer.unref();
}

async function pushSnapshot() {
  if (!pool || !db) return pushChain;
  dirty = false;
  const data = Buffer.from(db.export());
  pushChain = pushChain.then(async () => {
    try {
      await pool.query(
        `INSERT INTO tebd_state (id, data, updated_at) VALUES (1, $1, now())
         ON CONFLICT (id) DO UPDATE SET data = EXCLUDED.data, updated_at = now()`,
        [data]
      );
    } catch (err) {
      dirty = true;
      console.error('supabase snapshot save failed:', err.message);
    }
  });
  await pushChain;
  if (dirty) schedulePush(1500);
  return pushChain;
}

export async function flushSnapshot() {
  if (pushTimer) {
    clearTimeout(pushTimer);
    pushTimer = null;
  }
  if (dirty) await pushSnapshot();
}

const SCHEMA = `
CREATE TABLE IF NOT EXISTS users (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  uid TEXT UNIQUE,
  username TEXT NOT NULL COLLATE NOCASE UNIQUE,
  mobile TEXT NOT NULL UNIQUE,
  password_hash TEXT NOT NULL,
  referrer_id INTEGER,
  ref_code TEXT UNIQUE,
  is_active INTEGER DEFAULT 0,
  activated_at TEXT,
  bal_main REAL DEFAULT 0,
  bal_fixed REAL DEFAULT 0,
  bal_salary REAL DEFAULT 0,
  bal_referral REAL DEFAULT 0,
  pending_fixed_until TEXT,
  created_at TEXT,
  last_login TEXT,
  suspended INTEGER DEFAULT 0,
  suspended_at TEXT,
  suspend_reason TEXT
);
CREATE TABLE IF NOT EXISTS sessions (
  token TEXT PRIMARY KEY,
  user_id INTEGER,
  is_admin INTEGER DEFAULT 0,
  created_at TEXT
);
CREATE TABLE IF NOT EXISTS tasks (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  title TEXT NOT NULL,
  description TEXT,
  reward REAL DEFAULT 0,
  sort INTEGER DEFAULT 0,
  active INTEGER DEFAULT 1
);
CREATE TABLE IF NOT EXISTS task_logs (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id INTEGER NOT NULL,
  task_id INTEGER NOT NULL,
  day TEXT NOT NULL,
  reward REAL DEFAULT 0,
  created_at TEXT,
  UNIQUE(user_id, task_id, day)
);
CREATE TABLE IF NOT EXISTS plans (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  code TEXT NOT NULL,
  name TEXT NOT NULL,
  badge TEXT,
  price REAL DEFAULT 0,
  daily_income REAL DEFAULT 0,
  duration_days INTEGER DEFAULT 1,
  daily_tasks INTEGER DEFAULT 2,
  total_return REAL DEFAULT 0,
  stock INTEGER DEFAULT 0,
  sold INTEGER DEFAULT 0,
  sort INTEGER DEFAULT 0,
  active INTEGER DEFAULT 1
);
CREATE TABLE IF NOT EXISTS plan_orders (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id INTEGER NOT NULL,
  plan_id INTEGER,
  name TEXT,
  price REAL DEFAULT 0,
  daily_income REAL DEFAULT 0,
  duration_days INTEGER DEFAULT 0,
  started_at TEXT,
  last_accrual TEXT,
  expires_at TEXT,
  status TEXT DEFAULT 'active',
  created_at TEXT
);
CREATE TABLE IF NOT EXISTS payments (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id INTEGER NOT NULL,
  purpose TEXT NOT NULL,
  plan_id INTEGER,
  amount REAL DEFAULT 0,
  method TEXT,
  sender_number TEXT,
  trx_id TEXT UNIQUE,
  status TEXT DEFAULT 'pending',
  note TEXT,
  created_at TEXT,
  reviewed_at TEXT
);
CREATE TABLE IF NOT EXISTS withdrawals (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id INTEGER NOT NULL,
  amount REAL DEFAULT 0,
  method TEXT,
  number TEXT,
  status TEXT DEFAULT 'pending',
  note TEXT,
  created_at TEXT,
  reviewed_at TEXT
);
CREATE TABLE IF NOT EXISTS ledger (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id INTEGER NOT NULL,
  kind TEXT NOT NULL,
  amount REAL DEFAULT 0,
  title TEXT,
  day TEXT,
  created_at TEXT
);
CREATE TABLE IF NOT EXISTS notices (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  title TEXT NOT NULL,
  body TEXT,
  created_at TEXT
);
CREATE TABLE IF NOT EXISTS notifications (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id INTEGER NOT NULL,
  title TEXT NOT NULL,
  body TEXT,
  image TEXT,
  is_read INTEGER DEFAULT 0,
  created_at TEXT
);
CREATE TABLE IF NOT EXISTS settings (
  key TEXT PRIMARY KEY,
  value TEXT
);
`;

export const SETTING_DEFAULTS = {
  site_name: 'TOP EARN BD',
  site_version: '2.0',
  admin_key: '42977181249C',
  bkash_number: '',
  nagad_number: '',
  usdt_address: '',
  usdt_rate: '120',
  usdt_enabled: '1',
  activation_fee: '200',
  referral_bonus: '50',
  fixed_unlock_days: '30',
  auto_plan_income: '1',
  min_withdraw: '100',
  banner_image: '',
  banner_link: '',
  telegram_link: '',
  splash_ms: '2200',
  support_subtitle: 'সাপোর্টে যোগাযোগ করুন',
  notice_ticker: 'TOP EARN BD-এ স্বাগতম! প্রতিদিন টাস্ক করুন, আয় করুন এবং বন্ধুদের রেফার করে বোনাস নিন।',
};

// Every visible UI string is editable from the admin panel (Settings → Texts)
export const TEXT_DEFAULTS = {
  welcome_sub: 'মোবাইল নম্বর ও পাসওয়ার্ড দিয়ে লগইন করুন অথবা নতুন অ্যাকাউন্ট খুলুন।',
  splash_tagline: 'সবুজের সাথে প্রতিদিন আয়',
  home_event_badge: 'EVENT',
  home_event_title: 'BIG EVENT: ১ লক্ষ ১৯ হাজার টাকা ইনকাম',
  home_event_sub: 'Product কিনে থেকে দ্রুত রিটার্ন — সীমিত সময়ের জন্য।',
  home_asset_sub: 'Your complete TOP EARN BD account summary',
  home_available: 'AVAILABLE',
  home_salary: 'SALARY',
  home_referral: 'REFERRAL',
  home_fixed_title: 'FIXED DEPOSIT BALANCE',
  home_fixed_note:
    'এখন যে টাকাটা থাকবে, এটি 30 দিনের মধ্যে আপনার মেইন ব্যালেন্সে যুক্ত করে দেওয়া হবে এবং আপনি এটি উত্তোলন করতে পারবেন।',
  home_affiliate_title: 'Earn More With Affiliate',
  home_daily_earning: 'আজকের আর্নিং দেখুন',
  home_leaderboard_note: 'Balance is stored in BDT. Displayed value changes based on selected currency.',
  task_subtitle: 'প্রতিদিন ৩টি আলাদা টাস্ক সম্পন্ন করুন এবং মোট ৳{total} আয় করুন।',
  task_done: 'সম্পন্ন',
  task_empty: 'এখনো কোনো টাস্ক যোগ করা হয়নি।',
  product_info: 'সব প্যাকেজে স্ট্যাটাস আপডেট স্বয়ংক্রিয়।',
  product_buy: 'অর্ডার করুন',
  product_remaining: 'বাকি আছে',
  product_duration: 'প্যাকেজের মেয়াদ: {days} দিন',
  product_daily: 'ডেইলি ফিক্সড ইনকাম',
  product_one_time: 'এককালীন মূল্য',
  payment_warning: 'ভুল নম্বর দিলে বদলানো যাবে না। একই TrxID দুইবার ব্যবহার করা যাবে না।',
  activate_note:
    '৳{fee} অ্যাক্টিভেশন ফি দিন। অ্যাক্টিভ হলে আপনি টাস্ক, প্ল্যান ও উইথড্র চালু করতে পারবেন এবং আপনার রেফারার বোনাস পাবেন।',
  activate_button: 'অ্যাক্টিভ করুন',
  support_note: 'আপনার তথ্য নিরাপদে সংরক্ষিত থাকবে।',
  referral_title: 'আপনার রেফারেল কোড ও লিংক',
  referral_empty: 'এখনো কোনো রেফারেল নেই।',
  network_empty: 'আপনার নেটওয়ার্কে এখনো কেউ যোগ দেয়নি।',
  withdraw_empty: 'এখনো কোনো উইথড্র রেকর্ড নেই।',
  payment_empty: 'এখনো কোনো পেমেন্ট জমা দেওয়া হয়নি।',
};

export async function initDb() {
  fs.mkdirSync(DATA_DIR, { recursive: true });
  pool = null;
  try {
    pool = await initPg();
  } catch (err) {
    pool = null;
    console.error('supabase connect failed:', err.message);
  }
  const SQL = await initSqlJs({ locateFile: (file) => require.resolve('sql.js/dist/' + file) });
  let existing = null;
  if (pool) existing = await loadSnapshot(pool);
  if (!existing && fs.existsSync(DB_FILE)) {
    try {
      existing = fs.readFileSync(DB_FILE);
    } catch {
      existing = null;
    }
  }
  db = existing ? new SQL.Database(existing) : new SQL.Database();
  db.run('PRAGMA foreign_keys = ON;');
  db.run(SCHEMA);
  migrate();
  seedDefaults();
  persist();
  return db;
}

function migrate() {
  const cols = all("PRAGMA table_info(users)").map((c) => c.name);
  const add = [
    ['suspended', 'INTEGER DEFAULT 0'],
    ['suspended_at', 'TEXT'],
    ['suspend_reason', 'TEXT'],
  ];
  for (const [name, type] of add) {
    if (!cols.includes(name)) db.run(`ALTER TABLE users ADD COLUMN ${name} ${type}`);
  }
}

function seedDefaults() {
  for (const [key, value] of Object.entries(SETTING_DEFAULTS)) {
    run('INSERT OR IGNORE INTO settings (key, value) VALUES (?, ?)', [key, String(value)]);
  }
  for (const [key, value] of Object.entries(TEXT_DEFAULTS)) {
    run('INSERT OR IGNORE INTO settings (key, value) VALUES (?, ?)', ['text.' + key, value]);
  }
  const taskCount = get('SELECT COUNT(*) AS c FROM tasks');
  if (!taskCount || Number(taskCount.c) === 0) {
    run("INSERT INTO tasks (title, description, reward, sort, active) VALUES (?, ?, ?, ?, 1)", [
      'ডেইলি টাস্ক ১',
      'টাস্ক শুরু করে ৫ সেকেন্ড দেখুন',
      10,
      1,
    ]);
    run("INSERT INTO tasks (title, description, reward, sort, active) VALUES (?, ?, ?, ?, 1)", [
      'ডেইলি টাস্ক ২',
      'টাস্ক সম্পন্ন করে রিওয়ার্ড নিন',
      15,
      2,
    ]);
    run("INSERT INTO tasks (title, description, reward, sort, active) VALUES (?, ?, ?, ?, 1)", [
      'ডেইলি টাস্ক ৩',
      'আজকের শেষ টাস্ক সম্পন্ন করুন',
      15,
      3,
    ]);
  }
  const planCount = get('SELECT COUNT(*) AS c FROM plans');
  if (!planCount || Number(planCount.c) === 0) {
    run(
      `INSERT INTO plans (code, name, badge, price, daily_income, duration_days, daily_tasks, total_return, stock, sold, sort, active)
       VALUES ('FAST', 'FAST TRADE', 'FAST RETURN', 500, 40, 15, 2, 600, 3000, 0, 1, 1)`
    );
    run(
      `INSERT INTO plans (code, name, badge, price, daily_income, duration_days, daily_tasks, total_return, stock, sold, sort, active)
       VALUES ('ELITE', 'ELITE TRADE', 'ELITE PLAN', 2000, 150, 30, 2, 4500, 8000, 0, 2, 1)`
    );
  }
}

export function persist() {
  if (!db) return;
  try {
    const data = Buffer.from(db.export());
    const tmp = DB_FILE + '.tmp';
    fs.writeFileSync(tmp, data);
    fs.renameSync(tmp, DB_FILE);
  } catch (err) {
    console.error('db persist failed', err.message);
  }
  schedulePush();
}

export function usingSupabase() {
  return !!pool;
}

export function all(sql, params = []) {
  const stmt = db.prepare(sql);
  try {
    if (params && params.length) stmt.bind(params);
    const rows = [];
    while (stmt.step()) rows.push(stmt.getAsObject());
    return rows;
  } finally {
    stmt.free();
  }
}

export function get(sql, params = []) {
  const rows = all(sql, params);
  return rows.length ? rows[0] : null;
}

export function run(sql, params = [], opts = {}) {
  db.run(sql, params);
  if (opts.persist !== false) persist();
}

export function lastInsertId() {
  const row = get('SELECT last_insert_rowid() AS id');
  return row ? Number(row.id) : null;
}

export function insert(sql, params = []) {
  db.run(sql, params);
  const id = lastInsertId();
  persist();
  return id;
}

/* ---------- settings helpers ---------- */

export function getSetting(key, fallback = '') {
  const row = get('SELECT value FROM settings WHERE key = ?', [key]);
  return row ? (row.value ?? '') : fallback;
}

export function getNumberSetting(key, fallback = 0) {
  const v = Number(getSetting(key, String(fallback)));
  return Number.isFinite(v) ? v : fallback;
}

export function setSetting(key, value) {
  run('INSERT INTO settings (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value', [
    key,
    value == null ? '' : String(value),
  ]);
}

export function getTexts() {
  const rows = all("SELECT key, value FROM settings WHERE key LIKE 'text.%'");
  const out = { ...TEXT_DEFAULTS };
  for (const r of rows) {
    const k = String(r.key).slice(5);
    out[k] = r.value ?? '';
  }
  return out;
}

export function getBanner() {
  return getSetting('banner_image', '') || defaultBanner();
}

export function defaultBanner() {
  return '/banner-default.svg';
}
