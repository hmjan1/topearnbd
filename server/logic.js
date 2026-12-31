import { all, get, run, insert, getNumberSetting, getSetting, persist } from './db.js';
import { dhakaDay, dayDiff, nowISO, r2, addDaysISO, fail } from './util.js';

export function addLedger(userId, kind, amount, title, day = dhakaDay()) {
  insert('INSERT INTO ledger (user_id, kind, amount, title, day, created_at) VALUES (?, ?, ?, ?, ?, ?)', [
    userId,
    kind,
    r2(amount),
    title || '',
    day,
    nowISO(),
  ]);
}

export function credit(userId, field, amount) {
  const allowed = ['bal_main', 'bal_fixed', 'bal_salary', 'bal_referral'];
  if (!allowed.includes(field)) throw new Error('bad balance field');
  run(`UPDATE users SET ${field} = ROUND(${field} + ?, 2) WHERE id = ?`, [r2(amount), userId]);
}

export function debit(userId, field, amount) {
  const allowed = ['bal_main', 'bal_fixed', 'bal_salary', 'bal_referral'];
  if (!allowed.includes(field)) throw new Error('bad balance field');
  run(`UPDATE users SET ${field} = ROUND(${field} - ?, 2) WHERE id = ?`, [r2(amount), userId]);
}

export function balancesOf(user) {
  const main = r2(user.bal_main);
  const fixed = r2(user.bal_fixed);
  const salary = r2(user.bal_salary);
  const referral = r2(user.bal_referral);
  return { main, fixed, salary, referral, total: r2(main + fixed + salary + referral) };
}

export function publicUser(user) {
  return {
    id: Number(user.id),
    uid: user.uid,
    username: user.username,
    mobile: user.mobile,
    is_active: Number(user.is_active) === 1,
    suspended: Number(user.suspended) === 1,
    suspended_at: user.suspended_at || null,
    suspend_reason: user.suspend_reason || null,
    activated_at: user.activated_at || null,
    pending_fixed_until: user.pending_fixed_until || null,
    created_at: user.created_at,
    ref_code: user.ref_code,
    balances: balancesOf(user),
  };
}

export function notifyUser(userId, title, body, image = null) {
  insert('INSERT INTO notifications (user_id, title, body, image, created_at) VALUES (?, ?, ?, ?, ?)', [
    userId,
    title,
    body,
    image || null,
    nowISO(),
  ]);
}

/* ---------------- tasks ---------------- */

export function activeTasks() {
  return all('SELECT id, title, description, reward, sort FROM tasks WHERE active = 1 ORDER BY sort ASC, id ASC').map(
    (t) => ({ ...t, id: Number(t.id), reward: r2(t.reward) })
  );
}

export function tasksToday(userId) {
  const day = dhakaDay();
  const tasks = activeTasks();
  const logs = all('SELECT task_id, reward FROM task_logs WHERE user_id = ? AND day = ?', [userId, day]);
  const doneIds = new Set(logs.map((l) => Number(l.task_id)));
  const earned = r2(logs.reduce((s, l) => s + Number(l.reward || 0), 0));
  const dailyTotal = r2(tasks.reduce((s, t) => s + Number(t.reward || 0), 0));
  return {
    day,
    tasks: tasks.map((t) => ({ ...t, done: doneIds.has(t.id) })),
    done_count: logs.length,
    total_count: tasks.length,
    earned_today: earned,
    daily_total: dailyTotal,
    all_done: tasks.length > 0 && logs.length >= tasks.length,
  };
}

export function completeTask(userId, taskId) {
  const day = dhakaDay();
  const task = get('SELECT * FROM tasks WHERE id = ? AND active = 1', [taskId]);
  if (!task) fail(404, 'টাস্ক পাওয়া যায়নি।');
  const already = get('SELECT id FROM task_logs WHERE user_id = ? AND task_id = ? AND day = ?', [userId, taskId, day]);
  if (already) fail(409, 'এই টাস্কটি আজ একবার সম্পন্ন করা হয়েছে। একই টাস্ক দিনে দুইবার করা যাবে না।');
  const reward = r2(task.reward);
  insert('INSERT INTO task_logs (user_id, task_id, day, reward, created_at) VALUES (?, ?, ?, ?, ?)', [
    userId,
    taskId,
    day,
    reward,
    nowISO(),
  ]);
  credit(userId, 'bal_main', reward);
  addLedger(userId, 'task', reward, task.title, day);
  notifyUser(userId, 'টাস্ক সম্পন্ন হয়েছে ✅', `"${task.title}" টাস্ক সম্পন্ন করে ৳${reward} আপনার মেইন ব্যালেন্সে যোগ হয়েছে।`);
  persist();
  return { reward, day };
}

/* ---------------- activation & referral ---------------- */

export function activationFee() {
  return getNumberSetting('activation_fee', 200);
}

export function activateUser(userId, source = 'payment') {
  const user = get('SELECT * FROM users WHERE id = ?', [userId]);
  if (!user) fail(404, 'ইউজার পাওয়া যায়নি।');
  if (Number(user.is_active) === 1) fail(409, 'এই অ্যাকাউন্ট ইতিমধ্যে অ্যাক্টিভ।');

  const fee = activationFee();
  const unlockDays = getNumberSetting('fixed_unlock_days', 30);
  const now = nowISO();
  const until = addDaysISO(now, unlockDays);

  run('UPDATE users SET is_active = 1, activated_at = ?, pending_fixed_until = ? WHERE id = ?', [now, until, userId]);
  credit(userId, 'bal_fixed', fee);
  addLedger(userId, 'activation', fee, `অ্যাক্টিভেশন ফি (${source === 'balance' ? 'ব্যালেন্স' : 'পেমেন্ট'})`);
  insert('INSERT INTO notifications (user_id, title, body, created_at) VALUES (?, ?, ?, ?)', [
    userId,
    'অ্যাকাউন্ট অ্যাক্টিভ হয়েছে 🎉',
    `৳${fee} ফিক্সড ডিপোজিটে যোগ হয়েছে এবং ${unlockDays} দিন পর মেইন ব্যালেন্সে যুক্ত হবে।`,
    now,
  ]);

  let referrerBonus = 0;
  if (user.referrer_id) {
    const ref = get('SELECT * FROM users WHERE id = ?', [user.referrer_id]);
    if (ref) {
      referrerBonus = getNumberSetting('referral_bonus', 50);
      if (referrerBonus > 0) {
        credit(ref.id, 'bal_referral', referrerBonus);
        addLedger(ref.id, 'referral', referrerBonus, `রেফারেল বোনাস — ${user.username}`);
        insert('INSERT INTO notifications (user_id, title, body, created_at) VALUES (?, ?, ?, ?)', [
          ref.id,
          'রেফারেল বোনাস পেয়েছেন 🎁',
          `${user.username} অ্যাক্টিভ হয়েছে, আপনার ব্যালেন্সে ৳${referrerBonus} যোগ হয়েছে।`,
          now,
        ]);
      }
    }
  }
  persist();
  return { fee, referrerBonus };
}

/* ---------------- plan income accrual & fixed maturity ---------------- */

export function accruePlans() {
  if (getSetting('auto_plan_income', '1') !== '1') return 0;
  const today = dhakaDay();
  const orders = all("SELECT * FROM plan_orders WHERE status = 'active'");
  let credited = 0;
  for (const o of orders) {
    const lastDay = dhakaDay(o.last_accrual || o.started_at || nowISO());
    const startDay = dhakaDay(o.started_at || nowISO());
    let due = dayDiff(lastDay, today);
    if (due <= 0) continue;
    const alreadyDays = Math.max(0, dayDiff(startDay, lastDay));
    const totalDays = Number(o.duration_days) || 0;
    const remaining = Math.max(0, totalDays - alreadyDays);
    if (remaining === 0) {
      run("UPDATE plan_orders SET status = 'completed' WHERE id = ?", [o.id]);
      continue;
    }
    const days = Math.min(due, remaining);
    if (days <= 0) continue;
    const amount = r2(days * Number(o.daily_income || 0));
    if (amount > 0) {
      credit(o.user_id, 'bal_main', amount);
      addLedger(o.user_id, 'plan', amount, `${o.name} — ${days} দিনের আয়`, today);
      notifyUser(o.user_id, 'প্ল্যান আয় যোগ হয়েছে 💰', `${o.name} থেকে ৳${amount} দৈনিক আয় আপনার মেইন ব্যালেন্সে যোগ হয়েছে।`);
      credited += amount;
    }
    const doneDays = alreadyDays + days;
    if (doneDays >= totalDays) {
      run("UPDATE plan_orders SET last_accrual = ?, status = 'completed' WHERE id = ?", [nowISO(), o.id]);
    } else {
      run('UPDATE plan_orders SET last_accrual = ? WHERE id = ?', [nowISO(), o.id]);
    }
  }
  if (credited > 0) persist();
  return credited;
}

export function matureFixed() {
  const now = nowISO();
  const users = all(
    'SELECT id, bal_fixed FROM users WHERE is_active = 1 AND bal_fixed > 0 AND pending_fixed_until IS NOT NULL AND pending_fixed_until <= ?',
    [now]
  );
  for (const u of users) {
    const amount = r2(u.bal_fixed);
    run('UPDATE users SET bal_fixed = 0, bal_main = ROUND(bal_main + ?, 2), pending_fixed_until = NULL WHERE id = ?', [
      amount,
      u.id,
    ]);
    addLedger(u.id, 'fixed', amount, 'ফিক্সড ডিপোজিট মেয়াদোত্তীর্ণ হয়ে মেইন ব্যালেন্সে যোগ হয়েছে');
    insert('INSERT INTO notifications (user_id, title, body, created_at) VALUES (?, ?, ?, ?)', [
      u.id,
      'ফিক্সড ডিপোজিট মুক্ত হয়েছে',
      `৳${amount} আপনার মেইন ব্যালেন্সে যোগ হয়েছে, এখন উইথড্র করতে পারবেন।`,
      now,
    ]);
  }
  if (users.length) persist();
  return users.length;
}

export function runMaintenance() {
  try {
    accruePlans();
    matureFixed();
  } catch (err) {
    console.error('maintenance error', err.message);
  }
}

/* ---------------- plans & orders ---------------- */

export function listPlans() {
  return all('SELECT * FROM plans ORDER BY sort ASC, id ASC').map((p) => ({
    id: Number(p.id),
    code: p.code,
    name: p.name,
    badge: p.badge,
    price: r2(p.price),
    daily_income: r2(p.daily_income),
    duration_days: Number(p.duration_days),
    daily_tasks: Number(p.daily_tasks),
    total_return: r2(p.total_return),
    stock: Number(p.stock),
    sold: Number(p.sold),
    remaining: Math.max(0, Number(p.stock) - Number(p.sold)),
    active: Number(p.active) === 1,
  }));
}

export function createPlanOrder(userId, planId) {
  const plan = get('SELECT * FROM plans WHERE id = ?', [planId]);
  if (!plan) fail(404, 'প্ল্যান পাওয়া যায়নি।');
  const now = nowISO();
  const days = Number(plan.duration_days) || 1;
  const id = insert(
    `INSERT INTO plan_orders (user_id, plan_id, name, price, daily_income, duration_days, started_at, last_accrual, expires_at, status, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 'active', ?)`,
    [userId, plan.id, plan.name, r2(plan.price), r2(plan.daily_income), days, now, now, addDaysISO(now, days), now]
  );
  run('UPDATE plans SET sold = sold + 1 WHERE id = ?', [plan.id]);
  const price = r2(plan.price);
  credit(userId, 'bal_fixed', price);
  const unlockDays = getNumberSetting('fixed_unlock_days', 30);
  run('UPDATE users SET pending_fixed_until = ? WHERE id = ? AND pending_fixed_until IS NULL', [
    addDaysISO(now, unlockDays),
    userId,
  ]);
  addLedger(userId, 'order', price, `${plan.name} অর্ডার`);
  insert('INSERT INTO notifications (user_id, title, body, created_at) VALUES (?, ?, ?, ?)', [
    userId,
    `${plan.name} চালু হয়েছে 🚀`,
    `দৈনিক ৳${r2(plan.daily_income)} করে ${days} দিন আয় হবে। ৳${price} ফিক্সড ডিপোজিটে যোগ হয়েছে।`,
    now,
  ]);
  persist();
  return id;
}

export function myOrders(userId) {
  return all('SELECT * FROM plan_orders WHERE user_id = ? ORDER BY id DESC', [userId]).map((o) => ({
    id: Number(o.id),
    name: o.name,
    price: r2(o.price),
    daily_income: r2(o.daily_income),
    duration_days: Number(o.duration_days),
    started_at: o.started_at,
    expires_at: o.expires_at,
    status: o.status,
  }));
}

/* ---------------- earnings & leaderboard ---------------- */

export function earningHistory(userId, limit = 30) {
  return all(
    `SELECT day, ROUND(SUM(amount), 2) AS amount FROM ledger
     WHERE user_id = ? AND kind IN ('task', 'plan', 'referral')
     GROUP BY day ORDER BY day DESC LIMIT ?`,
    [userId, limit]
  ).map((r) => ({ day: r.day, amount: r2(r.amount) }));
}

export function todayEarning(userId) {
  const row = get(
    "SELECT ROUND(COALESCE(SUM(amount), 0), 2) AS amount FROM ledger WHERE user_id = ? AND day = ? AND kind IN ('task', 'plan')",
    [userId, dhakaDay()]
  );
  return r2(row ? row.amount : 0);
}

export function leaderboard(limit = 10) {
  return all(
    `SELECT username, ROUND(bal_main + bal_fixed + bal_salary + bal_referral, 2) AS total, is_active
     FROM users
     WHERE (bal_main + bal_fixed + bal_salary + bal_referral) > 0
     ORDER BY total DESC LIMIT ?`,
    [limit]
  ).map((r, i) => ({ rank: i + 1, username: r.username, total: r2(r.total), is_active: Number(r.is_active) === 1 }));
}

export function networkOf(userId) {
  const rows = all(
    `SELECT id, username, mobile, is_active, created_at, activated_at FROM users
     WHERE referrer_id = ? ORDER BY id DESC`,
    [userId]
  );
  const list = rows.map((r) => ({
    id: Number(r.id),
    username: r.username,
    mobile: r.mobile,
    is_active: Number(r.is_active) === 1,
    created_at: r.created_at,
    activated_at: r.activated_at,
  }));
  return {
    list,
    total: list.length,
    active: list.filter((r) => r.is_active).length,
    inactive: list.filter((r) => !r.is_active).length,
  };
}
