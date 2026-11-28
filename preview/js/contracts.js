// contracts.js — contracts center: dates, expiry, alert before expiry.
// Data: contracts table. Status: expired (red) / expiring within alert_days (amber) / active (green).
window.Contracts = (function () {
  function view(shell, t, H) {
    const { DB, esc, toast, openModal, closeModal, confirmModal, fmtDate } = H;
    let rows = [];
    const isAdmin = H.S.user && H.S.user.role === 'admin';

    const today = () => { const d = new Date(); d.setHours(0, 0, 0, 0); return d; };

    function statusOf(r) {
      if (!r.end_date) return { cls: 'none', days: null, badge: t('ctNoDate'), bcls: '' };
      const end = new Date(r.end_date + 'T00:00:00');
      const days = Math.round((end - today()) / 86400000);
      if (days < 0) return { cls: 'exp', days, badge: t('ctExpired', { d: Math.abs(days) }), bcls: 'badge-rejected' };
      if (days <= (r.alert_days == null ? 30 : r.alert_days)) return { cls: 'warn', days, badge: t('ctWarn', { d: days }), bcls: 'badge-pending' };
      return { cls: 'ok', days, badge: t('ctOk', { d: days }), bcls: 'badge-approved' };
    }

    async function load() {
      try { rows = await DB.listContracts(); }
      catch (e) { return toast(e.message || String(e), 'err'); }
      const comps = {};
      (H.S.companies || []).forEach((c) => { comps[c.id] = c.name; });
      const items = rows.map((r) => Object.assign({ r }, statusOf(r)));
      const nExp = items.filter((x) => x.cls === 'exp').length;
      const nWarn = items.filter((x) => x.cls === 'warn').length;
      const nOk = items.filter((x) => x.cls === 'ok').length;
      const rank = (x) => x.days === null ? 3 : (x.days < 0 ? 0 : (x.cls === 'warn' ? 1 : 2));
      items.sort((a, b) => {
        if (rank(a) !== rank(b)) return rank(a) - rank(b);
        if (a.days !== null && b.days !== null) return a.days - b.days;
        return 0;
      });
      const stats = document.getElementById('ct-stats');
      if (stats) stats.innerHTML =
        `<div class="stat"><div class="num" style="color:var(--danger)">${nExp}</div><div class="label">${t('ctStExp')}</div></div>` +
        `<div class="stat"><div class="num" style="color:var(--gold-deep)">${nWarn}</div><div class="label">${t('ctStWarn')}</div></div>` +
        `<div class="stat"><div class="num">${nOk}</div><div class="label">${t('ctStOk')}</div></div>` +
        `<div class="stat"><div class="num">${rows.length}</div><div class="label">${t('ctStAll')}</div></div>`;
      const list = document.getElementById('ct-list');
      if (!list) return;
      list.innerHTML = items.length
        ? items.map(({ r, cls, badge, bcls, days }) => `
          <div class="notes-box" style="margin-bottom:10px">
            <div style="display:flex;justify-content:space-between;gap:8px;flex-wrap:wrap;align-items:center">
              <b>📜 ${esc(r.title)}</b>
              <span class="badge ${bcls}">${esc(badge)}</span>
            </div>
            <div style="color:var(--muted);font-size:.85em;margin-top:4px">
              ${r.company_id ? `🏢 ${esc(comps[r.company_id] || '')} · ` : ''}${r.party ? `${t('ctParty')}: ${esc(r.party)} · ` : ''}
              ${r.start_date ? `${fmtDate(r.start_date)} ← ` : ''}${r.end_date ? fmtDate(r.end_date) : t('ctNoDate')}
              ${r.end_date ? ` · ${t('ctAlertBefore', { d: r.alert_days == null ? 30 : r.alert_days })}` : ''}
            </div>
            ${r.notes ? `<div style="font-size:.9em;margin-top:4px">${esc(r.notes)}</div>` : ''}
            <div style="display:flex;gap:6px;margin-top:8px">
              <button class="btn btn-ghost btn-sm" data-edit="${r.id}">✏️ ${t('edit')}</button>
              ${isAdmin ? `<button class="btn btn-ghost btn-sm" data-del="${r.id}">🗑️ ${t('del')}</button>` : ''}
            </div>
          </div>`).join('')
        : `<div class="notes-box" style="color:var(--muted)">${t('ctNone')}</div>`;
      list.querySelectorAll('[data-edit]').forEach((b) => { b.onclick = () => form(rows.find((x) => x.id === b.dataset.edit)); });
      list.querySelectorAll('[data-del]').forEach((b) => {
        b.onclick = async () => {
          const ok = await confirmModal(t('ctDelConfirm'), { danger: true });
          if (!ok) return;
          try { await DB.delContract(b.dataset.del); toast(t('ctDeleted'), 'ok'); load(); }
          catch (e) { toast(e.message || String(e), 'err'); }
        };
      });
    }

    function form(r) {
      const cos = H.S.companies || [];
      openModal(`
        <h3>${r ? t('ctEdit') : t('ctAdd')}</h3>
        <label>${t('ctFTitle')}<input id="ctf-title" class="input" value="${r ? esc(r.title) : ''}"></label>
        <label>${t('ctFCo')}<select id="ctf-co" class="input">
          <option value="">—</option>
          ${cos.map((c) => `<option value="${c.id}" ${r && r.company_id === c.id ? 'selected' : ''}>${esc(c.name)}</option>`).join('')}
        </select></label>
        <label>${t('ctParty')}<input id="ctf-party" class="input" value="${r ? esc(r.party || '') : ''}"></label>
        <div style="display:flex;gap:8px">
          <label style="flex:1">${t('ctStart')}<input id="ctf-start" type="date" class="input" value="${r && r.start_date ? r.start_date : ''}"></label>
          <label style="flex:1">${t('ctEnd')}<input id="ctf-end" type="date" class="input" value="${r && r.end_date ? r.end_date : ''}"></label>
        </div>
        <label>${t('ctAlertDays')}<input id="ctf-alert" type="number" min="1" class="input" value="${r ? (r.alert_days == null ? 30 : r.alert_days) : 30}"></label>
        <label>${t('ctNotes')}<textarea id="ctf-notes" class="input" rows="2">${r ? esc(r.notes || '') : ''}</textarea></label>
        <button class="btn btn-primary" id="ctf-save" style="margin-top:8px">${t('save')}</button>`);
      document.getElementById('ctf-save').onclick = async () => {
        const rec = {
          title: document.getElementById('ctf-title').value.trim(),
          company_id: document.getElementById('ctf-co').value || null,
          party: document.getElementById('ctf-party').value.trim(),
          start_date: document.getElementById('ctf-start').value || null,
          end_date: document.getElementById('ctf-end').value || null,
          alert_days: +document.getElementById('ctf-alert').value || 30,
          notes: document.getElementById('ctf-notes').value.trim(),
        };
        if (!rec.title) return toast(t('ctNeedTitle'), 'err');
        try {
          if (r) await DB.updateContract(r.id, rec); else await DB.addContract(rec);
          closeModal(); toast(t('ctSaved'), 'ok'); load();
        } catch (e) { toast(e.message || String(e), 'err'); }
      };
    }

    shell(`
      <div class="breadcrumb"><a href="#/home">${t('navHome')}</a> ‹ <b>${t('ctTitle')}</b></div>
      <div class="company-head"><div class="folder-ico">📜</div><h1>${t('ctTitle')}</h1></div>
      <p style="color:var(--muted);margin-bottom:4px">${t('ctSub')}</p>
      <div style="display:flex;justify-content:flex-end;margin-bottom:10px">
        <button class="btn btn-primary btn-sm" id="ct-add">＋ ${t('ctAdd')}</button>
      </div>
      <div class="stats-row" id="ct-stats"></div>
      <div id="ct-list" style="margin-top:14px"><div class="notes-box" style="color:var(--muted)">${t('ctLoading')}</div></div>`, 'sections');
    document.getElementById('ct-add').onclick = () => form(null);
    if (!(H.S.companies || []).length && H.loadCompanies) H.loadCompanies().then(load); else load();
  }
  return { view };
})();
