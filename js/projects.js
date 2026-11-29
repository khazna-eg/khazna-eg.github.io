// projects.js — projects center (المشاريع): projects with status, due date and budget.
// Shared team data. Due-date warnings are simple date arithmetic, not AI.
window.Projects = (function () {
  const fmt = (n) => (Math.round((+n || 0) * 100) / 100).toLocaleString('en-EG');

  async function view(shell, t, H) {
    const { DB, esc, toast } = H;

    async function render() {
      const rows = await DB.listProjects().catch(() => []);
      const today = new Date().toISOString().slice(0, 10);
      const active = rows.filter((r) => r.status === 'active');
      const done = rows.filter((r) => r.status === 'done');
      const overdue = active.filter((r) => r.due_date && r.due_date < today);

      const badge = (r) => {
        if (r.status === 'done') return `<span class="badge badge-approved">${t('prjDone')}</span>`;
        if (r.status === 'hold') return `<span class="badge badge-rejected">${t('prjHold')}</span>`;
        const late = r.due_date && r.due_date < today;
        return `<span class="badge ${late ? 'badge-rejected' : 'badge-pending'}">${late ? t('prjOverdue') : t('prjActive')}</span>`;
      };

      shell(`
      <div class="section-title"><span class="st-ico">🗂</span> ${t('prjTitle')}</div>
      <p class="call-note">${t('prjSub')}</p>
      <div class="stats-row">
        <div class="stat"><div class="num">${active.length}</div><div class="label">${t('prjActive')}</div></div>
        <div class="stat"><div class="num">${done.length}</div><div class="label">${t('prjDone')}</div></div>
        <div class="stat"><div class="num">${overdue.length}</div><div class="label">${t('prjOverdue')}</div></div>
      </div>

      <div class="notes-box" style="display:flex;gap:8px;flex-wrap:wrap;align-items:center">
        <input class="input" id="prj-name" placeholder="${t('prjNamePh')}" style="flex:2;min-width:140px">
        <input class="input" id="prj-due" type="date" style="width:auto" title="${t('prjDue')}">
        <input class="input" id="prj-budget" type="number" min="0" step="any" placeholder="${t('prjBudgetPh')}" style="width:110px">
        <input class="input" id="prj-note" placeholder="${t('prjNotePh')}" style="flex:1;min-width:110px">
        <button class="btn btn-primary btn-sm" id="prj-add">${t('prjAdd')}</button>
      </div>

      ${rows.length ? `<div class="file-list">${rows.map((r) => `
        <div class="reminder-row"><div class="rem-ico">${r.status === 'done' ? '✅' : r.status === 'hold' ? '⏸' : r.due_date && r.due_date < today ? '🔴' : '🗂'}</div>
        <div><div class="rem-title">${esc(r.name)}</div>
        <div class="rem-date">${r.due_date ? t('prjDue') + ': ' + H.fmtDate(r.due_date) : t('prjNoDue')}${r.budget != null ? ' · ' + t('prjBudgetPh') + ': ' + fmt(r.budget) : ''}${r.note ? ' · ' + esc(r.note) : ''}</div></div>
        <div class="actions">${badge(r)}
        ${r.status === 'active' ? `<button class="icon-btn" data-done="${r.id}" title="${t('prjMarkDone')}">✅</button><button class="icon-btn" data-hold="${r.id}" title="${t('prjMarkHold')}">⏸</button>` : ''}
        ${r.status === 'hold' ? `<button class="icon-btn" data-resume="${r.id}" title="${t('prjMarkActive')}">▶️</button>` : ''}
        <button class="icon-btn danger" data-del="${r.id}" title="${t('del')}">🗑</button></div></div>`).join('')}</div>`
        : `<div class="empty-state"><div class="t">${t('prjNone')}</div></div>`}`, 'sections');

      document.getElementById('prj-add').onclick = async () => {
        const name = document.getElementById('prj-name').value.trim();
        if (!name) { toast(t('prjNameReq'), 'warn'); return; }
        try {
          await DB.addProject({
            name,
            due_date: document.getElementById('prj-due').value || null,
            budget: document.getElementById('prj-budget').value === '' ? null : +document.getElementById('prj-budget').value,
            note: document.getElementById('prj-note').value.trim() || null,
          });
          toast('✓', 'ok'); render();
        } catch (e) { toast(e.message || String(e), 'warn'); }
      };
      document.querySelectorAll('[data-done]').forEach((b) => b.onclick = async () => {
        try { await DB.updProject(b.dataset.done, { status: 'done' }); toast('✅', 'ok'); render(); } catch (e) { toast(e.message || String(e), 'warn'); }
      });
      document.querySelectorAll('[data-hold]').forEach((b) => b.onclick = async () => {
        try { await DB.updProject(b.dataset.hold, { status: 'hold' }); toast('⏸', 'ok'); render(); } catch (e) { toast(e.message || String(e), 'warn'); }
      });
      document.querySelectorAll('[data-resume]').forEach((b) => b.onclick = async () => {
        try { await DB.updProject(b.dataset.resume, { status: 'active' }); toast('▶️', 'ok'); render(); } catch (e) { toast(e.message || String(e), 'warn'); }
      });
      document.querySelectorAll('[data-del]').forEach((b) => b.onclick = async () => {
        try { await DB.delProject(b.dataset.del); toast('🗑', 'ok'); render(); } catch (e) { toast(e.message || String(e), 'warn'); }
      });
    }

    await render();
  }

  return { view };
})();
