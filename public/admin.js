/* TOP EARN BD 2.0 — Admin Panel */
(() => {
  const $ = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));
  const app = $('#admApp');
  const modalWrap = $('#admModal');
  const toastEl = $('#admToast');
  const S = { tab: 'overview', badges: {}, search: '', payFilter: '', wdFilter: '', planDraft: null, taskDraft: null };

  const esc = (v) =>
    String(v == null ? '' : v)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');

  const num = (n) => {
    const v = Number(n || 0);
    return Number.isInteger(v) ? String(v) : v.toFixed(2);
  };
  const bdt = (n) => '৳' + num(n);
  const fmtDate = (iso) => {
    if (!iso) return '—';
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return String(iso);
    return d.toLocaleString('en-GB', { timeZone: 'Asia/Dhaka', day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' });
  };

  let toastTimer = null;
  function toast(msg, isErr) {
    toastEl.textContent = msg;
    toastEl.className = 'toast' + (isErr ? ' err' : '');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toastEl.classList.add('hidden'), 2800);
  }

  async function api(path, opts = {}) {
    const init = { method: opts.method || 'GET', credentials: 'same-origin', headers: {} };
    if (opts.body !== undefined) {
      init.headers['Content-Type'] = 'application/json';
      init.body = JSON.stringify(opts.body);
    }
    const res = await fetch('/api/admin' + path, init);
    let data = {};
    try {
      data = await res.json();
    } catch {
      data = {};
    }
    if (res.status === 401 && path !== '/session' && path !== '/login') {
      renderLogin();
      throw Object.assign(new Error(data.error || 'লগইন প্রয়োজন'), { handled: true });
    }
    if (!res.ok) throw new Error(data.error || 'কিছু একটা ভুল হয়েছে (' + res.status + ')');
    return data;
  }

  function closeModal() {
    modalWrap.classList.add('hidden');
    modalWrap.innerHTML = '';
  }

  function openModal(title, bodyHTML, mount) {
    modalWrap.innerHTML =
      '<div class="modal" role="dialog" aria-modal="true"><h2>' + esc(title) + '</h2><div class="modal-body">' + bodyHTML + '</div></div>';
    modalWrap.classList.remove('hidden');
    modalWrap.onclick = (e) => {
      if (e.target === modalWrap) closeModal();
    };
    if (mount) mount(modalWrap);
  }

  function modalActions(okLabel, okClass) {
    return (
      '<div class="modal-actions"><button type="button" class="btn" data-mclose>বাতিল</button>' +
      '<button type="button" class="btn ' + (okClass || 'primary') + '" data-mok>' + esc(okLabel) + '</button></div>'
    );
  }

  function pill(status) {
    const map = {
      pending: ['amber', 'অপেক্ষমাণ'],
      approved: ['green', 'অনুমোদিত'],
      rejected: ['red', 'বাতিল'],
      paid: ['green', 'পরিশোধিত'],
      active: ['green', 'সক্রিয়'],
      completed: ['gray', 'সম্পন্ন'],
    };
    const [c, l] = map[status] || ['gray', status || '—'];
    return '<span class="pill ' + c + '">' + esc(l) + '</span>';
  }

  const LOGO = '<img src="/favicon.svg" alt="logo" />';

  /* ---------------- login ---------------- */

  function renderLogin(msg) {
    app.innerHTML =
      '<div class="adm-login"><div class="adm-login-card">' +
      '<div class="adm-brand">' + LOGO + '<div><div style="font-family:Poppins,sans-serif;font-weight:700;color:#073b32">TOP EARN BD</div>' +
      '<div style="font-size:11.5px;color:#5f716c;letter-spacing:.4px">ADMIN CONTROL PANEL</div></div></div>' +
      '<h1>অ্যাডমিন লগইন</h1><p>অ্যাডমিন কী দিয়ে ঢুকুন। কী পরিবর্তন করতে পারবেন Settings → Admin Key থেকে।</p>' +
      (msg ? '<div class="pill red" style="display:block;padding:8px 10px;margin-bottom:10px">' + esc(msg) + '</div>' : '') +
      '<div class="field"><label>Admin Key</label><input class="input" id="admKey" type="password" placeholder="আপনার অ্যাডমিন কী" autocomplete="current-password" /></div>' +
      '<button class="btn primary block" id="admLoginBtn" style="margin-top:12px">লগইন করুন</button>' +
      '<div class="helper" style="margin-top:12px;text-align:center">ইউজার অ্যাপ: <a href="/" style="color:#0d4d41;font-weight:700">TOP EARN BD</a></div>' +
      '</div></div>';
    const input = $('#admKey');
    const btn = $('#admLoginBtn');
    const submit = async () => {
      const key = input.value.trim();
      if (!key) {
        toast('অ্যাডমিন কী লিখুন।', true);
        return;
      }
      btn.disabled = true;
      try {
        await api('/login', { method: 'POST', body: { key } });
        await renderShell();
      } catch (e) {
        if (!e.handled) toast(e.message, true);
      } finally {
        btn.disabled = false;
      }
    };
    btn.onclick = submit;
    input.onkeydown = (e) => {
      if (e.key === 'Enter') submit();
    };
  }

  /* ---------------- shell ---------------- */

  const TABS = [
    ['overview', 'Overview'],
    ['users', 'Users'],
    ['payments', 'Payments'],
    ['withdrawals', 'Withdrawals'],
    ['plans', 'Products'],
    ['tasks', 'Tasks'],
    ['notices', 'Notices & Notify'],
    ['settings', 'Settings'],
  ];

  async function renderShell() {
    let cfg = { site_name: 'TOP EARN BD', site_version: '2.0' };
    try {
      const c = await fetch('/api/config', { credentials: 'same-origin' }).then((r) => r.json());
      cfg = { ...cfg, ...(c || {}) };
    } catch {
      /* optional */
    }
    app.innerHTML =
      '<div class="adm-shell">' +
      '<div class="adm-top">' + LOGO + '<div><div class="t">' + esc(cfg.site_name || 'TOP EARN BD') + '</div>' +
      '<div class="s">ADMIN PANEL · VERSION ' + esc(cfg.site_version || '2.0') + '</div></div><div class="spacer"></div>' +
      '<a class="btn small" href="/" target="_blank" rel="noopener" style="background:rgba(255,255,255,.14);color:#eafbf5">App দেখুন</a>' +
      '<button class="btn small" id="admLogout" style="background:rgba(255,255,255,.14);color:#eafbf5">লগআউট</button></div>' +
      '<div class="adm-tabs" id="admTabs">' +
      TABS.map(
        ([id, label]) => '<button class="adm-tab" data-tab="' + id + '">' + esc(label) + '<span class="badge hidden" data-badge="' + id + '"></span></button>'
      ).join('') +
      '</div><div class="adm-body" id="admBody"></div></div>';
    $('#admLogout').onclick = async () => {
      try {
        await api('/logout', { method: 'POST' });
      } catch {
        /* ignore */
      }
      renderLogin();
    };
    $('#admTabs').onclick = (e) => {
      const b = e.target.closest('[data-tab]');
      if (!b) return;
      S.tab = b.dataset.tab;
      paintTabs();
      renderTab();
    };
    paintTabs();
    refreshBadges();
    renderTab();
  }

  function paintTabs() {
    $$('#admTabs .adm-tab').forEach((b) => b.classList.toggle('on', b.dataset.tab === S.tab));
  }

  function setBadge(id, n) {
    S.badges[id] = n;
    const el = document.querySelector('[data-badge="' + id + '"]');
    if (!el) return;
    if (n > 0) {
      el.textContent = String(n);
      el.classList.remove('hidden');
    } else {
      el.classList.add('hidden');
    }
  }

  async function refreshBadges() {
    try {
      const o = await api('/overview');
      setBadge('payments', Number(o.payments.pending || 0));
      setBadge('withdrawals', Number(o.withdrawals.pending || 0));
      if (S.tab === 'overview') renderOverview(o);
    } catch {
      /* ignore */
    }
  }

  function renderTab() {
    const body = $('#admBody');
    if (!body) return;
    body.innerHTML = '<div class="empty">লোড হচ্ছে…</div>';
    const fn = {
      overview: loadOverview,
      users: loadUsers,
      payments: loadPayments,
      withdrawals: loadWithdrawals,
      plans: loadPlans,
      tasks: loadTasks,
      notices: loadNotices,
      settings: loadSettings,
    }[S.tab];
    if (fn) fn().catch((e) => {
      if (!e.handled) body.innerHTML = '<div class="card"><div class="empty">' + esc(e.message) + '</div></div>';
    });
  }

  /* ---------------- overview ---------------- */

  async function loadOverview(preloaded) {
    const o = preloaded || (await api('/overview'));
    setBadge('payments', Number(o.payments.pending || 0));
    setBadge('withdrawals', Number(o.withdrawals.pending || 0));
    renderOverview(o);
  }

  function renderOverview(o) {
    const body = $('#admBody');
    if (!body || S.tab !== 'overview') return;
    const stat = (lbl, val, cls) => '<div class="stat"><div class="lbl">' + esc(lbl) + '</div><div class="val ' + (cls || '') + '">' + val + '</div></div>';
    body.innerHTML =
      '<div class="card"><h3>Overview</h3><div class="grid">' +
      stat('মোট ইউজার', num(o.users.total)) +
      stat('অ্যাক্টিভ', num(o.users.active), 'green') +
      stat('সাসপেন্ডেড', num(o.users.suspended || 0), 'red') +
      stat('মোট ব্যালেন্স', bdt(o.balances.total)) +
      stat('মেইন ব্যালেন্স', bdt(o.balances.main)) +
      stat('ফিক্সড ডিপোজিট', bdt(o.balances.fixed)) +
      stat('স্যালারি', bdt(o.balances.salary)) +
      stat('রেফারেল', bdt(o.balances.referral)) +
      stat('পেন্ডিং পেমেন্ট', num(o.payments.pending), o.payments.pending ? 'red' : '') +
      stat('অনুমোদিত পেমেন্ট', bdt(o.payments.approved_amount), 'green') +
      stat('পেন্ডিং উইথড্র', num(o.withdrawals.pending), o.withdrawals.pending ? 'red' : '') +
      stat('মোট পরিশোধিত উইথড্র', bdt(o.withdrawals.paid_amount), 'green') +
      stat('আজকের আয় (ইউজার)', bdt(o.today_paid_out)) +
      '</div></div>' +
      '<div class="card"><h3>নতুন ইউজার</h3>' +
      ((o.recent_users || []).length
        ? o.recent_users
            .map(
              (u) =>
                '<div class="item"><div class="head"><span class="name">' + esc(u.username) + '</span>' +
                '<span class="pill gray">' + esc(u.uid) + '</span>' +
                '<span class="pill ' + (Number(u.is_active) ? 'green' : 'amber') + '">' + (Number(u.is_active) ? 'ACTIVE' : 'NOT ACTIVE') + '</span>' +
                '<span class="helper" style="margin-left:auto">' + esc(fmtDate(u.created_at)) + '</span></div>' +
                '<div class="meta">মোবাইল: <b>' + esc(u.mobile) + '</b></div></div>'
            )
            .join('')
        : '<div class="empty">এখনো কোনো ইউজার নেই।</div>') +
      '</div>' +
      '<div class="card"><h3>সর্বশেষ পেমেন্ট</h3>' +
      ((o.recent_payments || []).length
        ? o.recent_payments
            .map(
              (p) =>
                '<div class="item"><div class="head"><span class="name">' + bdt(p.amount) + ' · ' + esc(String(p.purpose || '')) + '</span>' +
                pill(p.status) + '<span class="helper" style="margin-left:auto">' + esc(fmtDate(p.created_at)) + '</span></div>' +
                '<div class="meta">TrxID: <b>' + esc(p.trx_id) + '</b> · ' + esc(String(p.method || '').toUpperCase()) + '</div></div>'
            )
            .join('')
        : '<div class="empty">এখনো কোনো পেমেন্ট নেই।</div>') +
      '</div>';
  }

  /* ---------------- users ---------------- */

  async function loadUsers() {
    const res = await api('/users' + (S.search ? '?q=' + encodeURIComponent(S.search) : ''));
    const list = res.users || [];
    const body = $('#admBody');
    body.innerHTML =
      '<div class="card"><h3>ইউজার ম্যানেজমেন্ট</h3>' +
      '<div class="searchbar"><input class="input" id="usrSearch" placeholder="নাম / মোবাইল / UID / রেফারেল কোড দিয়ে সার্চ" value="' + esc(S.search) + '" />' +
      '<button class="btn primary" id="usrSearchBtn">সার্চ</button></div>' +
      '<div class="helper">মোট ' + list.length + ' জন দেখানো হচ্ছে (সর্বশেষ ১০০)।</div></div>' +
      (list.length
        ? list.map(userCard).join('')
        : '<div class="card"><div class="empty">কোনো ইউজার পাওয়া যায়নি।</div></div>');

    $('#usrSearchBtn').onclick = () => {
      S.search = $('#usrSearch').value.trim();
      loadUsers();
    };
    $('#usrSearch').onkeydown = (e) => {
      if (e.key === 'Enter') {
        S.search = $('#usrSearch').value.trim();
        loadUsers();
      }
    };

    const wrap = $('#admBody');
    wrap.onclick = (e) => {
      const b = e.target.closest('[data-uact]');
      if (!b) return;
      const id = Number(b.dataset.uid);
      const user = list.find((u) => u.id === id);
      if (!user) return;
      const act = b.dataset.uact;
      if (act === 'activate') userAction(id, '/users/' + id + '/activate', {}, 'ইউজার অ্যাক্টিভ করা হয়েছে');
      else if (act === 'deactivate') confirmModal('অ্যাক্টিভেশন বাতিল', 'এই ইউজারকে NOT ACTIVE করা হবে?', () => userAction(id, '/users/' + id + '/deactivate', {}, 'ইউজার নিষ্ক্রিয় করা হয়েছে'));
      else if (act === 'suspend') suspendModal(user);
      else if (act === 'unsuspend') userAction(id, '/users/' + id + '/unsuspend', {}, 'সাসপেনশন তুলে নেওয়া হয়েছে');
      else if (act === 'balance') balanceModal(user);
      else if (act === 'password') passwordModal(user);
      else if (act === 'notify') notifyOneModal(user);
      else if (act === 'delete') confirmModal('ইউজার মুছে ফেলা', 'এই ইউজারের সব ডেটা (পেমেন্ট, উইথড্র, লেনদেন) স্থায়ীভাবে মুছে যাবে। নিশ্চিত?', () => userAction(id, '/users/' + id, null, 'ইউজার মুছে ফেলা হয়েছে'), 'red');
    };
  }

  async function userAction(id, path, body, okMsg) {
    try {
      await api(path, body === null ? { method: 'DELETE' } : { method: 'POST', body: body || {} });
      toast(okMsg);
      loadUsers();
      refreshBadges();
    } catch (e) {
      if (!e.handled) toast(e.message, true);
    }
  }

  function userCard(u) {
    const b = u.balances || {};
    const statuses =
      (u.is_active ? '<span class="pill green">ACTIVE</span>' : '<span class="pill amber">NOT ACTIVE</span>') +
      (u.suspended ? ' <span class="pill red">SUSPENDED</span>' : '');
    return (
      '<div class="item">' +
      '<div class="head"><span class="name">' + esc(u.username) + '</span>' +
      '<span class="pill gray">' + esc(u.uid) + '</span>' + statuses +
      '<span class="helper" style="margin-left:auto">' + esc(fmtDate(u.created_at)) + '</span></div>' +
      '<div class="meta">মোবাইল: <b>' + esc(u.mobile) + '</b> · রেফারেল কোড: <b>' + esc(u.ref_code) + '</b>' +
      (u.referrer ? ' · রেফারার: <b>' + esc(u.referrer) + '</b>' : '') +
      ' · নেটওয়ার্ক: <b>' + num(u.network_count) + '</b>' +
      (u.suspend_reason ? '<br>সাসপেন্ড কারণ: <b>' + esc(u.suspend_reason) + '</b>' : '') +
      '</div>' +
      '<div class="meta">ব্যালেন্স → মেইন: <b>' + bdt(b.main) + '</b> · ফিক্সড: <b>' + bdt(b.fixed) + '</b> · স্যালারি: <b>' + bdt(b.salary || 0) + '</b> · রেফারেল: <b>' + bdt(b.referral || 0) + '</b></div>' +
      '<div class="row tight" style="margin-top:8px">' +
      (!u.is_active ? '<button class="btn small green" data-uact="activate" data-uid="' + u.id + '">অ্যাক্টিভ করুন</button>' : '<button class="btn small" data-uact="deactivate" data-uid="' + u.id + '">নিষ্ক্রিয় করুন</button>') +
      '<button class="btn small" data-uact="balance" data-uid="' + u.id + '">ব্যালেন্স অ্যাডজাস্ট</button>' +
      '<button class="btn small" data-uact="password" data-uid="' + u.id + '">পাসওয়ার্ড সেট</button>' +
      '<button class="btn small" data-uact="notify" data-uid="' + u.id + '">নোটিফিকেশন</button>' +
      (u.suspended
        ? '<button class="btn small green" data-uact="unsuspend" data-uid="' + u.id + '">সাসপেনশন তুলুন</button>'
        : '<button class="btn small amber" data-uact="suspend" data-uid="' + u.id + '">সাসপেন্ড করুন</button>') +
      '<button class="btn small red" data-uact="delete" data-uid="' + u.id + '">ডিলিট</button>' +
      '</div></div>'
    );
  }

  function confirmModal(title, text, onOk, cls) {
    openModal(title, '<div class="helper" style="font-size:14px;color:#16241f">' + esc(text) + '</div>' + modalActions('নিশ্চিত', cls || 'primary'), (root) => {
      $('[data-mclose]', root).onclick = closeModal;
      $('[data-mok]', root).onclick = () => {
        closeModal();
        onOk();
      };
    });
  }

  function suspendModal(u) {
    openModal(
      'সাসপেন্ড করুন — ' + u.username,
      '<div class="field"><label>সাসপেন্ডের কারণ (ঐচ্ছিক)</label><input class="input" id="mReason" placeholder="যেমন: নিয়ম ভঙ্গ / একাধিক অ্যাকাউন্ট" /></div>' +
        '<div class="helper">সাসপেন্ড হলে ইউজারের সব সেশন বাতিল হবে, লগইন ও অ্যাপ ব্যবহার বন্ধ থাকবে।</div>' +
        modalActions('সাসপেন্ড করুন', 'red'),
      (root) => {
        $('[data-mclose]', root).onclick = closeModal;
        $('[data-mok]', root).onclick = async () => {
          const reason = $('#mReason', root).value.trim();
          closeModal();
          try {
            await api('/users/' + u.id + '/suspend', { method: 'POST', body: { reason } });
            toast('ইউজার সাসপেন্ড করা হয়েছে');
            loadUsers();
            refreshBadges();
          } catch (e) {
            if (!e.handled) toast(e.message, true);
          }
        };
      }
    );
  }

  function balanceModal(u) {
    const b = u.balances || {};
    openModal(
      'ব্যালেন্স অ্যাডজাস্ট — ' + u.username,
      '<div class="field"><label>ব্যালেন্স ফিল্ড</label><select class="input" id="mField">' +
        '<option value="bal_main">মেইন ব্যালেন্স (' + bdt(b.main) + ')</option>' +
        '<option value="bal_fixed">ফিক্সড ডিপোজিট (' + bdt(b.fixed) + ')</option>' +
        '<option value="bal_salary">স্যালারি (' + bdt(b.salary || 0) + ')</option>' +
        '<option value="bal_referral">রেফারেল (' + bdt(b.referral || 0) + ')</option></select></div>' +
        '<div class="field"><label>মোড</label><select class="input" id="mMode">' +
        '<option value="add">যোগ করুন (+)</option><option value="sub">কাটুন (−)</option><option value="set">নির্দিষ্ট মান সেট করুন</option></select></div>' +
        '<div class="field"><label>পরিমাণ (৳)</label><input class="input" id="mAmount" type="number" min="0" step="0.01" placeholder="0" /></div>' +
        modalActions('আপডেট করুন'),
      (root) => {
        $('[data-mclose]', root).onclick = closeModal;
        $('[data-mok]', root).onclick = async () => {
          const field = $('#mField', root).value;
          const mode = $('#mMode', root).value;
          const amount = Number($('#mAmount', root).value);
          if (!Number.isFinite(amount) || amount < 0) return toast('সঠিক পরিমাণ লিখুন', true);
          closeModal();
          try {
            await api('/users/' + u.id + '/balance', { method: 'POST', body: { field, mode, amount } });
            toast('ব্যালেন্স আপডেট হয়েছে ও ইউজার নোটিফিকেশন পেয়েছে');
            loadUsers();
          } catch (e) {
            if (!e.handled) toast(e.message, true);
          }
        };
      }
    );
  }

  function passwordModal(u) {
    openModal(
      'পাসওয়ার্ড সেট — ' + u.username,
      '<div class="field"><label>নতুন পাসওয়ার্ড (কমপক্ষে ৬ অক্ষর)</label><input class="input" id="mPass" type="text" autocomplete="off" /></div>' +
        '<div class="helper">সেট করলে ইউজারের চলমান সব সেশন বাতিল হবে; নতুন পাসওয়ার্ড দিয়ে লগইন করতে হবে।</div>' +
        modalActions('সেট করুন'),
      (root) => {
        $('[data-mclose]', root).onclick = closeModal;
        $('[data-mok]', root).onclick = async () => {
          const password = $('#mPass', root).value;
          if (password.length < 6) return toast('পাসওয়ার্ড কমপক্ষে ৬ অক্ষরের হতে হবে', true);
          closeModal();
          try {
            await api('/users/' + u.id + '/password', { method: 'POST', body: { password } });
            toast('পাসওয়ার্ড সেট হয়েছে');
          } catch (e) {
            if (!e.handled) toast(e.message, true);
          }
        };
      }
    );
  }

  function notifyOneModal(u) {
    openModal(
      'নোটিফিকেশন পাঠান — ' + u.username,
      '<div class="field"><label>শিরোনাম</label><input class="input" id="nTitle" placeholder="যেমন: বিশেষ ঘোষণা" /></div>' +
        '<div class="field"><label>বার্তা</label><textarea class="input" id="nBody" placeholder="বিস্তারিত লিখুন…"></textarea></div>' +
        modalActions('পাঠান'),
      (root) => {
        $('[data-mclose]', root).onclick = closeModal;
        $('[data-mok]', root).onclick = async () => {
          const title = $('#nTitle', root).value.trim();
          const body = $('#nBody', root).value.trim();
          if (!title) return toast('শিরোনাম লিখুন', true);
          closeModal();
          try {
            await api('/notify', { method: 'POST', body: { title, body, all_users: false, user_id: u.id } });
            toast('নোটিফিকেশন পাঠানো হয়েছে');
          } catch (e) {
            if (!e.handled) toast(e.message, true);
          }
        };
      }
    );
  }

  /* ---------------- payments ---------------- */

  const FILTERS = [
    ['', 'সব'],
    ['pending', 'অপেক্ষমাণ'],
    ['approved', 'অনুমোদিত'],
    ['rejected', 'বাতিল'],
  ];

  async function loadPayments() {
    const res = await api('/payments' + (S.payFilter ? '?status=' + encodeURIComponent(S.payFilter) : ''));
    const list = res.payments || [];
    const body = $('#admBody');
    body.innerHTML =
      '<div class="card"><h3>পেমেন্ট রিকোয়েস্ট</h3><div class="row">' +
      FILTERS.map(
        ([v, l]) =>
          '<button class="btn small ' + (S.payFilter === v ? 'primary' : '') + '" data-pfilter="' + v + '">' + esc(l) + '</button>'
      ).join('') +
      '</div></div>' +
      (list.length
        ? list
            .map((p) => {
              const who = p.user ? esc(p.user.username) + ' · ' + esc(p.user.mobile) + ' · ' + esc(p.user.uid) : 'ইউজার #' + p.user_id;
              const purpose = p.purpose === 'activation' ? 'অ্যাক্টিভেশন' : 'প্ল্যান: ' + (p.plan ? esc(p.plan.name) : '#' + p.plan_id);
              return (
                '<div class="item"><div class="head"><span class="name">' + bdt(p.amount) + ' · ' + purpose + '</span>' + pill(p.status) +
                '<span class="helper" style="margin-left:auto">' + esc(fmtDate(p.created_at)) + '</span></div>' +
                '<div class="meta">ইউজার: <b>' + who + '</b><br>মাধ্যম: <b>' + esc(String(p.method || '').toUpperCase()) + '</b> · TrxID: <b>' + esc(p.trx_id) + '</b> · প্রেরকের নম্বর: <b>' + esc(p.sender_number || '—') + '</b>' +
                (p.note ? '<br>নোট: <b>' + esc(p.note) + '</b>' : '') +
                (p.reviewed_at ? '<br>প্রসেসের সময়: ' + esc(fmtDate(p.reviewed_at)) : '') +
                '</div>' +
                (p.status === 'pending'
                  ? '<div class="row" style="margin-top:8px"><button class="btn small green" data-pact="approve" data-pid="' + p.id + '">Approve</button>' +
                    '<button class="btn small red" data-pact="reject" data-pid="' + p.id + '">Reject</button></div>'
                  : '') +
                '</div>'
              );
            })
            .join('')
        : '<div class="card"><div class="empty">কোনো পেমেন্ট নেই।</div></div>');

    body.querySelectorAll('[data-pfilter]').forEach((btn) => {
      btn.onclick = () => {
        S.payFilter = btn.dataset.pfilter;
        loadPayments().catch((e) => toast(e.message, true));
      };
    });
    body.onclick = (e) => {
      const b = e.target.closest('[data-pact]');
      if (!b) return;
      const id = Number(b.dataset.pid);
      const act = b.dataset.pact;
      const text =
        act === 'approve'
          ? 'Approve করলে ইউজারের অ্যাক্টিভেশন/প্ল্যান চালু হবে এবং ৳ বিলে যোগ হবে। নিশ্চিত?'
          : 'Reject করলে পেমেন্ট বাতিল হবে এবং ইউজার নোটিফিকেশন পাবে। নিশ্চিত?';
      openModal(
        (act === 'approve' ? 'Approve' : 'Reject') + ' — পেমেন্ট #' + id,
        '<div class="field"><label>নোট (ঐচ্ছিক)</label><input class="input" id="mNote" placeholder="' + (act === 'approve' ? 'যেমন: যাচাই করা হয়েছে' : 'বাতিলের কারণ') + '" /></div>' +
          '<div class="helper">' + esc(text) + '</div>' + modalActions(act === 'approve' ? 'Approve করুন' : 'Reject করুন', act === 'approve' ? 'green' : 'red'),
        (root) => {
          $('[data-mclose]', root).onclick = closeModal;
          $('[data-mok]', root).onclick = async () => {
            const note = $('#mNote', root).value.trim();
            closeModal();
            try {
              await api('/payments/' + id + '/' + act, { method: 'POST', body: { note } });
              toast(act === 'approve' ? 'পেমেন্ট অনুমোদিত হয়েছে' : 'পেমেন্ট বাতিল করা হয়েছে');
              loadPayments();
              refreshBadges();
            } catch (e2) {
              if (!e2.handled) toast(e2.message, true);
            }
          };
        }
      );
    };
  }

  /* ---------------- withdrawals ---------------- */

  async function loadWithdrawals() {
    const res = await api('/withdrawals' + (S.wdFilter ? '?status=' + encodeURIComponent(S.wdFilter) : ''));
    const list = res.withdrawals || [];
    const filters = [
      ['', 'সব'],
      ['pending', 'অপেক্ষমাণ'],
      ['paid', 'পরিশোধিত'],
      ['rejected', 'বাতিল'],
    ];
    const body = $('#admBody');
    body.innerHTML =
      '<div class="card"><h3>উইথড্র রিকোয়েস্ট</h3><div class="row">' +
      filters.map(([v, l]) => '<button class="btn small ' + (S.wdFilter === v ? 'primary' : '') + '" data-wfilter="' + v + '">' + esc(l) + '</button>').join('') +
      '</div></div>' +
      (list.length
        ? list
            .map((w) => {
              const who = w.user ? esc(w.user.username) + ' · ' + esc(w.user.mobile) + ' · ' + esc(w.user.uid) : 'ইউজার #' + w.user_id;
              return (
                '<div class="item"><div class="head"><span class="name">' + bdt(w.amount) + ' · ' + esc(String(w.method || '').toUpperCase()) + '</span>' + pill(w.status) +
                '<span class="helper" style="margin-left:auto">' + esc(fmtDate(w.created_at)) + '</span></div>' +
                '<div class="meta">ইউজার: <b>' + who + '</b><br>নম্বর/ঠিকানা: <b>' + esc(w.number) + '</b>' +
                (w.note ? '<br>নোট: <b>' + esc(w.note) + '</b>' : '') +
                (w.reviewed_at ? '<br>প্রসেসের সময়: ' + esc(fmtDate(w.reviewed_at)) : '') +
                '</div>' +
                (w.status === 'pending'
                  ? '<div class="row" style="margin-top:8px"><button class="btn small green" data-wact="paid" data-wid="' + w.id + '">Paid করুন</button>' +
                    '<button class="btn small red" data-wact="reject" data-wid="' + w.id + '">Reject + ফেরত</button></div>'
                  : '') +
                '</div>'
              );
            })
            .join('')
        : '<div class="card"><div class="empty">কোনো উইথড্র রিকোয়েস্ট নেই।</div></div>');

    body.querySelectorAll('[data-wfilter]').forEach((btn) => {
      btn.onclick = () => {
        S.wdFilter = btn.dataset.wfilter;
        loadWithdrawals().catch((e) => toast(e.message, true));
      };
    });
    body.onclick = (e) => {
      const b = e.target.closest('[data-wact]');
      if (!b) return;
      const id = Number(b.dataset.wid);
      const act = b.dataset.wact;
      openModal(
        (act === 'paid' ? 'উইথড্র পরিশোধ' : 'উইথড্র বাতিল') + ' #' + id,
        '<div class="field"><label>নোট (ঐচ্ছিক)</label><input class="input" id="mNote" placeholder="' + (act === 'paid' ? 'যেমন: পেমেন্ট পাঠানো হয়েছে' : 'বাতিলের কারণ') + '" /></div>' +
          '<div class="helper">' +
          (act === 'paid'
            ? 'নিশ্চিত করুন যে ইউজারকে টাকা পাঠানো হয়েছে। Paid করলে স্ট্যাটাস পরিশোধিত হবে ও ইউজার নোটিফিকেশন পাবে।'
            : 'বাতিল করলে ৳ টাকা ইউজারের মেইন ব্যালেন্সে ফেরত যাবে ও নোটিফিকেশন পাবে।') +
          '</div>' +
          modalActions(act === 'paid' ? 'Paid করুন' : 'বাতিল ও ফেরত দিন', act === 'paid' ? 'green' : 'red'),
        (root) => {
          $('[data-mclose]', root).onclick = closeModal;
          $('[data-mok]', root).onclick = async () => {
            const note = $('#mNote', root).value.trim();
            closeModal();
            try {
              await api('/withdrawals/' + id + '/' + act, { method: 'POST', body: { note } });
              toast(act === 'paid' ? 'উইথড্র পরিশোধিত হিসেবে চিহ্নিত হয়েছে' : 'উইথড্র বাতিল ও টাকা ফেরত দেওয়া হয়েছে');
              loadWithdrawals();
              refreshBadges();
            } catch (e2) {
              if (!e2.handled) toast(e2.message, true);
            }
          };
        }
      );
    };
  }

  /* ---------------- plans ---------------- */

  function planFields(p) {
    const v = (x) => esc(x == null ? '' : x);
    return (
      '<div class="row">' +
      '<div class="field"><label>কোড</label><input class="input" data-pf="code" value="' + v(p.code) + '" placeholder="FAST" /></div>' +
      '<div class="field"><label>নাম</label><input class="input" data-pf="name" value="' + v(p.name) + '" placeholder="FAST PLAN" /></div>' +
      '<div class="field"><label>ব্যাজ</label><input class="input" data-pf="badge" value="' + v(p.badge) + '" placeholder="POPULAR" /></div>' +
      '</div><div class="row">' +
      '<div class="field"><label>দাম (৳)</label><input class="input" data-pf="price" type="number" min="0" step="1" value="' + v(p.price) + '" /></div>' +
      '<div class="field"><label>দৈনিক আয় (৳)</label><input class="input" data-pf="daily_income" type="number" min="0" step="1" value="' + v(p.daily_income) + '" /></div>' +
      '<div class="field"><label>মেয়াদ (দিন)</label><input class="input" data-pf="duration_days" type="number" min="1" step="1" value="' + v(p.duration_days) + '" /></div>' +
      '</div><div class="row">' +
      '<div class="field"><label>দৈনিক টাস্ক</label><input class="input" data-pf="daily_tasks" type="number" min="0" step="1" value="' + v(p.daily_tasks) + '" /></div>' +
      '<div class="field"><label>মোট রিটার্ন (৳)</label><input class="input" data-pf="total_return" type="number" min="0" step="1" value="' + v(p.total_return) + '" /></div>' +
      '<div class="field"><label>স্টক</label><input class="input" data-pf="stock" type="number" min="0" step="1" value="' + v(p.stock) + '" /></div>' +
      '</div><div class="row">' +
      '<div class="field"><label>বিক্রি (sold)</label><input class="input" data-pf="sold" type="number" min="0" step="1" value="' + v(p.sold) + '" /></div>' +
      '<div class="field"><label>সাজানোর ক্রম</label><input class="input" data-pf="sort" type="number" step="1" value="' + v(p.sort) + '" /></div>' +
      '<div class="field"><label>স্ট্যাটাস</label><select class="input" data-pf="active"><option value="1"' + (p.active === undefined || p.active ? ' selected' : '') + '>চালু (অ্যাক্টিভ)</option><option value="0"' + (p.active === 0 || p.active === false ? ' selected' : '') + '>বন্ধ</option></select></div>' +
      '</div>'
    );
  }

  function readFields(container, attr) {
    const out = {};
    container.querySelectorAll('[' + attr + ']').forEach((el) => {
      let val = el.value;
      if (el.type === 'number') val = val === '' ? 0 : Number(val);
      out[el.getAttribute(attr)] = val;
    });
    return out;
  }

  async function loadPlans() {
    const res = await api('/plans');
    const plans = res.plans || [];
    const body = $('#admBody');
    body.innerHTML =
      '<div class="card"><h3>নতুন প্ল্যান যোগ করুন</h3><div data-newplan>' +
      planFields({ code: '', name: '', badge: '', price: '', daily_income: '', duration_days: 30, daily_tasks: 0, total_return: 0, stock: 0, sold: 0, sort: plans.length, active: 1 }) +
      '</div><button class="btn primary" id="addPlan">প্ল্যান যোগ করুন</button></div>' +
      (plans.length
        ? plans
            .map(
              (p) =>
                '<div class="item" data-plan="' + p.id + '"><div class="head"><span class="name">' + esc(p.name) + '</span>' +
                '<span class="pill blue">' + esc(p.code) + '</span>' +
                (p.active ? '<span class="pill green">অ্যাক্টিভ</span>' : '<span class="pill gray">বন্ধ</span>') +
                '</div><div data-planform>' + planFields(p) + '</div>' +
                '<div class="row" style="margin-top:8px"><button class="btn small green" data-psave="' + p.id + '">সেভ</button>' +
                '<button class="btn small red" data-pdel="' + p.id + '">ডিলিট</button></div></div>'
            )
            .join('')
        : '<div class="card"><div class="empty">কোনো প্ল্যান নেই।</div></div>');

    $('#addPlan').onclick = async () => {
      const data = readFields($('[data-newplan]', body), 'data-pf');
      if (!(Number(data.price) > 0)) return toast('দাম ০ এর বেশি হতে হবে', true);
      try {
        await api('/plans', { method: 'POST', body: data });
        toast('প্ল্যান যোগ হয়েছে');
        loadPlans();
      } catch (e) {
        if (!e.handled) toast(e.message, true);
      }
    };
    body.onclick = (e) => {
      const save = e.target.closest('[data-psave]');
      const del = e.target.closest('[data-pdel]');
      if (save) {
        const id = Number(save.dataset.psave);
        const data = readFields($('[data-plan="' + id + '"] [data-planform]', body), 'data-pf');
        data.active = Number(data.active) === 1;
        if (!(Number(data.price) > 0)) return toast('দাম ০ এর বেশি হতে হবে', true);
        api('/plans/' + id, { method: 'PUT', body: data })
          .then(() => {
            toast('প্ল্যান আপডেট হয়েছে');
            loadPlans();
          })
          .catch((err) => !err.handled && toast(err.message, true));
      } else if (del) {
        const id = Number(del.dataset.pdel);
        confirmModal('প্ল্যান ডিলিট', 'এই প্ল্যানটি ডিলিট করবেন? চলমান অর্ডার প্রভাবিত হবে না।', () => {
          api('/plans/' + id, { method: 'DELETE' })
            .then(() => {
              toast('প্ল্যান ডিলিট হয়েছে');
              loadPlans();
            })
            .catch((err) => !err.handled && toast(err.message, true));
        }, 'red');
      }
    };
  }

  /* ---------------- tasks ---------------- */

  function taskFields(t) {
    const v = (x) => esc(x == null ? '' : x);
    return (
      '<div class="row">' +
      '<div class="field"><label>টাস্কের নাম</label><input class="input" data-tf="title" value="' + v(t.title) + '" placeholder="যেমন: ভিডিও দেখুন" /></div>' +
      '<div class="field"><label>বিবরণ</label><input class="input" data-tf="description" value="' + v(t.description) + '" placeholder="ছোট বর্ণনা" /></div>' +
      '</div><div class="row">' +
      '<div class="field"><label>রিওয়ার্ড (৳)</label><input class="input" data-tf="reward" type="number" min="0" step="1" value="' + v(t.reward) + '" /></div>' +
      '<div class="field"><label>ক্রম</label><input class="input" data-tf="sort" type="number" step="1" value="' + v(t.sort) + '" /></div>' +
      '<div class="field"><label>স্ট্যাটাস</label><select class="input" data-tf="active"><option value="1"' + (t.active === undefined || Number(t.active) === 1 ? ' selected' : '') + '>চালু</option><option value="0"' + (Number(t.active) === 0 ? ' selected' : '') + '>বন্ধ</option></select></div>' +
      '</div>'
    );
  }

  async function loadTasks() {
    const res = await api('/tasks');
    const tasks = res.tasks || [];
    const body = $('#admBody');
    body.innerHTML =
      '<div class="card"><h3>নতুন টাস্ক যোগ করুন</h3><div data-newtask>' + taskFields({ title: '', description: '', reward: '', sort: tasks.length, active: 1 }) + '</div>' +
      '<button class="btn primary" id="addTask">টাস্ক যোগ করুন</button>' +
      '<div class="helper" style="margin-top:8px">টিপস: দিনে ৩টি টাস্ক রেখে মোট রিওয়ার্ড ৳৪০ (যেমন ১৫ + ১৫ + ১০) করলে ডিফল্ট চাহিদা পূরণ হয়।</div></div>' +
      (tasks.length
        ? tasks
            .map(
              (t) =>
                '<div class="item" data-task="' + t.id + '"><div class="head"><span class="name">' + esc(t.title) + '</span>' +
                (Number(t.active) ? '<span class="pill green">চালু</span>' : '<span class="pill gray">বন্ধ</span>') +
                '<span class="pill amber" style="margin-left:auto">' + bdt(t.reward) + '</span></div>' +
                '<div data-taskform>' + taskFields(t) + '</div>' +
                '<div class="row" style="margin-top:8px"><button class="btn small green" data-tsave="' + t.id + '">সেভ</button>' +
                '<button class="btn small red" data-tdel="' + t.id + '">ডিলিট</button></div></div>'
            )
            .join('')
        : '<div class="card"><div class="empty">কোনো টাস্ক নেই।</div></div>');

    $('#addTask').onclick = async () => {
      const data = readFields($('[data-newtask]', body), 'data-tf');
      if (!data.title) return toast('টাস্কের নাম লিখুন', true);
      try {
        await api('/tasks', { method: 'POST', body: data });
        toast('টাস্ক যোগ হয়েছে');
        loadTasks();
      } catch (e) {
        if (!e.handled) toast(e.message, true);
      }
    };
    body.onclick = (e) => {
      const save = e.target.closest('[data-tsave]');
      const del = e.target.closest('[data-tdel]');
      if (save) {
        const id = Number(save.dataset.tsave);
        const data = readFields($('[data-task="' + id + '"] [data-taskform]', body), 'data-tf');
        data.active = Number(data.active) === 1;
        api('/tasks/' + id, { method: 'PUT', body: data })
          .then(() => {
            toast('টাস্ক আপডেট হয়েছে');
            loadTasks();
          })
          .catch((err) => !err.handled && toast(err.message, true));
      } else if (del) {
        const id = Number(del.dataset.tdel);
        confirmModal('টাস্ক ডিলিট', 'এই টাস্কটি ডিলিট করবেন?', () => {
          api('/tasks/' + id, { method: 'DELETE' })
            .then(() => {
              toast('টাস্ক ডিলিট হয়েছে');
              loadTasks();
            })
            .catch((err) => !err.handled && toast(err.message, true));
        }, 'red');
      }
    };
  }

  /* ---------------- notices & notify ---------------- */

  async function loadNotices() {
    const res = await api('/notices');
    const notices = res.notices || [];
    const sent = res.sent || [];
    const body = $('#admBody');
    body.innerHTML =
      '<div class="card"><h3>নোটিশ বোর্ড (অ্যাপে দেখায়)</h3>' +
      '<div class="field"><label>শিরোনাম</label><input class="input" id="ntTitle" placeholder="যেমন: সাপ্তাহিক আপডেট" /></div>' +
      '<div class="field"><label>বার্তা</label><textarea class="input" id="ntBody" placeholder="নোটিশের বিস্তারিত…"></textarea></div>' +
      '<button class="btn primary" id="ntSave">নোটিশ প্রকাশ করুন</button></div>' +
      '<div class="card"><h3>নোটিফিকেশন পাঠান (সব ইউজার)</h3>' +
      '<div class="field"><label>শিরোনাম</label><input class="input" id="nfTitle" placeholder="যেমন: নতুন প্ল্যান এসেছে!" /></div>' +
      '<div class="field"><label>বার্তা</label><textarea class="input" id="nfBody" placeholder="বিস্তারিত লিখুন…"></textarea></div>' +
      '<div class="row"><div class="field"><label>ইমেজ লিংক (ঐচ্ছিক)</label><input class="input" id="nfImage" placeholder="https://…" /></div>' +
      '<div class="field"><label>অথবা ইমেজ আপলোড</label><input class="input" id="nfFile" type="file" accept="image/png,image/jpeg,image/webp,image/gif" /></div></div>' +
      '<div class="helper">Target: সব ইউজার (যারা অ্যাপ খুলবে তাদের নোটিফিকেশন বেল-এ ও POPUP ব্যানারে দেখাবে)।</div>' +
      '<button class="btn primary" id="nfSend">সব ইউজারকে পাঠান</button></div>' +
      '<div class="card"><h3>প্রকাশিত নোটিশ (' + notices.length + ')</h3>' +
      (notices.length
        ? notices
            .map(
              (n) =>
                '<div class="item"><div class="head"><span class="name">' + esc(n.title) + '</span>' +
                '<span class="helper" style="margin-left:auto">' + esc(fmtDate(n.created_at)) + '</span>' +
                '<button class="btn small red" data-ndel="' + n.id + '">ডিলিট</button></div>' +
                '<div class="meta">' + esc(n.body) + '</div></div>'
            )
            .join('')
        : '<div class="empty">কোনো নোটিশ নেই।</div>') +
      '</div>' +
      '<div class="card"><h3>পাঠানো নোটিফিকেশনের হিস্টোরি</h3>' +
      (sent.length
        ? sent
            .map(
              (s) =>
                '<div class="item"><div class="head"><span class="name">' + esc(s.title) + '</span>' +
                '<span class="pill blue">' + num(s.count) + ' জন</span>' +
                '<span class="helper" style="margin-left:auto">' + esc(fmtDate(s.created_at)) + '</span></div>' +
                '<div class="meta">' + esc(s.body) + '</div></div>'
            )
            .join('')
        : '<div class="empty">এখনো নোটিফিকেশন পাঠানো হয়নি।</div>') +
      '</div>';

    $('#ntSave').onclick = async () => {
      const title = $('#ntTitle').value.trim();
      const bodyText = $('#ntBody').value.trim();
      if (!title) return toast('নোটিশের শিরোনাম লিখুন', true);
      try {
        await api('/notices', { method: 'POST', body: { title, body: bodyText } });
        toast('নোটিশ প্রকাশ হয়েছে');
        loadNotices();
      } catch (e) {
        if (!e.handled) toast(e.message, true);
      }
    };

    $('#nfSend').onclick = async () => {
      const title = $('#nfTitle').value.trim();
      const bodyText = $('#nfBody').value.trim();
      let image = $('#nfImage').value.trim();
      if (!title) return toast('শিরোনাম লিখুন', true);
      const file = $('#nfFile').files[0];
      try {
        if (file) image = await readImage(file);
        const res2 = await api('/notify', { method: 'POST', body: { title, body: bodyText, image, all_users: true } });
        toast(res2.sent + ' জন ইউজারকে নোটিফিকেশন পাঠানো হয়েছে');
        loadNotices();
      } catch (e) {
        if (!e.handled) toast(e.message, true);
      }
    };

    body.querySelectorAll('[data-ndel]').forEach((btn) => {
      btn.onclick = () => {
        const id = Number(btn.dataset.ndel);
        api('/notices/' + id, { method: 'DELETE' })
          .then(() => {
            toast('নোটিশ ডিলিট হয়েছে');
            loadNotices();
          })
          .catch((err) => !err.handled && toast(err.message, true));
      };
    });
  }

  function readImage(file) {
    return new Promise((resolve, reject) => {
      if (file.size > 3 * 1024 * 1024) return reject(new Error('ইমেজ সর্বোচ্চ ৩MB হতে পারবে'));
      const reader = new FileReader();
      reader.onload = () => resolve(String(reader.result));
      reader.onerror = () => reject(new Error('ইমেজ পড়া যায়নি'));
      reader.readAsDataURL(file);
    });
  }

  /* ---------------- settings ---------------- */

  const SETTING_FIELDS = [
    { k: 'site_name', l: 'অ্যাপের নাম', t: 'text' },
    { k: 'site_version', l: 'ভার্সন', t: 'text' },
    { k: 'activation_fee', l: 'অ্যাক্টিভেশন ফি (৳)', t: 'number' },
    { k: 'referral_bonus', l: 'রেফারেল বোনাস (৳)', t: 'number' },
    { k: 'fixed_unlock_days', l: 'ফিক্সড আনলক দিন', t: 'number' },
    { k: 'min_withdraw', l: 'সর্বনিম্ন উইথড্র (৳)', t: 'number' },
    { k: 'splash_ms', l: 'স্প্ল্যাশ সময় (ms)', t: 'number' },
    { k: 'bkash_number', l: 'বিকাশ নম্বর (১১ ডিজিট)', t: 'text', ph: '01XXXXXXXXX' },
    { k: 'nagad_number', l: 'নগদ নম্বর (১১ ডিজিট)', t: 'text', ph: '01XXXXXXXXX' },
    { k: 'usdt_address', l: 'USDT (TRC20) ঠিকানা', t: 'text', ph: 'T…' },
    { k: 'usdt_rate', l: 'USDT রেট (১ USDT = কত ৳)', t: 'number' },
    { k: 'telegram_link', l: 'টেলিগ্রাম সাপোর্ট লিংক', t: 'text', ph: 'https://t.me/username' },
    { k: 'support_subtitle', l: 'সাপোর্ট সাবটাইটেল', t: 'text' },
    { k: 'notice_ticker', l: 'নোটিশ টিকার', t: 'text' },
    { k: 'banner_link', l: 'ব্যানার ক্লিক লিংক', t: 'text', ph: 'https://…' },
    { k: 'banner_image', l: 'ব্যানার ইমেজ (লিংক/আপলোড)', t: 'text', ph: 'https://…' },
    { k: 'admin_key', l: 'নতুন অ্যাডমিন কী', t: 'text' },
  ];

  async function loadSettings() {
    const res = await api('/settings');
    const st = res.settings || {};
    const texts = res.texts || {};
    const labels = res.text_labels || {};
    const body = $('#admBody');
    const fieldHTML = (f) => {
      const val = st[f.k] == null ? '' : st[f.k];
      return (
        '<div class="field"><label>' + esc(f.l) + '</label><input class="input" data-sk="' + f.k + '" type="' + f.t + '" value="' + esc(val) + '"' +
        (f.ph ? ' placeholder="' + esc(f.ph) + '"' : '') + ' /></div>'
      );
    };
    body.innerHTML =
      '<div class="card"><h3>ব্র্যান্ড ও টেক্সট</h3><div class="row">' +
      fieldHTML(SETTING_FIELDS[0]) + fieldHTML(SETTING_FIELDS[1]) +
      '</div><div class="helper">নিচের "সব টেক্সট" সেকশনে অ্যাপের প্রতিটি লেখা আলাদাভাবে এডিট করা যাবে।</div></div>' +
      '<div class="card"><h3>অ্যাক্টিভেশন · রেফারেল · উইথড্র</h3><div class="row">' +
      fieldHTML(SETTING_FIELDS[2]) + fieldHTML(SETTING_FIELDS[3]) + fieldHTML(SETTING_FIELDS[4]) + fieldHTML(SETTING_FIELDS[5]) +
      '</div><div class="row" style="margin-top:10px"><label class="helper"><input type="checkbox" data-sck="auto_plan_income"' + (st.auto_plan_income === '1' ? ' checked' : '') + ' /> প্ল্যান আয় অটো চালু রাখুন (প্রতিদিন স্বয়ংক্রিয়ভাবে দৈনিক আয় যোগ হবে)</label></div></div>' +
      '<div class="card"><h3>পেমেন্ট নম্বর ও USDT</h3><div class="row">' +
      fieldHTML(SETTING_FIELDS[7]) + fieldHTML(SETTING_FIELDS[8]) + '</div><div class="helper">বিকাশ ও নগদ নম্বর দুটি ১১ ডিজিটের হতে হবে এবং পরস্পর আলাদা হতে হবে; না হলে সেভ হবে না।</div>' +
      '<div class="row" style="margin-top:10px">' + fieldHTML(SETTING_FIELDS[9]) + fieldHTML(SETTING_FIELDS[10]) + '</div>' +
      '<div class="row" style="margin-top:10px"><label class="helper"><input type="checkbox" data-sck="usdt_enabled"' + (st.usdt_enabled === '1' ? ' checked' : '') + ' /> USDT (TRC20) পেমেন্ট চালু</label></div></div>' +
      '<div class="card"><h3>সাপোর্ট ও নোটিশ টিকার</h3><div class="row">' + fieldHTML(SETTING_FIELDS[11]) + fieldHTML(SETTING_FIELDS[12]) + '</div>' +
      '<div class="row" style="margin-top:10px">' + fieldHTML(SETTING_FIELDS[13]) + fieldHTML(SETTING_FIELDS[6]) + '</div></div>' +
      '<div class="card"><h3>অ্যাপ ব্যানার</h3><div class="row">' + fieldHTML(SETTING_FIELDS[14]) + fieldHTML(SETTING_FIELDS[15]) + '</div>' +
      '<div class="row" style="margin-top:10px"><div class="field"><label>ব্যানার আপলোড (PNG/JPG/WEBP, সর্বোচ্চ ৩MB)</label><input class="input" id="bnFile" type="file" accept="image/png,image/jpeg,image/webp,image/gif" /></div>' +
      '<button class="btn primary" id="bnUpload" style="align-self:flex-end">আপলোড করুন</button></div>' +
      '<div id="bnPrev">' + (st.banner_image ? '<img class="banner-preview" src="' + esc(st.banner_image) + '" alt="banner preview" />' : '<div class="helper" style="margin-top:8px">এখনো ব্যানার সেট করা হয়নি — ডিফল্ট ব্যানার দেখানো হবে।</div>') + '</div></div>' +
      '<div class="card"><h3>সিকিউরিটি</h3><div class="row">' + fieldHTML(SETTING_FIELDS[16]) + '</div>' +
      '<div class="helper">অ্যাডমিন কী বদলালে পরবর্তী লগইনে নতুন কী লাগবে। কমপক্ষে ৬ অক্ষর।</div></div>' +
      '<div class="card"><h3>অ্যাপের সব লেখা (Texts)</h3>' +
      Object.keys(texts)
        .map(
          (k) =>
            '<div class="text-row"><div class="k">' + esc(k) + '<br><span style="font-weight:400;color:#87948f">' + esc(String(labels[k] || '').slice(0, 46)) + '…</span></div>' +
            '<textarea class="input" data-txt="' + esc(k) + '" style="min-height:56px">' + esc(texts[k]) + '</textarea></div>'
        )
        .join('') +
      '</div>' +
      '<div class="card"><button class="btn primary block" id="saveSettings">সব সেটিংস সেভ করুন</button></div>';

    $('#bnUpload').onclick = async () => {
      const file = $('#bnFile').files[0];
      if (!file) return toast('ইমেজ ফাইল নির্বাচন করুন', true);
      try {
        const image = await readImage(file);
        const res2 = await api('/banner', { method: 'POST', body: { image } });
        $('#bnPrev').innerHTML = '<img class="banner-preview" src="' + esc(res2.banner_image) + '" alt="banner preview" />';
        const input = document.querySelector('[data-sk="banner_image"]');
        if (input) input.value = res2.banner_image;
        toast('ব্যানার আপলোড হয়েছে ও সেভ হয়েছে');
      } catch (e) {
        if (!e.handled) toast(e.message, true);
      }
    };

    $('#saveSettings').onclick = async () => {
      const settings = {};
      document.querySelectorAll('[data-sk]').forEach((el) => {
        const k = el.dataset.sk;
        settings[k] = el.type === 'number' ? Number(el.value) : el.value;
      });
      document.querySelectorAll('[data-sck]').forEach((el) => {
        settings[el.dataset.sck] = el.checked;
      });
      const textsOut = {};
      document.querySelectorAll('[data-txt]').forEach((el) => {
        textsOut[el.dataset.txt] = el.value;
      });
      const btn = $('#saveSettings');
      btn.disabled = true;
      try {
        await api('/settings', { method: 'POST', body: { settings, texts: textsOut } });
        toast('সেটিংস সেভ হয়েছে');
        loadSettings();
      } catch (e) {
        if (!e.handled) toast(e.message, true);
        btn.disabled = false;
      }
    };
  }

  /* ---------------- boot ---------------- */

  (async () => {
    try {
      const s = await fetch('/api/admin/session', { credentials: 'same-origin' }).then((r) => r.json());
      if (s && s.ok) renderShell();
      else renderLogin();
    } catch {
      renderLogin();
    }
  })();
})();
