// match.js — three-way purchase match (مطابقة المشتريات الثلاثية) from an uploaded Excel/CSV.
// PO vs goods-received vs invoice, read entirely in the browser; nothing uploaded or stored.
window.Match = (function () {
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
    [/^(po|po\s*no|order|أمر|رقم\s*الأمر|أمر\s*الشراء|رقم\s*أمر\s*الشراء)$/i, 'po'],
    [/^(item|desc|description|البند|الوصف|الصنف)$/i, 'item'],
    [/^(ordered|po\s*amount|الأمر|المطلوب|مبلغ\s*الأمر)$/i, 'ordered'],
    [/استلام|مستلم|received|receipt/i, 'received'],
    [/فاتورة|مفوتر|invoice|invoiced|billed/i, 'invoiced'],
  ];
  const num = (v) => {
    if (v === null || v === undefined || v === '') return null;
    const n = Number(String(v).replace(/[,٬\sج.مEGP]/gi, '').replace(/[٠-٩]/g, (d) => '٠١٢٣٤٥٦٧٨٩'.indexOf(d)).replace(/^\((.*)\)$/, '-$1'));
    return isNaN(n) ? null : n;
  };
  const fmt = (n) => (Math.round(n * 100) / 100).toLocaleString('en-EG');
  const TOL = 0.005;
  const eq = (a, b) => Math.abs(a - b) <= TOL;

  async function view(shell, t, H) {
    const { esc, toast } = H;
    let rows = [];

    function downloadTpl() {
      const csv = '﻿رقم أمر الشراء,البند,مبلغ الأمر,المستلم,المفوتر\r\nPO-1,ورق تصوير,1000,1000,1000\r\nPO-2,حبر طابعات,2000,1500,1500\r\nPO-3,أجهزة,8000,8000,8500\r\n';
      const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' });
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = 'match-template.csv';
      a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 4000);
    }

    function paint() {
      const out = document.getElementById('ma-out');
      if (!rows.length) { out.innerHTML = ''; return; }
      let matched = 0, mismatched = 0, totalVar = 0;
      const detailed = rows.map((r) => {
        const recVar = r.received - r.ordered;    // what arrived vs what was ordered
        const invVar = r.invoiced - r.received;   // what was billed vs what arrived
        const ok = eq(recVar, 0) && eq(invVar, 0);
        if (ok) matched += 1; else mismatched += 1;
        totalVar += Math.abs(invVar);
        return { r, recVar, invVar, ok };
      });
      out.innerHTML = `
        <div class="stats-row" style="margin-top:14px">
          <div class="stat"><div class="num">${rows.length}</div><div class="label">${t('maRows')}</div></div>
          <div class="stat"><div class="num" style="color:var(--ok)">${matched}</div><div class="label">${t('maMatched')}</div></div>
          <div class="stat"><div class="num" style="color:var(--danger)">${mismatched}</div><div class="label">${t('maMismatched')}</div></div>
          <div class="stat"><div class="num" style="color:${totalVar > TOL ? 'var(--danger)' : 'var(--ok)'}">${fmt(totalVar)}</div><div class="label">${t('maInvVar')}</div></div>
        </div>
        <div class="section-title" style="margin-top:14px"><span class="st-ico">🔗</span> ${t('maDetail')}</div>
        <div class="notes-box">
          <div class="activity-row" style="gap:8px;color:var(--muted);font-size:.8rem;flex-wrap:wrap">
            <span style="flex:1;min-width:100px">${t('maPO')}</span><span>${t('maOrdered')}</span><span>${t('maReceived')}</span><span>${t('maInvoiced')}</span><b>${t('maStatus')}</b>
          </div>
          ${detailed.map(({ r, recVar, invVar, ok }) => `<div class="activity-row" style="gap:8px;flex-wrap:wrap">
            <span style="flex:1;min-width:100px">${esc(r.po)}${r.item ? ` · ${esc(r.item)}` : ''}</span>
            <span style="direction:ltr;font-size:.9em">${fmt(r.ordered)}</span>
            <span style="direction:ltr;font-size:.9em;color:${eq(recVar, 0) ? 'inherit' : 'var(--gold-deep)'}">${fmt(r.received)}</span>
            <span style="direction:ltr;font-size:.9em;color:${eq(invVar, 0) ? 'inherit' : 'var(--danger)'}">${fmt(r.invoiced)}</span>
            <b>${ok ? `<span class="badge-approved">${t('maOk')}</span>` : `<span class="badge-rejected">${!eq(recVar, 0) ? t('maRecvDiff', { a: (recVar > 0 ? '+' : '') + fmt(recVar) }) : ''}${!eq(recVar, 0) && !eq(invVar, 0) ? ' · ' : ''}${!eq(invVar, 0) ? t('maInvDiff', { a: (invVar > 0 ? '+' : '') + fmt(invVar) }) : ''}</span>`}</b>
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
        if (!grid.length) { toast(t('maEmpty'), 'err'); return; }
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
        if (map.ordered === undefined || map.received === undefined || map.invoiced === undefined) { toast(t('maCols'), 'err'); return; }
        rows = [];
        for (let i = hi + 1; i < grid.length; i++) {
          const g = grid[i];
          const ordered = num(g[map.ordered]);
          const received = num(g[map.received]);
          const invoiced = num(g[map.invoiced]);
          if (ordered === null && received === null && invoiced === null) continue;
          rows.push({
            po: map.po !== undefined ? String(g[map.po] || '').trim() : '',
            item: map.item !== undefined ? String(g[map.item] || '').trim() : '',
            ordered: ordered || 0,
            received: received || 0,
            invoiced: invoiced || 0,
          });
        }
        if (!rows.length) { toast(t('maEmpty'), 'err'); return; }
        paint();
        toast(t('maRead', { n: rows.length }), 'ok');
      } catch (e) { toast(e.message || String(e), 'err'); }
    }

    shell(`
      <div class="breadcrumb"><a href="#/home">${t('navHome')}</a> ‹ <b>${t('maTitle')}</b></div>
      <div class="company-head"><div class="folder-ico">🔗</div><h1>${t('maTitle')}</h1></div>
      <p style="color:var(--muted);margin-bottom:4px">${t('maSub')}</p>
      <p style="color:var(--muted);font-size:.82rem;margin-bottom:14px">${t('maNote')}</p>
      <div class="notes-box">
        <div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center">
          <button class="btn btn-ghost btn-sm" id="ma-tpl">⬇ ${t('pnlTpl')}</button>
          <input type="file" id="ma-file" accept=".xlsx,.xls,.csv" class="input" style="padding:10px;flex:1;min-width:180px">
        </div>
        <p style="color:var(--muted);font-size:.78rem;margin-top:8px">${t('maColsNote')}</p>
      </div>
      <div id="ma-out"></div>`, 'sections');
    document.getElementById('ma-tpl').onclick = downloadTpl;
    document.getElementById('ma-file').onchange = (e) => handleFile(e.target.files && e.target.files[0]);
  }
  return { view };
})();
