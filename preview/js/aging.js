// aging.js — debt aging (أعمار المديونيات) from an uploaded receivables Excel/CSV.
// Read entirely in the browser; nothing uploaded or stored.
window.Aging = (function () {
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
    [/^(customer|client|name|العميل|الاسم|عميل)$/i, 'customer'],
    [/^(invoice|inv|رقم|الفاتورة|رقم\s*الفاتورة|فاتورة)$/i, 'invoice'],
    [/^(due|due\s*date|الاستحقاق|تاريخ\s*الاستحقاق)$/i, 'due'],
    [/^(amount|total|المبلغ|الإجمالي|الاجمالي|القيمة)$/i, 'amount'],
    [/^(paid|المدفوع|المسدد)$/i, 'paid'],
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
  const fmt = (n) => (Math.round(n * 100) / 100).toLocaleString('en-EG');

  function bucketOf(days) {
    if (days <= 0) return 0;       // not yet due
    if (days <= 30) return 1;
    if (days <= 60) return 2;
    if (days <= 90) return 3;
    return 4;
  }
  const BCLS = ['b0', 'b1', 'b2', 'b3', 'b4'];
  const BCOLOR = ['var(--ok)', '#7d8c1f', 'var(--gold-deep)', '#c05621', 'var(--danger)'];

  async function view(shell, t, H) {
    const { esc, toast } = H;
    let rows = [];

    function downloadTpl() {
      const csv = '﻿العميل,رقم الفاتورة,تاريخ الاستحقاق,المبلغ,المدفوع\r\nعميل أ,INV-1,2026-11-01,5000,0\r\nعميل أ,INV-2,2026-10-01,3000,1000\r\nعميل ب,INV-3,2027-01-15,7000,0\r\n';
      const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' });
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = 'aging-template.csv';
      a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 4000);
    }

    function paint() {
      const out = document.getElementById('ag-out');
      if (!rows.length) { out.innerHTML = ''; return; }
      const today = new Date(); today.setHours(0, 0, 0, 0);
      const buckets = [0, 0, 0, 0, 0];
      const counts = [0, 0, 0, 0, 0];
      const perCust = {};
      let totalOpen = 0;
      const detailed = rows.map((r) => {
        const open = Math.max(0, (r.amount || 0) - (r.paid || 0));
        const days = r.due ? Math.round((today - r.due) / 86400000) : null;
        const b = days === null ? 0 : bucketOf(days);
        buckets[b] += open; counts[b] += 1; totalOpen += open;
        const c = perCust[r.customer] = perCust[r.customer] || { open: 0, worst: 0 };
        c.open += open;
        if (days !== null && days > c.worst) c.worst = days;
        return { r, open, days, b };
      });
      const custNames = Object.keys(perCust).sort((a, b) => perCust[b].open - perCust[a].open);
      out.innerHTML = `
        <div class="stats-row" style="margin-top:14px">
          <div class="stat"><div class="num">${rows.length}</div><div class="label">${t('agRows')}</div></div>
          <div class="stat"><div class="num">${custNames.length}</div><div class="label">${t('agCust')}</div></div>
          <div class="stat"><div class="num" style="color:var(--danger)">${fmt(totalOpen)}</div><div class="label">${t('agTotalOpen')}</div></div>
        </div>
        <div class="section-title" style="margin-top:14px"><span class="st-ico">⏳</span> ${t('agBuckets')}</div>
        <div class="notes-box">
          ${buckets.map((v, i) => `<div class="activity-row" style="gap:8px">
            <span style="flex:1;font-weight:700;color:${BCOLOR[i]}">${t('agB' + i)}</span>
            <span style="color:var(--muted);font-size:.85em">${counts[i]} ${t('agInv')}</span>
            <b style="direction:ltr">${fmt(v)}</b>
          </div>`).join('')}
        </div>
        <div class="section-title" style="margin-top:14px"><span class="st-ico">👤</span> ${t('agByCust')}</div>
        <div class="notes-box">
          ${custNames.map((cn) => { const c = perCust[cn]; return `<div class="activity-row" style="gap:8px">
            <span style="flex:1">👤 ${esc(cn)}</span>
            ${c.worst > 0 ? `<span style="color:var(--danger);font-size:.82em">${t('agWorst', { d: c.worst })}</span>` : ''}
            <b style="direction:ltr">${fmt(c.open)}</b>
          </div>`; }).join('')}
        </div>
        <div class="section-title" style="margin-top:14px"><span class="st-ico">📄</span> ${t('agDetail')}</div>
        <div class="notes-box">
          ${detailed.map(({ r, open, days, b }) => `<div class="activity-row" style="gap:8px;flex-wrap:wrap">
            <span style="flex:1;min-width:110px">${esc(r.customer)}${r.invoice ? ` · ${esc(r.invoice)}` : ''}</span>
            <span style="color:var(--muted);font-size:.85em">${r.due ? r.due.toISOString().slice(0, 10) : '—'}</span>
            <span style="color:${BCOLOR[b]};font-size:.82em">${days === null ? '' : days <= 0 ? t('agNotDue') : t('agLate', { d: days })}</span>
            <b style="direction:ltr">${fmt(open)}</b>
          </div>`).join('')}
        </div>`;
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
        if (!grid.length) { toast(t('agEmpty'), 'err'); return; }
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
        if (map.customer === undefined || map.amount === undefined) { toast(t('agCols'), 'err'); return; }
        rows = [];
        for (let i = hi + 1; i < grid.length; i++) {
          const g = grid[i];
          const customer = String(g[map.customer] || '').trim();
          const amount = num(g[map.amount]);
          if (!customer || amount === null) continue;
          rows.push({
            customer,
            invoice: map.invoice !== undefined ? String(g[map.invoice] || '').trim() : '',
            due: map.due !== undefined ? dateOf(g[map.due]) : null,
            amount,
            paid: map.paid !== undefined ? (num(g[map.paid]) || 0) : 0,
          });
        }
        if (!rows.length) { toast(t('agEmpty'), 'err'); return; }
        paint();
        toast(t('agRead', { n: rows.length }), 'ok');
      } catch (e) { toast(e.message || String(e), 'err'); }
    }

    shell(`
      <div class="breadcrumb"><a href="#/home">${t('navHome')}</a> ‹ <b>${t('agTitle')}</b></div>
      <div class="company-head"><div class="folder-ico">⏳</div><h1>${t('agTitle')}</h1></div>
      <p style="color:var(--muted);margin-bottom:4px">${t('agSub')}</p>
      <p style="color:var(--muted);font-size:.82rem;margin-bottom:14px">${t('agNote')}</p>
      <div class="notes-box">
        <div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center">
          <button class="btn btn-ghost btn-sm" id="ag-tpl">⬇ ${t('pnlTpl')}</button>
          <input type="file" id="ag-file" accept=".xlsx,.xls,.csv" class="input" style="padding:10px;flex:1;min-width:180px">
        </div>
        <p style="color:var(--muted);font-size:.78rem;margin-top:8px">${t('agColsNote')}</p>
      </div>
      <div id="ag-out"></div>`, 'sections');
    document.getElementById('ag-tpl').onclick = downloadTpl;
    document.getElementById('ag-file').onchange = (e) => handleFile(e.target.files && e.target.files[0]);
  }
  return { view };
})();
