// hr.js — HR center (شؤون الموظفين): employee files, leave, document expiry, simple payroll.
// Employees/leave/docs are stored in the database (shared with the team).
// Payroll is computed in the browser from an uploaded Excel/CSV — nothing stored.
window.HR = (function () {
  let xlsxLib = null;
  async function loadXLSX() {
    if (window.XLSX) return window.XLSX;
    if (xlsxLib) return xlsxLib;
    xlsxLib = new Promise((res, rej) => {
      const s = document.createElement('script');
      s.src = 'https://cdn.jsdelivr.net/npm/xlsx@0.18.5/dist/xlsx.full.min.js';
      s.onload = () => res(window.XLSX);
      s.onerror = () => { xlsxLib = null; rej(new Error('xlsx load failed')); };
      document.head.appendChild(s);
    });
    return xlsxLib;
  }
  const COLS = [
    [/^(name|employee|الاسم|الموظف|اسم الموظف)$/i, 'name'],
    [/^(base|basic|salary|الأساسي|الاساسي|المرتب|الراتب|أساسي)$/i, 'base'],
    [/^(allow|allowances|extra|بدلات|البدلات|إضافي|اضافي|حوافز)$/i, 'allow'],
    [/^(deduct|deductions|خصم|الخصومات|استقطاعات|جزاءات)$/i, 'ded'],
  ];
  const num = (v) => {
    if (v === null || v === undefined || v === '') return null;
    const n = Number(String(v).replace(/[,٬\sج.مEGP]/gi, '').replace(/[٠-٩]/g, (d) => '٠١٢٣٤٥٦٧٨٩'.indexOf(d)).replace(/^\((.*)\)$/, '-$1'));
    return isNaN(n) ? null : n;
  };
  const fmt = (n) => (Math.round((+n || 0) * 100) / 100).toLocaleString('en-EG');
  const daysLeft = (d) => Math.ceil((new Date(d + 'T00:00:00') - new Date()) / 86400000);
  const leaveKind = (k, t) => ({ annual: t('hrLvAnnual'), sick: t('hrLvSick'), unpaid: t('hrLvUnpaid'), other: t('hrLvOther') })[k] || k;

  async function view(shell, t, H) {
    const { DB, esc, toast } = H;

    async function render() {
      const [emps, leaves, docs] = await Promise.all([
        DB.listHrEmployees().catch(() => []), DB.listHrLeave().catch(() => []), DB.listHrDocs().catch(() => [])]);
      const empName = (id) => { const e = emps.find((x) => x.id === id); return e ? e.name : '—'; };
      const docsSorted = docs.slice().sort((a, b) => String(a.expiry_date || '9999').localeCompare(String(b.expiry_date || '9999')));

      shell(`
      <div class="section-title"><span class="st-ico">🧑‍💼</span> ${t('hrTitle')}</div>
      <p class="call-note">${t('hrSub')}</p>

      <div class="section-title"><span class="st-ico">👥</span> ${t('hrEmps')} (${emps.length})</div>
      <div class="notes-box" style="display:flex;flex-direction:column;gap:8px">
        <div style="display:flex;gap:8px;flex-wrap:wrap">
          <input class="input" id="hre-name" placeholder="${t('hrNamePh')}" style="flex:2;min-width:130px">
          <input class="input" id="hre-title" placeholder="${t('hrTitlePh')}" style="flex:1;min-width:100px">
          <input class="input" id="hre-phone" placeholder="${t('hrPhonePh')}" style="flex:1;min-width:100px">
        </div>
        <div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center">
          <label style="font-size:.8rem;color:var(--muted)">${t('hrHire')} <input class="input" id="hre-hire" type="date"></label>
          <label style="font-size:.8rem;color:var(--muted)">${t('hrSalary')} <input class="input" id="hre-salary" type="number" min="0" step="any" style="width:110px"></label>
          <button class="btn btn-primary btn-sm" id="hre-add">${t('hrAddEmp')}</button>
        </div>
      </div>
      ${emps.length ? `<div class="file-list">${emps.map((e) => `
        <div class="reminder-row"><div class="rem-ico">👤</div>
        <div><div class="rem-title">${esc(e.name)}${e.job_title ? ' — ' + esc(e.job_title) : ''}</div>
        <div class="rem-date">${e.phone ? esc(e.phone) + ' · ' : ''}${e.hire_date ? t('hrHiredOn') + ' ' + H.fmtDate(e.hire_date) + ' · ' : ''}${e.base_salary != null ? fmt(e.base_salary) : ''}</div></div>
        <div class="actions"><button class="icon-btn danger" data-empdel="${e.id}" title="${t('del')}">🗑</button></div></div>`).join('')}</div>`
        : `<div class="empty-state"><div class="t">${t('hrNoEmps')}</div></div>`}

      <div class="section-title"><span class="st-ico">🌴</span> ${t('hrLeave')} (${leaves.length})</div>
      <div class="notes-box" style="display:flex;gap:8px;flex-wrap:wrap;align-items:center">
        <select class="input" id="hrl-emp" style="flex:1;min-width:120px"><option value="">${t('hrPickEmp')}</option>${emps.map((e) => `<option value="${e.id}">${esc(e.name)}</option>`).join('')}</select>
        <select class="input" id="hrl-kind" style="width:auto"><option value="annual">${t('hrLvAnnual')}</option><option value="sick">${t('hrLvSick')}</option><option value="unpaid">${t('hrLvUnpaid')}</option><option value="other">${t('hrLvOther')}</option></select>
        <input class="input" id="hrl-from" type="date" title="${t('hrFrom')}">
        <input class="input" id="hrl-to" type="date" title="${t('hrTo')}">
        <button class="btn btn-primary btn-sm" id="hrl-add">${t('hrAddLeave')}</button>
      </div>
      ${leaves.length ? `<div class="file-list">${leaves.slice(0, 30).map((l) => `
        <div class="reminder-row"><div class="rem-ico">🌴</div>
        <div><div class="rem-title">${esc(empName(l.employee_id))} — ${leaveKind(l.kind, t)}</div>
        <div class="rem-date">${l.from_date ? H.fmtDate(l.from_date) : ''} ← ${l.to_date ? H.fmtDate(l.to_date) : ''}${l.note ? ' · ' + esc(l.note) : ''}</div></div>
        <div class="actions"><button class="icon-btn danger" data-lvdel="${l.id}" title="${t('del')}">🗑</button></div></div>`).join('')}</div>`
        : `<div class="empty-state"><div class="t">${t('hrNoLeave')}</div></div>`}

      <div class="section-title"><span class="st-ico">📄</span> ${t('hrDocs')} (${docs.length})</div>
      <div class="notes-box" style="display:flex;gap:8px;flex-wrap:wrap;align-items:center">
        <select class="input" id="hrd-emp" style="flex:1;min-width:120px"><option value="">${t('hrPickEmp')}</option>${emps.map((e) => `<option value="${e.id}">${esc(e.name)}</option>`).join('')}</select>
        <input class="input" id="hrd-name" placeholder="${t('hrDocPh')}" style="flex:1;min-width:130px">
        <input class="input" id="hrd-exp" type="date" title="${t('hrExpiry')}">
        <button class="btn btn-primary btn-sm" id="hrd-add">${t('hrAddDoc')}</button>
      </div>
      ${docsSorted.length ? `<div class="file-list">${docsSorted.slice(0, 30).map((d) => {
        const dl = d.expiry_date ? daysLeft(d.expiry_date) : null;
        const badge = dl == null ? '' : dl < 0 ? `<span class="badge badge-rejected">${t('hrExpired')}</span>` : dl <= 30 ? `<span class="badge badge-pending">${t('hrDaysLeft', { n: dl })}</span>` : `<span class="badge badge-approved">${t('hrDaysLeft', { n: dl })}</span>`;
        return `
        <div class="reminder-row"><div class="rem-ico">${dl != null && dl < 0 ? '🔴' : dl != null && dl <= 30 ? '🟠' : '📄'}</div>
        <div><div class="rem-title">${esc(d.doc_name)} — ${esc(empName(d.employee_id))}</div>
        <div class="rem-date">${d.expiry_date ? t('hrExpiry') + ': ' + H.fmtDate(d.expiry_date) : t('hrNoExpiry')}</div></div>
        <div class="actions">${badge}<button class="icon-btn danger" data-docdel="${d.id}" title="${t('del')}">🗑</button></div></div>`;
      }).join('')}</div>` : `<div class="empty-state"><div class="t">${t('hrNoDocs')}</div></div>`}

      <div class="section-title"><span class="st-ico">💰</span> ${t('hrPayroll')}</div>
      <p class="call-note">${t('hrPayNote')}</p>
      <div class="notes-box" style="display:flex;gap:10px;flex-wrap:wrap;align-items:center">
        <button class="btn btn-ghost btn-sm" id="hrp-tpl">⬇ ${t('hrpTpl')}</button>
        <input type="file" id="hrp-file" accept=".csv,.xlsx,.xls" class="input" style="flex:1;min-width:180px">
      </div>
      <div id="hrp-out"></div>`, 'sections');

      document.getElementById('hre-add').onclick = async () => {
        const name = document.getElementById('hre-name').value.trim();
        if (!name) { toast(t('hrNameReq'), 'warn'); return; }
        try {
          await DB.addHrEmployee({
            name,
            job_title: document.getElementById('hre-title').value.trim() || null,
            phone: document.getElementById('hre-phone').value.trim() || null,
            hire_date: document.getElementById('hre-hire').value || null,
            base_salary: num(document.getElementById('hre-salary').value),
          });
          toast('✓', 'ok'); render();
        } catch (e) { toast(e.message || String(e), 'warn'); }
      };
      document.querySelectorAll('[data-empdel]').forEach((b) => b.onclick = async () => {
        try { await DB.delHrEmployee(b.dataset.empdel); toast('🗑', 'ok'); render(); } catch (e) { toast(e.message || String(e), 'warn'); }
      });
      document.getElementById('hrl-add').onclick = async () => {
        const emp = document.getElementById('hrl-emp').value;
        if (!emp) { toast(t('hrPickFirst'), 'warn'); return; }
        try {
          await DB.addHrLeave({
            employee_id: emp,
            kind: document.getElementById('hrl-kind').value,
            from_date: document.getElementById('hrl-from').value || null,
            to_date: document.getElementById('hrl-to').value || null,
          });
          toast('✓', 'ok'); render();
        } catch (e) { toast(e.message || String(e), 'warn'); }
      };
      document.querySelectorAll('[data-lvdel]').forEach((b) => b.onclick = async () => {
        try { await DB.delHrLeave(b.dataset.lvdel); toast('🗑', 'ok'); render(); } catch (e) { toast(e.message || String(e), 'warn'); }
      });
      document.getElementById('hrd-add').onclick = async () => {
        const emp = document.getElementById('hrd-emp').value;
        const dn = document.getElementById('hrd-name').value.trim();
        if (!emp) { toast(t('hrPickFirst'), 'warn'); return; }
        if (!dn) { toast(t('hrDocReq'), 'warn'); return; }
        try {
          await DB.addHrDoc({ employee_id: emp, doc_name: dn, expiry_date: document.getElementById('hrd-exp').value || null });
          toast('✓', 'ok'); render();
        } catch (e) { toast(e.message || String(e), 'warn'); }
      };
      document.querySelectorAll('[data-docdel]').forEach((b) => b.onclick = async () => {
        try { await DB.delHrDoc(b.dataset.docdel); toast('🗑', 'ok'); render(); } catch (e) { toast(e.message || String(e), 'warn'); }
      });

      document.getElementById('hrp-tpl').onclick = () => {
        const csv = '﻿الاسم,الأساسي,البدلات,الخصومات\r\nموظف أ,8000,1500,500\r\nموظفة ب,10000,0,1000\r\n';
        const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' });
        const a = document.createElement('a');
        a.href = URL.createObjectURL(blob);
        a.download = 'payroll-template.csv';
        a.click();
        setTimeout(() => URL.revokeObjectURL(a.href), 4000);
      };
      document.getElementById('hrp-file').onchange = async (ev) => {
        const f = ev.target.files && ev.target.files[0];
        if (!f) return;
        const out = document.getElementById('hrp-out');
        try {
          await loadXLSX();
          const wb = f.name.toLowerCase().endsWith('.csv')
            ? window.XLSX.read(await f.text(), { type: 'string' })
            : window.XLSX.read(await f.arrayBuffer(), { type: 'array' });
          const ws = wb.Sheets[wb.SheetNames[0]];
          const aoa = window.XLSX.utils.sheet_to_json(ws, { header: 1, defval: '' });
          if (!aoa.length) { out.innerHTML = `<div class="empty-state"><div class="t">${t('prEmpty')}</div></div>`; return; }
          let hIdx = 0, best = -1;
          for (let i = 0; i < Math.min(6, aoa.length); i++) {
            const sc = aoa[i].reduce((a, c) => a + (COLS.some(([rx]) => rx.test(String(c).trim())) ? 1 : 0), 0);
            if (sc > best) { best = sc; hIdx = i; }
          }
          const head = aoa[hIdx].map((c) => String(c).trim());
          const map = {};
          head.forEach((h, i) => { for (const [rx, key] of COLS) if (rx.test(h) && map[key] == null) map[key] = i; });
          if (map.name == null || map.base == null) { out.innerHTML = `<div class="empty-state"><div class="t">${t('hrpCols')}</div></div>`; return; }
          const rows = [];
          for (let i = hIdx + 1; i < aoa.length; i++) {
            const r = aoa[i];
            const name = String(r[map.name] || '').trim();
            if (!name) continue;
            const base = num(r[map.base]) || 0;
            const allow = map.allow != null ? (num(r[map.allow]) || 0) : 0;
            const ded = map.ded != null ? (num(r[map.ded]) || 0) : 0;
            rows.push({ name, base, allow, ded, net: base + allow - ded });
          }
          if (!rows.length) { out.innerHTML = `<div class="empty-state"><div class="t">${t('prEmpty')}</div></div>`; return; }
          const total = rows.reduce((a, r) => a + r.net, 0);
          out.innerHTML = `
            <p class="call-note" style="margin-top:10px">${t('prRead', { n: rows.length })} · ${t('hrpTotal')}: <b>${fmt(total)}</b></p>
            <div class="file-list">${rows.map((r) => `
              <div class="reminder-row"><div class="rem-ico">💵</div>
              <div><div class="rem-title">${esc(r.name)}</div>
              <div class="rem-date">${t('hrpBase')}: ${fmt(r.base)} · ${t('hrpAllow')}: ${fmt(r.allow)} · ${t('hrpDed')}: ${fmt(r.ded)}</div></div>
              <div class="actions"><span class="badge badge-approved">${fmt(r.net)}</span></div></div>`).join('')}</div>`;
        } catch (e) { out.innerHTML = `<div class="empty-state"><div class="t">${esc(e.message || String(e))}</div></div>`; }
      };
    }

    await render();
  }

  return { view };
})();
