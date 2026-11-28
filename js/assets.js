// assets.js — assets & depreciation (الأصول والإهلاك) from an uploaded Excel/CSV.
// Straight-line depreciation, read entirely in the browser; nothing uploaded or stored.
window.Assets = (function () {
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
    [/^(asset|name|item|الأصل|الاصل|الاسم|البند)$/i, 'asset'],
    [/^(date|purchase|purchased|الشراء|تاريخ\s*الشراء|التاريخ)$/i, 'date'],
    [/^(cost|price|value|التكلفة|القيمة|المبلغ)$/i, 'cost'],
    [/^(life|years|العمر|العمر\s*الإنتاجي|العمر\s*الانتاجي|سنوات)$/i, 'life'],
    [/^(salvage|scrap|الخردة|قيمة\s*الخردة|المتبقية|القيمة\s*المتبقية)$/i, 'salvage'],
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
      const csv = '﻿الأصل,تاريخ الشراء,التكلفة,العمر الإنتاجي (سنوات),قيمة الخردة\r\nسيارة نقل,2024-01-01,300000,5,50000\r\nجهاز كمبيوتر,2025-06-01,24000,4,0\r\nأثاث مكتبي,2026-01-01,12000,10,2000\r\n';
      const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' });
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = 'assets-template.csv';
      a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 4000);
    }

    function paint() {
      const out = document.getElementById('as-out');
      if (!rows.length) { out.innerHTML = ''; return; }
      const now = new Date();
      let tCost = 0, tAcc = 0, tBook = 0, tYear = 0, fully = 0;
      const detailed = rows.map((r) => {
        const salvage = r.salvage || 0;
        const base = Math.max(0, r.cost - salvage);
        const annual = r.life > 0 ? base / r.life : 0;
        const years = r.date ? Math.max(0, (now - r.date) / (365.25 * 86400000)) : 0;
        const acc = Math.min(base, annual * years);
        const book = r.cost - acc;
        const done = base > 0 && acc >= base - 0.005;
        tCost += r.cost; tAcc += acc; tBook += book; tYear += annual;
        if (done) fully += 1;
        return { r, annual, years, acc, book, done };
      }).sort((a, b) => b.r.cost - a.r.cost);
      out.innerHTML = `
        <div class="stats-row" style="margin-top:14px">
          <div class="stat"><div class="num">${rows.length}</div><div class="label">${t('asCount')}</div></div>
          <div class="stat"><div class="num">${fmt(tCost)}</div><div class="label">${t('asCost')}</div></div>
          <div class="stat"><div class="num" style="color:var(--gold-deep)">${fmt(tAcc)}</div><div class="label">${t('asAcc')}</div></div>
          <div class="stat"><div class="num" style="color:var(--ok)">${fmt(tBook)}</div><div class="label">${t('asBook')}</div></div>
        </div>
        <div class="notes-box" style="margin-top:12px">
          <div class="activity-row"><span>📉 ${t('asAnnual', { a: fmt(tYear) })}</span></div>
          ${fully ? `<div class="activity-row"><span style="color:var(--muted)">🏁 ${t('asFully', { n: fully })}</span></div>` : ''}
        </div>
        <div class="section-title" style="margin-top:14px"><span class="st-ico">🏢</span> ${t('asDetail')}</div>
        <div class="notes-box">
          <div class="activity-row" style="gap:8px;color:var(--muted);font-size:.8rem;flex-wrap:wrap">
            <span style="flex:1;min-width:100px">${t('asAsset')}</span><span>${t('asAnnualCol')}</span><span>${t('asAcc')}</span><b>${t('asBookCol')}</b>
          </div>
          ${detailed.map(({ r, annual, acc, book, done }) => `<div class="activity-row" style="gap:8px;flex-wrap:wrap">
            <span style="flex:1;min-width:100px">${esc(r.asset)}${done ? ` <span style="color:var(--muted);font-size:.78em">(${t('asDone')})</span>` : ''}</span>
            <span style="color:var(--muted);font-size:.85em">${r.date ? r.date.toISOString().slice(0, 10) : '—'}</span>
            <span style="direction:ltr;font-size:.9em">${fmt(annual)}</span>
            <span style="direction:ltr;font-size:.9em;color:var(--gold-deep)">${fmt(acc)}</span>
            <b style="direction:ltr;color:${done ? 'var(--muted)' : 'var(--ok)'}">${fmt(book)}</b>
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
        if (!grid.length) { toast(t('asEmpty'), 'err'); return; }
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
        if (map.asset === undefined || map.cost === undefined || map.life === undefined) { toast(t('asCols'), 'err'); return; }
        rows = [];
        for (let i = hi + 1; i < grid.length; i++) {
          const g = grid[i];
          const asset = String(g[map.asset] || '').trim();
          const cost = num(g[map.cost]);
          const life = num(g[map.life]);
          if (!asset || cost === null || life === null || life <= 0) continue;
          rows.push({
            asset,
            date: map.date !== undefined ? dateOf(g[map.date]) : null,
            cost,
            life,
            salvage: map.salvage !== undefined ? (num(g[map.salvage]) || 0) : 0,
          });
        }
        if (!rows.length) { toast(t('asEmpty'), 'err'); return; }
        paint();
        toast(t('asRead', { n: rows.length }), 'ok');
      } catch (e) { toast(e.message || String(e), 'err'); }
    }

    shell(`
      <div class="breadcrumb"><a href="#/home">${t('navHome')}</a> ‹ <b>${t('asTitle')}</b></div>
      <div class="company-head"><div class="folder-ico">🏢</div><h1>${t('asTitle')}</h1></div>
      <p style="color:var(--muted);margin-bottom:4px">${t('asSub')}</p>
      <p style="color:var(--muted);font-size:.82rem;margin-bottom:14px">${t('asNote')}</p>
      <div class="notes-box">
        <div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center">
          <button class="btn btn-ghost btn-sm" id="as-tpl">⬇ ${t('pnlTpl')}</button>
          <input type="file" id="as-file" accept=".xlsx,.xls,.csv" class="input" style="padding:10px;flex:1;min-width:180px">
        </div>
        <p style="color:var(--muted);font-size:.78rem;margin-top:8px">${t('asColsNote')}</p>
      </div>
      <div id="as-out"></div>`, 'sections');
    document.getElementById('as-tpl').onclick = downloadTpl;
    document.getElementById('as-file').onchange = (e) => handleFile(e.target.files && e.target.files[0]);
  }
  return { view };
})();
