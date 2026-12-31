/* TOP EARN BD 2.0 — user app */
(() => {
  const $ = (sel, root = document) => root.querySelector(sel);

  const ICONS = {
    support:
      '<path d="M4 14v-2a8 8 0 1116 0v2"/><rect x="2.5" y="13.5" width="4.5" height="6" rx="2"/><rect x="17" y="13.5" width="4.5" height="6" rx="2"/><path d="M20 19.5v.5a2 2 0 01-2 2h-4"/>',
    bell: '<path d="M18 8a6 6 0 10-12 0c0 7-3 8.5-3 8.5h18S18 15 18 8"/><path d="M13.7 20.5a2 2 0 01-3.4 0"/>',
    home: '<path d="M3 10.5L12 3.5l9 7"/><path d="M5.5 9.5V20.5h13V9.5"/><path d="M9.5 20.5V15h5v5.5"/>',
    wallet:
      '<path d="M3.5 8a2.5 2.5 0 012.5-2.5h11a1.5 1.5 0 011.5 1.5v2.5"/><rect x="3.5" y="7.5" width="17" height="12.5" rx="2.5"/><circle cx="16" cy="13.8" r="1.3"/>',
    task: '<path d="M9 11.5l3 3L21.5 4.5"/><path d="M20.5 12v7a2 2 0 01-2 2h-13a2 2 0 01-2-2V5.5a2 2 0 012-2h11"/>',
    grid: '<rect x="3.5" y="3.5" width="7" height="7" rx="2"/><rect x="13.5" y="3.5" width="7" height="7" rx="2"/><rect x="3.5" y="13.5" width="7" height="7" rx="2"/><rect x="13.5" y="13.5" width="7" height="7" rx="2"/>',
    user: '<path d="M20 21a8 8 0 10-16 0"/><circle cx="12" cy="8" r="4"/>',
    coin: '<circle cx="12" cy="12" r="9"/><path d="M12 7.5v9M9.5 10h4a1.6 1.6 0 010 3.2h-4M9.5 13.2h4"/>',
    trend: '<path d="M3 17l6-6 4 4 8-8"/><path d="M15 7h6v6"/>',
    lock: '<rect x="5" y="11" width="14" height="10" rx="2.5"/><path d="M8.5 11V8a3.5 3.5 0 017 0v3"/>',
    copy: '<rect x="9" y="9" width="11.5" height="11.5" rx="2.5"/><path d="M15 6V5a2 2 0 00-2-2H5.5a2 2 0 00-2 2V13a2 2 0 002 2h1"/>',
    chevron: '<path d="M9 5.5l6.5 6.5L9 18.5"/>',
    info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v5.5M12 7.6h.01"/>',
    users:
      '<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20a6.5 6.5 0 0113 0"/><path d="M16 5a3.5 3.5 0 010 6.8M18.2 20a6 6 0 00-3.2-5.2"/>',
    gift: '<rect x="3" y="8" width="18" height="12.5" rx="2.5"/><path d="M12 8v12.5M3 12.5h18"/><path d="M12 8c-1-3.2-5-3-5 0M12 8c1-3.2 5-3 5 0"/>',
    calendar:
      '<rect x="3.5" y="5" width="17" height="15.5" rx="2.5"/><path d="M8 3v4M16 3v4M3.5 10h17"/>',
    logout:
      '<path d="M10 4H6.5a2 2 0 00-2 2v12a2 2 0 002 2H10"/><path d="M15.5 8l4 4-4 4M19.5 12H9.5"/>',
    shield: '<path d="M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z"/><path d="M9 12l2 2 4-4"/>',
    send: '<path d="M21.5 2.5L11 13"/><path d="M21.5 2.5l-6.7 19-3.8-8.5-8.5-3.8z"/>',
    hash: '<path d="M9 3.5L7.5 20.5M16.5 3.5L15 20.5M4 8.5h16M3.5 15.5h16"/>',
    eye: '<path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12z"/><circle cx="12" cy="12" r="3"/>',
    eyeOff:
      '<path d="M3 3l18 18"/><path d="M10.6 6a9.6 9.6 0 011.4-.1c6 0 9.5 6.1 9.5 6.1a17 17 0 01-3 3.8M6.3 7.7A16.7 16.7 0 002.5 12S6 18.1 12 18.1c1.3 0 2.5-.2 3.5-.6"/><path d="M9.9 9.9a3 3 0 004.2 4.2"/>',
    phone: '<rect x="6.5" y="2.5" width="11" height="19" rx="2.5"/><path d="M11 18.5h2"/>',
    badge: '<path d="M12 2.5l2.4 4.6 5.1.8-3.7 3.6.9 5-4.7-2.4-4.7 2.4.9-5L4.5 7.9l5.1-.8z"/>',
    check: '<path d="M5 12.5l4.5 4.5L19 7.5"/>',
    clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7.5V12l3 2"/>',
    edit: '<path d="M4 20h4l10.5-10.5a2.5 2.5 0 00-3.5-3.5L4.5 16.5z"/><path d="M13.5 7.5l3 3"/>',
    crown: '<path d="M3 7l4 4 5-6 5 6 4-4v11H3z"/>',
    refresh: '<path d="M20 12a8 8 0 11-2.3-5.7"/><path d="M20 4v4.5h-4.5"/>',
    x: '<path d="M6 6l12 12M18 6L6 18"/>',
  };

  const ic = (name) =>
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
    (ICONS[name] || '') +
    '</svg>';

  const esc = (s) =>
    String(s == null ? '' : s).replace(/[&<>"']/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]));

  const num = (n) => Number(n || 0).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  const fmtBDT = (n) => '৳ ' + num(n);
  const usdtVal = (bdt) => (Number(bdt || 0) / (S.cfg.usdt_rate || 120));
  const fmtUSDT = (bdt) => '$ ' + Number(usdtVal(bdt)).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  const fmtDate = (iso) => {
    if (!iso) return '';
    try {
      return new Date(iso).toLocaleDateString('bn-BD', { day: 'numeric', month: 'short', year: 'numeric' });
    } catch {
      return new Date(iso).toLocaleDateString();
    }
  };
  const fmtDateTime = (iso) => {
    if (!iso) return '';
    try {
      return new Date(iso).toLocaleString('bn-BD', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' });
    } catch {
      return new Date(iso).toLocaleString();
    }
  };

  const S = { cfg: null, me: null, tab: 'home', cur: 'BDT', data: {}, plans: [], unread: 0, pay: null, wd: null };

  /* ---------------- helpers ---------------- */

  let toastTimer = null;
  function toast(msg, err = false) {
    const el = $('#toast');
    if (!el) return;
    el.textContent = msg;
    el.className = 'toast show' + (err ? ' err' : '');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      el.className = 'toast' + (err ? ' err' : '');
    }, 2800);
  }

  async function copy(text) {
    try {
      if (navigator.clipboard && window.isSecureContext) await navigator.clipboard.writeText(text);
      else {
        const ta = document.createElement('textarea');
        ta.value = text;
        ta.style.position = 'fixed';
        ta.style.opacity = '0';
        document.body.appendChild(ta);
        ta.select();
        document.execCommand('copy');
        ta.remove();
      }
      toast('কপি হয়েছে');
    } catch {
      toast('কপি করা যায়নি, হাত দিয়ে সিলেক্ট করুন', true);
    }
  }

  async function api(path, opts = {}) {
    const { method = 'GET', body } = opts;
    const res = await fetch(path, {
      method,
      headers: body ? { 'Content-Type': 'application/json' } : {},
      body: body ? JSON.stringify(body) : undefined,
      credentials: 'same-origin',
    });
    let data = {};
    try {
      data = await res.json();
    } catch {
      data = {};
    }
    if (!res.ok) {
      const err = new Error(data.error || 'কিছু ভুল হয়েছে, আবার চেষ্টা করুন।');
      err.status = res.status;
      if (res.status === 403 && data.suspended) {
        err.handled = true;
        showSuspended(err.message);
      } else if (res.status === 401 && S.me) {
        err.handled = true;
        S.me = null;
        showAuth('login');
      }
      throw err;
    }
    return data;
  }

  /* ---------------- splash + boot ---------------- */

  async function boot() {
    const splash = $('#splash');
    let started = Date.now();
    try {
      S.cfg = await api('/api/config');
    } catch {
      S.cfg = { site_name: 'TOP EARN BD', site_version: '2.0', texts: {}, activation_fee: 200, usdt_rate: 120, splash_ms: 2000, notices: [] };
    }
    applyConfig();
    const splashMs = Math.min(6000, Math.max(1200, Number(S.cfg.splash_ms) || 2200));
    const wait = Math.max(0, splashMs - (Date.now() - started));
    setTimeout(async () => {
      splash.classList.add('splash-out');
      setTimeout(() => splash.remove(), 600);
      await resumeSession();
    }, wait);
  }

  function applyConfig() {
    const c = S.cfg;
    const t = c.texts || {};
    document.title = c.site_name || 'TOP EARN BD';
    $('#splashName').textContent = c.site_name || 'TOP EARN BD';
    $('#splashVer').textContent = 'VERSION ' + (c.site_version || '2.0');
    $('#splashTag').textContent = t.splash_tagline || '';
    const ticker = $('#ticker');
    if (c.notice_ticker) {
      $('#tickerText').textContent = c.notice_ticker;
      ticker.classList.remove('hidden');
    } else ticker.classList.add('hidden');
  }

  async function resumeSession() {
    try {
      const me = await api('/api/me');
      S.me = me.user;
      S.unread = me.unread_notifications || 0;
      enterApp();
    } catch {
      showAuth('login');
    }
  }

  /* ---------------- login success animation ---------------- */

  function playLoginAnim() {
    const c = S.cfg || {};
    const el = document.createElement('div');
    el.className = 'login-anim';
    el.innerHTML =
      '<div class="la-glow"></div>' +
      '<div class="la-logo"><img src="/favicon.svg" alt=""><i class="la-ring"></i></div>' +
      '<div class="la-name">' + esc(c.site_name || 'TOP EARN BD') + '</div>' +
      '<div class="la-sub">লগইন সফল হয়েছে</div>' +
      '<div class="la-check">' + ic('check') + '</div>';
    document.body.appendChild(el);
    setTimeout(() => el.classList.add('la-out'), 1350);
    setTimeout(() => el.remove(), 1800);
  }

  /* ---------------- auth ---------------- */

  function showAuth(mode = 'login', notice = '') {
    closeSheet();
    $('#phone').classList.add('hidden');
    const auth = $('#auth');
    auth.classList.remove('hidden');
    const c = S.cfg;
    const t = c.texts || {};
    const refFromUrl = (new URLSearchParams(location.search).get('ref') || '').toUpperCase();

    auth.innerHTML =
      '<div class="auth-hero">' +
      '<div class="auth-brand"><img src="/favicon.svg" class="brand-logo" alt="' + esc(c.site_name) + '">' +
      '<div><div class="auth-brand-name">' + esc(c.site_name) + '</div><div class="auth-brand-ver">VERSION ' + esc(c.site_version) + '</div></div></div>' +
      '<h1>' + (mode === 'login' ? 'Welcome Back!' : 'নতুন অ্যাকাউন্ট') + '</h1>' +
      '<p>' + esc(t.welcome_sub || '') + '</p>' +
      '</div>' +
      '<div class="auth-panel">' +
      '<div class="segment">' +
      '<button data-act="auth-mode" data-mode="login" class="' + (mode === 'login' ? 'on' : '') + '">' + ic('shield') + 'লগইন</button>' +
      '<button data-act="auth-mode" data-mode="register" class="' + (mode === 'register' ? 'on' : '') + '">' + ic('user') + 'রেজিস্টার</button>' +
      '</div>' +
      (notice ? '<div class="warn-box">' + ic('info') + '<span>' + esc(notice) + '</span></div>' : '') +
      (mode === 'register'
        ? '<div class="field"><label>ইউজারনেম</label><div class="input-wrap">' + ic('user') +
          '<input id="auUsername" autocomplete="username" placeholder="যেমন: rahim24" maxlength="20"></div>' +
          '<div class="helper">শুধু ইংরেজি অক্ষর ও সংখ্যা, ৩–২০ অক্ষর।</div></div>'
        : '') +
      '<div class="field"><label>' + (mode === 'login' ? 'মোবাইল নম্বর অথবা ইউজারনেম' : 'মোবাইল নম্বর') + '</label>' +
      '<div class="input-wrap">' + ic('phone') +
      '<input id="auMobile" inputmode="' + (mode === 'login' ? 'text' : 'numeric') + '" autocomplete="' + (mode === 'login' ? 'username' : 'tel') + '" placeholder="' + (mode === 'login' ? '01XXXXXXXXX / ইউজারনেম' : '01XXXXXXXXX (১১ ডিজিট)') + '" maxlength="' + (mode === 'login' ? '40' : '11') + '"></div></div>' +
      '<div class="field"><label>পাসওয়ার্ড</label><div class="input-wrap">' + ic('lock') +
      '<input id="auPassword" type="password" autocomplete="' + (mode === 'login' ? 'current-password' : 'new-password') + '" placeholder="কমপক্ষে ৬ অক্ষর">' +
      '<button class="eye" type="button" data-act="toggle-eye" aria-label="দেখুন">' + ic('eye') + '</button></div></div>' +
      (mode === 'register'
        ? '<div class="field"><label>রেফারেল কোড (ঐচ্ছিক)</label><div class="input-wrap">' + ic('gift') +
          '<input id="auRef" placeholder="রেফারেল কোড" maxlength="12" value="' + esc(refFromUrl) + '"></div></div>'
        : '') +
      '<button class="btn glow block" data-act="auth-submit" data-mode="' + mode + '">' +
      (mode === 'login' ? 'লগইন করুন' : 'অ্যাকাউন্ট খুলুন') + '</button>' +
      '<div class="auth-note">' + ic('shield') + 'আপনার তথ্য নিরাপদে সার্ভারে সংরক্ষিত থাকে</div>' +
      '<div class="auth-switch">' +
      (mode === 'login'
        ? 'নতুন অ্যাকাউন্ট নেই? <button data-act="auth-mode" data-mode="register">রেজিস্টার করুন</button>'
        : 'আগে থেকেই অ্যাকাউন্ট আছে? <button data-act="auth-mode" data-mode="login">লগইন করুন</button>') +
      '</div></div>';
  }

  async function handleAuthSubmit(btn) {
    const mode = btn.dataset.mode;
    const password = $('#auPassword').value;
    const mobileRaw = $('#auMobile').value.trim();
    if (mode === 'register') {
      const username = $('#auUsername').value.trim();
      const ref = $('#auRef').value.trim().toUpperCase();
      const mobile = mobileRaw.replace(/\D/g, '');
      if (!/^[A-Za-z0-9]{3,20}$/.test(username)) return toast('ইউজারনেম ইংরেজি অক্ষর/সংখ্যার ৩–২০ অক্ষরের হতে হবে', true);
      if (!/^01\d{9}$/.test(mobile)) return toast('সঠিক ১১ ডিজিটের মোবাইল নম্বর দিন (01…)', true);
      if (password.length < 6) return toast('পাসওয়ার্ড কমপক্ষে ৬ অক্ষরের হতে হবে', true);
      await withBtn(btn, async () => {
        const res = await api('/api/auth/register', { method: 'POST', body: { username, mobile, password, ref } });
        S.me = res.user;
        toast('অ্যাকাউন্ট তৈরি হয়েছে! স্বাগতম, ' + res.user.username);
        playLoginAnim();
        await enterApp();
      });
    } else {
      if (!mobileRaw || !password) return toast('মোবাইল নম্বর/ইউজারনেম ও পাসওয়ার্ড দিন', true);
      await withBtn(btn, async () => {
        const res = await api('/api/auth/login', { method: 'POST', body: { identifier: mobileRaw, password } });
        S.me = res.user;
        toast('লগইন সফল হয়েছে');
        playLoginAnim();
        await enterApp();
      });
    }
  }

  async function withBtn(btn, fn) {
    if (btn.disabled) return;
    const old = btn.innerHTML;
    btn.disabled = true;
    btn.innerHTML = '<span class="spinner"></span>';
    try {
      await fn();
    } catch (e) {
      if (!e.handled) toast(e.message, true);
    } finally {
      btn.disabled = false;
      btn.innerHTML = old;
    }
  }

  function showSuspended(msg) {
    S.me = null;
    closeSheet();
    $('#phone').classList.add('hidden');
    const auth = $('#auth');
    auth.classList.remove('hidden');
    auth.innerHTML =
      '<div class="auth-hero"><div class="auth-brand"><img src="/favicon.svg" class="brand-logo" alt="">' +
      '<div><div class="auth-brand-name">' + esc(S.cfg.site_name) + '</div><div class="auth-brand-ver">ACCOUNT SUSPENDED</div></div></div>' +
      '<h1>অ্যাকাউন্ট সাসপেন্ড</h1><p>আপনার অ্যাকাউন্টটি সাময়িকভাবে বন্ধ করা হয়েছে।</p></div>' +
      '<div class="auth-panel"><div class="card" style="text-align:center;padding:22px">' +
      '<div class="earn-icon" style="margin:0 auto 12px;background:linear-gradient(135deg,#e5484d,#ff8a8a)">' + ic('shield') + '</div>' +
      '<div style="font-weight:700;font-size:16px;margin-bottom:6px">অ্যাকাউন্ট সাসপেন্ডেড</div>' +
      '<div style="font-size:13.5px;color:var(--muted)">' + esc(msg) + '</div>' +
      '<button class="btn line block" style="margin-top:16px" data-act="support">সাপোর্টে যোগাযোগ করুন</button>' +
      '<button class="btn ghost block" style="margin-top:9px" data-act="auth-mode" data-mode="login">লগইন পেজে ফিরে যান</button>' +
      '</div></div>';
  }

  /* ---------------- app shell ---------------- */

  async function enterApp() {
    $('#auth').classList.add('hidden');
    $('#phone').classList.remove('hidden');
    renderHeader();
    renderNav();
    await setTab(S.tab || 'home');
  }

  function renderHeader() {
    const c = S.cfg;
    $('#appHeader').innerHTML =
      '<button class="icon-btn" data-act="support" aria-label="সাপোর্ট">' + ic('support') + '</button>' +
      '<div class="brand"><img src="/favicon.svg" class="brand-logo" alt=""><span class="brand-name">' + esc(c.site_name) + '</span>' +
      '<span class="brand-ver">' + esc(c.site_version) + '</span></div>' +
      '<button class="icon-btn" data-act="notifications" aria-label="নোটিফিকেশন">' + ic('bell') +
      (S.unread > 0 ? '<span class="badge">' + (S.unread > 9 ? '9+' : S.unread) + '</span>' : '') + '</button>';
  }

  const NAV = [
    { id: 'home', label: 'হোম', icon: 'home' },
    { id: 'wallet', label: 'ওয়ালেট', icon: 'wallet' },
    { id: 'tasks', label: 'টাস্ক', icon: 'task', center: true },
    { id: 'products', label: 'প্রোডাক্ট', icon: 'grid' },
    { id: 'profile', label: 'প্রোফাইল', icon: 'user' },
  ];

  function renderNav() {
    $('#nav').innerHTML = NAV.map((n) =>
      n.center
        ? '<button class="nav-item nav-task ' + (S.tab === n.id ? 'on' : '') + '" data-act="tab" data-tab="' + n.id + '">' +
          '<span class="circle">' + ic(n.icon) + '</span><span>' + n.label + '</span></button>'
        : '<button class="nav-item ' + (S.tab === n.id ? 'on' : '') + '" data-act="tab" data-tab="' + n.id + '">' +
          ic(n.icon) + '<span>' + n.label + '</span></button>'
    ).join('');
  }

  async function setTab(tab) {
    S.tab = tab;
    renderNav();
    window.scrollTo({ top: 0 });
    await loadTab(tab);
  }

  const loadingHTML = () => '<div class="loading-screen"><span class="spinner"></span><span>লোড হচ্ছে…</span></div>';

  async function loadTab(tab) {
    const view = $('#view');
    view.innerHTML = loadingHTML();
    try {
      if (tab === 'home') {
        S.data.home = await api('/api/home');
        S.me = S.me || {};
        S.me.balances = S.data.home.balances;
        view.innerHTML = homeHTML();
        initCarousel();
      } else if (tab === 'wallet') {
        S.data.wallet = await api('/api/wallet');
        view.innerHTML = walletHTML();
      } else if (tab === 'tasks') {
        S.data.tasks = await api('/api/tasks');
        view.innerHTML = tasksHTML();
      } else if (tab === 'products') {
        const [p, me] = await Promise.all([api('/api/plans'), api('/api/me')]);
        S.plans = p.plans || [];
        S.me = me.user;
        S.data.orders = me.orders || [];
        S.unread = me.unread_notifications || 0;
        renderHeader();
        view.innerHTML = productsHTML();
      } else if (tab === 'profile') {
        const me = await api('/api/me');
        S.me = me.user;
        S.data.me = me;
        S.unread = me.unread_notifications || 0;
        renderHeader();
        view.innerHTML = profileHTML();
      }
    } catch (e) {
      if (!e.handled) view.innerHTML = '<div class="empty">' + esc(e.message || 'লোড করা যায়নি') + '</div>';
    }
  }

  const refresh = () => loadTab(S.tab);

  /* ---------------- home ---------------- */

  function homeHTML() {
    const c = S.cfg;
    const t = c.texts || {};
    const d = S.data.home;
    const bal = d.balances;
    const link = location.origin + '/?ref=' + d.ref_code;
    const bigAmt = S.cur === 'BDT' ? fmtBDT(bal.total) : '≈ ' + fmtUSDT(bal.total);
    const latest = (c.notices || [])[0];

    const slides =
      '<div class="slide event-card">' +
      '<span class="pill yellow">' + esc(t.home_event_badge || 'EVENT') + '</span>' +
      '<div class="date">' + ic('calendar') + ' চলতি ইভেন্ট · ' + fmtDate(new Date().toISOString()) + '</div>' +
      '<h3>' + esc(t.home_event_title || '') + '</h3>' +
      '<p>' + esc(t.home_event_sub || '') + '</p>' +
      '</div>' +
      '<div class="slide"><img src="' + esc(c.banner || '/banner-default.svg') + '" alt="Event banner" onerror="this.src=\'/banner-default.svg\'"></div>' +
      (latest
        ? '<div class="slide event-card"><span class="pill">নোটিশ</span><div class="date">' + fmtDate(latest.created_at) + '</div>' +
          '<h3>' + esc(latest.title) + '</h3><p>' + esc(String(latest.body || '').slice(0, 120)) + (String(latest.body || '').length > 120 ? '…' : '') + '</p></div>'
        : '<div class="slide event-card"><span class="pill">সাপোর্ট</span><h3>' + esc(c.support_subtitle || 'সাপোর্টে যোগাযোগ করুন') + '</h3>' +
          '<p>' + esc(t.support_note || '') + '</p><button class="btn small glow" data-act="support" style="width:fit-content">' + ic('support') + ' সাপোর্ট</button></div>');

    return (
      '<div class="carousel" id="homeCarousel">' + slides + '</div>' +
      '<div class="dots" id="homeDots"><i class="on"></i><i></i><i></i></div>' +

      '<div class="asset-card">' +
      '<div class="asset-top"><span class="asset-label">' + ic('shield') + 'TOTAL ASSETS</span>' +
      '<div class="cur-toggle"><button class="' + (S.cur === 'BDT' ? 'on' : '') + '" data-act="cur" data-cur="BDT">BDT</button>' +
      '<button class="' + (S.cur === 'USDT' ? 'on' : '') + '" data-act="cur" data-cur="USDT">USDT</button></div></div>' +
      '<div class="asset-amount">' + bigAmt + '</div>' +
      '<div class="asset-sub">' + esc(t.home_asset_sub || '') + '</div>' +
      '<div class="asset-watermark">' + ic('coin') + '</div>' +
      '</div>' +

      '<div class="stat-row">' +
      '<div class="stat-card"><div class="stat-label">' + esc(t.home_available || 'AVAILABLE') + '</div><div class="stat-value">' + fmtBDT(bal.main) + '</div>' + ic('wallet') + '</div>' +
      '<div class="stat-card"><div class="stat-label">' + esc(t.home_salary || 'SALARY') + '</div><div class="stat-value">' + fmtBDT(bal.salary) + '</div>' + ic('trend') + '</div>' +
      '<div class="stat-card"><div class="stat-label">' + esc(t.home_referral || 'REFERRAL') + '</div><div class="stat-value">' + fmtBDT(bal.referral) + '</div>' + ic('users') + '</div>' +
      '</div>' +

      '<div class="fixed-card">' +
      '<div class="fixed-head"><h4>' + esc(t.home_fixed_title || 'FIXED DEPOSIT BALANCE') + '</h4>' +
      '<span class="pill">' + esc(c.fixed_unlock_days) + ' Days</span></div>' +
      '<div class="fixed-amount">' + fmtBDT(bal.fixed) + '</div>' +
      '<div class="dashed"></div>' +
      '<div class="fixed-note">' + ic('lock') + '<span>' + esc(String(t.home_fixed_note || '').replace('{days}', c.fixed_unlock_days)) + '</span></div>' +
      '</div>' +

      '<div class="affiliate">' +
      '<h4>' + esc(t.home_affiliate_title || 'Earn More With Affiliate') + '</h4>' +
      '<div class="code-pill">' + ic('gift') + '<span id="refCode">' + esc(d.ref_code) + '</span></div>' +
      '<div class="link-box"><input readonly value="' + esc(link) + '" id="refLink">' +
      '<button class="btn small ghost" data-act="copy" data-val="' + esc(link) + '">' + ic('copy') + ' COPY</button></div>' +
      '</div>' +

      '<button class="daily-row" data-act="tab" data-tab="wallet">' +
      '<span class="lbl">' + esc(t.home_daily_earning || 'আজকের আর্নিং দেখুন') + '</span>' +
      '<span class="val">' + fmtBDT(d.today_earning) + ic('chevron') + '</span></button>' +

      '<div class="info-note">' + ic('info') + '<span>' + esc(t.home_leaderboard_note || '') + '</span></div>'
    );
  }

  function initCarousel() {
    const car = $('#homeCarousel');
    const dots = $('#homeDots');
    if (!car || !dots) return;
    car.addEventListener('scroll', () => {
      const idx = Math.round(car.scrollLeft / Math.max(1, car.clientWidth));
      [...dots.children].forEach((d, i) => d.classList.toggle('on', i === idx));
    });
  }

  /* ---------------- wallet ---------------- */

  function historyRow(h) {
    return (
      '<div class="list-row"><div class="date-icon">' + ic('calendar') + '</div>' +
      '<div class="main"><div class="t">' + fmtDate(h.day) + '</div><div class="s">আর্নিং</div></div>' +
      '<div class="amt">' + fmtBDT(h.amount) + '</div></div>'
    );
  }

  function walletHTML() {
    const w = S.data.wallet;
    const b = w.balances;
    const t = S.cfg.texts || {};
    const history = w.history || [];
    const payments = w.payments || [];
    const withdrawals = w.withdrawals || [];
    const board = w.leaderboard || [];

    return (
      '<div class="page-head"><h2>Wallet</h2>' +
      '<button class="icon-btn" data-act="refresh" aria-label="রিফ্রেশ">' + ic('refresh') + '</button></div>' +

      '<div class="assets-card">' +
      '<div class="row"><div><h4>TOTAL ASSETS</h4><div class="big">' + fmtBDT(b.total) + '</div>' +
      '<div style="font-size:11.5px;color:#9fd0c3;margin-top:4px">≈ ' + fmtUSDT(b.total) + ' (১ USDT = ৳' + S.cfg.usdt_rate + ')</div></div>' +
      '<button class="withdraw-pill" data-act="withdraw">' + ic('send') + ' CASHOUT</button></div>' +
      '<div class="grid2">' +
      '<div class="glass"><div class="lbl">MAIN BALANCE</div><div class="val">' + fmtBDT(b.main) + '</div></div>' +
      '<div class="glass"><div class="lbl">FIXED DEPOSIT</div><div class="val">' + fmtBDT(b.fixed) + '</div></div>' +
      '<div class="glass"><div class="lbl">SALARY</div><div class="val">' + fmtBDT(b.salary) + '</div></div>' +
      '<div class="glass"><div class="lbl">REFERRAL</div><div class="val">' + fmtBDT(b.referral) + '</div></div>' +
      '</div></div>' +

      '<div class="section-title">আজকের আয়</div>' +
      '<div class="white-grid">' +
      '<div class="card accent"><div class="lbl">আজকের আয়</div><div class="val green">' + fmtBDT(w.today_earning) + '</div></div>' +
      '<div class="card"><div class="lbl">মোট সম্পদ</div><div class="val">' + fmtBDT(b.total) + '</div></div>' +
      '</div>' +

      '<div class="section-title">' + ic('coin') + 'আজকের আর্নিং দেখুন</div>' +
      '<div class="card earn-card" style="padding:13px">' +
      '<div class="earn-icon">' + ic('clock') + '</div>' +
      '<div><div class="lbl">আজকের আয়</div><div class="val">' + fmtBDT(w.today_earning) + '</div></div>' +
      '<button class="btn small ghost" style="margin-left:auto" data-act="records" data-kind="ledger">হিস্টোরি</button>' +
      '</div>' +

      '<div class="section-title">' + ic('coin') + 'Payment & Withdraw Records</div>' +
      '<div class="rec-chips">' +
      '<button class="rec-chip" data-act="records" data-kind="payments">' + ic('coin') + '<span>পেমেন্ট</span><b>' + payments.length + '</b></button>' +
      '<button class="rec-chip" data-act="records" data-kind="withdrawals">' + ic('send') + '<span>উইথড্র</span><b>' + withdrawals.length + '</b></button>' +
      '<button class="rec-chip" data-act="records" data-kind="ledger">' + ic('calendar') + '<span>আর্নিং</span><b>' + history.length + '</b></button>' +
      '</div>' +
      '<div class="card list-card">' +
      ((payments.length || withdrawals.length)
        ? payments.map((p) =>
            '<div class="list-row"><div class="date-icon">' + ic('coin') + '</div>' +
            '<div class="main"><div class="t">' + (p.purpose === 'activation' ? 'অ্যাক্টিভেশন' : 'প্ল্যান পেমেন্ট') + ' · ' + fmtBDT(p.amount) + '</div>' +
            '<div class="s">' + esc(String(p.method || '').toUpperCase()) + ' · TrxID: ' + esc(p.trx_id) + ' · ' + fmtDate(p.created_at) + '</div></div>' +
            '<div>' + statusPill(p.status) + '</div></div>'
          ).join('') +
          withdrawals.map((w) =>
            '<div class="list-row"><div class="date-icon">' + ic('send') + '</div>' +
            '<div class="main"><div class="t">উইথড্র · ' + fmtBDT(w.amount) + '</div>' +
            '<div class="s">' + esc(String(w.method || '').toUpperCase()) + ' · ' + esc(w.number) + ' · ' + fmtDate(w.created_at) + '</div></div>' +
            '<div>' + statusPill(w.status) + '</div></div>'
          ).join('') +
          '<div class="rec-more"><button class="btn small ghost" data-act="records" data-kind="payments">সব পেমেন্ট</button>' +
          '<button class="btn small ghost" data-act="records" data-kind="withdrawals">সব উইথড্র</button></div>'
        : '<div class="empty">এখনো কোনো পেমেন্ট বা উইথড্র রেকর্ড নেই।</div>') +
      '</div>' +

      '<div class="section-title">' + ic('trend') + 'HISTORY (আর্নিং)</div>' +
      '<div class="card list-card">' +
      (history.length ? history.map(historyRow).join('') : '<div class="empty">কোনো আর্নিং হিস্টোরি নেই।</div>') +
      '</div>' +

      '<div class="section-title crown">' + ic('crown') + 'LEADERBOARD</div>' +
      (board.length
        ? board.map((r) =>
            '<div class="leader ' + (r.rank === 1 ? 'first' : '') + '">' +
            '<div class="avatar">' + ic('user') + '</div>' +
            '<div><div class="name">' + esc(r.username) + (r.is_active ? ic('badge') : '') + '</div><div class="sub">RANK #' + r.rank + '</div></div>' +
            '<div class="badge-amt">' + fmtBDT(r.total) + '</div></div>'
          ).join('')
        : '<div class="empty">লিডারবোর্ড এখনো খালি।</div>') +
      '<div class="info-note">' + ic('info') + '<span>' + esc(t.home_leaderboard_note || '') + '</span></div>'
    );
  }

  /* ---------------- tasks ---------------- */

  function tasksHTML() {
    const d = S.data.tasks;
    const t = S.cfg.texts || {};
    const pct = d.total_count ? Math.round((d.done_count / d.total_count) * 100) : 0;
    return (
      '<div class="progress-card">' +
      '<div class="row"><div><h4>প্রতিদিনের আয়</h4><div class="amt">' + fmtBDT(d.earned_today) + ' / ' + fmtBDT(d.daily_total) + '</div></div>' +
      '<div class="cnt">' + d.done_count + ' / ' + d.total_count + ' টাস্ক</div></div>' +
      '<div class="progress-track"><span style="width:' + pct + '%"></span></div>' +
      '</div>' +
      '<div class="section-sub" style="margin-top:10px">' + esc(String(t.task_subtitle || '').replace('{total}', num(d.daily_total))) + '</div>' +
      (!d.is_active
        ? '<div class="card" style="border:1.5px solid #fde9bf;background:#fffaf0">' +
          '<div style="display:flex;gap:9px;align-items:flex-start">' + ic('lock') +
          '<div><div style="font-weight:700;font-size:14px">অ্যাকাউন্ট এখনো অ্যাক্টিভ নয়</div>' +
          '<div style="font-size:12.5px;color:var(--muted)">টাস্ক করে আয় শুরু করতে ৳' + num(S.cfg.activation_fee) + ' দিয়ে অ্যাক্টিভ করুন।</div></div></div>' +
          '<button class="btn glow block" style="margin-top:11px" data-act="activate">' + ic('shield') + ' অ্যাক্টিভ করুন</button></div>'
        : '') +
      (d.tasks && d.tasks.length
        ? d.tasks.map((task) =>
            '<div class="task-card ' + (task.done ? 'done' : '') + '">' +
            '<div class="ic">' + ic(task.done ? 'check' : 'task') + '</div>' +
            '<div><div class="t">' + esc(task.title) + '</div><div class="s">' + esc(task.description || '') + '</div></div>' +
            '<div class="right"><span class="reward">+ ' + fmtBDT(task.reward) + '</span>' +
            (task.done
              ? '<span class="pill green">' + ic('check') + ' ' + esc(t.task_done || 'সম্পন্ন') + '</span>'
              : '<button class="btn small glow" data-act="task" data-id="' + task.id + '" ' + (d.is_active ? '' : 'disabled') + '>শুরু করুন</button>') +
            '</div></div>'
          ).join('')
        : '<div class="empty">' + esc(t.task_empty || 'কোনো টাস্ক নেই।') + '</div>') +
      '<div class="info-note">' + ic('info') + '<span>প্রতিটি টাস্ক দিনে একবারই করা যায় — একই টাস্ক দুবার করলে রিওয়ার্ড যোগ হয় না।</span></div>'
    );
  }

  async function completeTask(taskId) {
    try {
      const res = await api('/api/tasks/' + taskId + '/complete', { method: 'POST' });
      S.data.tasks = res.tasks;
      if (S.me && S.me.balances) S.me.balances = res.balances;
      $('#view').innerHTML = tasksHTML();
      toast('টাস্ক সম্পন্ন! + ' + fmtBDT(res.reward) + ' যোগ হয়েছে 🎉');
    } catch (e) {
      if (!e.handled) {
        toast(e.message, true);
        if (e.status === 403 || e.status === 409) refresh();
      }
    }
  }

  /* ---------------- products ---------------- */

  function productsHTML() {
    const c = S.cfg;
    const t = c.texts || {};
    const active = (S.data.orders || []).filter((o) => o.status === 'active');
    const isActive = !!(S.me && S.me.is_active);

    const activeCards = active.map((o) => {
      const start = new Date(o.started_at || Date.now()).getTime();
      const end = new Date(o.expires_at || Date.now()).getTime();
      const total = Math.max(1, end - start);
      const passed = Math.min(total, Math.max(0, Date.now() - start));
      const pct = Math.round((passed / total) * 100);
      const leftDays = Math.max(0, Math.ceil((end - Date.now()) / 86400000));
      return (
        '<div class="plan-card">' +
        '<div class="plan-head"><div class="plan-thumb">' + ic('trend') + '</div>' +
        '<div><h3>' + esc(o.name) + '</h3>' +
        '<div style="font-size:12px;color:var(--muted)">চলমান · মেয়াদ ' + o.duration_days + ' দিন · বাকি ' + leftDays + ' দিন</div></div>' +
        '<span class="pill green" style="margin-left:auto">ACTIVE</span></div>' +
        '<div class="plan-inner"><div class="lbl">ডেইলি ইনকাম</div><div class="v">' + fmtBDT(o.daily_income) + '</div>' +
        '<div class="s">মোট রিটার্ন: ' + fmtBDT(o.daily_income * o.duration_days) + '</div></div>' +
        '<div class="plan-progress"><div class="row"><span>অগ্রগতি</span><span>' + pct + '%</span></div>' +
        '<div class="track"><span style="width:' + pct + '%"></span></div></div>' +
        '</div>'
      );
    }).join('');

    const planCards = (S.plans || []).map((p) => {
      const left = Number(p.stock) > 0 ? Math.max(0, Number(p.stock) - Number(p.sold)) : null;
      const soldOut = left !== null && left <= 0;
      return (
        '<div class="plan-card" data-plan-card="' + p.id + '">' +
        '<span class="pill yellow">' + esc(p.badge || p.code || 'PLAN') + '</span>' +
        '<div class="plan-head"><div class="plan-thumb">' + ic('trend') + '</div>' +
        '<div><h3>' + esc(p.name) + '</h3>' +
        '<div style="font-size:12px;color:var(--muted)">' + esc(p.code || '') + ' · ' + esc(String(t.product_duration || 'প্যাকেজের মেয়াদ: {days} দিন').replace('{days}', p.duration_days)) + '</div></div>' +
        '<div class="plan-price" style="margin:0 0 0 auto"><span class="p">' + fmtBDT(p.price) + '</span></div></div>' +
        '<div class="plan-inner"><div class="lbl">' + esc(t.product_daily || 'ডেইলি ফিক্সড ইনকাম') + '</div>' +
        '<div class="v">' + fmtBDT(p.daily_income) + '</div>' +
        '<div class="s">' + esc(t.product_one_time || 'এককালীন মূল্য') + ': ' + fmtBDT(p.price) + ' · ' + esc(p.duration_days) + ' দিন</div></div>' +
        (left !== null
          ? '<div class="plan-progress"><div class="row"><span>' + esc(t.product_remaining || 'বাকি আছে') + '</span>' +
            '<span>' + left + ' / ' + p.stock + '</span></div>' +
            '<div class="track"><span style="width:' + Math.round(((Number(p.stock) - left) / Math.max(1, Number(p.stock))) * 100) + '%"></span></div></div>'
          : '') +
        (soldOut
          ? '<button class="btn line block" disabled>স্টক শেষ</button>'
          : isActive
            ? '<button class="btn glow block" data-act="order" data-plan="' + p.id + '" data-amount="' + p.price + '" data-name="' + esc(p.name) + '">' + ic('coin') + ' ' + esc(t.product_buy || 'অর্ডার করুন') + '</button>'
            : '<button class="btn line block" data-act="activate">আগে অ্যাক্টিভ করুন</button>') +
        '</div>'
      );
    }).join('');

    return (
      '<div class="page-head"><h2>Product</h2>' +
      '<button class="icon-btn" data-act="refresh" aria-label="রিফ্রেশ">' + ic('refresh') + '</button></div>' +
      (activeCards ? '<div class="section-title">' + ic('clock') + 'আমার চলমান প্ল্যান</div>' + activeCards : '') +
      '<div class="cat-title"><i></i>SHORT TERM<i></i></div>' +
      (planCards || '<div class="empty">এখনো কোনো প্ল্যান যোগ করা হয়নি।</div>') +
      '<div class="dash-note">' + ic('info') + '<span>' + esc(t.product_info || '') + '</span></div>'
    );
  }

  /* ---------------- profile ---------------- */

  function profileHTML() {
    const me = S.data.me;
    const u = me.user;
    const c = S.cfg;
    const t = c.texts || {};
    const net = me.network || { total: 0, active: 0, inactive: 0 };
    const totalRevenue = u.balances ? u.balances.total : 0;
    const refPct = net.total ? Math.round((net.active / net.total) * 100) : 0;

    const menu = (act, kind, icon, bg, title, sub) =>
      '<button class="menu-item" data-act="' + act + '" ' + (kind ? 'data-kind="' + kind + '"' : '') + '>' +
      '<span class="mi" style="background:' + bg + '">' + ic(icon) + '</span>' +
      '<span><span class="t" style="display:block">' + title + '</span><span class="s">' + sub + '</span></span>' +
      '<span class="chev">' + ic('chevron') + '</span></button>';

    return (
      '<div class="page-head"><h2>প্রোফাইল</h2>' +
      '<button class="icon-btn" data-act="refresh" aria-label="রিফ্রেশ">' + ic('refresh') + '</button></div>' +

      '<div class="profile-card">' +
      '<div class="profile-top">' +
      '<div class="avatar-lg ' + (u.is_active ? '' : 'offline') + '">' + ic('user') + '</div>' +
      '<div><h3>' + esc(u.username) + '</h3>' +
      '<div class="uname">' + esc(u.mobile) + ' · @' + esc(u.username) + '</div></div>' +
      '<button class="edit-btn" data-act="profile-info" aria-label="তথ্য">' + ic('edit') + '</button>' +
      '</div>' +

      '<div class="tag-row">' +
      '<span class="pill blue">UID: ' + esc(u.uid) + '</span>' +
      '<span class="pill gray">' + ic('calendar') + ' যোগদান: ' + fmtDate(u.created_at) + '</span>' +
      (u.referred_by ? '<span class="pill">রেফার: @' + esc(u.referred_by) + '</span>' : '') +
      '<span class="pill ' + (u.is_active ? 'green' : 'red') + '">' + (u.is_active ? 'ACTIVE' : 'INACTIVE') + '</span>' +
      '</div>' +

      (!u.is_active
        ? '<button class="btn glow block" style="margin-top:13px" data-act="activate">' + ic('shield') + ' ' + esc(t.activate_button || 'অ্যাক্টিভ করুন') + ' — ' + fmtBDT(c.activation_fee) + '</button>'
        : '') +

      '<div class="status-grid">' +
      '<div class="status-box"><div class="lbl">' + ic('coin') + ' TOTAL REVENUE</div><div class="v">' + fmtBDT(totalRevenue) + '</div>' +
      '<button class="btn small ghost" style="margin-top:9px;width:100%" data-act="withdraw">' + ic('send') + ' CASHOUT</button></div>' +
      '<div class="status-box"><div class="lbl">' + ic('shield') + ' অ্যাকাউন্ট স্ট্যাটাস</div><div class="v ' + (u.is_active ? 'active' : '') + '">' +
      (u.is_active ? 'ACTIVE' : 'INACTIVE') + '</div><div style="font-size:12px;color:var(--muted);margin-top:4px">' +
      (u.is_active ? 'সব ফিচার চালু আছে' : '৳' + num(c.activation_fee) + ' দিয়ে চালু করুন') + '</div></div>' +
      '</div>' +

      '<div class="ref-banner"><div class="row"><span>মোট রেফারেল</span><span>' + net.total + ' জন</span></div>' +
      '<div class="track"><span style="width:' + refPct + '%"></span></div>' +
      '<div style="display:flex;gap:12px;margin-top:7px;font-size:12px;font-weight:600;color:#3a5aa3">' +
      '<span>অ্যাক্টিভ: ' + net.active + '</span><span>নট অ্যাক্টিভ: ' + net.inactive + '</span></div></div>' +
      '</div>' +

      '<div class="section-title">' + ic('wallet') + 'ফিনান্সিয়াল ও গ্রোথ</div>' +
      '<div class="menu-card">' +
      menu('wallet-info', '', 'support', '#2f6fed', 'bKash / Nagad Wallet', 'পেমেন্ট নম্বর ও USDT ঠিকানা দেখুন') +
      menu('withdraw', '', 'send', '#0d9488', 'উইথড্র', 'মেইন ব্যালেন্স থেকে টাকা উত্তোলন') +
      menu('records', 'withdrawals', 'clock', '#d97706', 'Withdraw Records', 'উইথড্র রিকোয়েস্টের হিস্টোরি') +
      menu('network', '', 'users', '#7c3aed', 'My Network', 'অ্যাক্টিভ: ' + net.active + ' · নট অ্যাক্টিভ: ' + net.inactive) +
      menu('records', 'payments', 'coin', '#db2777', 'Payment Records', 'জমা দেওয়া পেমেন্টের হিস্টোরি') +
      menu('records', 'ledger', 'trend', '#059669', 'Earning Records', 'كل আর্নিং ও লেনদেন') +
      menu('referral', '', 'gift', '#f59e0b', 'Referral', 'রেফারেল কোড ও লিংক শেয়ার করুন') +
      '</div>' +

      '<div class="section-title">' + ic('shield') + 'Others</div>' +
      '<div class="menu-card">' +
      menu('admin', '', 'shield', '#0b1f3a', 'Admin Panel', 'শুধুমাত্র অ্যাডমিনের জন্য') +
      menu('logout', '', 'logout', '#e5484d', 'Logout', 'নিরাপদে লগআউট করুন') +
      '</div>'
    );
  }

  /* ---------------- sheets ---------------- */

  function openSheet(title, html, after) {
    const root = $('#sheetRoot');
    root.innerHTML =
      '<div class="sheet-backdrop"><div class="sheet" role="dialog" aria-modal="true">' +
      '<div class="sheet-head"><h3>' + title + '</h3><button class="sheet-close" data-act="close-sheet" aria-label="বন্ধ">' + ic('x') + '</button></div>' +
      '<div id="sheetBody">' + html + '</div></div></div>';
    if (after) after();
  }

  function closeSheet() {
    const root = $('#sheetRoot');
    if (root) root.innerHTML = '';
  }

  function openSupport() {
    const c = S.cfg;
    const t = c.texts || {};
    const html =
      '<div class="card" style="text-align:center;background:#f6fdfa;border:1.5px dashed #bfe0d3">' +
      '<div class="earn-icon" style="margin:0 auto 10px">' + ic('support') + '</div>' +
      '<div style="font-weight:700;font-size:15.5px">' + esc(c.support_subtitle || 'সাপোর্টে যোগাযোগ করুন') + '</div>' +
      '<div style="font-size:13px;color:var(--muted);margin-top:5px">' + esc(t.support_note || '') + '</div>' +
      (c.telegram_link
        ? '<a class="btn glow block" style="margin-top:14px" href="' + esc(c.telegram_link) + '" target="_blank" rel="noopener">' + ic('send') + ' টেলিগ্রাম সাপোর্টে যান</a>'
        : '<div class="empty">টেলিগ্রাম সাপোর্ট লিংক এখনো সেট করা হয়নি। অ্যাডমিন প্যানেল → Settings থেকে যোগ করুন।</div>') +
      '</div>';
    openSheet('সাপোর্ট', html);
  }

  async function openNotifications() {
    openSheet('নোটিফিকেশন', loadingHTML());
    try {
      const res = await api('/api/notifications');
      const list = res.notifications || [];
      const html = list.length
        ? list.map((n) =>
            '<div class="notice-item ' + (n.is_read ? '' : 'unread') + '">' +
            '<h4>' + esc(n.title) + '</h4>' +
            '<div style="font-size:11.5px;color:var(--muted);margin-bottom:5px">' + fmtDateTime(n.created_at) + '</div>' +
            '<p>' + esc(n.body || '') + '</p>' +
            (n.image ? '<img src="' + esc(n.image) + '" alt="">' : '') + '</div>'
          ).join('')
        : '<div class="empty">কোনো নোটিফিকেশন নেই।</div>';
      openSheet('নোটিফিকেশন', html);
      if (S.unread > 0) {
        await api('/api/notifications/read', { method: 'POST' });
        S.unread = 0;
        renderHeader();
      }
    } catch (e) {
      if (!e.handled) openSheet('নোটিফিকেশন', '<div class="empty">' + esc(e.message) + '</div>');
    }
  }

  function paymentMethods() {
    const c = S.cfg;
    const out = [];
    if (c.bkash_number) out.push('bkash');
    if (c.nagad_number) out.push('nagad');
    if (c.usdt_enabled && c.usdt_address) out.push('usdt');
    return out;
  }

  function openPayment(opts) {
    const methods = paymentMethods();
    if (!methods.length) {
      openSheet('পেমেন্ট', '<div class="empty">পেমেন্ট নম্বর এখনো সেট করা হয়নি। বিকাশ/নগদ নম্বর বা USDT ঠিকানা যোগ হলে এখানে দেখাবে।</div>' +
        '<button class="btn glow block" data-act="support">' + ic('support') + ' সাপোর্টে যোগাযোগ করুন</button>');
      return;
    }
    S.pay = Object.assign({ method: methods[0] }, opts);
    renderPaymentSheet();
  }

  function renderPaymentSheet() {
    const c = S.cfg;
    const t = c.texts || {};
    const p = S.pay;
    const methods = paymentMethods();
    const isUsdt = p.method === 'usdt';
    const target = isUsdt ? c.usdt_address : p.method === 'bkash' ? c.bkash_number : c.nagad_number;
    const usdtAmt = Number((p.amount / (c.usdt_rate || 120)).toFixed(2));

    const tabs = methods.map((m) =>
      '<button class="' + (p.method === m ? 'on' : '') + '" data-act="pay-method" data-method="' + m + '">' +
      (m === 'bkash' ? 'বিকাশ' : m === 'nagad' ? 'নগদ' : 'USDT') + '</button>'
    ).join('');

    const html =
      '<div class="copy-box"><div><div class="k">' + esc(p.title || 'পেমেন্ট') + '</div><div class="v">' + fmtBDT(p.amount) + '</div></div>' +
      '<span class="pill">' + (p.method === 'usdt' ? 'TRC20' : 'সেন্ড মানি') + '</span></div>' +
      '<div class="method-tabs">' + tabs + '</div>' +
      '<div class="copy-box"><div style="min-width:0"><div class="k">' + (isUsdt ? 'USDT (TRC20) ঠিকানা' : p.method === 'bkash' ? 'বিকাশ নম্বর' : 'নগদ নম্বর') + '</div>' +
      '<div class="v" style="word-break:break-all;font-size:' + (isUsdt ? '13px' : '17px') + '">' + esc(target) + '</div></div>' +
      '<button class="btn small ghost" data-act="copy" data-val="' + esc(target) + '">' + ic('copy') + '</button></div>' +
      (isUsdt
        ? '<div class="helper" style="margin-bottom:10px">পাঠাতে হবে ≈ <b>' + usdtAmt + ' USDT</b> (১ USDT = ৳' + c.usdt_rate + ')</div>'
        : '<div class="helper" style="margin-bottom:10px">উপরের নম্বরে <b>' + fmtBDT(p.amount) + '</b> সেন্ড মানি করুন।</div>') +
      '<div class="field"><label>' + (isUsdt ? 'প্রেরকের ওয়ালেট ঠিকানা (ঐচ্ছিক)' : 'যে নম্বর থেকে টাকা পাঠিয়েছেন') + '</label>' +
      '<div class="input-wrap">' + ic('send') + '<input id="paySender" placeholder="' + (isUsdt ? 'T...' : '01XXXXXXXXX') + '" maxlength="' + (isUsdt ? '48' : '11') + '"></div></div>' +
      '<div class="field"><label>TrxID</label><div class="input-wrap">' + ic('hash') +
      '<input id="payTrx" placeholder="যেমন: 9F7K2LQX12" maxlength="60"></div></div>' +
      '<div class="warn-box">' + ic('info') + '<span>' + esc(t.payment_warning || '') + '</span></div>' +
      '<button class="btn glow block" data-act="pay-submit">পেমেন্ট জমা দিন</button>' +
      '<div class="helper" style="text-align:center;margin-top:8px">জমা দিলে অ্যাডমিন যাচাই করে অনুমোদন করবেন।</div>';

    openSheet('পেমেন্ট পদ্ধতি', html);
  }

  async function submitPayment(btn) {
    const p = S.pay;
    if (!p) return;
    const trx = ($('#payTrx') || {}).value ? $('#payTrx').value.trim() : '';
    const sender = ($('#paySender') || {}).value ? $('#paySender').value.trim() : '';
    if (trx.length < 6) return toast('সঠিক TrxID দিন (কমপক্ষে ৬ অক্ষর)', true);
    if (p.method !== 'usdt' && !/^01\d{9}$/.test(sender)) return toast('যে নম্বর থেকে টাকা পাঠিয়েছেন সেই সঠিক ১১ ডিজিটের নম্বর দিন', true);
    await withBtn(btn, async () => {
      await api('/api/payments', {
        method: 'POST',
        body: { purpose: p.purpose, plan_id: p.planId || null, method: p.method, trx_id: trx, sender_number: sender },
      });
      closeSheet();
      toast('পেমেন্ট জমা হয়েছে! অ্যাডমিন যাচাই করে অনুমোদন করবেন।');
      await refresh();
    });
  }

  function openActivate() {
    const c = S.cfg;
    const t = c.texts || {};
    const fee = Number(c.activation_fee || 0);
    const main = S.me && S.me.balances ? Number(S.me.balances.main || 0) : 0;
    const canUseBal = main >= fee;
    const html =
      '<div class="card" style="background:#f6fdfa;border:1.5px dashed #bfe0d3">' +
      '<div class="copy-box" style="margin:0 0 10px"><div><div class="k">অ্যাক্টিভেশন ফি</div><div class="v">' + fmtBDT(fee) + '</div></div>' +
      '<span class="pill">' + (c.referral_bonus ? 'রেফার বোনাস ' + fmtBDT(c.referral_bonus) : 'ACTIVATION') + '</span></div>' +
      '<div style="font-size:13px;color:var(--muted)">' + esc(String(t.activate_note || '').replace('{fee}', num(fee))) + '</div></div>' +
      '<div class="section-title">' + ic('wallet') + 'ব্যালেন্স থেকে</div>' +
      '<div class="statement"></div>' +
      '<div class="copy-box"><div><div class="k">আপনার মেইন ব্যালেন্স</div><div class="v">' + fmtBDT(main) + '</div></div>' +
      '<button class="btn small glow" data-act="activate-balance" ' + (canUseBal ? '' : 'disabled') + '>' + ic('shield') + ' অ্যাক্টিভ করুন</button></div>' +
      (canUseBal ? '' : '<div class="helper" style="margin:-4px 0 10px">ব্যালেন্সে ৳' + num(fee) + ' নেই — বিকাশ/নগদ/USDT দিয়ে পেমেন্ট করুন।</div>') +
      '<div class="section-title">' + ic('send') + 'সরাসরি পেমেন্ট করে</div>' +
      '<button class="btn dark block" data-act="activate-pay">' + ic('send') + ' বিকাশ / নগদ / USDT দিয়ে ' + fmtBDT(fee) + ' পেমেন্ট</button>';
    openSheet('অ্যাক্টিভেশন', html);
  }

  async function activateFromBalance(btn) {
    await withBtn(btn, async () => {
      const res = await api('/api/activate', { method: 'POST' });
      closeSheet();
      toast('অ্যাকাউন্ট অ্যাক্টিভ হয়েছে! 🎉 স্বাগতম');
      if (S.me) S.me = res.user;
      await refresh();
    });
  }

  function openWithdraw() {
    S.wd = { method: 'bkash' };
    renderWithdrawSheet();
  }

  function renderWithdrawSheet() {
    const c = S.cfg;
    const main = S.me && S.me.balances ? Number(S.me.balances.main || 0) : 0;
    const min = Number(c.min_withdraw || 0);
    const isUsdt = S.wd.method === 'usdt';
    const tabs = ['bkash', 'nagad', 'usdt'].map((m) =>
      '<button class="' + (S.wd.method === m ? 'on' : '') + '" data-act="wd-method" data-method="' + m + '">' +
      (m === 'bkash' ? 'বিকাশ' : m === 'nagad' ? 'নগদ' : 'USDT') + '</button>'
    ).join('');

    const html =
      '<div class="copy-box"><div><div class="k">উইথড্রযোগ্য মেইন ব্যালেন্স</div><div class="v">' + fmtBDT(main) + '</div></div>' +
      '<span class="pill">সর্বনিম্ন ' + fmtBDT(min) + '</span></div>' +
      '<div class="method-tabs">' + tabs + '</div>' +
      '<div class="field"><label>পরিমাণ (৳)</label><div class="input-wrap">' + ic('coin') +
      '<input id="wdAmount" type="number" inputmode="decimal" min="' + min + '" placeholder="' + min + '" value="' + (main >= min ? min : '') + '"></div></div>' +
      '<div class="field"><label>' + (isUsdt ? 'USDT (TRC20) ঠিকানা' : 'মোবাইল নম্বর (১১ ডিজিট)') + '</label>' +
      '<div class="input-wrap">' + (isUsdt ? ic('send') : ic('phone')) +
      '<input id="wdNumber" placeholder="' + (isUsdt ? 'T...' : '01XXXXXXXXX') + '" maxlength="' + (isUsdt ? '48' : '11') + '"></div></div>' +
      '<div class="warn-box">' + ic('info') + '<span>রিকোয়েস্ট দিলে টাকা ব্যালেন্স থেকে কেটে রাখা হয়। অ্যাডমিন Paid করলে সেটেল হয়; Reject করলে টাকা ফেরত আসে।</span></div>' +
      '<button class="btn glow block" data-act="wd-submit">উইথড্র রিকোয়েস্ট পাঠান</button>';

    openSheet('উইথড্র', html);
  }

  async function submitWithdraw(btn) {
    const amount = Number(($('#wdAmount') || {}).value || 0);
    const number = (($('#wdNumber') || {}).value || '').trim();
    const method = S.wd.method;
    if (!(amount > 0)) return toast('সঠিক পরিমাণ লিখুন', true);
    if (amount < Number(S.cfg.min_withdraw || 0)) return toast('সর্বনিম্ন ' + fmtBDT(S.cfg.min_withdraw) + ' উইথড্র করা যাবে', true);
    if (method === 'usdt' ? !/^T[1-9A-HJ-NP-Za-km-z]{33}$/.test(number) : !/^01\d{9}$/.test(number)) {
      return toast(method === 'usdt' ? 'সঠিক TRC20 (T...) ঠিকানা দিন' : 'সঠিক ১১ ডিজিটের মোবাইল নম্বর দিন', true);
    }
    await withBtn(btn, async () => {
      const res = await api('/api/withdrawals', { method: 'POST', body: { amount, method, number } });
      if (S.me && S.me.balances) S.me.balances = res.balances;
      closeSheet();
      toast('উইথড্র রিকোয়েস্ট পাঠানো হয়েছে');
      await refresh();
    });
  }

  const statusPill = (status) => {
    const map = {
      pending: ['yellow', 'অপেক্ষমাণ'],
      approved: ['green', 'অনুমোদিত'],
      rejected: ['red', 'বাতিল'],
      paid: ['green', 'পরিশোধিত'],
      active: ['green', 'চলমান'],
      expired: ['gray', 'শেষ'],
    };
    const [cls, label] = map[status] || ['gray', status || ''];
    return '<span class="pill ' + cls + '">' + label + '</span>';
  };

  async function openRecords(kind) {
    openSheet(kind === 'payments' ? 'Payment Records' : kind === 'withdrawals' ? 'Withdraw Records' : 'Earning Records', loadingHTML());
    try {
      let rows = [];
      if (kind === 'payments') {
        const res = await api('/api/payments/mine');
        rows = (res.payments || []).map((p) =>
          '<div class="list-row"><div class="date-icon">' + ic('coin') + '</div>' +
          '<div class="main"><div class="t">' + (p.purpose === 'activation' ? 'অ্যাক্টিভেশন' : 'প্ল্যান পেমেন্ট') + ' · ' + fmtBDT(p.amount) + '</div>' +
          '<div class="s">' + esc(String(p.method || '').toUpperCase()) + ' · TrxID: ' + esc(p.trx_id) + ' · ' + fmtDate(p.created_at) + '</div>' +
          (p.note ? '<div class="s" style="color:#b42318">' + esc(p.note) + '</div>' : '') + '</div>' +
          '<div>' + statusPill(p.status) + '</div></div>'
        );
      } else if (kind === 'withdrawals') {
        const res = await api('/api/withdrawals/mine');
        rows = (res.withdrawals || []).map((w) =>
          '<div class="list-row"><div class="date-icon">' + ic('send') + '</div>' +
          '<div class="main"><div class="t">উইথড্র · ' + fmtBDT(w.amount) + '</div>' +
          '<div class="s">' + esc(String(w.method || '').toUpperCase()) + ' · ' + esc(w.number) + ' · ' + fmtDate(w.created_at) + '</div>' +
          (w.note ? '<div class="s" style="color:#b42318">' + esc(w.note) + '</div>' : '') + '</div>' +
          '<div>' + statusPill(w.status) + '</div></div>'
        );
      } else {
        const res = await api('/api/ledger');
        rows = (res.entries || []).map((e) =>
          '<div class="list-row"><div class="date-icon">' + ic('calendar') + '</div>' +
          '<div class="main"><div class="t">' + esc(e.title || e.kind) + '</div><div class="s">' + fmtDate(e.created_at) + ' · ' + esc(e.kind) + '</div></div>' +
          '<div class="amt" style="color:' + (e.kind === 'withdraw' ? '#b42318' : 'var(--g900)') + '">' +
          (e.kind === 'withdraw' ? '- ' : '+ ') + fmtBDT(e.amount) + '</div></div>'
        );
      }
      const html = '<div class="card list-card">' + (rows.length ? rows.join('') : '<div class="empty">কোনো রেকর্ড নেই।</div>') + '</div>';
      openSheet(kind === 'payments' ? 'Payment Records' : kind === 'withdrawals' ? 'Withdraw Records' : 'Earning Records', html);
    } catch (e) {
      if (!e.handled) openSheet('রেকর্ড', '<div class="empty">' + esc(e.message) + '</div>');
    }
  }

  function openReferral() {
    const c = S.cfg;
    const t = c.texts || {};
    const code = S.me ? S.me.ref_code : '';
    const link = location.origin + '/?ref=' + code;
    const html =
      '<div class="copy-box"><div><div class="k">রেফারেল কোড</div><div class="v">' + esc(code) + '</div></div>' +
      '<button class="btn small ghost" data-act="copy" data-val="' + esc(code) + '">' + ic('copy') + ' কপি</button></div>' +
      '<div class="copy-box"><div style="min-width:0"><div class="k">রেফারেল লিংক</div>' +
      '<div class="v" style="font-size:12.5px;word-break:break-all">' + esc(link) + '</div></div>' +
      '<button class="btn small ghost" data-act="copy" data-val="' + esc(link) + '">' + ic('copy') + ' কপি</button></div>' +
      '<button class="btn glow block" data-act="share" data-val="' + esc(link) + '">' + ic('send') + ' শেয়ার করুন</button>' +
      '<div class="card" style="margin-top:12px;background:#f6fdfa;border:1.5px dashed #bfe0d3">' +
      '<div class="lbl" style="font-size:11px;color:var(--muted);font-weight:700">কিভাবে কাজ করে</div>' +
      '<div style="font-size:13px;color:var(--muted);margin-top:6px">১. আপনার লিংক দিয়ে কেউ রেজিস্টার করলে সে আপনার <b>My Network</b>-এ <b>Not Active</b> হিসেবে দেখাবে।<br>' +
      '২. সে ৳' + num(c.activation_fee) + ' অ্যাক্টিভেশন ফি দিয়ে অ্যাক্টিভ হলে আপনি <b>' + fmtBDT(c.referral_bonus) + '</b> বোনাস পাবেন এবং সে <b>Active</b> হবে।</div></div>' +
      (t.referral_title ? '<div class="helper" style="text-align:center;margin-top:8px">' + esc(t.referral_title) + '</div>' : '');
    openSheet('রেফারেল', html);
  }

  async function shareLink(link) {
    const shareData = { title: S.cfg.site_name, text: S.cfg.site_name + ' — সবুজের সাথে প্রতিদিন আয়', url: link };
    try {
      if (navigator.share) await navigator.share(shareData);
      else await copy(link);
    } catch {
      /* user cancelled */
    }
  }

  async function openNetwork() {
    openSheet('My Network', loadingHTML());
    try {
      const res = await api('/api/network');
      const list = res.list || [];
      const head =
        '<div class="white-grid" style="margin-bottom:10px">' +
        '<div class="card"><div class="lbl">মোট</div><div class="val">' + res.total + '</div></div>' +
        '<div class="card"><div class="lbl">অ্যাক্টিভ</div><div class="val green">' + res.active + '</div></div>' +
        '</div>' +
        '<div style="display:flex;gap:8px;margin-bottom:10px">' +
        '<span class="pill green">ACTIVE: ' + res.active + '</span><span class="pill gray">NOT ACTIVE: ' + res.inactive + '</span></div>';
      const rows = list.length
        ? '<div class="card list-card">' + list.map((u) =>
            '<div class="list-row"><div class="date-icon">' + ic('user') + '</div>' +
            '<div class="main"><div class="t">' + esc(u.username) + '</div><div class="s">' + esc(u.mobile) + ' · ' + fmtDate(u.created_at) + '</div></div>' +
            (u.is_active ? '<span class="pill green">Active</span>' : '<span class="pill red">Not Active</span>') + '</div>'
          ).join('') + '</div>'
        : '<div class="card"><div class="empty">আপনার রেফারেল লিংক দিয়ে এখনো কেউ রেজিস্টার করেনি।</div></div>';
      openSheet('My Network', head + rows);
    } catch (e) {
      if (!e.handled) openSheet('My Network', '<div class="empty">' + esc(e.message) + '</div>');
    }
  }

  function openWalletInfo() {
    const c = S.cfg;
    const html =
      '<div class="section-sub">পেমেন্টের সময় শুধু এই নম্বরগুলোই ব্যবহার করুন।</div>' +
      '<div class="copy-box"><div><div class="k">বিকাশ (সেন্ড মানি)</div><div class="v">' + esc(c.bkash_number || 'সেট করা হয়নি') + '</div></div>' +
      (c.bkash_number ? '<button class="btn small ghost" data-act="copy" data-val="' + esc(c.bkash_number) + '">' + ic('copy') + '</button>' : '') + '</div>' +
      '<div class="copy-box"><div><div class="k">নগদ (সেন্ড মানি)</div><div class="v">' + esc(c.nagad_number || 'সেট করা হয়নি') + '</div></div>' +
      (c.nagad_number ? '<button class="btn small ghost" data-act="copy" data-val="' + esc(c.nagad_number) + '">' + ic('copy') + '</button>' : '') + '</div>' +
      '<div class="copy-box"><div style="min-width:0"><div class="k">USDT (TRC20)</div>' +
      '<div class="v" style="font-size:13px;word-break:break-all">' + esc(c.usdt_address || 'সেট করা হয়নি') + '</div></div>' +
      (c.usdt_address ? '<button class="btn small ghost" data-act="copy" data-val="' + esc(c.usdt_address) + '">' + ic('copy') + '</button>' : '') + '</div>' +
      '<div class="helper">১ USDT = ৳' + c.usdt_rate + ' · সর্বনিম্ন উইথড্র ৳' + num(c.min_withdraw) + ' · অ্যাক্টিভেশন ফি ৳' + num(c.activation_fee) + '</div>';
    openSheet('bKash / Nagad Wallet', html);
  }

  function openProfileInfo() {
    const u = S.me || {};
    const html =
      '<div class="copy-box"><div><div class="k">ইউজারনেম</div><div class="v">' + esc(u.username) + '</div></div></div>' +
      '<div class="copy-box"><div><div class="k">মোবাইল নম্বর (লগইন)</div><div class="v">' + esc(u.mobile) + '</div></div></div>' +
      '<div class="copy-box"><div><div class="k">UID</div><div class="v">' + esc(u.uid) + '</div></div></div>' +
      '<div class="copy-box"><div><div class="k">রেফারেল কোড</div><div class="v">' + esc(u.ref_code) + '</div></div></div>' +
      '<div class="helper">নাম বা মোবাইল নম্বর বদলাতে চাইলে সাপোর্টে যোগাযোগ করুন। পাসওয়ার্ড রিসেটও অ্যাডমিন করতে পারেন।</div>' +
      '<button class="btn glow block" style="margin-top:10px" data-act="support">' + ic('support') + ' সাপোর্টে যোগাযোগ</button>';
    openSheet('প্রোফাইল তথ্য', html);
  }

  /* ---------------- event delegation ---------------- */

  document.addEventListener('click', async (e) => {
    if (e.target.classList && e.target.classList.contains('sheet-backdrop')) {
      closeSheet();
      return;
    }
    const el = e.target.closest ? e.target.closest('[data-act]') : null;
    if (!el) return;
    const act = el.dataset.act;

    if (act === 'close-sheet') return closeSheet();
    if (act === 'copy') return copy(el.dataset.val || '');
    if (act === 'share') return shareLink(el.dataset.val || '');
    if (act === 'support') return openSupport();
    if (act === 'notifications') return openNotifications();
    if (act === 'profile-info') return openProfileInfo();
    if (act === 'wallet-info') return openWalletInfo();
    if (act === 'network') return openNetwork();
    if (act === 'referral') return openReferral();
    if (act === 'withdraw') return openWithdraw();
    if (act === 'activate') return openActivate();
    if (act === 'records') return openRecords(el.dataset.kind);
    if (act === 'refresh') return refresh();
    if (act === 'tab') return setTab(el.dataset.tab);
    if (act === 'cur') {
      S.cur = el.dataset.cur;
      if (S.tab === 'home' && S.data.home) $('#view').innerHTML = homeHTML();
      return;
    }
    if (act === 'auth-mode') return showAuth(el.dataset.mode);
    if (act === 'auth-submit') return handleAuthSubmit(el);
    if (act === 'toggle-eye') {
      const inp = $('#auPassword');
      if (!inp) return;
      const show = inp.type === 'password';
      inp.type = show ? 'text' : 'password';
      el.innerHTML = ic(show ? 'eyeOff' : 'eye');
      return;
    }
    if (act === 'task') return completeTask(el.dataset.id);
    if (act === 'order') {
      if (!S.me || !S.me.is_active) return openActivate();
      return openPayment({
        purpose: 'plan',
        planId: Number(el.dataset.plan),
        amount: Number(el.dataset.amount),
        title: el.dataset.name + ' প্ল্যান',
      });
    }
    if (act === 'pay-method') {
      if (S.pay) {
        S.pay.method = el.dataset.method;
        renderPaymentSheet();
      }
      return;
    }
    if (act === 'pay-submit') return submitPayment(el);
    if (act === 'activate-balance') return activateFromBalance(el);
    if (act === 'activate-pay') {
      openPayment({ purpose: 'activation', amount: Number(S.cfg.activation_fee || 0), title: 'অ্যাক্টিভেশন ফি' });
      return;
    }
    if (act === 'wd-method') {
      S.wd.method = el.dataset.method;
      renderWithdrawSheet();
      return;
    }
    if (act === 'wd-submit') return submitWithdraw(el);
    if (act === 'logout') {
      try {
        await api('/api/auth/logout', { method: 'POST' });
      } catch {
        /* ignore */
      }
      S.me = null;
      closeSheet();
      toast('লগআউট হয়েছে');
      showAuth('login');
      return;
    }
    if (act === 'admin') {
      location.href = '/admin';
      return;
    }
  });

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') closeSheet();
    if (e.key === 'Enter' && !S.me && $('#auPassword') && document.activeElement && document.activeElement.tagName === 'INPUT') {
      const btn = document.querySelector('[data-act="auth-submit"]');
      if (btn) handleAuthSubmit(btn);
    }
  });

  window.addEventListener('DOMContentLoaded', boot);
})();
