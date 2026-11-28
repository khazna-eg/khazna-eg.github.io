// history.js — company history rebuild: who uploaded/edited/approved what and when,
// plus "which documents existed on date X" (from created_at / deleted_at).
window.History = (function () {
  async function view(companyId, shell, t, H) {
    const { DB, esc, toast, fmtDate, fmtTime } = H;
    const companies = await H.loadCompanies();
    const c = companies.find((x) => x.id === companyId);
    if (!c) { location.hash = '#/home'; return; }

    shell(`
      <div class="breadcrumb"><a href="#/home">${t('navHome')}</a> ‹ <a href="#/company/${c.id}">${esc(c.name)}</a> ‹ <b>${t('hiTitle')}</b></div>
      <div class="company-head"><div class="folder-ico">🕰️</div><h1>${t('hiTitle')}</h1></div>
      <p style="color:var(--muted);margin-bottom:14px">${t('hiSub')}</p>
      <div class="notes-box" style="margin-bottom:14px">
        <b>📅 ${t('hiDocsAt')}</b>
        <div style="display:flex;gap:8px;margin-top:8px;flex-wrap:wrap;align-items:center">
          <input type="date" id="hi-date" class="input" style="max-width:170px">
          <button class="btn btn-primary btn-sm" id="hi-show">${t('hiShow')}</button>
        </div>
        <div id="hi-docs"></div>
      </div>
      <div id="hi-out"><div class="notes-box" style="color:var(--muted)">${t('inLoading')}</div></div>`, null);

    let files = [], acts = [], apprs = [], mins = [], contracts = [], users = [];
    try {
      const res = await Promise.all([
        DB.listFilesAll(companyId),
        DB.listActivityCompany(c.name).catch(() => []),
        DB.listAllApprovals ? DB.listAllApprovals().catch(() => []) : Promise.resolve([]),
        DB.listMinutes(companyId).catch(() => []),
        DB.listContracts ? DB.listContracts().catch(() => []) : Promise.resolve([]),
        DB.listUsers ? DB.listUsers().catch(() => []) : Promise.resolve([]),
      ]);
      files = res[0]; acts = res[1]; apprs = res[2]; mins = res[3]; contracts = res[4]; users = res[5];
    } catch (e) {
      document.getElementById('hi-out').innerHTML = `<div class="notes-box" style="color:var(--danger)">${esc(e.message || String(e))}</div>`;
      return;
    }
    const uname = {};
    (users || []).forEach((u) => { uname[u.id] = u.full_name || u.email || ''; });
    const who = (id, fallback) => esc(uname[id] || fallback || '');

    // ---- documents existing on a given date ----
    function docsAt() {
      const v = document.getElementById('hi-date').value;
      if (!v) return toast(t('hiPickDate'), 'err');
      const end = new Date(v + 'T23:59:59');
      const list = files.filter((f) => new Date(f.created_at) <= end && (!f.deleted_at || new Date(f.deleted_at) > end));
      const del = files.filter((f) => f.deleted_at && new Date(f.deleted_at) <= end);
      document.getElementById('hi-docs').innerHTML = `
        <div style="margin-top:10px;font-weight:700">${t('hiDocsCount', { n: list.length })}${del.length ? ` · <span style="color:var(--muted);font-weight:400">${t('hiDocsDeleted', { n: del.length })}</span>` : ''}</div>
        ${list.length ? list.map((f) => `<div class="activity-row" style="gap:8px"><span>📄</span><span style="flex:1">${esc(f.file_name)}</span><span style="color:var(--muted);font-size:.82em">${t(f.section) || ''}</span></div>`).join('') : `<div style="color:var(--muted);margin-top:6px">${t('inNone')}</div>`}`;
    }
    document.getElementById('hi-show').onclick = docsAt;

    // ---- merged event timeline ----
    const ev = [];
    const fileIds = {};
    files.forEach((f) => {
      fileIds[f.id] = f.file_name;
      ev.push({ ts: f.created_at, ico: '⬆', txt: t('hiEvUpload', { name: f.file_name }), who: who(f.uploaded_by) });
      if (f.deleted_at) ev.push({ ts: f.deleted_at, ico: '🗑️', txt: t('hiEvDelete', { name: f.file_name }), who: '' });
    });
    apprs.filter((a) => fileIds[a.file_id]).forEach((a) => {
      ev.push({ ts: a.created_at, ico: '✅', txt: t('hiEvApprReq', { name: fileIds[a.file_id] }), who: esc(a.requested_by_name || '') });
      if (a.decided_at && a.status !== 'pending') ev.push({ ts: a.decided_at, ico: a.status === 'approved' ? '👍' : '👎', txt: t(a.status === 'approved' ? 'hiEvApprOk' : 'hiEvApprNo', { name: fileIds[a.file_id] }), who: who(a.decided_by) });
    });
    mins.forEach((m) => ev.push({ ts: m.created_at, ico: '📝', txt: t('hiEvMinute', { name: m.title || '' }), who: who(m.created_by) }));
    contracts.filter((x) => x.company_id === companyId).forEach((x) => {
      ev.push({ ts: x.created_at, ico: '📜', txt: t('hiEvContract', { name: x.title }), who: who(x.created_by) });
      if (x.updated_at && x.updated_at.slice(0, 16) !== (x.created_at || '').slice(0, 16)) ev.push({ ts: x.updated_at, ico: '✏️', txt: t('hiEvContractEdit', { name: x.title }), who: '' });
    });
    acts.forEach((a) => ev.push({ ts: a.created_at, ico: '👁️', txt: a.action + (a.detail ? ' — ' + a.detail : ''), who: esc(a.actor_name || '') }));
    // de-dupe (same icon+text+who within the same minute)
    const seen = {};
    const events = ev.filter((e) => {
      const k = e.ico + '|' + e.txt + '|' + e.who + '|' + (e.ts || '').slice(0, 16);
      if (seen[k]) return false;
      seen[k] = true; return true;
    }).sort((a, b) => (b.ts || '').localeCompare(a.ts || '')).slice(0, 120);

    let lastDay = '';
    const rows = events.map((e) => {
      const dd = new Date(e.ts);
      const day = isNaN(dd) ? '' : dd.getFullYear() + '-' + String(dd.getMonth() + 1).padStart(2, '0') + '-' + String(dd.getDate()).padStart(2, '0');
      let head = '';
      if (day !== lastDay) { lastDay = day; head = `<div class="section-title" style="margin-top:12px"><span class="st-ico">🗓️</span> ${fmtDate(day)}</div>`; }
      return head + `<div class="activity-row" style="gap:8px">
        <span>${e.ico}</span>
        <span style="flex:1">${e.txt}</span>
        ${e.who ? `<b style="font-size:.85em">${e.who}</b>` : ''}
        <span style="color:var(--muted);font-size:.8em">${(e.ts || '').length > 10 ? fmtTime(e.ts) : ''}</span>
      </div>`;
    }).join('');

    document.getElementById('hi-out').innerHTML = `
      <div class="section-title"><span class="st-ico">🕰️</span> ${t('hiTimeline')} <span style="color:var(--muted);font-size:.72rem;font-weight:400">${t('hiTimelineSrc')}</span></div>
      <div class="notes-box">${rows || `<div style="color:var(--muted)">${t('hiEmpty')}</div>`}</div>`;
  }
  return { view };
})();
