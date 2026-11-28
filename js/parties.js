// parties.js — suppliers & customers center (مركز الموردين والعملاء) from an uploaded Excel/CSV.
// Read entirely in the browser; nothing uploaded or stored.
window.Parties = (function () {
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
    [/^(party|name|الطرف|الاسم|المورد|العميل)$/i, 'party'],
    [/^(type|kind|النوع|التصنيف)$/i, 'type'],
    [/تاريخ|date/i, 'date'],
    [/^(desc|description|الوصف|البيان)$/i, 'desc'],
    [/^(amount|total|المبلغ|القيمة|الإجمالي|الاجمالي)$/i, 'amount'],
  ];
  const num = (v) => {
    if (v === null || v === undefined || v === '') return null;
    const n = Number(String(v).replace(/[,٬\sج.مEGP]/gi, '').replace(/[٠-٩]/g, (d) => '٠١٢٣٤٥٦٧٨٩'.indexOf(d)).replace(/^\((.*)\)$/, '-$1'));
    return isNaN(n) ? null : n;
  };
  function dateOf(v) {
    if (v instanceof Date && !isNaN(v)) return v;
    if (typeof v === 'number' && v > 20000 && v < 80000) return new Date(Math.round((v - 25569) * 86400000));
    const s = String(v).trim();
    let m = s.match(/(\d{4})[\/\-.](\d{1,2})[\/\-.](\d{1,2})/);
    if (m) return new Date(+m[1], +m[2] - 1, +m[3]);
    m = s.match(/(\d{1,2})[\/\-.](\d{1,2})[\/\-.](\d{2,4})/);
    if (m) { let y = +m[3]; if (y < 100) y += 2000; return new Date(y, +m[2] - 1, +m[1]); }
    return null;
  }
  function typeOf(v) {
    const s = String(v || '').trim();
    if (/^(supplier|vendor|مورد)$/i.test(s)) return 'supplier';
    if (/^(customer|client|عميل)$/i.test(s)) return 'customer';
    return null;
  }
  const fmt = (n) => (Math.round(n * 100) / 100).toLocaleString('en-EG');

  async function view(shell, t, H) {
    const { esc, toast } = H;
    let rows = [];

    function downloadTpl() {
      const csv = '﻿الطرف,النوع,التاريخ,الوصف,المبلغ\r\nمورد أ,مورد,2026-11-01,شراء بضاعة,15000\r\nمورد أ,مورد,2026-11-10,شراء إضافي,5000\r\nعميل ب,عميل,2026-11-05,فاتورة بيع,9000\r\n';
      const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' });
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = 'parties-template.csv';
      a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 4000);
    }

    function paint() {
      const out = document.getElementById('pr-out');
      if (!rows.length) { out.innerHTML = ''; return; }
      const groups = { supplier: {}, customer: {} };
      rows.forEach((r) => {
        const g = groups[r.type][r.party] = groups[r.type][r.party] || { total: 0, count: 0, last: null };
        g.total += r.amount; g.count += 1;
        if (r.date && (!g.last || r.date > g.last)) g.last = r.date;
      });
      const nSup = Object.keys(groups.supplier).length;
      const nCust = Object.keys(groups.customer).length;
      const totSup = Object.values(groups.supplier).reduce((a, g) => a + g.total, 0);
      const totCust = Object.values(groups.customer).reduce((a, g) => a + g.total, 0);
      const section = (type, title, ico) => {
        const names = Object.keys(groups[type]).sort((a, b) => groups[type][b].total - groups[type][a].total);
        if (!names.length) return '';
        return `
        <div class="section-title" style="margin-top:14px"><span class="st-ico">${ico}</span> ${title} (${names.length})</div>
        <div class="notes-box">
          ${names.map((n) => { const g = groups[type][n]; return `<div class="activity-row" style="gap:8px;flex-wrap:wrap">
            <span style="flex:1;min-width:110px">${ico === '🚚' ? '🚚' : '👤'} ${esc(n)}</span>
            <span style="color:var(--muted);font-size:.85em">${g.count} ${t('prOps')}</span>
            ${g.last ? `<span style="color:var(--muted);font-size:.85em">${t('prLast')} ${g.last.toISOString().slice(0, 10)}</span>` : ''}
            <b style="direction:ltr">${fmt(g.total)}</b>
          </div>`; }).join('')}
        </div>`;
      };
      out.innerHTML = `
        <div class="stats-row" style="margin-top:14px">
          <div class="stat"><div class="num">${nSup}</div><div class="label">${t('prSuppliers')}</div></div>
          <div class="stat"><div class="num" style="color:var(--danger)">${fmt(totSup)}</div><div class="label">${t('prSupTotal')}</div></div>
          <div class="stat"><div class="num">${nCust}</div><div class="label">${t('prCustomers')}</div></div>
          <div class="stat"><div class="num" style="color:var(--ok)">${fmt(totCust)}</div><div class="label">${t('prCustTotal')}</div></div>
        </div>
        ${section('supplier', t('prSuppliers'), '🚚')}
        ${section('customer', t('prCustomers'), '👤')}`;
    }

    async function handleFile(f) {
      if (!f) return;
      try {
        await loadXLSX();
        let wb;
        if (/\.csv$/i.test(f.name)) wb = window.XLSX.read(await f.text(), { type: 'string' });
        else wb = window.XLSX.read(await f.arrayBuffer(), { type: 'array' });
        const sheet = wb.Sheets[wb.SheetNames[0]];
        const grid = window.XLSX.utils.sheet_to_json(sheet, { header: 1, raw: true, defval: '' });
        if (!grid.length) { toast(t('prEmpty'), 'err'); return; }
        let hi = 0, best = 0;
        for (let i = 0; i < Math.min(6, grid.length); i++) {
          const hits = grid[i].filter((cell) => COLS.some(([re]) => re.test(String(cell).trim()))).length;
          if (hits > best) { best = hits; hi = i; }
        }
        const map = {};
        grid[hi].forEach((cell, ci) => {
          const hit = COLS.find(([re]) => re.test(String(cell).trim()));
          if (hit && map[hit[1]] === undefined) map[hit[1]] = ci;
        });
        if (map.party === undefined || map.type === undefined || map.amount === undefined) { toast(t('prCols'), 'err'); return; }
        rows = [];
        for (let i = hi + 1; i < grid.length; i++) {
          const g = grid[i];
          const party = String(g[map.party] || '').trim();
          const type = typeOf(g[map.type]);
          const amount = num(g[map.amount]);
          if (!party || !type || amount === null) continue;
          rows.push({
            party,
            type,
            date: map.date !== undefined ? dateOf(g[map.date]) : null,
            desc: map.desc !== undefined ? String(g[map.desc] || '').trim() : '',
            amount,
          });
        }
        if (!rows.length) { toast(t('prEmpty'), 'err'); return; }
        paint();
        toast(t('prRead', { n: rows.length }), 'ok');
      } catch (e) { toast(e.message || String(e), 'err'); }
    }

    shell(`
      <div class="breadcrumb"><a href="#/home">${t('navHome')}</a> ‹ <b>${t('prTitle')}</b></div>
      <div class="company-head"><div class="folder-ico">🤝</div><h1>${t('prTitle')}</h1></div>
      <p style="color:var(--muted);margin-bottom:4px">${t('prSub')}</p>
      <p style="color:var(--muted);font-size:.82rem;margin-bottom:14px">${t('prNote')}</p>
      <div class="notes-box">
        <div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center">
          <button class="btn btn-ghost btn-sm" id="pr-tpl">⬇ ${t('pnlTpl')}</button>
          <input type="file" id="pr-file" accept=".xlsx,.xls,.csv" class="input" style="padding:10px;flex:1;min-width:180px">
        </div>
        <p style="color:var(--muted);font-size:.78rem;margin-top:8px">${t('prColsNote')}</p>
      </div>
      <div id="pr-out"></div>`, 'sections');
    document.getElementById('pr-tpl').onclick = downloadTpl;
    document.getElementById('pr-file').onchange = (e) => handleFile(e.target.files && e.target.files[0]);
  }
  return { view };
})();
