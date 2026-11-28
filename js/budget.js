// budget.js — budget vs actual (الموازنة مقابل الفعلي) from an uploaded Excel/CSV.
// Read entirely in the browser; nothing uploaded or stored.
window.Budget = (function () {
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
    [/^(item|category|البند|الباب|الفئة|الوصف)$/i, 'item'],
    [/^(budget|planned|الموازنة|الميزانية|المخطط|المقدر|التقديري)$/i, 'budget'],
    [/^(actual|spent|الفعلي|المنصرف|المصروف)$/i, 'actual'],
  ];
  const num = (v) => {
    if (v === null || v === undefined || v === '') return null;
    const n = Number(String(v).replace(/[,٬\sج.مEGP]/gi, '').replace(/[٠-٩]/g, (d) => '٠١٢٣٤٥٦٧٨٩'.indexOf(d)).replace(/^\((.*)\)$/, '-$1'));
    return isNaN(n) ? null : n;
  };
  const fmt = (n) => (Math.round(n * 100) / 100).toLocaleString('en-EG');

  async function view(shell, t, H) {
    const { esc, toast } = H;
    let rows = [];

    function downloadTpl() {
      const csv = '﻿البند,الموازنة,الفعلي\r\nمرتبات,12000,12000\r\nإيجار,3000,3000\r\nتسويق,2000,3500\r\nمستلزمات,1000,400\r\n';
      const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' });
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = 'budget-template.csv';
      a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 4000);
    }

    function paint() {
      const out = document.getElementById('bg-out');
      if (!rows.length) { out.innerHTML = ''; return; }
      let tB = 0, tA = 0, over = 0;
      const detailed = rows.map((r) => {
        tB += r.budget; tA += r.actual;
        const diff = r.actual - r.budget;      // + = over budget
        const pct = r.budget > 0 ? (r.actual / r.budget) * 100 : null;
        if (diff > 0) over += 1;
        return { r, diff, pct };
      }).sort((a, b) => b.diff - a.diff);
      const tDiff = tA - tB;
      const tPct = tB > 0 ? Math.round((tA / tB) * 100) : null;
      out.innerHTML = `
        <div class="stats-row" style="margin-top:14px">
          <div class="stat"><div class="num">${fmt(tB)}</div><div class="label">${t('bgBudget')}</div></div>
          <div class="stat"><div class="num">${fmt(tA)}</div><div class="label">${t('bgActual')}</div></div>
          <div class="stat"><div class="num" style="color:${tDiff > 0 ? 'var(--danger)' : 'var(--ok)'}">${tDiff > 0 ? '+' : ''}${fmt(tDiff)}</div><div class="label">${t('bgDiff')}</div></div>
          ${tPct !== null ? `<div class="stat"><div class="num" style="color:${tPct > 100 ? 'var(--danger)' : 'var(--ok)'}">${tPct}%</div><div class="label">${t('bgPct')}</div></div>` : ''}
        </div>
        ${over ? `<div class="notes-box" style="margin-top:12px;border-color:var(--danger)">
          <div class="activity-row"><span style="color:var(--danger);font-weight:700">⚠️ ${t('bgWarn', { n: over })}</span></div>
        </div>` : `<div class="notes-box" style="margin-top:12px;border-color:var(--ok)">
          <div class="activity-row"><span style="color:var(--ok);font-weight:700">✓ ${t('bgOkAll')}</span></div>
        </div>`}
        <div class="section-title" style="margin-top:14px"><span class="st-ico">📊</span> ${t('bgDetail')}</div>
        <div class="notes-box">
          <div class="activity-row" style="gap:8px;color:var(--muted);font-size:.8rem">
            <span style="flex:1">${t('bgItem')}</span><span>${t('bgBudget')}</span><span>${t('bgActual')}</span><b>${t('bgDiff')}</b>
          </div>
          ${detailed.map(({ r, diff, pct }) => `<div class="activity-row" style="gap:8px">
            <span style="flex:1;min-width:110px">${esc(r.item)}</span>
            <span style="direction:ltr;color:var(--muted);font-size:.9em">${fmt(r.budget)}</span>
            <span style="direction:ltr;font-size:.9em">${fmt(r.actual)}</span>
            <b style="direction:ltr;color:${diff > 0 ? 'var(--danger)' : 'var(--ok)'}">${diff > 0 ? '+' : ''}${fmt(diff)}${pct !== null ? ` <span style="font-weight:400;font-size:.8em">(${Math.round(pct)}%)</span>` : ''}</b>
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
        if (!grid.length) { toast(t('bgEmpty'), 'err'); return; }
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
        if (map.item === undefined || map.budget === undefined || map.actual === undefined) { toast(t('bgCols'), 'err'); return; }
        rows = [];
        for (let i = hi + 1; i < grid.length; i++) {
          const g = grid[i];
          const item = String(g[map.item] || '').trim();
          const budget = num(g[map.budget]);
          const actual = num(g[map.actual]);
          if (!item || budget === null || actual === null) continue;
          rows.push({ item, budget, actual });
        }
        if (!rows.length) { toast(t('bgEmpty'), 'err'); return; }
        paint();
        toast(t('bgRead', { n: rows.length }), 'ok');
      } catch (e) { toast(e.message || String(e), 'err'); }
    }

    shell(`
      <div class="breadcrumb"><a href="#/home">${t('navHome')}</a> ‹ <b>${t('bgTitle')}</b></div>
      <div class="company-head"><div class="folder-ico">🎯</div><h1>${t('bgTitle')}</h1></div>
      <p style="color:var(--muted);margin-bottom:4px">${t('bgSub')}</p>
      <p style="color:var(--muted);font-size:.82rem;margin-bottom:14px">${t('bgNote')}</p>
      <div class="notes-box">
        <div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center">
          <button class="btn btn-ghost btn-sm" id="bg-tpl">⬇ ${t('pnlTpl')}</button>
          <input type="file" id="bg-file" accept=".xlsx,.xls,.csv" class="input" style="padding:10px;flex:1;min-width:180px">
        </div>
        <p style="color:var(--muted);font-size:.78rem;margin-top:8px">${t('bgColsNote')}</p>
      </div>
      <div id="bg-out"></div>`, 'sections');
    document.getElementById('bg-tpl').onclick = downloadTpl;
    document.getElementById('bg-file').onchange = (e) => handleFile(e.target.files && e.target.files[0]);
  }
  return { view };
})();
