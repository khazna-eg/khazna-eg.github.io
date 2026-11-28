// pnl.js — profit & loss by period from an uploaded Excel/CSV.
// The file is read in the browser only; nothing is uploaded or stored. Figures
// come solely from the file the employee uploads — the app is honest about that.
window.PnL = (function () {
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
    [/^(date|التاريخ|تاريخ|الشهر|month)$/i, 'date'],
    [/^(type|النوع|نوع|البند)$/i, 'type'],
    [/^(description|البيان|بيان|الوصف|وصف|تفاصيل)$/i, 'desc'],
    [/^(amount|المبلغ|مبلغ|قيمة|القيمة)$/i, 'amount'],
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
    return null;
  }
  const REV = /^(إيراد|ايراد|إيرادات|مبيعات|revenue|income|sales|دخل)$/i;
  const EXP = /^(مصروف|مصروفات|مصاريف|تكاليف|expense|expenses|cost|تكلفة)$/i;
  const fmt = (n) => (Math.round(n * 100) / 100).toLocaleString('en-EG');

  async function view(shell, t, H) {
    const { esc, toast } = H;
    let rows = [];

    function downloadTpl() {
      const csv = '﻿الشهر,النوع,البيان,المبلغ\r\n2026-01,إيراد,مبيعات يناير,50000\r\n2026-01,مصروف,مرتبات,18000\r\n2026-01,مصروف,إيجار,6000\r\n2026-02,إيراد,مبيعات فبراير,42000\r\n2026-02,مصروف,مرتبات,18000\r\n';
      const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' });
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = 'pnl-template.csv';
      a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 4000);
    }

    function paintResults() {
      const out = document.getElementById('pnl-out');
      if (!rows.length) { out.innerHTML = ''; return; }
      const byMonth = {};
      rows.forEach((r) => {
        const k = r.month || '—';
        byMonth[k] = byMonth[k] || { rev: 0, exp: 0, n: 0 };
        if (r.kind === 'rev') byMonth[k].rev += r.amount; else byMonth[k].exp += r.amount;
        byMonth[k].n++;
      });
      const months = Object.keys(byMonth).sort();
      const totRev = rows.filter((r) => r.kind === 'rev').reduce((a, r) => a + r.amount, 0);
      const totExp = rows.filter((r) => r.kind === 'exp').reduce((a, r) => a + r.amount, 0);
      const net = totRev - totExp;
      out.innerHTML = `
        <div class="stats-row" style="margin-top:14px">
          <div class="stat"><div class="num" style="color:var(--primary-deep)">${fmt(totRev)}</div><div class="label">${t('pnlRev')}</div></div>
          <div class="stat"><div class="num" style="color:#c0392b">${fmt(totExp)}</div><div class="label">${t('pnlExp')}</div></div>
          <div class="stat"><div class="num" style="color:${net >= 0 ? 'var(--primary-deep)' : '#c0392b'}">${fmt(net)}</div><div class="label">${t('pnlNet')}</div></div>
        </div>
        <div class="section-title" style="margin-top:14px"><span class="st-ico">📊</span> ${t('pnlByMonth')}</div>
        <div class="notes-box">
          ${months.map((m) => { const d = byMonth[m]; const n = d.rev - d.exp; return `
          <div class="activity-row" style="gap:8px;flex-wrap:wrap">
            <b style="min-width:76px;direction:ltr">${esc(m)}</b>
            <span style="flex:1;color:var(--muted);font-size:.85em">${t('pnlMoves', { n: d.n })}</span>
            <span style="color:var(--primary-deep)">+${fmt(d.rev)}</span>
            <span style="color:#c0392b">−${fmt(d.exp)}</span>
            <b style="direction:ltr;color:${n >= 0 ? 'var(--primary-deep)' : '#c0392b'}">${n >= 0 ? '+' : ''}${fmt(n)}</b>
          </div>`; }).join('')}
        </div>`;
    }

    shell(`
      <div class="breadcrumb"><a href="#/home">${t('navHome')}</a> ‹ <b>${t('pnlTitle')}</b></div>
      <div class="company-head"><div class="folder-ico">📈</div><h1>${t('pnlTitle')}</h1></div>
      <p style="color:var(--muted);margin-bottom:4px">${t('pnlSub')}</p>
      <p style="color:var(--muted);font-size:.82rem;margin-bottom:14px">${t('pnlNote')}</p>
      <div class="notes-box">
        <div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center">
          <button class="btn btn-ghost btn-sm" id="pnl-tpl">⬇ ${t('pnlTpl')}</button>
          <input type="file" id="pnl-file" accept=".xlsx,.xls,.csv" class="input" style="padding:10px;flex:1;min-width:180px">
        </div>
        <p style="color:var(--muted);font-size:.78rem;margin-top:8px">${t('pnlCols')}</p>
      </div>
      <div id="pnl-out"></div>`, 'sections');

    document.getElementById('pnl-tpl').onclick = downloadTpl;
    document.getElementById('pnl-file').onchange = async (e) => {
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
        if (!('amount' in map)) throw new Error(t('bmNoCols'));
        if (!('type' in map)) throw new Error(t('pnlNoType'));
        rows = aoa.slice(hi + 1)
          .filter((r) => r.some((x) => String(x).trim() !== ''))
          .map((r) => {
            const ty = String(r[map.type] || '').trim();
            return {
              month: 'date' in map ? monthOf(r[map.date]) : null,
              kind: REV.test(ty) ? 'rev' : EXP.test(ty) ? 'exp' : (num(r[map.amount]) !== null && num(r[map.amount]) < 0 ? 'exp' : 'rev'),
              desc: 'desc' in map ? String(r[map.desc] || '').trim() : '',
              amount: Math.abs(num(r[map.amount]) || 0),
            };
          })
          .filter((r) => r.amount > 0);
        if (!rows.length) throw new Error(t('bmEmpty'));
        paintResults();
      } catch (err) {
        toast(err.message || t('bmEmpty'), 'warn');
      }
    };
  }

  return { view };
})();
