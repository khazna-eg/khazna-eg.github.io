// cashflow.js — cash-flow forecast (التوقعات النقدية) from an uploaded Excel/CSV.
// Read entirely in the browser; nothing uploaded or stored.
window.Cashflow = (function () {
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
    [/^(desc|description|item|الوصف|البيان|البند)$/i, 'desc'],
    [/^(in|inflow|income|credit|وارد|ايراد|إيراد|دائن|تحصيل)$/i, 'in'],
    [/^(out|outflow|expense|debit|صادر|مصروف|مدين|دفع)$/i, 'out'],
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
  const ym = (d) => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0');

  async function view(shell, t, H) {
    const { esc, toast } = H;
    let rows = [];

    function downloadTpl() {
      const csv = '﻿التاريخ,الوصف,وارد,صادر\r\n2026-12-01,تحصيل فاتورة عميل أ,9000,\r\n2026-12-05,مرتبات,,12000\r\n2027-01-15,تحصيل فاتورة عميل ب,7000,\r\n';
      const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' });
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = 'cashflow-template.csv';
      a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 4000);
    }

    function paint() {
      const out = document.getElementById('cf-out');
      if (!rows.length) { out.innerHTML = ''; return; }
      const opening = num(document.getElementById('cf-opening').value) || 0;
      const sorted = rows.slice().sort((a, b) => a.date - b.date);
      const months = {};
      let totalIn = 0, totalOut = 0;
      sorted.forEach((r) => {
        totalIn += r.in; totalOut += r.out;
        const k = ym(r.date);
        const m = months[k] = months[k] || { in: 0, out: 0, items: 0 };
        m.in += r.in; m.out += r.out; m.items += 1;
      });
      // running balance + min point
      let bal = opening, minBal = opening, minDate = null;
      sorted.forEach((r) => {
        bal += r.in - r.out;
        if (bal < minBal) { minBal = bal; minDate = r.date; }
      });
      const endBal = opening + totalIn - totalOut;
      const mkeys = Object.keys(months).sort();
      let run = opening;
      const mrows = mkeys.map((k) => {
        const m = months[k];
        run += m.in - m.out;
        const neg = run < 0;
        return `<div class="activity-row" style="gap:8px">
          <span style="flex:1;font-weight:700">🗓️ ${k}</span>
          <span style="color:var(--ok);font-size:.85em">+${fmt(m.in)}</span>
          <span style="color:var(--danger);font-size:.85em">−${fmt(m.out)}</span>
          <b style="direction:ltr;color:${neg ? 'var(--danger)' : 'inherit'}">${fmt(run)}</b>
        </div>`;
      }).join('');
      out.innerHTML = `
        <div class="stats-row" style="margin-top:14px">
          <div class="stat"><div class="num" style="color:var(--ok)">+${fmt(totalIn)}</div><div class="label">${t('cfIn')}</div></div>
          <div class="stat"><div class="num" style="color:var(--danger)">−${fmt(totalOut)}</div><div class="label">${t('cfOut')}</div></div>
          <div class="stat"><div class="num" style="color:${endBal < 0 ? 'var(--danger)' : 'var(--ok)'}">${fmt(endBal)}</div><div class="label">${t('cfEnd')}</div></div>
        </div>
        ${minBal < 0 ? `<div class="notes-box" style="margin-top:12px;border-color:var(--danger)">
          <div class="activity-row"><span style="color:var(--danger);font-weight:700">⚠️ ${t('cfWarn', { d: minDate ? minDate.toISOString().slice(0, 10) : '', a: fmt(minBal) })}</span></div>
        </div>` : ''}
        <div class="section-title" style="margin-top:14px"><span class="st-ico">📅</span> ${t('cfMonthly')}</div>
        <div class="notes-box">
          <div class="activity-row" style="gap:8px;color:var(--muted);font-size:.8rem">
            <span style="flex:1">${t('cfMonth')}</span><span>${t('cfIn')}</span><span>${t('cfOut')}</span><b>${t('cfBalance')}</b>
          </div>
          <div class="activity-row" style="gap:8px">
            <span style="flex:1;font-weight:700">🏁 ${t('cfOpening')}</span><span></span><span></span><b style="direction:ltr">${fmt(opening)}</b>
          </div>
          ${mrows}
        </div>
        <div class="section-title" style="margin-top:14px"><span class="st-ico">📄</span> ${t('cfDetail')}</div>
        <div class="notes-box">
          ${sorted.map((r) => `<div class="activity-row" style="gap:8px;flex-wrap:wrap">
            <span style="flex:1;min-width:110px">${esc(r.desc || '—')}</span>
            <span style="color:var(--muted);font-size:.85em">${r.date.toISOString().slice(0, 10)}</span>
            ${r.in ? `<span style="color:var(--ok);direction:ltr">+${fmt(r.in)}</span>` : ''}
            ${r.out ? `<span style="color:var(--danger);direction:ltr">−${fmt(r.out)}</span>` : ''}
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
        if (!grid.length) { toast(t('cfEmpty'), 'err'); return; }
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
        if (map.date === undefined || (map.in === undefined && map.out === undefined)) { toast(t('cfCols'), 'err'); return; }
        rows = [];
        for (let i = hi + 1; i < grid.length; i++) {
          const g = grid[i];
          const date = dateOf(g[map.date]);
          const inAmt = map.in !== undefined ? (num(g[map.in]) || 0) : 0;
          const outAmt = map.out !== undefined ? (num(g[map.out]) || 0) : 0;
          if (!date || (!inAmt && !outAmt)) continue;
          rows.push({
            date,
            desc: map.desc !== undefined ? String(g[map.desc] || '').trim() : '',
            in: inAmt,
            out: outAmt,
          });
        }
        if (!rows.length) { toast(t('cfEmpty'), 'err'); return; }
        paint();
        toast(t('cfRead', { n: rows.length }), 'ok');
      } catch (e) { toast(e.message || String(e), 'err'); }
    }

    shell(`
      <div class="breadcrumb"><a href="#/home">${t('navHome')}</a> ‹ <b>${t('cfTitle')}</b></div>
      <div class="company-head"><div class="folder-ico">💸</div><h1>${t('cfTitle')}</h1></div>
      <p style="color:var(--muted);margin-bottom:4px">${t('cfSub')}</p>
      <p style="color:var(--muted);font-size:.82rem;margin-bottom:14px">${t('cfNote')}</p>
      <div class="notes-box">
        <div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center">
          <button class="btn btn-ghost btn-sm" id="cf-tpl">⬇ ${t('pnlTpl')}</button>
          <input type="file" id="cf-file" accept=".xlsx,.xls,.csv" class="input" style="padding:10px;flex:1;min-width:180px">
        </div>
        <div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center;margin-top:8px">
          <label style="font-size:.85rem;color:var(--muted)">${t('cfOpening')}</label>
          <input type="number" id="cf-opening" class="input" value="0" style="padding:8px;max-width:160px">
        </div>
        <p style="color:var(--muted);font-size:.78rem;margin-top:8px">${t('cfColsNote')}</p>
      </div>
      <div id="cf-out"></div>`, 'sections');
    document.getElementById('cf-tpl').onclick = downloadTpl;
    document.getElementById('cf-file').onchange = (e) => handleFile(e.target.files && e.target.files[0]);
    document.getElementById('cf-opening').oninput = () => paint();
  }
  return { view };
})();
