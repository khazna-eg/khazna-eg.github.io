// app.js — boot, auth, shell, router, home.
window.App = (function () {
  const CFG = window.APP_CONFIG;
  const DEMO = false;
  const DB = DEMO ? window.DemoDriver() : window.SupaDriver(CFG);
  const E = window.Engines;
  const T = window.I18N;
  const t = T.t;

  const S = { user: null, companies: [], route: 'home', params: {}, installEvt: null };

  const __jsLoaded = {};
  function loadJsOnce(name) {
    if (__jsLoaded[name]) return __jsLoaded[name];
    __jsLoaded[name] = new Promise((res, rej) => {
      const sc = document.createElement('script');
      sc.src = name + '?v=' + (window.KHAZNA_V || '');
      sc.onload = res;
      sc.onerror = () => { delete __jsLoaded[name]; rej(new Error('load ' + name)); };
      document.head.appendChild(sc);
    });
    return __jsLoaded[name];
  }


  // ---------- helpers ----------
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])); }
  function fmtSize(n) {
    if (!n && n !== 0) return '';
    if (n < 1024) return n + ' B';
    if (n < 1048576) return (n / 1024).toFixed(0) + ' KB';
    return (n / 1048576).toFixed(1) + ' MB';
  }
  function fmtDate(iso) {
    if (!iso) return '';
    try {
      return new Date(iso).toLocaleDateString(T.lang === 'ar' ? 'ar-EG' : 'en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
    } catch (e) { return String(iso).slice(0, 10); }
  }
  function fmtTime(iso) {
    if (!iso) return '';
    try {
      return new Date(iso).toLocaleTimeString(T.lang === 'ar' ? 'ar-EG' : 'en-GB', { hour: '2-digit', minute: '2-digit' });
    } catch (e) { return ''; }
  }
  function toast(msg, type) {
    const el = document.createElement('div');
    el.className = 'toast' + (type ? ' ' + type : '');
    el.textContent = msg;
    document.getElementById('toast-root').appendChild(el);
    setTimeout(() => el.remove(), 2600);
  }
  function openModal(html, wide) {
    const root = document.getElementById('modal-root');
    root.innerHTML = `<div class="modal-overlay"><div class="modal${wide ? ' wide' : ''}">${html}</div></div>`;
    root.querySelector('.modal-overlay').addEventListener('click', (e) => { if (e.target.classList.contains('modal-overlay')) closeModal(); });
  }
  function closeModal() { document.getElementById('modal-root').innerHTML = ''; }
  function confirmModal(text) {
    return new Promise((res) => {
      openModal(`<h3>${esc(text)}</h3><div class="modal-actions">
        <button class="btn btn-danger" id="cm-yes">${t('del')}</button>
        <button class="btn btn-ghost" id="cm-no">${t('cancel')}</button></div>`);
      document.getElementById('cm-yes').onclick = () => { closeModal(); res(true); };
      document.getElementById('cm-no').onclick = () => { closeModal(); res(false); };
    });
  }
  function promptModal(title, ph) {
    return new Promise((res) => {
      openModal(`<h3>${esc(title)}</h3><div class="field"><input class="input" id="pm-in" placeholder="${esc(ph || '')}"></div>
        <div class="modal-actions"><button class="btn btn-primary" id="pm-ok">${t('ok')}</button>
        <button class="btn btn-ghost" id="pm-no">${t('cancel')}</button></div>`);
      const inp = document.getElementById('pm-in');
      inp.focus();
      document.getElementById('pm-ok').onclick = () => { const v = inp.value.trim(); closeModal(); res(v || null); };
      document.getElementById('pm-no').onclick = () => { closeModal(); res(null); };
      inp.onkeydown = (e) => { if (e.key === 'Enter') document.getElementById('pm-ok').click(); };
    });
  }
  function fileIcon(mime, name) {
    const n = (name || '').toLowerCase();
    if ((mime || '').includes('pdf') || n.endsWith('.pdf')) return { i: '📕', c: 'pdf' };
    if ((mime || '').startsWith('image/') || /\.(png|jpe?g|webp|gif)$/.test(n)) return { i: '🖼️', c: 'img' };
    if (/\.(docx?|odt)$/.test(n)) return { i: '📘', c: 'doc' };
    if (/\.(xlsx?|csv)$/.test(n)) return { i: '📗', c: 'doc' };
    return { i: '📄', c: '' };
  }

  // ---------- data ----------
  async function loadCompanies() {
    // classification learning: warm the rules cache (fire-and-forget)
    DB.listClassRules().then((rs) => E.setClassRules(rs)).catch(() => {});
    S.companies = await DB.listCompanies();
    if (window.__syncOfflineBanner) window.__syncOfflineBanner();
    return S.companies;
  }

  // ---------- app lock (device biometrics via WebAuthn) ----------
  const Lock = (() => {
    const key = (uid) => 'khazna-lock-' + uid;
    const b64 = (buf) => btoa(String.fromCharCode.apply(null, new Uint8Array(buf))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
    const unb64 = (s) => { const b = atob(s.replace(/-/g, '+').replace(/_/g, '/')); const u = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); return u.buffer; };
    const supported = async () => {
      try { return !!(window.PublicKeyCredential && await PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable()); } catch (e) { return false; }
    };
    const isEnabled = (uid) => !!localStorage.getItem(key(uid));
    async function enroll(uid, email, name) {
      const uidBytes = new Uint8Array(16); crypto.getRandomValues(uidBytes);
      const cred = await navigator.credentials.create({ publicKey: {
        challenge: crypto.getRandomValues(new Uint8Array(32)),
        rp: { name: (window.APP_CONFIG && window.APP_CONFIG.BRAND) || 'Khazna' },
        user: { id: uidBytes, name: email || uid, displayName: name || email || uid },
        pubKeyCredParams: [{ type: 'public-key', alg: -7 }, { type: 'public-key', alg: -257 }],
        authenticatorSelection: { authenticatorAttachment: 'platform', userVerification: 'required', residentKey: 'preferred' },
        timeout: 60000
      } });
      if (!cred) throw new Error('no credential');
      localStorage.setItem(key(uid), b64(cred.rawId));
    }
    async function verify(uid) {
      const id = localStorage.getItem(key(uid));
      if (!id) return false;
      const asrt = await navigator.credentials.get({ publicKey: {
        challenge: crypto.getRandomValues(new Uint8Array(32)),
        allowCredentials: [{ type: 'public-key', id: unb64(id) }],
        userVerification: 'required', timeout: 60000
      } });
      return !!asrt;
    }
    const disable = (uid) => localStorage.removeItem(key(uid));
    return { supported, isEnabled, enroll, verify, disable };
  })();

  function renderLock() {
    T.setGender((S.user && S.user.gender) || '');
    document.getElementById('app').innerHTML = `
      <div class="pending-box" style="margin-top:16vh">
        <div class="big">🔒</div>
        <h2>${t('lockPrompt')}</h2>
        <p>${t('lockSub')}</p>
        <div style="margin-top:16px;display:flex;gap:10px;justify-content:center;flex-wrap:wrap">
          <button class="btn btn-primary" id="lk-go">${t('lockUnlock')}</button>
          <button class="btn btn-ghost" id="lk-out">${t('logout')}</button>
        </div>
      </div>`;
    document.getElementById('lk-out').onclick = async () => { try { await DB.signOut(); } catch (e5) { /* ignore */ } S.user = null; renderAuth('login'); };
    document.getElementById('lk-go').onclick = async () => {
      try { if (await Lock.verify(S.user.id)) route(); }
      catch (e5) { /* cancelled - stay locked */ }
    };
  }

  // ---------- auth views ----------
  if (((window.__KH_PRE_HASH || '') + '&' + location.hash).indexOf('type=recovery') !== -1) window.__khaznaRecovery = true;

  function renderAuth(mode) {
    const isLogin = mode !== 'signup';
    document.getElementById('app').innerHTML = `
      ${DEMO ? `<div class="demo-banner">${t('demoBanner')}</div>` : ''}
      <div class="auth-wrap">
        <div class="auth-card">
          <div class="logo-lg">
            <img src="assets/logo.svg" alt="">
            <div class="t1">${esc(t('appName'))}</div>
            <div class="t2">${t('tagline')}</div>
          </div>
          <div class="tabs">
            <button class="tab ${isLogin ? 'active' : ''}" id="tab-login">${t('login')}</button>
            <button class="tab ${!isLogin ? 'active' : ''}" id="tab-signup">${t('signup')}</button>
          </div>
          ${!isLogin ? `<div class="secure-note" style="margin-bottom:12px">🛡️ ${t('signupSafe')}</div>
          <div class="secure-note" style="margin-bottom:12px">${t('signupWm')}</div>
          <div class="field"><label>${t('fullName')}</label><input class="input" id="a-name" autocomplete="name"></div>
          <div class="field"><label>${t('genderLabel')}</label>
            <div style="display:flex;gap:14px;margin-top:6px">
              <label style="display:flex;align-items:center;gap:6px;cursor:pointer"><input type="radio" name="a-gender" value="female"> ${t('female')}</label>
              <label style="display:flex;align-items:center;gap:6px;cursor:pointer"><input type="radio" name="a-gender" value="male"> ${t('male')}</label>
            </div></div>` : ''}
          ${!isLogin ? `<div class="field"><label>${t('phoneLabel')}</label><input class="input" id="a-phone" type="tel" dir="ltr" autocomplete="tel"></div>
          <div class="field"><label>${t('idPhotoLabel')} <span style="color:#b3261e">*</span></label><input class="input" id="a-idfile" type="file" accept="image/*"></div>` : ''}
          <div class="field"><label>${t('email')}</label><input class="input" id="a-email" type="email" dir="ltr" autocomplete="email"></div>
          <div class="field"><label>${t('password')}</label><input class="input" id="a-pass" type="password" dir="ltr" autocomplete="${isLogin ? 'current-password' : 'new-password'}"></div>
          <div class="error-text" id="a-err"></div>
          <button class="btn btn-primary btn-block" id="a-go">${isLogin ? t('loginBtn') : t('signupBtn')}</button>
          ${isLogin ? `<div style="text-align:center;margin-top:12px"><a href="#" id="a-forgot">${t('forgot')}</a></div>` : ''}
          <div class="secure-note">🔒 ${t('secureNote')}</div>
        </div>
      </div>`;
    document.getElementById('tab-login').onclick = () => renderAuth('login');
    document.getElementById('tab-signup').onclick = () => renderAuth('signup');
    document.getElementById('a-go').onclick = async () => {
      const email = document.getElementById('a-email').value.trim();
      const pass = document.getElementById('a-pass').value;
      const err = document.getElementById('a-err');
      err.textContent = '';
      try {
        if (!email || !/^\S+@\S+\.\S+$/.test(email)) { err.textContent = t('errEmail'); return; }
        if (isLogin) {
          const lk = JSON.parse(localStorage.getItem('khazna-lock') || '{"n":0,"until":0}');
          if (lk.until && Date.now() < lk.until) { err.textContent = t('errLocked').replace('{n}', Math.ceil((lk.until - Date.now()) / 60000)); return; }
          try {
            S.user = await DB.signIn(email, pass);
            localStorage.removeItem('khazna-lock');
          } catch (eLogin) {
            lk.n = (lk.n || 0) + 1;
            if (lk.n >= 5) { lk.until = Date.now() + 2 * 60000; lk.n = 0; }
            localStorage.setItem('khazna-lock', JSON.stringify(lk));
            throw eLogin;
          }
        } else {
          const name = document.getElementById('a-name').value.trim();
          if (!name) { err.textContent = t('errName'); return; }
          if (pass.length < 8 || !/[A-Za-z]/.test(pass) || !/[0-9]/.test(pass)) { err.textContent = t('errPass'); return; }
          const g = document.querySelector('input[name="a-gender"]:checked');
          if (!g) { err.textContent = t('pickGender'); return; }
          const phone = document.getElementById('a-phone').value.trim();
          if (!phone) { err.textContent = t('errPhone'); return; }
          const idf = document.getElementById('a-idfile').files[0];
          if (!idf) { err.textContent = t('errIdPhoto'); return; }
          S.user = await DB.signUp(email, pass, name, g.value);
          try {
            await DB.saveSignupData(idf, { name, phone, email });
          } catch (e3) {
            await DB.signOut().catch(() => {}); S.user = null;
            err.textContent = t('errIdUpload');
            return;
          }
        }
        route();
      } catch (e2) {
        if (isLogin) { err.textContent = t('loginErr'); }
        else if (/password/i.test(e2.message || '')) { err.textContent = t('errPass'); }
        else if (/email|already/i.test(e2.message || '')) { err.textContent = t('errEmail'); }
        else { err.textContent = t('signupErr'); }
      }
    };
    const forgot = document.getElementById('a-forgot');
    if (forgot) forgot.onclick = (e2) => { e2.preventDefault(); renderReset(document.getElementById('a-email').value.trim()); };
  }

  function renderPending(rejected) {
    document.getElementById('app').innerHTML = `
      ${DEMO ? `<div class="demo-banner">${t('demoBanner')}</div>` : ''}
      <div class="pending-box">
        <div class="big">${rejected ? '⛔' : '⏳'}</div>
        <h2>${rejected ? t('rejectedTitle') : t('pendingTitle')}</h2>
        <p>${rejected ? t('rejectedBody') : t('pendingBody')}</p>
        <div style="margin-top:18px"><button class="btn btn-ghost" id="p-out">${t('logout')}</button></div>
      </div>`;
    document.getElementById('p-out').onclick = async () => { await DB.signOut(); S.user = null; renderAuth('login'); };
  }

  const PREVIEW = true; // layout v3 promoted site-wide 2026-11-28 (Karma-approved). Revert: restore pathname check + remove css/layout.css link from index.html
  window.__KHAZNA_PREVIEW = PREVIEW;

  // ---------- shell ----------
  function applyTheme(mode) {
    let m = mode || localStorage.getItem('khazna-theme') || 'auto';
    const dark = m === 'dark' || (m === 'auto' && window.matchMedia && matchMedia('(prefers-color-scheme: dark)').matches);
    document.documentElement.dataset.theme = dark ? 'dark' : 'light';
    return dark;
  }
  applyTheme();
  try {
    matchMedia('(prefers-color-scheme: dark)').addEventListener('change', () => {
      if ((localStorage.getItem('khazna-theme') || 'auto') === 'auto') applyTheme();
    });
  } catch (e) { /* ignore */ }
  function themeBtn() {
    const dark = document.documentElement.dataset.theme === 'dark';
    return `<button class="icon-btn" id="theme-sw" title="${esc(t('themeMode'))}">${dark ? '☀️' : '🌙'}</button>`;
  }
  function bindThemeBtn() {
    const b = document.getElementById('theme-sw');
    if (b) b.onclick = () => {
      const dark = document.documentElement.dataset.theme === 'dark';
      localStorage.setItem('khazna-theme', dark ? 'light' : 'dark');
      applyTheme();
      b.textContent = dark ? '🌙' : '☀️';
      route();
    };
  }

  let CUR_ROUTE = 'home';
  function explainHTML() {
    const r = CUR_ROUTE;
    if (!r || r === 'logout' || r === 'doc' || r === 'dm' || r === 'meet' || r === 'room' || r === 'import' || r === 'search' || r === 'section') return '';
    const w = t('ex_' + r + '_w'), y = t('ex_' + r + '_y'), h = t('ex_' + r + '_h');
    if (w === 'ex_' + r + '_w') return '';
    let open = true;
    try { open = (JSON.parse(localStorage.getItem('khazna-explain-seen') || '[]')).indexOf(r) === -1; } catch (e) { /* ignore */ }
    const steps = h !== 'ex_' + r + '_h' ? h.split(' || ').filter(Boolean) : [];
    return `<details class="notes-box explain-box" id="explain-box"${open ? ' open' : ''}><summary>💡 ${t('exTitle')}</summary><div class="explain-body"><p><b>${t('exWhat')}</b> ${w}</p><p><b>${t('exWhy')}</b> ${y}</p>${steps.length ? `<p style="margin-bottom:2px"><b>${t('exHow')}</b></p><ol>${steps.map((st) => `<li>${st}</li>`).join('')}</ol>` : ''}</div></details>`;
  }
  function bindExplain() {
    const d = document.getElementById('explain-box');
    if (!d) return;
    d.addEventListener('toggle', () => {
      try {
        const seen = JSON.parse(localStorage.getItem('khazna-explain-seen') || '[]');
        if (seen.indexOf(CUR_ROUTE) === -1) { seen.push(CUR_ROUTE); localStorage.setItem('khazna-explain-seen', JSON.stringify(seen)); }
      } catch (e) { /* ignore */ }
    }, { once: true });
  }
  function shell(content, active, opts) {
    document.body.classList.toggle('ro', !!(S.user && S.user.role === 'auditor'));
    if (S.user && S.user.role === 'auditor' && !(opts && opts.full)) content = `<div style="background:var(--gold-soft);color:var(--gold-deep);font-size:.8rem;font-weight:700;padding:8px 12px;border-radius:10px;margin-bottom:10px">🔍 ${t('auditorRo')}</div>` + content;
    if (!(opts && opts.full)) content = explainHTML() + content;
    if (PREVIEW && !(opts && opts.full)) return shellLX(content, active);
    if (opts && opts.full) {
      document.getElementById('app').innerHTML = `<div class="view view-full" id="view">${content}</div>`;
      return;
    }
    const isAdmin = S.user && S.user.role === 'admin';
    const nav = [
      ['sections', '🧩', t('sectionsTitle'), '#/sections'],
      ['logout', '🚪', t('logout'), '#/logout']
    ];
    document.getElementById('app').innerHTML = `
      ${DEMO ? `<div class="demo-banner">${t('demoBanner')}</div>` : ''}
      <div class="topbar"><div class="topbar-inner">
        <button class="icon-btn wa-ios-back" id="tb-back" title="${esc(t('back'))}" aria-label="${esc(t('back'))}">›</button>
        <div class="brand"><img src="assets/logo.svg" alt=""><span>${esc(t('appName'))}</span></div>
        <div class="nav">${nav.map(([k, i, l, h]) => `<a class="nav-btn ${k === active ? 'active' : ''}" href="${h}"><span class="ni">${i}</span>${l}</a>`).join('')}</div>
        <a class="icon-btn bell-btn" href="#/notifications" title="${t('notifTitle')}">🔔<span class="bell-badge" id="bell-badge" style="display:none"></span></a>
        ${themeBtn()}
        <button class="icon-btn" id="lang-sw" title="Language">${T.lang === 'ar' ? 'EN' : 'ع'}</button>
      </div></div>
      <div class="container view" id="view">${content}</div>
      <footer class="site-footer" dir="rtl">تم تطوير هذا الموقع على يد مهندسات مصريات من فريق (ك)، بهدف مساعدة موظفي الشركات على تخزين المعلومات والملفات وتنظيمها وإدارتها بسهولة وكفاءة.<br>ونتمنى أن ينال الموقع إعجابكم وأن يحقق الفائدة المرجوة منه.</footer>`;
    bindExplain(); document.getElementById('lang-sw').onclick = () => { T.setLang(T.lang === 'ar' ? 'en' : 'ar'); route(); };
    bindThemeBtn();
    const tb = document.getElementById('tb-back');
    if (tb) tb.onclick = () => { if (history.length > 1) history.back(); else location.hash = '#/sections'; };
  }

  // ---------- preview layout (structural v3, staged on /preview/ only) ----------
  function shellLX(content, active) {
    const items = [
      ['home', '🏠', t('navHome'), '#/home'],
      ['sections', '🧩', t('sectionsTitle'), '#/sections'],
      ['chat', '💬', t('chatTitle'), '#/chat'],
      ['voice', '🎙️', t('voiceAITitle'), '#/voice'],
      ['dates', '🗓️', t('navDates'), '#/dates'],
      ['tour', '🎬', t('tourTitle'), '#tour-video'],
      ['notifications', '🔔', t('notifTitle'), '#/notifications'],
      ...(S.user && S.user.role === 'admin' ? [['admin', '🛡️', t('navAdmin'), '#/admin']] : []),
      ['account', '👤', t('navAccount'), '#/account']
    ];
    const tabs = items.filter(([k]) => ['home', 'sections', 'chat', 'dates', 'account'].includes(k));
    document.getElementById('app').innerHTML = `
      <div class="lx-root">
        <aside class="lx-side">
          <div class="lx-brand"><img src="assets/logo.svg" alt=""><span>${esc(t('appName'))}</span></div>
          <nav class="lx-nav">${items.map(([k, i, l, h]) => `<a class="lx-nav-it ${k === active ? 'active' : ''}" href="${h}"><span class="lx-ni">${i}</span><span>${l}</span>${k === 'notifications' ? '<span class="bell-badge lx-bell" id="bell-badge" style="display:none"></span>' : ''}</a>`).join('')}</nav>
          <a class="lx-nav-it lx-out" href="#/logout"><span class="lx-ni">🚪</span><span>${t('logout')}</span></a>
        </aside>
        <div class="lx-main">
          <div class="lx-topbar">
            <div class="lx-search-wrap"><span class="lx-s-ico">⌕</span><input class="lx-search" id="lx-search" placeholder="${t('lxSearch')}"></div>
            ${themeBtn()}
            <button class="icon-btn" id="lang-sw" title="Language">${T.lang === 'ar' ? 'EN' : 'ع'}</button>
          </div>
          <div class="lx-content view" id="view">${content}</div>
          <footer class="site-footer" dir="rtl">تم تطوير هذا الموقع على يد مهندسات مصريات من فريق (ك)، بهدف مساعدة موظفي الشركات على تخزين المعلومات والملفات وتنظيمها وإدارتها بسهولة وكفاءة.<br>ونتمنى أن ينال الموقع إعجابكم وأن يحقق الفائدة المرجوة منه.</footer>
        </div>
        <nav class="lx-tabbar">${tabs.map(([k, i, l, h]) => `<a class="lx-tab ${k === active ? 'active' : ''}" href="${h}"><span class="lx-ti">${i}</span><span>${l}</span></a>`).join('')}</nav>
      </div>`;
    bindExplain(); document.getElementById('lang-sw').onclick = () => { T.setLang(T.lang === 'ar' ? 'en' : 'ar'); route(); };
    bindThemeBtn();
    const tourLink = document.querySelector('a[href="#tour-video"]');
    if (tourLink) tourLink.onclick = (e) => { e.preventDefault(); openTour(); };
    const sq = document.getElementById('lx-search');
    sq.onkeydown = (e) => { if (e.key === 'Enter' && sq.value.trim()) { const q = sq.value.trim(); const nh = '#/search/' + encodeURIComponent(q); if (location.hash === nh) route(); else location.hash = nh; } };
  }

  // ---------- explainer video (lazy-loaded modal, no autoplay) ----------
  function openTour() {
    if (document.getElementById('tour-overlay')) return;
    const overlay = document.createElement('div');
    overlay.id = 'tour-overlay';
    overlay.className = 'modal-overlay';
    overlay.innerHTML = `<div class="modal" style="max-width:520px;padding:14px;text-align:center">
      <h3 style="margin:0 0 10px">🎬 ${esc(t('tourTitle'))}</h3>
      <div style="display:flex;gap:8px;justify-content:center;margin-bottom:10px;flex-wrap:wrap">
        <button class="btn btn-primary btn-sm" id="tour-pick-main">🎬 ${esc(t('tourMainVideo'))}</button>
        <button class="btn btn-ghost btn-sm" id="tour-pick-icons">🧭 ${esc(t('tourIconsVideo'))}</button>
      </div>
      <video id="tour-vid" controls playsinline preload="none" poster="${((S.user && S.user.gender) === 'female') ? 'assets/tour-poster.jpg' : 'assets/tour-poster-male.jpg'}" style="width:100%;max-height:70vh;border-radius:14px;background:#000"></video>
      <div class="modal-actions" style="margin-top:10px"><button class="btn btn-ghost" id="tour-close">${esc(t('close') || 'قفل')}</button></div>
    </div>`;
    document.body.appendChild(overlay);
    const vid = overlay.querySelector('#tour-vid');
    const close = () => { try { vid.pause(); vid.removeAttribute('src'); vid.load(); } catch (e) { /* ignore */ } overlay.remove(); };
    overlay.addEventListener('click', (e) => { if (e.target === overlay) close(); });
    overlay.querySelector('#tour-close').onclick = close;
    // two videos in one place: the full tour and the icons walkthrough; both gender-matched (female users get the feminine cut); lazy: only fetched on pick; user must press play
    const gender = (S.user && S.user.gender) || 'male';
    const fem = gender === 'female';
    const setVid = (which) => {
      const icons = which === 'icons';
      overlay.querySelector('#tour-pick-main').className = icons ? 'btn btn-ghost btn-sm' : 'btn btn-primary btn-sm';
      overlay.querySelector('#tour-pick-icons').className = icons ? 'btn btn-primary btn-sm' : 'btn btn-ghost btn-sm';
      vid.poster = icons ? (fem ? 'assets/tour-icons-poster.jpg' : 'assets/tour-icons-poster-male.jpg') : (fem ? 'assets/tour-poster.jpg' : 'assets/tour-poster-male.jpg');
      vid.src = (icons ? (fem ? 'assets/tour-icons.mp4' : 'assets/tour-icons-male.mp4') : (fem ? 'assets/tour.mp4' : 'assets/tour-male.mp4')) + '?v=133';
    };
    overlay.querySelector('#tour-pick-main').onclick = () => setVid('main');
    overlay.querySelector('#tour-pick-icons').onclick = () => setVid('icons');
    setVid('main');
  }

  // ---------- invite links ----------
  function renderInvite() {
    const link = location.origin + location.pathname;
    const text = t('inviteText', { link });
    const enc = encodeURIComponent;
    shell(`
      <div class="section-title"><span class="st-ico">🔗</span> ${t('inviteTitle')}</div>
      <div class="tour-card">
        <div class="tour-head"><span class="tour-ico">💌</span><div><div class="tour-title">${t('inviteSub')}</div><div class="tour-sub">${t('inviteNote')}</div></div></div>
        <div class="field"><input class="input" id="inv-link" readonly value="${link}" dir="ltr" style="text-align:center"></div>
        <div class="share-btns">
          <a class="share-btn share-wa" target="_blank" rel="noopener" href="https://wa.me/?text=${enc(text)}"><img class="sb-logo" src="assets/icons/whatsapp.svg" alt=""> ${t('shareWhatsApp')}</a>
          <a class="share-btn share-tg" target="_blank" rel="noopener" href="https://t.me/share/url?url=${enc(link)}&text=${enc(t('inviteMsg'))}"><img class="sb-logo" src="assets/icons/telegram.svg" alt=""> ${t('shareTelegram')}</a>
          <a class="share-btn share-fb" target="_blank" rel="noopener" href="https://www.facebook.com/sharer/sharer.php?u=${enc(link)}"><img class="sb-logo" src="assets/icons/facebook.svg" alt=""> ${t('shareFacebook')}</a>
          <button class="share-btn share-native" id="inv-native"><span class="sb-ico">📤</span> ${t('shareNative')}</button>
          <button class="share-btn share-copy" id="inv-copy"><span class="sb-ico">📋</span> ${t('copyLink')}</button>
        </div>
      </div>`, 'sections');
    document.getElementById('inv-copy').onclick = async (e) => {
      const btn = document.getElementById('inv-copy');
      try { await navigator.clipboard.writeText(link); } catch (err) { document.getElementById('inv-link').select(); document.execCommand('copy'); }
      btn.innerHTML = '<span class="sb-ico">✓</span> ' + t('copied');
      setTimeout(() => { btn.innerHTML = '<span class="sb-ico">📋</span> ' + t('copyLink'); }, 2000);
    };
    document.getElementById('inv-native').onclick = async () => {
      if (navigator.share) { try { await navigator.share({ title: t('appName'), text: t('inviteMsg'), url: link }); } catch (e) { /* cancelled */ } }
      else { try { await navigator.clipboard.writeText(text); toast(t('copied'), 'ok'); } catch (e2) { /* ignore */ } }
    };
  }

  // ---------- sections (all features, searchable) ----------
  function renderSections() {
    const items = [['🏠', t('navHome'), '#/home'], ['✨', t('navAssistant'), '#/assistant'], ['🎙️', t('voiceAITitle'), '#/voice'], ['📥', t('smartInbox'), '#/upload'], ['📊', t('navBoard'), '#/board'], ['🗓️', t('navDates'), '#/dates'], ['📅', t('calTitle'), '#/calendar'], ['🧠', t('workTitle'), '#/work'], ['⚖️', t('compareTitle'), '#/compare'], ['🧾', t('closingTitle'), '#/closing'],
      ...(S.user.role === 'admin' ? [['👥', t('navEmployees'), '#/employees'], ['🪪', t('signdataTitle'), '#/signdata'], ['🛡️', t('navAdmin'), '#/admin'], ['✅', t('approvalsTitle'), '#/approvals'], ['📡', t('radarTitle'), '#/radar']] : S.user.role === 'assistant' ? ([['👥', t('navEmployees'), '#/employees']].concat(((S.user.permissions || []).indexOf('view_ids') !== -1 || (S.user.tempPerms || []).indexOf('view_ids') !== -1) ? [['🪪', t('signdataTitle'), '#/signdata']] : [])) : []),
      ['📄', t('reqTitle'), '#/requests'],
      ['💾', t('storageTitle'), '#/storage'],
      ['🔑', t('accessMenuTitle'), '#/access'],
      ['🧾', t('etaxTitle'), '#/etax'], ['📋', t('txTitle'), '#/txcheck'], ['🧮', t('calcTitle'), '#/calc'], ['📈', t('pnlTitle'), '#/pnl'], ['🔎', t('erTitle'), '#/ereview'], ['🚚', t('supTitle'), '#/suppliers'], ['📜', t('ctTitle'), '#/contracts'], ['⏳', t('agTitle'), '#/aging'], ['💸', t('cfTitle'), '#/cashflow'], ['🎯', t('bgTitle'), '#/budget'], ['🏢', t('asTitle'), '#/assets'], ['🔗', t('maTitle'), '#/match'], ['🗃️', t('ccTitle'), '#/closecheck'], ['🏦', t('chTitle'), '#/cheques'], ['🪙', t('pcTitle'), '#/pettycash'], ['🤝', t('prTitle'), '#/parties'], ['🧑‍💼', t('hrTitle'), '#/hr'], ['🏬', t('whTitle'), '#/inventory'], ['🗂', t('prjTitle'), '#/projects'], ['🛒', t('purTitle'), '#/purchasing'], ['💬', t('chatTitle'), '#/chat'], ['📝', t('templatesTitle'), '#/templates'], ['📲', t('navInstall'), '#/install'], ['🔗', t('inviteTitle'), '#/invite'], ['👤', t('navAccount'), '#/account']];
    shell(`
      <div class="section-title"><span class="st-ico">🧩</span> ${t('sectionsTitle')}</div>
      <div class="field"><input class="input" id="sec-search" placeholder="${t('searchSections')}" autofocus></div>
      <div class="grid feat-grid" id="sec-grid">
        ${items.map(([i, l, h]) => `<div class="feat-card" data-go="${h}" data-name="${esc(l)}"><div class="feat-ico">${i}</div><div class="feat-name">${l}</div></div>`).join('')}
      </div>`, 'sections');
    bindGo();
    const pre = sessionStorage.getItem('khazna_q');
    if (pre) { sessionStorage.removeItem('khazna_q'); const si = document.getElementById('sec-search'); si.value = pre; si.dispatchEvent(new Event('input')); }
    document.getElementById('sec-search').oninput = (e) => {
      const q = e.target.value.trim();
      document.querySelectorAll('#sec-grid .feat-card').forEach((el) => {
        el.style.display = !q || (el.dataset.name || '').includes(q) ? '' : 'none';
      });
    };
  }

  // ---------- home ----------
  async function renderHome() {
    const homeRes = await Promise.all([loadCompanies(), DB.listFiles({}), DB.listActivity(6)]);
    const files = homeRes[1];
    const weekAgo = Date.now() - 7 * 86400000;
    const weekCount = files.filter((f) => new Date(f.created_at).getTime() > weekAgo).length;
    const activity = homeRes[2];
    // day-start summary
    let summary = null;
    try {
      const y0 = new Date(); y0.setHours(0, 0, 0, 0); y0.setDate(y0.getDate() - 1);
      const y1 = new Date(); y1.setHours(0, 0, 0, 0);
      const upY = files.filter((f) => { const ts = new Date(f.created_at); return ts >= y0 && ts < y1; }).length;
      const sumP = Promise.all([DB.listTasks().catch(() => []), DB.listAppointments().catch(() => []), DB.unreadCount().catch(() => 0), DB.listContracts ? DB.listContracts().catch(() => []) : Promise.resolve([])]);
      const [tasks, appts, unread, contracts] = await sumP;
      const openT = tasks.filter((x) => x.status === 'open').length;
      const todayK = new Date().toISOString().slice(0, 10);
      const todays = appts.filter((x) => x.appt_date === todayK);
      const lateAppts = appts.filter((x) => x.appt_date < todayK).length;
      const oldTasks = tasks.filter((x) => x.status === 'open' && (Date.now() - new Date(x.created_at).getTime()) > 3 * 86400000).length;
      let review = 0;
      if (S.user.role === 'admin') { try { const ap = await DB.listAllApprovals(); review = ap.filter((x) => x.status === 'pending').length; } catch (e) { /* ignore */ } }
      const t0 = new Date(); t0.setHours(0, 0, 0, 0);
      const expC = contracts.filter((c) => c.end_date && new Date(c.end_date + 'T00:00:00') < t0).length;
      const warnC = contracts.filter((c) => { if (!c.end_date) return false; const d = Math.round((new Date(c.end_date + 'T00:00:00') - t0) / 86400000); return d >= 0 && d <= (c.alert_days == null ? 30 : c.alert_days); }).length;
      const ctBits = [];
      if (expC) ctBits.push(t('sumCtExp', { n: expC }));
      if (warnC) ctBits.push(t('sumCtWarn', { n: warnC }));
      summary = { upY, openT, todays, unread, late: lateAppts + oldTasks, review, ctTxt: ctBits.join(' · ') };
    } catch (e) { /* ignore */ }
    const name = S.user.name || '';
    const lxPalettes = [['#0b3d2e','#125e46'],['#1e3a5f','#2f5b8f'],['#5b2a4a','#8f3d6e'],['#4a3a12','#8f6f2a'],['#333','#555']];
    const compCards = S.companies.map((c, idx) => {
      const cf = files.filter((f) => f.company_id === c.id);
      const cnt = (s) => cf.filter((f) => f.section === s).length;
      if (PREVIEW) {
        const [p1, p2] = lxPalettes[idx % lxPalettes.length];
        const initial = esc((c.name || '؟').trim().charAt(0));
        return `<div class="company-card lx-comp" data-go="#/company/${c.id}">
          <div class="lx-cover" style="background:linear-gradient(135deg,${p1},${p2})"><span class="lx-cov-l">${initial}</span><span class="lx-cov-i">🗂️</span></div>
          <div class="lx-comp-body">
            <div class="company-name">${esc(c.name)}</div>
            <div class="mini-stats">
              <span class="mini">🏛️ <b>${cnt('founding')}</b></span>
              <span class="mini">🧾 <b>${cnt('tax')}</b></span>
              <span class="mini">🔍 <b>${cnt('audit')}</b></span>
            </div>
          </div>
        </div>`;
      }
      return `<div class="company-card" data-go="#/company/${c.id}">
        <div class="folder-ico">🗂️</div>
        <div class="company-name">${esc(c.name)}</div>
        <div class="mini-stats">
          <span class="mini">🏛️ <b>${cnt('founding')}</b></span>
          <span class="mini">🧾 <b>${cnt('tax')}</b></span>
          <span class="mini">🔍 <b>${cnt('audit')}</b></span>
        </div>
      </div>`;
    }).join('');
    shell(`
      <div class="assistant-card">
        <div class="assistant-head">
          <div class="assistant-avatar">✨</div>
          <div><div class="assistant-name">${t('assistantName')}</div><div class="assistant-sub">${t('assistantSub')}</div></div>
        </div>
        <div class="assistant-msg">${esc(t('greet', { name }))}</div>
        <div class="chips">
          ${S.companies.slice(0, 3).map((c) => `<button class="chip" data-go="#/company/${c.id}">🗂️ ${esc(c.name)}</button>`).join('')}
          <button class="chip" id="h-new">${t('chipNewCompany')}</button>
          <button class="chip" data-go="#/upload">${t('chipUpload')}</button>
          <button class="chip gold" id="h-missing">${t('chipMissing')}</button>
        </div>
      </div>
      ${summary ? `<div class="summary-card">
        <div class="sum-title">🌅 ${t('summaryTitle')}</div>
        <div class="sum-items">
          <span class="sum-it">⬆ ${t('sumUploads', { n: summary.upY })}</span>
          <span class="sum-it">✅ ${t('sumTasks', { n: summary.openT })}</span>
          <span class="sum-it">📌 ${summary.todays.length ? summary.todays.map((x) => esc(x.title)).join(' · ') : t('sumNoAppt')}</span>
          ${summary.unread ? `<span class="sum-it">🔔 ${t('sumNotifs', { n: summary.unread })}</span>` : ''}
          ${summary.late ? `<span class="sum-it" style="color:#b91c1c">⏰ ${t('sumLate', { n: summary.late })}</span>` : ''}
          ${summary.review ? `<span class="sum-it" data-go="#/approvals" style="cursor:pointer">🗂️ ${t('sumReview', { n: summary.review })}</span>` : ''}
          ${summary.ctTxt ? `<span class="sum-it" data-go="#/contracts" style="cursor:pointer;color:#b91c1c">📜 ${esc(summary.ctTxt)}</span>` : ''}
        </div>
      </div>` : ''}
      <div class="stats-row">
        <div class="stat"><div class="num">${S.companies.length}</div><div class="label">${t('companies')}</div></div>
        <div class="stat"><div class="num">${files.length}</div><div class="label">${t('files')}</div></div>
        <div class="stat"><div class="num">${weekCount}</div><div class="label">${t('thisWeek')}</div></div>
      </div>
      <div class="section-title"><span class="st-ico">🗂️</span> ${t('companies')}</div>
      <div class="grid companies">
        ${compCards}
        <div class="add-card" id="h-add"><div class="plus">＋</div><div>${t('addCompany')}</div></div>
      </div>
      <div style="margin:4px 0 2px;text-align:center"><button class="btn btn-ghost btn-sm" id="h-bulk">📥 ${t('impTitle')}</button></div>
      <div class="section-title"><span class="st-ico">🕒</span> ${t('recentActivity')}</div>
      <div class="notes-box">${activity.length ? activity.map((a) => `
        <div class="activity-row"><span class="ac-ico">•</span><span><b>${esc(a.actor_name || '')}</b> ${esc(a.action)} — ${esc(a.detail || '')}</span><span class="ac-time">${fmtDate(a.created_at)}</span></div>`).join('') : `<div class="empty-state"><div class="t">${t('noActivity')}</div></div>`}
      </div>`, 'home');
    bindGo();
    const addCompany = async () => {
      const nm = await promptModal(t('addCompany'), t('companyName'));
      if (!nm) return;
      const c = await DB.addCompany(nm);
      await DB.logActivity(t('msgCompanyAdded', { name: nm }), '');
      toast(t('saved'), 'ok');
      location.hash = '#/company/' + c.id;
    };
    document.getElementById('h-add').onclick = addCompany;
    document.getElementById('h-bulk').onclick = () => { location.hash = '#/import'; };
    document.getElementById('h-new').onclick = addCompany;
    document.getElementById('h-missing').onclick = () => { sessionStorage.setItem('khazna_ask', 'إيه الناقص في كل الشركات؟'); location.hash = '#/assistant'; };
  }

  function bindGo() {
    document.querySelectorAll('[data-go]').forEach((el) => { el.style.cursor = 'pointer'; el.onclick = () => { location.hash = el.dataset.go; }; });
  }

  // ---------- account ----------
  function renderInstall() {
    const isIOS = /iphone|ipad|ipod/i.test(navigator.userAgent);
    const isAndroid = /android/i.test(navigator.userAgent);
    const authed = !!S.user;
    const GREEN = '#10a37f', INK = '#0f2f27', SOFT = '#eef4f2', MUT = '#5b6b66';
    const PH = (inner) => `<svg viewBox="0 0 240 300" style="width:100%;max-width:170px;height:auto;display:block;margin:0 auto" role="img">
      <rect x="55" y="10" width="130" height="280" rx="22" fill="#fff" stroke="${INK}" stroke-width="3"/>
      <rect x="105" y="20" width="30" height="7" rx="3.5" fill="#d8e2de"/>${inner}</svg>`;
    // iPhone illustrations
    const ios1 = PH(`<rect x="66" y="40" width="108" height="20" rx="10" fill="${SOFT}"/>
      <text x="120" y="54" font-size="9" text-anchor="middle" fill="${MUT}" font-family="sans-serif">khazna-eg.github.io</text>
      <circle cx="120" cy="150" r="34" fill="${SOFT}" stroke="${GREEN}" stroke-width="2.5"/>
      <polygon points="120,124 131,150 120,176 109,150" fill="${GREEN}"/>
      <circle cx="120" cy="150" r="5" fill="#fff"/>`);
    const ios2 = PH(`<rect x="66" y="240" width="108" height="34" rx="10" fill="${SOFT}"/>
      <circle cx="120" cy="256" r="20" fill="none" stroke="${GREEN}" stroke-width="2" stroke-dasharray="4 3"/>
      <rect x="112" y="250" width="16" height="13" rx="2.5" fill="none" stroke="${GREEN}" stroke-width="2.5"/>
      <line x1="120" y1="259" x2="120" y2="241" stroke="${GREEN}" stroke-width="2.5"/>
      <polygon points="120,238 114,246 126,246" fill="${GREEN}"/>`);
    const ios3 = PH(`<rect x="66" y="96" width="108" height="178" rx="14" fill="#f7faf9" stroke="#e1e9e6"/>
      <rect x="78" y="110" width="84" height="18" rx="6" fill="#e7eeeb"/>
      <rect x="78" y="136" width="84" height="18" rx="6" fill="#e7eeeb"/>
      <rect x="72" y="164" width="96" height="32" rx="8" fill="${GREEN}" opacity="0.15"/>
      <rect x="78" y="171" width="18" height="18" rx="5" fill="#fff" stroke="${GREEN}" stroke-width="2"/>
      <line x1="87" y1="176" x2="87" y2="184" stroke="${GREEN}" stroke-width="2"/>
      <line x1="83" y1="180" x2="91" y2="180" stroke="${GREEN}" stroke-width="2"/>
      <text x="162" y="184" font-size="9" text-anchor="end" fill="${INK}">إضافة إلى الشاشة الرئيسية</text>
      <rect x="78" y="206" width="84" height="18" rx="6" fill="#e7eeeb"/>
      <rect x="78" y="232" width="84" height="18" rx="6" fill="#e7eeeb"/>`);
    const ios4 = PH(`<rect x="66" y="40" width="108" height="26" rx="9" fill="#f7faf9" stroke="#e1e9e6"/>
      <circle cx="156" cy="53" r="15" fill="none" stroke="${GREEN}" stroke-width="2" stroke-dasharray="4 3"/>
      <text x="156" y="57" font-size="10" font-weight="bold" text-anchor="middle" fill="${GREEN}">إضافة</text>
      <rect x="96" y="130" width="48" height="48" rx="12" fill="${GREEN}"/>
      <text x="120" y="162" font-size="24" text-anchor="middle" fill="#fff" font-weight="bold">خ</text>
      <text x="120" y="196" font-size="10" text-anchor="middle" fill="${INK}">خزنة</text>`);
    // Android illustrations
    const and1 = PH(`<rect x="66" y="40" width="108" height="20" rx="10" fill="${SOFT}"/>
      <text x="120" y="54" font-size="9" text-anchor="middle" fill="${MUT}" font-family="sans-serif">khazna-eg.github.io</text>
      <circle cx="120" cy="150" r="32" fill="#ea4335"/>
      <path d="M120 118 A32 32 0 0 1 147.7 134 L120 150 Z" fill="#fbbc05"/>
      <path d="M147.7 134 A32 32 0 0 1 120 182 L120 150 Z" fill="#34a853"/>
      <circle cx="120" cy="150" r="14" fill="#fff"/><circle cx="120" cy="150" r="11" fill="#4285f4"/>`);
    const and2 = PH(`<circle cx="162" cy="48" r="2.6" fill="${INK}"/><circle cx="162" cy="56" r="2.6" fill="${INK}"/><circle cx="162" cy="64" r="2.6" fill="${INK}"/>
      <circle cx="162" cy="56" r="14" fill="none" stroke="${GREEN}" stroke-width="2" stroke-dasharray="4 3"/>
      <rect x="76" y="76" width="118" height="120" rx="12" fill="#f7faf9" stroke="#e1e9e6"/>
      <rect x="84" y="86" width="102" height="18" rx="6" fill="#e7eeeb"/>
      <rect x="84" y="110" width="102" height="18" rx="6" fill="#e7eeeb"/>
      <rect x="80" y="134" width="110" height="28" rx="8" fill="${GREEN}" opacity="0.15"/>
      <text x="182" y="152" font-size="9" text-anchor="end" fill="${INK}">إضافة إلى الشاشة الرئيسية</text>
      <rect x="84" y="168" width="102" height="18" rx="6" fill="#e7eeeb"/>`);
    const and3 = ios4;
    const card = (svg, cap, n) => `<div style="min-width:150px;max-width:150px;text-align:center;background:#fff;border:1px solid #e4ece9;border-radius:16px;padding:10px 8px">
      <div style="display:inline-block;min-width:26px;height:26px;line-height:26px;border-radius:50%;background:${GREEN};color:#fff;font-weight:700;margin-bottom:4px">${n}</div>
      ${svg}<div style="font-size:12px;line-height:1.8;margin-top:6px">${cap}</div></div>`;
    const gallery = (cards) => `<div style="display:flex;gap:10px;overflow-x:auto;padding:8px 2px;scrollbar-width:thin">${cards.join('')}</div>`;
    const iosSec = `<div class="notes-box" style="margin-bottom:14px">
        <div class="activity-row"><span class="ac-ico">🍎</span><span><b>${t('installIos')}</b></span></div>
        ${gallery([card(ios1, t('insI1'), 1), card(ios2, t('insI2'), 2), card(ios3, t('insI3'), 3), card(ios4, t('insI4'), 4)])}
      </div>`;
    const andSec = `<div class="notes-box" style="margin-bottom:14px">
        <div class="activity-row"><span class="ac-ico">🤖</span><span><b>${t('installAndroid')}</b></span></div>
        <div style="padding:6px 10px">
          <button class="btn btn-gold" id="ins-android" ${S.installEvt ? '' : 'disabled'}>⬇️ ${t('installBtn')}</button>
          ${S.installEvt ? '' : `<div class="muted" style="margin-top:8px">${t('installAndroidManual')}</div>`}
        </div>
        ${gallery([card(and1, t('insA1'), 1), card(and2, t('insA2'), 2), card(and3, t('insA3'), 3)])}
      </div>`;
    const openBtn = `<a class="btn btn-gold" href="${location.origin}${location.pathname}" style="display:block;text-align:center;margin:14px 0;padding:14px;font-size:17px">📲 ${t('openSite')}</a>`;
    const shareBox = `<div class="notes-box" style="margin-bottom:14px;text-align:center">
        <div style="margin-bottom:8px">${t('installShareNote')}</div>
        <button class="btn btn-ghost" id="ins-copy">🔗 ${t('copyLink')}</button>
      </div>`;
    const hints = `${isIOS ? `<div class="toast" style="position:static;margin-top:12px">${t('installIosHint')}</div>` : ''}
      ${isAndroid && !S.installEvt ? `<div class="toast" style="position:static;margin-top:12px">${t('installAndroidHint')}</div>` : ''}`;
    const body = `<div class="section-title"><span class="st-ico">📲</span> ${t('installTitle')}</div>
      ${isAndroid ? andSec + iosSec : iosSec + andSec}${openBtn}${shareBox}${hints}`;
    if (authed) {
      shell(body, 'install');
    } else {
      document.body.innerHTML = `<div style="max-width:620px;margin:0 auto;padding:16px 14px 40px">
        <div style="display:flex;align-items:center;gap:10px;margin-bottom:14px">
          <div style="width:44px;height:44px;border-radius:12px;background:${GREEN};color:#fff;display:flex;align-items:center;justify-content:center;font-size:24px;font-weight:700">خ</div>
          <div style="font-size:22px;font-weight:800;color:${INK}">خزنة</div>
        </div>${body}</div>`;
    }
    const b = document.getElementById('ins-android');
    if (b) b.onclick = async () => {
      if (S.installEvt) { S.installEvt.prompt(); await S.installEvt.userChoice; S.installEvt = null; renderInstall(); }
    };
    const cp = document.getElementById('ins-copy');
    if (cp) cp.onclick = async () => {
      const link = location.origin + location.pathname + '#/install';
      try { await navigator.clipboard.writeText(link); } catch (e) { const ta = document.createElement('textarea'); ta.value = link; document.body.appendChild(ta); ta.select(); document.execCommand('copy'); ta.remove(); }
      cp.textContent = '✓ ' + t('copied');
    };
  }

  async function renderAccount() {
    const u = S.user;
    shell(`
      <div class="section-title"><span class="st-ico">👤</span> ${t('accountTitle')}</div>
      <div class="notes-box">
        <div class="activity-row"><span class="ac-ava" id="ac-ava">👤</span><span><b>${esc(u.name || '-')}</b>
          <button class="btn btn-sm btn-ghost" id="ac-ava-btn">${t('setAvatar')}</button>
          <input type="file" id="ac-ava-in" accept="image/*" style="display:none"></span></div>
        <div class="activity-row"><span class="ac-ico">✉️</span><span dir="ltr">${esc(u.email || '')}</span></div>
        <div class="activity-row"><span class="ac-ico">🛡️</span><span>${t('role')}: <b>${u.role === 'admin' ? t('adminRole') : t('userRole')}</b></span></div>
        <div class="activity-row"><span class="ac-ico">⚧️</span><span>${t('genderLabel')}:
          <select id="ac-gender" class="input" style="width:auto;display:inline-block;padding:6px 10px">
            <option value="female" ${u.gender !== 'male' ? 'selected' : ''}>${t('female')}</option>
            <option value="male" ${u.gender === 'male' ? 'selected' : ''}>${t('male')}</option>
          </select>
          <button class="btn btn-sm btn-primary" id="ac-gender-save">${t('save')}</button></span></div>
      </div>
      <div class="section-title" style="margin-top:18px"><span class="st-ico">📧</span> ${t('emailAlertsTitle')}</div>
      <div class="notes-box">
        <div class="activity-row"><span class="ac-ico">⏰</span><span>${t('emailAlertsDesc')}</span></div>
        <div class="activity-row"><span class="ac-ico">🔀</span><span>${t('emailAlertsState')}: <b id="ea-state">${u.email_alerts === false ? t('emailAlertsOff') : t('emailAlertsOn')}</b>
          <button class="btn btn-sm btn-primary" id="ea-toggle">${u.email_alerts === false ? t('mfaEnable') : t('mfaDisable')}</button></span></div>
      </div>
      <div id="backup-slot"></div>
      <div class="section-title" style="margin-top:18px"><span class="st-ico">🔐</span> ${t('mfaTitle')}</div>
      <div class="notes-box" id="mfa-box"><div class="activity-row"><span class="ac-ico">⏳</span><span>…</span></div></div>
      <div class="section-title" style="margin-top:18px"><span class="st-ico">🔒</span> ${t('lockTitle')}</div>
      <div class="notes-box" id="lock-box"><div class="activity-row"><span class="ac-ico">⏳</span><span>…</span></div></div>
      <div style="display:flex;gap:10px;margin-top:18px;flex-wrap:wrap">
        <button class="btn btn-gold" id="ac-install" ${S.installEvt ? '' : 'disabled'}>📲 ${t('install')}</button>
        <button class="btn btn-ghost" id="ac-out">${t('logout')}</button>
      </div>`, 'account');
    document.getElementById('ac-out').onclick = async () => { await DB.signOut(); S.user = null; location.hash = ''; renderAuth('login'); };
    document.getElementById('ea-toggle').onclick = async (ev) => {
      const btn = ev.currentTarget;
      btn.disabled = true;
      try {
        const next = !(S.user.email_alerts !== false);
        await DB.setEmailAlerts(next);
        S.user.email_alerts = next;
        document.getElementById('ea-state').textContent = next ? t('emailAlertsOn') : t('emailAlertsOff');
        btn.textContent = next ? t('mfaDisable') : t('mfaEnable');
        toast('✓', 'ok');
      } catch (e) { toast(e.message || String(e), 'warn'); }
      btn.disabled = false;
    };
    // full backup export (owner/admin only, downloads to her own device)
    if (true) {
      const slot = document.getElementById('backup-slot');
      if (slot) {
        slot.innerHTML = `
          <div class="section-title" style="margin-top:18px"><span class="st-ico">💾</span> ${t('backupTitle')}</div>
          <div class="notes-box">
            <div class="activity-row" style="align-items:flex-start"><span class="ac-ico">⚠️</span><span>${t('backupNote')}</span></div>
            <div class="activity-row"><span class="ac-ico">📦</span><span>${t(S.user.role === 'admin' ? 'backupDesc' : 'backupDescUser')}</span></div>
            <div style="margin-top:8px"><button class="btn btn-sm btn-gold" id="backup-go">${t('backupBtn')}</button></div>
          </div>`;
        document.getElementById('backup-go').onclick = async (ev) => {
          const btn = ev.currentTarget;
          btn.disabled = true; btn.textContent = t('backupBusy');
          try { const m = await runBackup(); toast(m && m.storage_failed ? t('backupPartial').replace('{n}', m.storage_failed) : t('backupDone'), 'ok'); }
          catch (x) { console.error(x); toast(t('backupErr'), 'warn'); }
          btn.disabled = false; btn.textContent = t('backupBtn');
        };
      }
    }
    // app lock (device biometrics)
    (async () => {
      const box = document.getElementById('lock-box');
      if (!box) return;
      if (!await Lock.supported()) {
        box.innerHTML = `<div class="activity-row"><span class="ac-ico">🚫</span><span>${t('lockUnavailable')}</span></div>`;
        return;
      }
      const on = Lock.isEnabled(u.id);
      box.innerHTML = `
        <div class="activity-row" style="align-items:flex-start"><span class="ac-ico">ℹ️</span><span>${t('lockHonest')}</span></div>
        <div class="activity-row"><span class="ac-ico">${on ? '✅' : '🔓'}</span><span>${t(on ? 'lockOn' : 'lockOff')}</span></div>
        <div style="margin-top:8px"><button class="btn btn-sm ${on ? 'btn-danger' : 'btn-primary'}" id="lock-toggle">${t(on ? 'lockDisable' : 'lockEnable')}</button></div>`;
      document.getElementById('lock-toggle').onclick = async () => {
        if (Lock.isEnabled(u.id)) { Lock.disable(u.id); toast(t('lockDisable') + ' ✓', 'ok'); renderAccount(); return; }
        try { await Lock.enroll(u.id, u.email, u.name); toast(t('lockOn'), 'ok'); }
        catch (e5) { toast(t('lockUnavailable'), 'warn'); }
        renderAccount();
      };
    })();
    // two-step verification (TOTP)
    (async () => {
      const box = document.getElementById('mfa-box');
      if (!box) return;
      let factors = [];
      try { const lf = await window.__KHAZNA_SB.auth.mfa.listFactors(); factors = (lf.data && lf.data.totp) || []; } catch (e) { /* ignore */ }
      const verified = factors.find((f) => f.status === 'verified');
      box.innerHTML = verified
        ? `<div class="activity-row"><span class="ac-ico">✅</span><span>${t('mfaOn')}</span></div>
           <div style="margin-top:8px"><button class="btn btn-sm btn-danger" id="mfa-off">${t('mfaDisable')}</button></div>`
        : `<div class="activity-row"><span class="ac-ico">🔓</span><span>${t('mfaOff')}</span></div>
           <div style="margin-top:8px"><button class="btn btn-sm btn-primary" id="mfa-on">${t('mfaEnable')}</button></div>`;
      const onBtn = document.getElementById('mfa-on');
      if (onBtn) onBtn.onclick = async () => {
        try {
          const e = await window.__KHAZNA_SB.auth.mfa.enroll({ factorType: 'totp', friendlyName: 'khazna-' + (S.user.email || '') });
          if (e.error) throw e.error;
          const fid = e.data.id;
          openModal(`<h3>🔐 ${t('mfaTitle')}</h3>
            <p style="font-size:.9rem;margin:8px 0">${t('mfaScan')}</p>
            <div id="mfa-qr" style="display:grid;place-items:center;margin:10px 0"></div>
            <div class="activity-row" style="direction:ltr;justify-content:center"><code id="mfa-secret" style="user-select:all">${e.data.totp.secret}</code></div>
            <div class="field" style="margin-top:10px"><input id="mfa-code" class="input" inputmode="numeric" maxlength="6" dir="ltr" placeholder="123456" style="text-align:center;letter-spacing:4px"></div>
            <div class="modal-actions"><button class="btn btn-primary" id="mfa-go">${t('mfaVerify')}</button>
            <button class="btn btn-ghost" id="mfa-cancel">${t('cancel')}</button></div>`);
          document.getElementById('mfa-qr').innerHTML = e.data.totp.qr_code || '';
          document.getElementById('mfa-cancel').onclick = async () => { closeModal(); try { await window.__KHAZNA_SB.auth.mfa.unenroll({ factorId: fid }); } catch (x) { /* ignore */ } };
          document.getElementById('mfa-go').onclick = async () => {
            const code = document.getElementById('mfa-code').value.trim();
            try {
              const ch = await window.__KHAZNA_SB.auth.mfa.challenge({ factorId: fid });
              if (ch.error) throw ch.error;
              const v = await window.__KHAZNA_SB.auth.mfa.verify({ factorId: fid, challengeId: ch.data.id, code });
              if (v.error) throw v.error;
              closeModal(); toast(t('mfaDone'), 'ok'); renderAccount();
            } catch (x) { toast(t('mfaErr'), 'warn'); }
          };
        } catch (x) { toast(x.message || String(x), 'warn'); }
      };
      const offBtn = document.getElementById('mfa-off');
      if (offBtn) offBtn.onclick = async () => {
        if (!(await confirmModal(t('mfaConfirmDisable')))) return;
        try {
          await window.__KHAZNA_SB.auth.mfa.unenroll({ factorId: verified.id });
          toast(t('mfaDisabled'), 'ok'); renderAccount();
        } catch (x) { toast(x.message || String(x), 'warn'); }
      };
    })();
    document.getElementById('ac-gender-save').onclick = async () => {
      const g = document.getElementById('ac-gender').value;
      await DB.setGender(g);
      S.user.gender = g; T.setGender(g);
      toast(t('saved'), 'ok');
    };
    document.getElementById('ac-ava-btn').onclick = () => document.getElementById('ac-ava-in').click();
    if (u.avatar) DB.getFileUrl({ storage_path: u.avatar }).then((url) => { document.getElementById('ac-ava').innerHTML = `<img src="${url}" alt="">`; });
    document.getElementById('ac-ava-in').onchange = async (e) => {
      const f = e.target.files && e.target.files[0];
      if (!f) return;
      try {
        const ext = (f.name.split('.').pop() || 'jpg').toLowerCase();
        const path = await DB.uploadChatFile(f, 'avatars', ext, f.type);
        await DB.setAvatar(path);
        S.user.avatar = path;
        document.getElementById('ac-ava').innerHTML = `<img src="${URL.createObjectURL(f)}" alt="">`;
        toast(t('saved') + ' ✓', 'ok');
      } catch (e2) { toast(e2.message || String(e2), 'warn'); }
    };
    document.getElementById('ac-install').onclick = async () => {
      if (S.installEvt) { S.installEvt.prompt(); await S.installEvt.userChoice; S.installEvt = null; renderAccount(); }
    };
  }

  // ---------- AI company radar (admin monitoring, priority ordered) ----------
  async function renderRadar() {
    await loadCompanies();
    const todayK = new Date().toISOString().slice(0, 10);
    const weekK = new Date(Date.now() + 7 * 86400000).toISOString().slice(0, 10);
    const appts = await DB.listAppointments().catch(() => []);
    const tasks = await DB.listTasks().catch(() => []);
    const apprs = S.user.role === 'admin' ? await DB.listAllApprovals().catch(() => []) : [];
    const files = await DB.listFiles({}).catch(() => []);
    const cmap = {}; (S.companies || []).forEach((c) => { cmap[c.id] = c.name; });
    const items = [];
    appts.filter((a) => a.appt_date < todayK).forEach((a) => items.push({ p: 1, ico: '⏰', txt: a.title, sub: (cmap[a.company_id] || '') + ' · ' + a.appt_date, go: '#/dates' }));
    tasks.filter((x) => x.status === 'open' && (Date.now() - new Date(x.created_at).getTime()) > 3 * 86400000).forEach((x) => items.push({ p: 1, ico: '🧠', txt: x.title, sub: (cmap[x.company_id] || '') + ' · ' + t('radarLateTask'), go: '#/work' }));
    appts.filter((a) => a.appt_date === todayK).forEach((a) => items.push({ p: 2, ico: '📌', txt: a.title, sub: (cmap[a.company_id] || '') + ' · ' + t('radarToday'), go: '#/dates' }));
    apprs.filter((a) => a.status === 'pending').forEach((a) => items.push({ p: 2, ico: '✅', txt: t('radarAppr', { name: a.requested_by_name || '' }), sub: fmtDate(a.created_at), go: '#/approvals' }));
    appts.filter((a) => a.appt_date > todayK && a.appt_date <= weekK).forEach((a) => items.push({ p: 3, ico: '🗓️', txt: a.title, sub: (cmap[a.company_id] || '') + ' · ' + a.appt_date, go: '#/dates' }));
    (S.companies || []).forEach((c) => {
      try {
        const comp = window.Engines.companyCompleteness(c.id, files);
        const n = comp.founding.missing.length + comp.tax.missing.length + comp.audit.missing.length;
        if (n) items.push({ p: 3, ico: '🗂️', txt: t('radarMissing', { n }), sub: c.name, go: '#/checklist/' + c.id });
        const day = new Date().getDate();
        if (comp.tax.missing.length && day >= 20) items.push({ p: 1, ico: '⚠️', txt: t('predTaxLate'), sub: c.name + ' · ' + t('radarPred'), go: '#/checklist/' + c.id });
        const cfiles = files.filter((f) => f.company_id === c.id && !f.deleted_at);
        if (cfiles.length === 0) items.push({ p: 2, ico: '📭', txt: t('predEmpty'), sub: c.name + ' · ' + t('radarPred'), go: '#/company/' + c.id });
      } catch (e) { /* engine optional */ }
    });
    try {
      const acts = await DB.listActivity(400).catch(() => []);
      for (const u of window.Engines.unusualAccess(acts || [])) items.push({ p: 1, ico: '🚨', txt: u.txt, sub: u.sub + ' · ' + t('radarUnusual'), go: '#/radar' });
    } catch (e) { /* engine optional */ }
    items.sort((a, b) => a.p - b.p);
    const pcls = { 1: 'radar-p1', 2: 'radar-p2', 3: 'radar-p3' };
    const plab = { 1: t('radarP1'), 2: t('radarP2'), 3: t('radarP3') };
    shell(`
      <div class="section-title"><span class="st-ico">📡</span> ${t('radarTitle')} (${items.length})</div>
      ${items.length ? items.map((it) => `<div class="appr-row radar-row ${pcls[it.p]}" data-go="${it.go}">
        <div class="appr-ico">${it.ico}</div>
        <div class="appr-info"><div class="appr-name">${esc(it.txt)}</div><div class="appr-meta">${esc(it.sub)}</div></div>
        <span class="radar-badge ${pcls[it.p]}">${plab[it.p]}</span>
      </div>`).join('') : `<div class="empty-state"><div class="big">✨</div><div class="t">${t('radarClear')}</div></div>`}
    `, 'sections');
    bindGo();
  }

  // ---------- bulk approvals (admin, one screen) ----------
  async function renderApprovals() {
    await loadCompanies();
    const apprs = await DB.listAllApprovals();
    const files = await DB.listFiles({});
    const fmap = {}; files.forEach((f) => { fmap[f.id] = f; });
    const cmap = {}; (S.companies || []).forEach((c) => { cmap[c.id] = c.name; });
    const pend = apprs.filter((a) => a.status === 'pending');
    const rows = pend.map((a) => {
      const f = fmap[a.file_id] || {};
      const cname = cmap[f.company_id] || '';
      return `<div class="appr-row" data-row="${a.id}">
        <div class="appr-ico">${fileIcon(f.name || '')}</div>
        <div class="appr-info">
          <div class="appr-name">${esc(f.name || a.file_id)}</div>
          <div class="appr-meta">${esc(cname)} · ${t('apprBy')}: ${esc(a.requested_by_name || '')} · ${fmtDate(a.created_at)}${a.note ? ' · ' + esc(a.note) : ''}</div>
        </div>
        <button class="btn btn-sm btn-primary" data-ok="${a.id}">${t('approve')}</button>
        <button class="btn btn-sm btn-ghost" data-no="${a.id}">${t('reject')}</button>
      </div>`;
    }).join('');
    shell(`
      <div class="section-title"><span class="st-ico">✅</span> ${t('approvalsTitle')} (${pend.length})</div>
      ${pend.length > 1 ? `<div style="margin-bottom:10px"><button class="btn btn-primary" id="ap-all">${t('approveAll')}</button></div>` : ''}
      ${pend.length ? rows : `<div class="empty-state"><div class="big">🎉</div><div class="t">${t('noApprovals')}</div></div>`}
    `, 'sections');
    const decide = async (id, status) => {
      await DB.decideApproval(id, status, '');
      document.querySelector(`[data-row="${id}"]`)?.remove();
      toast(t('saved'), 'ok');
    };
    document.querySelectorAll('[data-ok]').forEach((b) => { b.onclick = () => decide(b.dataset.ok, 'approved'); });
    document.querySelectorAll('[data-no]').forEach((b) => { b.onclick = () => decide(b.dataset.no, 'rejected'); });
    const allBtn = document.getElementById('ap-all');
    if (allBtn) allBtn.onclick = async () => {
      allBtn.disabled = true;
      for (const a of pend) { try { await DB.decideApproval(a.id, 'approved', ''); } catch (e) { /* continue */ } }
      toast(t('approvedN', { n: pend.length }), 'ok');
      renderApprovals();
    };
  }

  async function loadJsZip() {
    if (window.JSZip) return window.JSZip;
    await new Promise((res, rej) => {
      const sc = document.createElement('script');
      sc.src = 'https://cdn.jsdelivr.net/npm/jszip@3.10.1/dist/jszip.min.js';
      sc.integrity = 'sha384-+mbV2IY1Zk/X1p/nWllGySJSUN8uMs+gUAN10Or95UBH0fpj6GfKgPmgC5EXieXG';
      sc.crossOrigin = 'anonymous';
      sc.onload = res; sc.onerror = () => rej(new Error('jszip cdn'));
      document.head.appendChild(sc);
    });
    return window.JSZip;
  }

  async function runBackup() {
    const sb = window.__KHAZNA_SB;
    const JSZip = await loadJsZip();
    const zip = new JSZip();
    const TABLES = ['activity','app_settings','appointments','chat_messages','chat_reads','chat_stars','checklist_items','companies','company_access','dm_reads','dm_threads','file_approvals','files','gov_deadlines','id_view_logs','notes','notifications','permission_grants','profiles','recurring_docs','share_links','signup_data','stickers','tasks'];
    const manifest = { app: (window.APP_CONFIG && APP_CONFIG.BRAND) || 'khazna', taken_at: new Date().toISOString(), tables: {}, storage_files: 0, storage_failed: 0, failed_tables: [] };
    for (const tb of TABLES) {
      try {
        const r = await sb.from(tb).select('*');
        if (r.error) throw r.error;
        zip.file('data/' + tb + '.json', JSON.stringify(r.data, null, 1));
        manifest.tables[tb] = r.data.length;
      } catch (e) { manifest.failed_tables.push(tb); }
    }
    // storage: recursive list + download every file
    const bucket = sb.storage.from('company-files');
    async function walk(path) {
      const l = await bucket.list(path || '', { limit: 1000, sortBy: { column: 'name', order: 'asc' } });
      if (l.error) throw l.error;
      for (const it of (l.data || [])) {
        const full = (path ? path + '/' : '') + it.name;
        if (!it.id) { await walk(full); continue; }
        const d = await bucket.download(full);
        if (d.error) { manifest.storage_failed++; continue; }
        zip.file('files/' + full, d.data);
        manifest.storage_files++;
      }
    }
    await walk('');
    zip.file('manifest.json', JSON.stringify(manifest, null, 1));
    const blob = await zip.generateAsync({ type: 'blob', compression: 'DEFLATE' });
    const stamp = new Date().toISOString().slice(0, 16).replace(/[-:T]/g, '');
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = 'khazna-backup-' + stamp + '.zip';
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 30000);
    if (manifest.failed_tables.length) throw new Error('partial: ' + manifest.failed_tables.join(','));
    return manifest;
  }

  function renderReset(prefEmail) {
    document.getElementById('app').innerHTML = `
      <div class="pending-box">
        <div class="big">🔑</div>
        <h2>${t('forgotTitle')}</h2>
        <div class="field"><label class="lbl">${t('email')}</label><input id="r-email" class="input" type="email" dir="ltr" value="${esc(prefEmail || '')}"></div>
        <div id="r-step2" style="display:none">
          <p style="font-size:.9rem;margin:10px 0">${t('forgotSentCode')}</p>
          <div class="field"><input id="r-code" class="input" inputmode="numeric" maxlength="6" dir="ltr" placeholder="${t('forgotCodePh')}" style="text-align:center;letter-spacing:4px"></div>
          <div class="field"><label class="lbl">${t('forgotNewPass')}</label><input id="r-pass" class="input" type="password" dir="ltr"></div>
        </div>
        <div style="margin-top:14px;display:flex;gap:10px;justify-content:center;flex-wrap:wrap">
          <button class="btn btn-primary" id="r-go">${t('forgotSend')}</button>
          <button class="btn btn-ghost" id="r-back">${t('back')}</button>
        </div>
        <div class="err" id="r-err" style="text-align:center"></div>
      </div>`;
    const err = document.getElementById('r-err');
    document.getElementById('r-back').onclick = () => renderAuth('login');
    document.getElementById('r-go').onclick = async () => {
      err.textContent = '';
      const email = document.getElementById('r-email').value.trim();
      const step2 = document.getElementById('r-step2');
      if (step2.style.display === 'none') {
        if (!email || !/^\S+@\S+\.\S+$/.test(email)) { err.textContent = t('errEmail'); return; }
        try { await DB.resetPassword(email); step2.style.display = ''; document.getElementById('r-go').textContent = t('forgotGo'); }
        catch (e3) { err.textContent = e3.message; }
        return;
      }
      const code = document.getElementById('r-code').value.trim();
      const pass = document.getElementById('r-pass').value;
      if (pass.length < 8 || !/[A-Za-z]/.test(pass) || !/[0-9]/.test(pass)) { err.textContent = t('errPass'); return; }
      try {
        const v = await window.__KHAZNA_SB.auth.verifyOtp({ email, token: code, type: 'recovery' });
        if (v.error) throw v.error;
        const u = await window.__KHAZNA_SB.auth.updateUser({ password: pass });
        if (u.error) throw u.error;
        S.user = await DB.profileOf((await window.__KHAZNA_SB.auth.getUser()).data.user);
        toast(t('forgotDone'), 'ok');
        route();
      } catch (e3) { err.textContent = t('forgotErr'); }
    };
  }

  function renderRecoverySet() {
    document.getElementById('app').innerHTML = `
      <div class="pending-box">
        <div class="big">🔑</div>
        <h2>${t('forgotSetNew')}</h2>
        <div class="field"><label class="lbl">${t('forgotNewPass')}</label><input id="rp-pass" class="input" type="password" dir="ltr"></div>
        <div style="margin-top:14px;display:flex;gap:10px;justify-content:center;flex-wrap:wrap">
          <button class="btn btn-primary" id="rp-go">${t('forgotGo')}</button>
          <button class="btn btn-ghost" id="rp-back">${t('back')}</button>
        </div>
        <div class="err" id="rp-err" style="text-align:center"></div>
      </div>`;
    const err = document.getElementById('rp-err');
    document.getElementById('rp-back').onclick = async () => { try { await DB.signOut(); } catch (e4) { /* ignore */ } S.user = null; renderAuth('login'); };
    const go = async () => {
      err.textContent = '';
      const pass = document.getElementById('rp-pass').value;
      if (pass.length < 8 || !/[A-Za-z]/.test(pass) || !/[0-9]/.test(pass)) { err.textContent = t('errPass'); return; }
      try {
        const u = await window.__KHAZNA_SB.auth.updateUser({ password: pass });
        if (u.error) throw u.error;
        S.user = await DB.profileOf((await window.__KHAZNA_SB.auth.getUser()).data.user);
        toast(t('forgotDone'), 'ok');
        route();
      } catch (e4) { err.textContent = t('forgotErr'); }
    };
    document.getElementById('rp-go').onclick = go;
    document.getElementById('rp-pass').onkeydown = (e) => { if (e.key === 'Enter') go(); };
  }

  function renderMfaGate() {
    document.getElementById('app').innerHTML = `
      <div class="pending-box">
        <div class="big">🔐</div>
        <h2>${t('mfaLoginTitle')}</h2>
        <p>${t('mfaLoginSub')}</p>
        <div class="field" style="margin-top:14px"><input id="gate-code" class="input" inputmode="numeric" maxlength="6" dir="ltr" placeholder="123456" style="text-align:center;letter-spacing:4px"></div>
        <div style="margin-top:14px;display:flex;gap:10px;justify-content:center">
          <button class="btn btn-primary" id="gate-go">${t('mfaVerify')}</button>
          <button class="btn btn-ghost" id="gate-out">${t('logout')}</button>
        </div>
      </div>`;
    document.getElementById('gate-out').onclick = async () => { await DB.signOut(); S.user = null; renderAuth('login'); };
    const go = async () => {
      const code = document.getElementById('gate-code').value.trim();
      try {
        const lf = await window.__KHAZNA_SB.auth.mfa.listFactors();
        const f = ((lf.data && lf.data.totp) || []).find((x) => x.status === 'verified');
        if (!f) return route();
        const ch = await window.__KHAZNA_SB.auth.mfa.challenge({ factorId: f.id });
        if (ch.error) throw ch.error;
        const v = await window.__KHAZNA_SB.auth.mfa.verify({ factorId: f.id, challengeId: ch.data.id, code });
        if (v.error) throw v.error;
        route();
      } catch (e) { toast(t('mfaErr'), 'warn'); }
    };
    document.getElementById('gate-go').onclick = go;
    document.getElementById('gate-code').onkeydown = (e) => { if (e.key === 'Enter') go(); };
  }

  // background revalidate landed new data: re-render unless the user is mid-input or a modal is open
  let aalCache = { at: 0, gate: false };
  let khRefreshTimer = null;
  window.__KH_ONFRESH = () => {
    if (document.hidden) return;
    const ae = document.activeElement;
    if (ae && /^(INPUT|TEXTAREA|SELECT)$/.test(ae.tagName || '')) return;
    const mr = document.getElementById('modal-root');
    if (mr && mr.innerHTML && mr.innerHTML.trim()) return;
    clearTimeout(khRefreshTimer);
    khRefreshTimer = setTimeout(() => { route(); }, 300);
  };

  // prefetch the likely data of a link while the finger is still landing on it
  document.addEventListener('pointerdown', (e) => {
    try {
      const a = e.target && e.target.closest ? e.target.closest('[data-go],a[href^="#/"]') : null;
      if (!a) return;
      prefetchFor(a.getAttribute('data-go') || a.getAttribute('href') || '');
    } catch (err) { /* ignore */ }
  }, { passive: true });
  function prefetchFor(h) {
    const p = String(h).replace(/^#\/?/, '').split('/');
    try {
      if (p[0] === 'company' && p[1]) { DB.listFiles({ companyId: p[1] }).catch(() => {}); DB.getNotes(p[1]); }
      else if (p[0] === 'section' && p[1] && p[2]) { DB.listFilesAll({ companyId: p[1], section: p[2] }).catch(() => {}); }
      else if (p[0] === 'notifications') { DB.listNotifications(50).catch(() => {}); DB.unreadCount().catch(() => {}); }
      else if (p[0] === 'home') { DB.listFiles({}).catch(() => {}); DB.listActivity(6).catch(() => {}); }
      else if (p[0] === 'dates') { DB.listAppointments().catch(() => {}); DB.listGovDeadlines().catch(() => {}); }
      else if (p[0] === 'board' || p[0] === 'work') { DB.listTasks().catch(() => {}); }
      else if (p[0] === 'chat' || p[0] === 'room') { DB.listChat(60, null).catch(() => {}); }
    } catch (err) { /* ignore */ }
  }

  // ---------- router ----------
  async function route() {
    const hp = location.hash.replace(/^#\/?/, '').split('/');
    if (hp[0] === 'share' && hp[1]) { await loadJsOnce('js/share.js'); return window.SharePage.view(hp[1]); }
    if (hp[0] === 'install') return renderInstall(); // public: works logged-out too, so the install link can be shared with future employees
    if (window.__khaznaRecovery && S.user) { window.__khaznaRecovery = false; renderRecoverySet(); return; }
    if (!S.user) { T.setGender(''); renderAuth('login'); return; }
    T.setGender(S.user.gender || '');
    try {
      if (Date.now() - aalCache.at > 5 * 60 * 1000) {
        const aal = await window.__KHAZNA_SB.auth.mfa.getAuthenticatorAssuranceLevel();
        aalCache = { at: Date.now(), gate: !!(aal && aal.data && aal.data.currentLevel === 'aal1' && aal.data.nextLevel === 'aal2') };
      }
      if (aalCache.gate) return renderMfaGate();
    } catch (e) { /* mfa check optional */ }
    if (S.user.status !== 'approved') { renderPending(S.user.status === 'rejected'); return; }
    const h = location.hash.replace(/^#\/?/, '') || 'home';
    const parts = h.split('/');
    const r = parts[0] || 'home';
    CUR_ROUTE = r;
    const skTimer = setTimeout(() => { try { shell('<div class="sk-wrap"><div class="sk sk-t"></div><div class="sk sk-r"></div><div class="sk sk-r"></div><div class="sk sk-r"></div></div>', ''); } catch (e) { /* ignore */ } }, 140);
    try {
      if (r === 'doc' && parts[1]) {
        const df = await DB.getFile(parts[1]).catch(() => null);
        if (!df) { toast(t('docNotFound'), 'warn'); return await renderHome(); }
        window.__khaznaOpenFile = df.id;
        location.hash = '#/section/' + df.company_id + '/' + df.section;
        return;
      }
      if (S.user && S.user.role === 'auditor' && ['upload', 'importCompanies', 'admin', 'approvals', 'employees', 'signdata', 'requests', 'access'].indexOf(r) !== -1) {
        location.hash = '#/home';
        return;
      }
      if (r === 'home') return await renderHome();
      if (r === 'assistant') { await loadJsOnce('js/assistant.js'); return window.Assistant.view(shell, t, helpers()); }
      if (r === 'voice') { await loadJsOnce('js/voice.js'); return window.VoiceAI.view(shell, t, helpers()); }
      if (r === 'upload') { await loadJsOnce('js/upload.js'); return window.Upload.view(shell, t, helpers()); }
      if (r === 'company' && parts[1]) return window.Views.company(parts[1], shell, helpers());
      if (r === 'section' && parts[1] && parts[2]) return window.Views.section(parts[1], parts[2], shell, helpers());
      if (r === 'checklist' && parts[1]) return window.Views.checklist(parts[1], shell, helpers());
      if (r === 'custody' && parts[1]) return window.Views.custody(parts[1], shell, helpers());
      if (r === 'meet' && parts[1]) { await loadJsOnce('js/rtc.js'); return window.Views.meet(parts[1], shell, helpers()); }
      if (r === 'templates') { await loadJsOnce('js/docgen.js'); return window.Views.templates(shell, helpers()); }
      if (r === 'import') return window.Views.importCompanies(shell, helpers());
      if (r === 'minutes' && parts[1]) return window.Views.minutes(parts[1], shell, helpers());
      if (r === 'bankmatch' && parts[1]) { await loadJsOnce('js/bankmatch.js'); return window.BankMatch.view(parts[1], shell, t, helpers()); }
      if (r === 'calc') { await loadJsOnce('js/calc.js'); return window.Calc.view(shell, t, helpers()); }
      if (r === 'pnl') { await loadJsOnce('js/pnl.js'); return window.PnL.view(shell, t, helpers()); }
      if (r === 'ereview') { await loadJsOnce('js/ereview.js'); return window.EReview.view(shell, t, helpers()); }
      if (r === 'suppliers') { await loadJsOnce('js/suppliers.js'); return window.Suppliers.view(shell, t, helpers()); }
      if (r === 'contracts') { await loadJsOnce('js/contracts.js'); return window.Contracts.view(shell, t, helpers()); }
      if (r === 'intel' && parts[1]) { await loadJsOnce('js/intel.js'); return window.Intel.view(parts[1], shell, t, helpers()); }
      if (r === 'history' && parts[1]) { await loadJsOnce('js/history.js'); return window.History.view(parts[1], shell, t, helpers()); }
      if (r === 'aging') { await loadJsOnce('js/aging.js'); return window.Aging.view(shell, t, helpers()); }
      if (r === 'cashflow') { await loadJsOnce('js/cashflow.js'); return window.Cashflow.view(shell, t, helpers()); }
      if (r === 'budget') { await loadJsOnce('js/budget.js'); return window.Budget.view(shell, t, helpers()); }
      if (r === 'assets') { await loadJsOnce('js/assets.js'); return window.Assets.view(shell, t, helpers()); }
      if (r === 'match') { await loadJsOnce('js/match.js'); return window.Match.view(shell, t, helpers()); }
      if (r === 'closecheck') { await loadJsOnce('js/closecheck.js'); return window.CloseCheck.view(shell, t, helpers()); }
      if (r === 'cheques') { await loadJsOnce('js/cheques.js'); return window.Cheques.view(shell, t, helpers()); }
      if (r === 'pettycash') { await loadJsOnce('js/pettycash.js'); return window.PettyCash.view(shell, t, helpers()); }
      if (r === 'parties') { await loadJsOnce('js/parties.js'); return window.Parties.view(shell, t, helpers()); }
      if (r === 'hr') { await loadJsOnce('js/hr.js'); return window.HR.view(shell, t, helpers()); }
      if (r === 'inventory') { await loadJsOnce('js/inventory.js'); return window.Inventory.view(shell, t, helpers()); }
      if (r === 'projects') { await loadJsOnce('js/projects.js'); return window.Projects.view(shell, t, helpers()); }
      if (r === 'purchasing') { await loadJsOnce('js/purchasing.js'); return window.Purchasing.view(shell, t, helpers()); }
      if (r === 'dates') return window.Views.dates(shell, helpers());
      if (r === 'calendar') return window.Views.calendar(shell, helpers());
      if (r === 'compare') return window.Views.compare(shell, helpers());
      if (r === 'closing') return window.Views.closing(shell, helpers());
      if (r === 'notifications') return window.Views.notifications(shell, helpers());
      if (r === 'work') return window.Views.work(shell, helpers());
      if (r === 'board') return window.Views.board(shell, helpers());
      if (r === 'admin') { if (S.user.role !== 'admin') { location.hash = '#/home'; return; } return window.Views.admin(shell, helpers()); }
      if (r === 'employees') { if (S.user.role !== 'admin' && S.user.role !== 'assistant') { location.hash = '#/home'; return; } return window.Views.employees(shell, helpers()); }
      if (r === 'access') return window.Views.access(shell, helpers());
      if (r === 'signdata') { const ok = S.user.role === 'admin' || (S.user.role === 'assistant' && ((S.user.permissions || []).indexOf('view_ids') !== -1 || (S.user.tempPerms || []).indexOf('view_ids') !== -1)); if (!ok) { location.hash = '#/home'; return; } return window.Views.signupData(shell, helpers()); }
      if (r === 'approvals') { if (S.user.role !== 'admin') { location.hash = '#/home'; return; } return await renderApprovals(); }
      if (r === 'radar') { if (S.user.role !== 'admin') { location.hash = '#/home'; return; } return await renderRadar(); }
      if (r === 'sections') return renderSections();
      if (r === 'search') return window.Views.search(shell, helpers(), decodeURIComponent(parts.slice(1).join('/') || ''));
      if (r === 'requests') return window.Views.requests(shell, helpers());
      if (r === 'storage') return window.Views.storage(shell, helpers());
      if (r === 'install') return renderInstall();
      if (r === 'invite') return renderInvite();
      if (r === 'etax') { await loadJsOnce('js/etax.js'); return window.Etax.view(shell, t, helpers()); }
      if (r === 'txcheck') { await loadJsOnce('js/txcheck.js'); return window.TxCheck.view(shell, t, helpers()); }
      if (r === 'chat') return window.Views.dm(shell, helpers());
      if (r === 'room') return window.Views.chat(shell, helpers(), parts[1] && parts[1] !== 'group' ? parts[1] : null);
      if (r === 'dm' && parts[1]) { location.hash = '#/room/' + parts[1]; return; }
      if (r === 'dm') { location.hash = '#/chat'; return; }
      if (r === 'logout') { await DB.signOut(); S.user = null; location.hash = ''; return renderAuth('login'); }
      if (r === 'account') return await renderAccount();
      return await renderHome();
    } catch (e) {
      console.error(e);
      shell(`<div class="empty-state"><div class="big">⚠️</div><div class="t">${esc(e.message || 'Error')}</div><div style="margin-top:12px"><button class="btn btn-primary" id="view-reset">${esc(t('fixReload'))}</button></div></div>`, '');
      const vr = document.getElementById('view-reset');
      if (vr) vr.onclick = () => window.__khaznaReset();
    } finally {
      clearTimeout(skTimer);
    }
  }
  function helpers() {
    return { S, DB, E, t, T, esc, fmtSize, fmtDate, fmtTime, toast, openModal, closeModal, confirmModal, promptModal, fileIcon, bindGo, loadCompanies, loadJsZip };
  }

  window.__KHAZNA_DB = DB;

  // ---------- boot ----------
  function mountOfflineBanner() {
    const ob = document.createElement('div');
    ob.id = 'offline-banner';
    ob.style.cssText = 'display:none;position:fixed;bottom:8px;left:8px;right:8px;z-index:9999;background:#92400e;color:#fff;padding:10px 14px;border-radius:12px;font-size:.85rem;text-align:center;box-shadow:0 4px 14px rgba(0,0,0,.3)';
    document.body.appendChild(ob);
    const sync = () => { ob.textContent = t('offlineBanner'); ob.style.display = (!navigator.onLine || window.__KHAZNA_OFFLINE_FALLBACK) ? 'block' : 'none'; };
    window.addEventListener('online', sync);
    window.addEventListener('offline', sync);
    window.__syncOfflineBanner = sync;
    sync();
  }

  // v132: detect newer deploys so nobody stays on a stale cached copy
  function mountVersionCheck() {
    const verCheck = async () => {
      try {
        const res = await fetch('sw.js?check=' + Date.now(), { cache: 'no-store' });
        if (!res || !res.ok) return;
        const txt = await res.text();
        const m = txt.match(/khazna-v(\d+)/);
        if (m && window.KHAZNA_V && +m[1] > window.KHAZNA_V && !document.getElementById('kh-update-banner')) {
          const b = document.createElement('div');
          b.id = 'kh-update-banner';
          b.style.cssText = 'position:fixed;bottom:10px;left:10px;right:10px;z-index:99998;background:#0e7c66;color:#fff;padding:12px 16px;border-radius:14px;font-size:.95rem;text-align:center;box-shadow:0 6px 18px rgba(0,0,0,.3);cursor:pointer;font-family:inherit';
          b.textContent = t('newVersion');
          b.onclick = () => window.__khaznaReset();
          document.body.appendChild(b);
        }
      } catch (e) { /* ignore */ }
    };
    verCheck();
    setInterval(verCheck, 300000);
    document.addEventListener('visibilitychange', () => { if (!document.hidden) verCheck(); });
  }

  async function boot() {
    mountOfflineBanner();
    mountVersionCheck();
    if ('serviceWorker' in navigator && !DEMO) {
      try { navigator.serviceWorker.register('sw.js'); } catch (e) { /* ignore */ }
    }
    window.addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); S.installEvt = e; });
    window.addEventListener('hashchange', async () => { await route(); if (window.__syncOfflineBanner) window.__syncOfflineBanner(); refreshBell(); });
    // notification bell badge: refresh on render + every 30s
    const refreshBell = async () => {
      try {
        if (!S.user) return;
        const n = await DB.unreadCount();
        const b = document.getElementById('bell-badge');
        if (b) { b.style.display = n ? 'grid' : 'none'; b.textContent = n > 99 ? '99+' : String(n); }
      } catch (e) { /* ignore */ }
    };
    setInterval(refreshBell, 30000);
    if (S.user) DB.pingSeen().catch(() => {});
    setInterval(() => { if (S.user) DB.pingSeen().catch(() => {}); }, 60000);
    window.__refreshBell = refreshBell;
    S.user = await DB.getSession();
    if (!DEMO) DB.onAuthChange((u, evt) => { if (evt === 'PASSWORD_RECOVERY') { renderRecoverySet(); return; } const prev = S.user && S.user.id; S.user = u; if (u && prev === u.id) return; route(); });
    if (S.user && !DEMO && Lock.isEnabled(S.user.id)) renderLock(); else await route();
    refreshBell();
    // auto-purge trash items older than 30 days (admin sessions, silent)
    if (S.user && S.user.role === 'admin' && !DEMO) {
      DB.purgeOldTrash(30).then((n) => { if (n > 0) DB.logActivity(t('purgeLog', { n }), '').catch(() => {}); }).catch(() => {});
    }
    window.__khaznaBootOK = true;
    const br = document.getElementById('kh-boot-recovery');
    if (br) br.remove();
  }

  boot();
  return { S, DB, t, esc, toast, route, DEMO };
})();
