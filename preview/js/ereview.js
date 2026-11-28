// ereview.js — accounting entries review: upload journal entries (Excel/CSV) and flag
// the ones needing review. Read entirely in the browser; nothing uploaded or stored.
window.EReview = (function () {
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
    [/^(voucher|قيد|رقم\s*القيد|no|رقم|entry)$/i, 'voucher'],
    [/^(date|التاريخ|تاريخ)$/i, 'date'],
    [/^(account|الحساب|حساب)$/i, 'account'],
    [/^(description|البيان|بيان|الوصف|وصف|تفاصيل)$/i, 'desc'],
    [/^(debit|مدين)$/i, 'debit'],
    [/^(credit|دائن)$/i, 'credit'],
  ];
  const num = (v) => {
    if (v === null || v === undefined || v === '') return null;
    const n = Number(String(v).replace(/[,٬\sج.مEGP]/gi, '').replace(/[٠-٩]/g, (d) => '٠١٢٣٤٥٦٧٨٩'.indexOf(d)).replace(/^\((.*)\)$/, '-$1'));
    return isNaN(n) ? null : n;
  };
  const digits = (s) => String(s || '').replace(/[٠-٩]/g, (d) => '٠١٢٣٤٥٦٧٨٩'.indexOf(d));
  function dateOf(v) {
    if (v === null || v === undefined || v === '') return '';
    if (v instanceof Date && !isNaN(v)) return v.toISOString().slice(0, 10);
    if (typeof v === 'number' && v > 20000 && v < 80000) return new Date(Math.round((v - 25569) * 86400000)).toISOString().slice(0, 10);
    return String(v).trim().slice(0, 10);
  }
  const fmt = (n) => (Math.round(n * 100) / 100).toLocaleString('en-EG');

  async function view(shell, t, H) {
    const { esc, toast } = H;
    let flagged = [], total = 0, filter = 'all';

    function downloadTpl() {
      const csv = '﻿رقم القيد,التاريخ,الحساب,البيان,مدين,دائن\r\n1,2026-01-05,الصندوق,تحصيل من عميل,10000,\r\n1,2026-01-05,المبيعات,تحصيل من عميل,,10000\r\n2,2026-01-07,المشتريات,شراء بضاعة,4000,\r\n2,2026-01-07,البنك,شراء بضاعة,,4000\r\n';
      const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' });
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = 'entries-template.csv';
      a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 4000);
    }

    function review(rows) {
      const out = [];
      // row-level checks
      rows.forEach((r) => {
        const issues = [];
        if (r.debit === null && r.credit === null) issues.push(t('erNoAmount'));
        if (r.debit !== null && r.credit !== null && r.debit > 0 && r.credit > 0) issues.push(t('erBothSides'));
        if ((r.debit || 0) < 0 || (r.credit || 0) < 0) issues.push(t('erNegative'));
        if (!r.desc) issues.push(t('erNoDesc'));
        if (issues.length) out.push({ row: r, issues });
      });
      // voucher balance
      const byV = {};
      rows.forEach((r) => { if (r.voucher) { byV[r.voucher] = byV[r.voucher] || { d: 0, c: 0, rows: [] }; byV[r.voucher].d += r.debit || 0; byV[r.voucher].c += r.credit || 0; byV[r.voucher].rows.push(r); } });
      Object.keys(byV).forEach((v) => {
        const g = byV[v];
        if (Math.abs(g.d - g.c) > 0.01) {
          g.rows.forEach((r) => {
            const ex = out.find((o) => o.row === r);
            if (ex) ex.issues.push(t('erUnbalanced', { v, d: fmt(g.d), c: fmt(g.c) }));
            else out.push({ row: r, issues: [t('erUnbalanced', { v, d: fmt(g.d), c: fmt(g.c) })] });
          });
        }
      });
      // duplicates: same desc + same amounts
      const seen = {};
      rows.forEach((r) => {
        const k = (r.desc || '').trim() + '|' + (r.debit || '') + '|' + (r.credit || '');
        if (!r.desc && !r.debit && !r.credit) return;
        seen[k] = seen[k] || [];
        seen[k].push(r);
      });
      Object.values(seen).forEach((g) => {
        if (g.length > 1) g.forEach((r) => {
          const ex = out.find((o) => o.row === r);
          if (ex) ex.issues.push(t('erDup'));
          else out.push({ row: r, issues: [t('erDup')] });
        });
      });
      return out;
    }

    function paintResults() {
      const out = document.getElementById('er-out');
      if (!total) { out.innerHTML = ''; return; }
      const clean = total - flagged.length;
      const shown = filter === 'all' ? flagged : flagged.filter((f) => f.issues.some((i) => i.includes(filter)));
      out.innerHTML = `
        <div class="stats-row" style="margin-top:14px">
          <div class="stat"><div class="num">${total}</div><div class="label">${t('erRows')}</div></div>
          <div class="stat"><div class="num" style="color:var(--primary-deep)">${clean}</div><div class="label">${t('erClean')}</div></div>
          <div class="stat"><div class="num" style="color:#c0392b">${flagged.length}</div><div class="label">${t('erFlagged')}</div></div>
        </div>
        ${flagged.length ? `<div class="notes-box" style="margin-top:12px">
          ${flagged.map((f) => `
          <div class="activity-row" style="gap:8px;flex-wrap:wrap">
            <span style="color:var(--muted);font-size:.85em;min-width:80px">${f.row.voucher ? '#' + esc(f.row.voucher) : '—'} ${esc(f.row.date || '')}</span>
            <span style="flex:1;min-width:120px">${esc(f.row.account || '')} ${esc(f.row.desc || '')}</span>
            <b style="direction:ltr">${f.row.debit !== null ? fmt(f.row.debit) : ''}${f.row.credit !== null ? ' / ' + fmt(f.row.credit) : ''}</b>
            <span class="badge badge-rejected">${f.issues.map(esc).join(' · ')}</span>
          </div>`).join('')}
        </div>` : `<div class="empty-state" style="margin-top:12px"><div class="big">✅</div><div class="t">${t('erAllClean')}</div></div>`}`;
    }

    shell(`
      <div class="breadcrumb"><a href="#/home">${t('navHome')}</a> ‹ <b>${t('erTitle')}</b></div>
      <div class="company-head"><div class="folder-ico">🔎</div><h1>${t('erTitle')}</h1></div>
      <p style="color:var(--muted);margin-bottom:4px">${t('erSub')}</p>
      <p style="color:var(--muted);font-size:.82rem;margin-bottom:14px">${t('erNote')}</p>
      <div class="notes-box">
        <div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center">
          <button class="btn btn-ghost btn-sm" id="er-tpl">⬇ ${t('pnlTpl')}</button>
          <input type="file" id="er-file" accept=".xlsx,.xls,.csv" class="input" style="padding:10px;flex:1;min-width:180px">
        </div>
        <p style="color:var(--muted);font-size:.78rem;margin-top:8px">${t('erCols')}</p>
      </div>
      <div id="er-out"></div>`, 'sections');

    document.getElementById('er-tpl').onclick = downloadTpl;
    document.getElementById('er-file').onchange = async (e) => {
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
        if (!('debit' in map) && !('credit' in map)) throw new Error(t('erNoCols'));
        const rows = aoa.slice(hi + 1)
          .filter((r) => r.some((x) => String(x).trim() !== ''))
          .map((r) => ({
            voucher: 'voucher' in map ? digits(r[map.voucher]).trim() : '',
            date: 'date' in map ? dateOf(r[map.date]) : '',
            account: 'account' in map ? String(r[map.account] || '').trim() : '',
            desc: 'desc' in map ? String(r[map.desc] || '').trim() : '',
            debit: 'debit' in map ? num(r[map.debit]) : null,
            credit: 'credit' in map ? num(r[map.credit]) : null,
          }));
        if (!rows.length) throw new Error(t('bmEmpty'));
        total = rows.length;
        flagged = review(rows);
        paintResults();
      } catch (err) {
        toast(err.message || t('bmEmpty'), 'warn');
      }
    };
  }

  return { view };
})();
