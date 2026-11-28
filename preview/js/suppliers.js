// suppliers.js — supplier price analysis over months from an uploaded Excel/CSV.
// Read entirely in the browser; nothing uploaded or stored.
window.Suppliers = (function () {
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
    [/^(supplier|المورد|مورد)$/i, 'supplier'],
    [/^(item|الصنف|صنف|البند|المنتج)$/i, 'item'],
    [/^(date|month|التاريخ|الشهر|شهر)$/i, 'month'],
    [/^(qty|الكمية|كمية)$/i, 'qty'],
    [/^(price|unit\s*price|سعر\s*الوحدة|السعر|سعر)$/i, 'price'],
    [/^(amount|total|المبلغ|الإجمالي|الاجمالي)$/i, 'amount'],
  ];
  const num = (v) => {
    if (v === null || v === undefined || v === '') return null;
    const n = Number(String(v).replace(/[,٬\sج.مEGP]/gi, '').replace(/[٠-٩]/g, (d) => '٠١٢٣٤٥٦٧٨٩'.indexOf(d)).replace(/^\((.*)\)$/, '-$1'));
    return isNaN(n) ? null : n;
  };
  function monthOf(v) {
    if (v instanceof Date && !isNaN(v)) return v.toISOString().slice(0, 7);
    if (typeof v === 'number' && v > 20000 && v < 80000) return new Date(Math.round((v - 25569) * 86400000)).toISOString().slice(0, 7);
    const s = String(v).trim();
    let m = s.match(/(\d{4})[\/\-.](\d{1,2})/);
    if (m) return m[1] + '-' + m[2].padStart(2, '0');
    m = s.match(/(\d{1,2})[\/\-.](\d{4})/);
    if (m) return m[2] + '-' + m[1].padStart(2, '0');
    return s || '—';
  }
  const fmt = (n) => (Math.round(n * 100) / 100).toLocaleString('en-EG');

  async function view(shell, t, H) {
    const { esc, toast } = H;
    let rows = [];

    function downloadTpl() {
      const csv = '﻿المورد,الصنف,الشهر,الكمية,سعر الوحدة\r\nمورد أ,ورق A4,2026-01,10,300\r\nمورد ب,ورق A4,2026-01,10,285\r\nمورد أ,ورق A4,2026-02,12,320\r\nمورد ب,ورق A4,2026-02,12,290\r\n';
      const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' });
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = 'suppliers-template.csv';
      a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 4000);
    }

    function paintResults() {
      const out = document.getElementById('sup-out');
      if (!rows.length) { out.innerHTML = ''; return; }
      // group: item -> supplier -> {months: {m: [prices]}, totalQty, totalSpend}
      const items = {};
      const supTotals = {};
      rows.forEach((r) => {
        items[r.item] = items[r.item] || {};
        const g = items[r.item][r.supplier] = items[r.item][r.supplier] || { byMonth: {}, qty: 0, spend: 0 };
        (g.byMonth[r.month] = g.byMonth[r.month] || []).push(r.price);
        g.qty += r.qty || 1;
        g.spend += r.price * (r.qty || 1);
        supTotals[r.supplier] = (supTotals[r.supplier] || 0) + r.price * (r.qty || 1);
      });
      const itemNames = Object.keys(items).sort();
      const supNames = Object.keys(supTotals).sort((a, b) => supTotals[b] - supTotals[a]);
      out.innerHTML = `
        <div class="stats-row" style="margin-top:14px">
          <div class="stat"><div class="num">${supNames.length}</div><div class="label">${t('supCount')}</div></div>
          <div class="stat"><div class="num">${itemNames.length}</div><div class="label">${t('supItems')}</div></div>
          <div class="stat"><div class="num">${rows.length}</div><div class="label">${t('supRows')}</div></div>
        </div>
        <div class="section-title" style="margin-top:14px"><span class="st-ico">🏷️</span> ${t('supByItem')}</div>
        ${itemNames.map((it) => {
          const sups = Object.keys(items[it]);
          const avgs = sups.map((s) => { const g = items[it][s]; return { s, avg: g.spend / g.qty }; });
          const minAvg = Math.min.apply(null, avgs.map((a) => a.avg));
          return `<div class="notes-box" style="margin-bottom:10px">
          <div style="font-weight:700;margin-bottom:6px">📦 ${esc(it)}</div>
          ${avgs.sort((a, b) => a.avg - b.avg).map(({ s, avg }) => {
            const g = items[it][s];
            const months = Object.keys(g.byMonth).sort();
            const first = g.byMonth[months[0]].reduce((a, x) => a + x, 0) / g.byMonth[months[0]].length;
            const last = g.byMonth[months[months.length - 1]].reduce((a, x) => a + x, 0) / g.byMonth[months[months.length - 1]].length;
            const ch = first ? (last - first) / first * 100 : 0;
            return `<div class="activity-row" style="gap:8px;flex-wrap:wrap">
            <span style="flex:1;min-width:100px">🚚 ${esc(s)}</span>
            <span style="color:var(--muted);font-size:.85em">${months[0]} ← ${months[months.length - 1]}</span>
            <span style="color:var(--muted);font-size:.85em">${t('supAvg')}: <b style="direction:ltr">${fmt(avg)}</b></span>
            ${months.length > 1 ? `<span style="direction:ltr;color:${ch > 0 ? '#c0392b' : 'var(--primary-deep)'}">${ch >= 0 ? '+' : ''}${fmt(ch)}%</span>` : ''}
            ${avg === minAvg && sups.length > 1 ? `<span class="badge badge-approved">${t('supCheapest')}</span>` : ''}
          </div>`; }).join('')}
        </div>`; }).join('')}
        <div class="section-title" style="margin-top:14px"><span class="st-ico">🚚</span> ${t('supBySpend')}</div>
        <div class="notes-box">
          ${supNames.map((s) => `<div class="activity-row" style="gap:8px"><span style="flex:1">${esc(s)}</span><b style="direction:ltr">${fmt(supTotals[s])}</b></div>`).join('')}
        </div>`;
    }

    shell(`
      <div class="breadcrumb"><a href="#/home">${t('navHome')}</a> ‹ <b>${t('supTitle')}</b></div>
      <div class="company-head"><div class="folder-ico">🚚</div><h1>${t('supTitle')}</h1></div>
      <p style="color:var(--muted);margin-bottom:4px">${t('supSub')}</p>
      <p style="color:var(--muted);font-size:.82rem;margin-bottom:14px">${t('supNote')}</p>
      <div class="notes-box">
        <div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center">
          <button class="btn btn-ghost btn-sm" id="sup-tpl">⬇ ${t('pnlTpl')}</button>
          <input type="file" id="sup-file" accept=".xlsx,.xls,.csv" class="input" style="padding:10px;flex:1;min-width:180px">
        </div>
        <p style="color:var(--muted);font-size:.78rem;margin-top:8px">${t('supCols')}</p>
      </div>
      <div id="sup-out"></div>`, 'sections');

    document.getElementById('sup-tpl').onclick = downloadTpl;
    document.getElementById('sup-file').onchange = async (e) => {
      const f = e.target.files && e.target.files[0];
      e.target.value = '';
      if (!f) return;
      try {
        toast(t('bmReading'), 'ok');
        const X = await loadXLSX();
        const wb = /\.csv$/i.test(f.name) ? X.read(await f.text(), { type: 'string' }) : X.read(await f.arrayBuffer(), { type: 'array' });
        const ws = wb.Sheets[wb.SheetNames[0]];
        const aoa = X.utils.sheet_to_json(ws, { header: 1, defval: '', raw: true });
        if (!aoa.length) throw new Error(t('bmEmpty'));
        let hi = 0, best = -1;
        for (let i = 0; i < Math.min(6, aoa.length); i++) {
          const cnt = aoa[i].filter((x) => String(x).trim() !== '').length;
          if (cnt > best) { best = cnt; hi = i; }
        }
        const headers = aoa[hi].map((h) => String(h).trim());
        const map = {};
        headers.forEach((h, i) => {
          for (const [re, key] of COLS) { if (re.test(h) && !(key in map)) { map[key] = i; break; } }
        });
        if (!('supplier' in map) || !('item' in map) || (!('price' in map) && !('amount' in map))) throw new Error(t('supNoCols'));
        rows = aoa.slice(hi + 1)
          .filter((r) => r.some((x) => String(x).trim() !== ''))
          .map((r) => {
            const qty = 'qty' in map ? num(r[map.qty]) : null;
            let price = 'price' in map ? num(r[map.price]) : null;
            if (price === null && 'amount' in map) { const am = num(r[map.amount]); price = am !== null ? am / (qty || 1) : null; }
            return {
              supplier: String(r[map.supplier] || '').trim(),
              item: String(r[map.item] || '').trim(),
              month: 'month' in map ? monthOf(r[map.month]) : '—',
              qty: qty || 1,
              price,
            };
          })
          .filter((r) => r.supplier && r.item && r.price !== null && r.price >= 0);
        if (!rows.length) throw new Error(t('bmEmpty'));
        paintResults();
      } catch (err) {
        toast(err.message || t('bmEmpty'), 'warn');
      }
    };
  }

  return { view };
})();
