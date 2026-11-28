// intel.js — financial intelligence center: one page per company.
// Built only from data the site really has: files metadata, completeness engine,
// tasks, contracts, approvals. Every section names its source honestly.
window.Intel = (function () {
  async function view(companyId, shell, t, H) {
    const { DB, E, esc, toast, fmtDate } = H;
    const companies = await H.loadCompanies();
    const c = companies.find((x) => x.id === companyId);
    if (!c) { location.hash = '#/home'; return; }
    const isAdmin = H.S.user && H.S.user.role === 'admin';

    shell(`
      <div class="breadcrumb"><a href="#/home">${t('navHome')}</a> ‹ <a href="#/company/${c.id}">${esc(c.name)}</a> ‹ <b>${t('inTitle')}</b></div>
      <div class="company-head"><div class="folder-ico">🧭</div><h1>${t('inTitle')}</h1></div>
      <p style="color:var(--muted);margin-bottom:14px">${t('inSub')}</p>
      <div id="in-out"><div class="notes-box" style="color:var(--muted)">${t('inLoading')}</div></div>`, null);

    const out = document.getElementById('in-out');
    let files = [], tasks = [], contracts = [], approvals = [];
    try {
      const res = await Promise.all([
        DB.listFiles({ companyId }),
        DB.listTasks().catch(() => []),
        DB.listContracts ? DB.listContracts().catch(() => []) : Promise.resolve([]),
        isAdmin && DB.listAllApprovals ? DB.listAllApprovals().catch(() => []) : Promise.resolve([]),
      ]);
      files = res[0] || []; tasks = res[1] || []; contracts = res[2] || []; approvals = res[3] || [];
    } catch (e) { out.innerHTML = `<div class="notes-box" style="color:var(--danger)">${esc(e.message || String(e))}</div>`; return; }

    const live = files.filter((f) => !f.deleted_at);
    const today = new Date(); today.setHours(0, 0, 0, 0);
    const todayK = today.toISOString().slice(0, 10);
    const weekAgo = Date.now() - 7 * 86400000;

    // ---- 1) overall state ----
    let comp = null, missTotal = 0;
    try {
      comp = window.Engines.companyCompleteness(companyId, files);
      missTotal = comp.founding.missing.length + comp.tax.missing.length + comp.audit.missing.length;
    } catch (e) { /* engine optional */ }
    const secCounts = {};
    live.forEach((f) => { secCounts[f.section] = (secCounts[f.section] || 0) + 1; });
    const weekCount = live.filter((f) => new Date(f.created_at).getTime() > weekAgo).length;
    const lastUp = live.map((f) => f.created_at).sort().pop();

    // ---- 2) missing documents (deterministic completeness lists) ----
    const missRows = [];
    if (comp) for (const sec of ['founding', 'tax', 'audit']) for (const m of comp[sec].missing) missRows.push([m, t(sec)]);

    // ---- 3) duplicate files (same normalized name, or same invoice number in 2+ files) ----
    const normName = (s) => (s || '').toLowerCase().replace(/\.[a-z0-9]{2,5}$/i, '').replace(/[\s\-_()]+/g, ' ').trim();
    const nameGroups = {};
    live.forEach((f) => { const k = normName(f.file_name); if (!k) return; (nameGroups[k] = nameGroups[k] || []).push(f.file_name); });
    const invGroups = {};
    live.forEach((f) => {
      const ex = f.meta && f.meta.extracted;
      if (!ex || !ex.invoiceNos) return;
      ex.invoiceNos.forEach((n) => { (invGroups[n] = invGroups[n] || []).push(f.file_name); });
    });
    const dupRows = [];
    Object.keys(nameGroups).filter((k) => nameGroups[k].length > 1).forEach((k) => dupRows.push({ why: t('inDupName'), names: nameGroups[k] }));
    Object.keys(invGroups).filter((k) => invGroups[k].length > 1).forEach((k) => dupRows.push({ why: t('inDupInv', { n: k }), names: invGroups[k] }));

    // ---- 4) overdue items (company-scoped only) ----
    const lateRows = [];
    tasks.filter((x) => x.company_id === companyId && x.status === 'open' && (Date.now() - new Date(x.created_at).getTime()) > 3 * 86400000)
      .forEach((x) => lateRows.push({ ico: '🧠', txt: x.title, why: t('inLateTask') }));
    contracts.filter((x) => x.company_id === companyId && x.end_date).forEach((x) => {
      const days = Math.round((new Date(x.end_date + 'T00:00:00') - today) / 86400000);
      if (days < 0) lateRows.push({ ico: '📜', txt: x.title, why: t('inLateContractExp', { d: Math.abs(days) }) });
      else if (days <= (x.alert_days == null ? 30 : x.alert_days)) lateRows.push({ ico: '📜', txt: x.title, why: t('inLateContractWarn', { d: days }) });
    });
    const fileIds = {}; live.forEach((f) => { fileIds[f.id] = f.file_name; });
    approvals.filter((a) => a.status === 'pending' && fileIds[a.file_id])
      .forEach((a) => lateRows.push({ ico: '✅', txt: fileIds[a.file_id], why: t('inLateApproval', { name: a.requested_by_name || '' }) }));

    // ---- 5) money signals from extracted text ----
    let fin = null;
    try { fin = window.Engines.financialInsights(live); } catch (e) { /* optional */ }
    const fmtN = (n) => (Math.round(n * 100) / 100).toLocaleString('en-EG');

    // health badge
    const issues = missTotal + dupRows.length + lateRows.length;
    const health = issues === 0 ? { cls: 'badge-approved', txt: t('inHealthOk') }
      : issues <= 3 ? { cls: 'badge-pending', txt: t('inHealthMid') }
      : { cls: 'badge-rejected', txt: t('inHealthBad') };

    out.innerHTML = `
      <div class="stats-row">
        <div class="stat"><div class="num">${live.length}</div><div class="label">${t('files')}</div></div>
        <div class="stat"><div class="num">${weekCount}</div><div class="label">${t('thisWeek')}</div></div>
        <div class="stat"><div class="num" style="color:${missTotal ? 'var(--danger)' : 'var(--ok)'}">${missTotal}</div><div class="label">${t('inStMissing')}</div></div>
        <div class="stat"><div class="num" style="color:${dupRows.length ? 'var(--gold-deep)' : 'var(--ok)'}">${dupRows.length}</div><div class="label">${t('inStDup')}</div></div>
        <div class="stat"><div class="num" style="color:${lateRows.length ? 'var(--danger)' : 'var(--ok)'}">${lateRows.length}</div><div class="label">${t('inStLate')}</div></div>
      </div>
      <div class="notes-box" style="margin-top:12px">
        <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px">
          <b>📊 ${t('inOverall')}</b>
          <span class="badge ${health.cls}">${health.txt}</span>
        </div>
        <div style="color:var(--muted);font-size:.88em;margin-top:6px">
          ${['founding', 'tax', 'audit'].map((s) => `${t(s)}: <b>${secCounts[s] || 0}</b>`).join(' · ')}
          ${lastUp ? ` · ${t('inLastUp')}: ${fmtDate(lastUp)}` : ''}
        </div>
      </div>
      <div class="section-title" style="margin-top:14px"><span class="st-ico">❗</span> ${t('inMissing')} <span style="color:var(--muted);font-size:.72rem;font-weight:400">${t('inSrcCompleteness')}</span></div>
      <div class="notes-box">
        ${missRows.length ? missRows.map(([a, b]) => `<div class="chk-row"><span>❗</span><span>${esc(a)}</span><span class="chk-src">${esc(b)}</span></div>`).join('') : `<div style="color:var(--muted)">${t('inNone')}</div>`}
      </div>
      <div class="section-title" style="margin-top:14px"><span class="st-ico">👯</span> ${t('inDup')} <span style="color:var(--muted);font-size:.72rem;font-weight:400">${t('inSrcDup')}</span></div>
      <div class="notes-box">
        ${dupRows.length ? dupRows.map((d) => `<div class="activity-row" style="display:block"><div style="font-weight:700">${esc(d.why)}</div><div style="color:var(--muted);font-size:.85em">${d.names.map(esc).join(' · ')}</div></div>`).join('') : `<div style="color:var(--muted)">${t('inNone')}</div>`}
      </div>
      <div class="section-title" style="margin-top:14px"><span class="st-ico">⏰</span> ${t('inLate')} <span style="color:var(--muted);font-size:.72rem;font-weight:400">${t('inSrcLate')}</span></div>
      <div class="notes-box">
        ${lateRows.length ? lateRows.map((r) => `<div class="activity-row" style="gap:8px"><span>${r.ico}</span><span style="flex:1">${esc(r.txt)}</span><span style="color:var(--danger);font-size:.82em">${esc(r.why)}</span></div>`).join('') : `<div style="color:var(--muted)">${t('inNone')}</div>`}
      </div>
      <div class="section-title" style="margin-top:14px"><span class="st-ico">💰</span> ${t('inFin')} <span style="color:var(--muted);font-size:.72rem;font-weight:400">${t('inSrcFin')}</span></div>
      <div class="notes-box">
        ${fin && fin.anyAmounts ? `
          <div class="activity-row" style="gap:8px"><span>🧾</span><span style="flex:1">${t('inFinInv')}</span><b style="direction:ltr">${fmtN(fin.invTotal)}</b><span style="color:var(--muted);font-size:.82em">(${fin.invCount})</span></div>
          <div class="activity-row" style="gap:8px"><span>💵</span><span style="flex:1">${t('inFinRec')}</span><b style="direction:ltr">${fmtN(fin.recTotal)}</b><span style="color:var(--muted);font-size:.82em">(${fin.recCount})</span></div>
          <div class="activity-row" style="gap:8px"><span>🔗</span><span style="flex:1">${t('inFinMatched')}</span><b>${fin.matched}</b></div>
          ${fin.unmatched.length ? `<div style="margin-top:6px"><div style="font-weight:700;color:var(--gold-deep)">${t('inFinUnmatched')}</div>${fin.unmatched.map((n) => `<div style="color:var(--muted);font-size:.85em">· ${esc(n)}</div>`).join('')}</div>` : ''}
        ` : `<div style="color:var(--muted)">${t('inFinEmpty')}</div>`}
      </div>`;
  }
  return { view };
})();
