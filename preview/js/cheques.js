// cheques.js — cheques register (الشيكات) from an uploaded Excel/CSV.
// Read entirely in the browser; nothing uploaded or stored.
window.Cheques = (function () {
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
    [/^(no|number|cheque|check|رقم|رقم\s*الشيك|الشيك)$/i, 'no'],
    [/^(bank|البنك|بنك)$/i, 'bank'],
    [/^(party|name|payee|drawer|الطرف|المستفيد|الساحب|الاسم)$/i, 'party'],
    [/^(dir|direction|type|الاتجاه|النوع)$/i, 'dir'],
    [/تاريخ|استحقاق|due|date/i, 'due'],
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
  function dirOf(v) {
    const s = String(v || '').trim();
    if (/^(in|وارد|لنا|تحصيل|قبض)$/i.test(s)) return 'in';
    if (/^(out|صادر|علينا|دفع|صرف)$/i.test(s)) return 'out';
    return null;
  }
  const fmt = (n) => (Math.round(n * 100) / 100).toLocaleString('en-EG');

  async function view(shell, t, H) {
    const { esc, toast } = H;
    let rows = [];

    function downloadTpl() {
      const csv = '﻿رقم الشيك,البنك,الطرف,الاتجاه,تاريخ الاستحقاق,المبلغ\r\n1001,بنك مصر,مورد أ,صادر,2026-12-15,5000\r\n1002,البنك الأهلي,عميل ب,وارد,2026-12-01,8000\r\n1003,بنك مصر,مورد ج,صادر,2026-11-20,3000\r\n';
      const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' });
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = 'cheques-template.csv';
      a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 4000);
    }

    function paint() {
      const out = document.getElementById('ch-out');
      if (!rows.length) { out.innerHTML = ''; return; }
      const today = new Date(); today.setHours(0, 0, 0, 0);
      let inDue = 0, outDue = 0, overdueAmt = 0, overdueCnt = 0, soonAmt = 0, soonCnt = 0;
      const detailed = rows.map((r) => {
        const days = r.due ? Math.round((r.due - today) / 86400000) : null;
        if (r.dir === 'in') inDue += r.amount; else outDue += r.amount;
        if (days !== null && days < 0) { overdueAmt += r.amount; overdueCnt += 1; }
        else if (days !== null && days <= 7) { soonAmt += r.amount; soonCnt += 1; }
        return { r, days };
      }).sort((a, b) => (a.days === null ? 9e9 : a.days) - (b.days === null ? 9e9 : b.days));
      out.innerHTML = `
        <div class="stats-row" style="margin-top:14px">
          <div class="stat"><div class="num" style="color:var(--ok)">+${fmt(inDue)}</div><div class="label">${t('chIn')}</div></div>
          <div class="stat"><div class="num" style="color:var(--danger)">−${fmt(outDue)}</div><div class="label">${t('chOut')}</div></div>
          <div class="stat"><div class="num" style="color:${overdueCnt ? 'var(--danger)' : 'var(--ok)'}">${overdueCnt}</div><div class="label">${t('chOverdue')} (${fmt(overdueAmt)})</div></div>
          <div class="stat"><div class="num" style="color:var(--gold-deep)">${soonCnt}</div><div class="label">${t('chSoon')} (${fmt(soonAmt)})</div></div>
        </div>
        <div class="section-title" style="margin-top:14px"><span class="st-ico">🏦</span> ${t('chDetail')}</div>
        <div class="notes-box">
          ${detailed.map(({ r, days }) => `<div class="activity-row" style="gap:8px;flex-wrap:wrap">
            <span style="flex:1;min-width:120px">${r.dir === 'in' ? '🟢' : '🔴'} ${esc(r.party || r.no)}${r.bank ? ` · ${esc(r.bank)}` : ''}</span>
            <span style="color:var(--muted);font-size:.85em">${r.due ? r.due.toISOString().slice(0, 10) : '—'}</span>
            <span style="font-size:.82em;color:${days === null ? 'var(--muted)' : days < 0 ? 'var(--danger)' : days <= 7 ? 'var(--gold-deep)' : 'var(--muted)'}">${days === null ? '' : days < 0 ? t('chLate', { d: -days }) : days === 0 ? t('chToday') : t('chInDays', { d: days })}</span>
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
        if (!grid.length) { toast(t('chEmpty'), 'err'); return; }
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
        if (map.amount === undefined) { toast(t('chCols'), 'err'); return; }
        rows = [];
        for (let i = hi + 1; i < grid.length; i++) {
          const g = grid[i];
          const amount = num(g[map.amount]);
          if (amount === null) continue;
          let dir = map.dir !== undefined ? dirOf(g[map.dir]) : null;
          if (!dir) dir = 'out';
          rows.push({
            no: map.no !== undefined ? String(g[map.no] || '').trim() : '',
            bank: map.bank !== undefined ? String(g[map.bank] || '').trim() : '',
            party: map.party !== undefined ? String(g[map.party] || '').trim() : '',
            dir,
            due: map.due !== undefined ? dateOf(g[map.due]) : null,
            amount,
          });
        }
        if (!rows.length) { toast(t('chEmpty'), 'err'); return; }
        paint();
        toast(t('chRead', { n: rows.length }), 'ok');
      } catch (e) { toast(e.message || String(e), 'err'); }
    }

    shell(`
      <div class="breadcrumb"><a href="#/home">${t('navHome')}</a> ‹ <b>${t('chTitle')}</b></div>
      <div class="company-head"><div class="folder-ico">🏦</div><h1>${t('chTitle')}</h1></div>
      <p style="color:var(--muted);margin-bottom:4px">${t('chSub')}</p>
      <p style="color:var(--muted);font-size:.82rem;margin-bottom:14px">${t('chNote')}</p>
      <div class="notes-box">
        <div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center">
          <button class="btn btn-ghost btn-sm" id="ch-tpl">⬇ ${t('pnlTpl')}</button>
          <input type="file" id="ch-file" accept=".xlsx,.xls,.csv" class="input" style="padding:10px;flex:1;min-width:180px">
        </div>
        <p style="color:var(--muted);font-size:.78rem;margin-top:8px">${t('chColsNote')}</p>
      </div>
      <div id="ch-out"></div>`, 'sections');
    document.getElementById('ch-tpl').onclick = downloadTpl;
    document.getElementById('ch-file').onchange = (e) => handleFile(e.target.files && e.target.files[0]);
  }
  return { view };
})();
