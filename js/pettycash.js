// pettycash.js — petty cash (النثرية) from an uploaded Excel/CSV.
// Read entirely in the browser; nothing uploaded or stored.
window.PettyCash = (function () {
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
    [/^(date|التاريخ|تاريخ)$/i, 'date'],
    [/^(desc|description|الوصف|البيان|التفاصيل)$/i, 'desc'],
    [/^(cat|category|item|البند|الفئة|نوع\s*المصروف)$/i, 'cat'],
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
  const fmt = (n) => (Math.round(n * 100) / 100).toLocaleString('en-EG');

  async function view(shell, t, H) {
    const { esc, toast } = H;
    let rows = [];

    function downloadTpl() {
      const csv = '﻿التاريخ,الوصف,البند,المبلغ\r\n2026-11-01,أدوات مكتبية,مستلزمات,150\r\n2026-11-03,مواصلات,انتقالات,80\r\n2026-11-05,ضيافة اجتماع,ضيافة,220\r\n';
      const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' });
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = 'pettycash-template.csv';
      a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 4000);
    }

    function paint() {
      const out = document.getElementById('pc-out');
      if (!rows.length) { out.innerHTML = ''; return; }
      const floatAmt = num(document.getElementById('pc-float').value) || 0;
      let total = 0;
      const perCat = {};
      rows.forEach((r) => {
        total += r.amount;
        const c = r.cat || t('pcUncat');
        perCat[c] = (perCat[c] || 0) + r.amount;
      });
      const remaining = floatAmt - total;
      const cats = Object.keys(perCat).sort((a, b) => perCat[b] - perCat[a]);
      const sorted = rows.slice().sort((a, b) => (a.date && b.date ? a.date - b.date : 0));
      out.innerHTML = `
        <div class="stats-row" style="margin-top:14px">
          <div class="stat"><div class="num">${rows.length}</div><div class="label">${t('pcCount')}</div></div>
          <div class="stat"><div class="num" style="color:var(--danger)">−${fmt(total)}</div><div class="label">${t('pcTotal')}</div></div>
          <div class="stat"><div class="num" style="color:${remaining < 0 ? 'var(--danger)' : 'var(--ok)'}">${fmt(remaining)}</div><div class="label">${t('pcRemaining')}</div></div>
        </div>
        ${remaining < 0 ? `<div class="notes-box" style="margin-top:12px;border-color:var(--danger)">
          <div class="activity-row"><span style="color:var(--danger);font-weight:700">⚠️ ${t('pcWarn', { a: fmt(-remaining) })}</span></div>
        </div>` : ''}
        <div class="section-title" style="margin-top:14px"><span class="st-ico">🗂️</span> ${t('pcByCat')}</div>
        <div class="notes-box">
          ${cats.map((c) => `<div class="activity-row" style="gap:8px">
            <span style="flex:1">${esc(c)}</span>
            <span style="color:var(--muted);font-size:.85em">${total > 0 ? Math.round((perCat[c] / total) * 100) : 0}%</span>
            <b style="direction:ltr">${fmt(perCat[c])}</b>
          </div>`).join('')}
        </div>
        <div class="section-title" style="margin-top:14px"><span class="st-ico">🧾</span> ${t('pcDetail')}</div>
        <div class="notes-box">
          ${sorted.map((r) => `<div class="activity-row" style="gap:8px;flex-wrap:wrap">
            <span style="flex:1;min-width:110px">${esc(r.desc || r.cat || '—')}</span>
            <span style="color:var(--muted);font-size:.85em">${r.date ? r.date.toISOString().slice(0, 10) : '—'}</span>
            <b style="direction:ltr">${fmt(r.amount)}</b>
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
        if (!grid.length) { toast(t('pcEmpty'), 'err'); return; }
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
        if (map.amount === undefined) { toast(t('pcCols'), 'err'); return; }
        rows = [];
        for (let i = hi + 1; i < grid.length; i++) {
          const g = grid[i];
          const amount = num(g[map.amount]);
          if (amount === null) continue;
          rows.push({
            date: map.date !== undefined ? dateOf(g[map.date]) : null,
            desc: map.desc !== undefined ? String(g[map.desc] || '').trim() : '',
            cat: map.cat !== undefined ? String(g[map.cat] || '').trim() : '',
            amount,
          });
        }
        if (!rows.length) { toast(t('pcEmpty'), 'err'); return; }
        paint();
        toast(t('pcRead', { n: rows.length }), 'ok');
      } catch (e) { toast(e.message || String(e), 'err'); }
    }

    shell(`
      <div class="breadcrumb"><a href="#/home">${t('navHome')}</a> ‹ <b>${t('pcTitle')}</b></div>
      <div class="company-head"><div class="folder-ico">🪙</div><h1>${t('pcTitle')}</h1></div>
      <p style="color:var(--muted);margin-bottom:4px">${t('pcSub')}</p>
      <p style="color:var(--muted);font-size:.82rem;margin-bottom:14px">${t('pcNote')}</p>
      <div class="notes-box">
        <div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center">
          <button class="btn btn-ghost btn-sm" id="pc-tpl">⬇ ${t('pnlTpl')}</button>
          <input type="file" id="pc-file" accept=".xlsx,.xls,.csv" class="input" style="padding:10px;flex:1;min-width:180px">
        </div>
        <div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center;margin-top:8px">
          <label style="font-size:.85rem;color:var(--muted)">${t('pcFloat')}</label>
          <input type="number" id="pc-float" class="input" value="0" style="padding:8px;max-width:160px">
        </div>
        <p style="color:var(--muted);font-size:.78rem;margin-top:8px">${t('pcColsNote')}</p>
      </div>
      <div id="pc-out"></div>`, 'sections');
    document.getElementById('pc-tpl').onclick = downloadTpl;
    document.getElementById('pc-file').onchange = (e) => handleFile(e.target.files && e.target.files[0]);
    document.getElementById('pc-float').oninput = () => paint();
  }
  return { view };
})();
