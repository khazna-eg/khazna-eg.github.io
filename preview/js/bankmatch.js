// bankmatch.js — match a bank statement (CSV/Excel) against a company's uploaded documents.
// No bank connection: the file is read in the browser only, and matching runs client-side
// against documents that already have readable text/amounts. Nothing is uploaded or stored.
window.BankMatch = (function () {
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
    [/^(date|التاريخ|تاريخ|transaction\s*date|value\s*date|تاريخ\s*العملية|تاريخ\s*القيمة)$/i, 'date'],
    [/^(description|البيان|بيان|details|الوصف|وصف|narrative|العملية|تفاصيل)$/i, 'desc'],
    [/^(amount|المبلغ|مبلغ|قيمة|القيمة|قيمة\s*العملية)$/i, 'amount'],
    [/^(debit|مدين|سحب|withdrawal|منصرف|خصم|مسحوبات)$/i, 'debit'],
    [/^(credit|دائن|إيداع|ايداع|deposit|وارد|إضافة|اضافة)$/i, 'credit'],
  ];
  const num = (v) => {
    if (v === null || v === undefined || v === '') return null;
    const n = Number(String(v).replace(/[,٬\sج.مEGP]/gi, '').replace(/[٠-٩]/g, (d) => '٠١٢٣٤٥٦٧٨٩'.indexOf(d)).replace(/^\((.*)\)$/, '-$1'));
    return isNaN(n) ? null : n;
  };
  function dateOf(v) {
    if (v === null || v === undefined || v === '') return null;
    if (v instanceof Date && !isNaN(v)) return v.toISOString().slice(0, 10);
    if (typeof v === 'number' && v > 20000 && v < 80000) return new Date(Math.round((v - 25569) * 86400000)).toISOString().slice(0, 10);
    const s = String(v).trim();
    let m = s.match(/^(\d{4})[\/\-.](\d{1,2})[\/\-.](\d{1,2})/);
    if (m) return m[1] + '-' + m[2].padStart(2, '0') + '-' + m[3].padStart(2, '0');
    m = s.match(/^(\d{1,2})[\/\-.](\d{1,2})[\/\-.](\d{2,4})/);
    if (m) { const y = m[3].length === 2 ? '20' + m[3] : m[3]; return y + '-' + m[2].padStart(2, '0') + '-' + m[1].padStart(2, '0'); }
    return null;
  }
  const digits = (s) => String(s || '').replace(/[٠-٩]/g, (d) => '٠١٢٣٤٥٦٧٨٩'.indexOf(d)).replace(/\D/g, '');

  async function view(companyId, shell, t, H) {
    const { DB, E, esc, toast, fmtDate } = H;
    const companies = await H.loadCompanies();
    const c = companies.find((x) => x.id === companyId);
    if (!c) { location.hash = '#/home'; return; }
    const files = await DB.listFiles({ companyId }).catch(() => []);
    let moves = [], filter = 'all', results = null;

    function downloadTpl() {
      const csv = '﻿التاريخ,البيان,المبلغ\r\n2026-01-15,تحصيل فاتورة رقم 102,15000\r\n2026-01-20,سداد مورد,7300.50\r\n';
      const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' });
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = 'bank-statement-template.csv';
      a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 4000);
    }

    function docData(f) {
      const ex = (f.meta && f.meta.extracted) || null;
      let amounts = ex && ex.amounts && ex.amounts.length ? ex.amounts : null;
      let invNos = ex && ex.invoiceNos && ex.invoiceNos.length ? ex.invoiceNos : null;
      if ((!amounts || !invNos) && f.content_text) {
        const ex2 = E.extractData(f.content_text);
        if (!amounts && ex2.amounts.length) amounts = ex2.amounts;
        if (!invNos && ex2.invoiceNos.length) invNos = ex2.invoiceNos;
      }
      return { amounts: amounts || [], invNos: (invNos || []).map((x) => digits(x)).filter((x) => x.length >= 3) };
    }
    let docs = [];
    function buildDocs() {
      docs = files.map((f) => Object.assign({ f }, docData(f))).filter((d) => d.amounts.length || d.invNos.length);
    }

    function matchAll() {
      buildDocs();
      results = moves.map((mv) => {
        const abs = Math.abs(mv.amount);
        const dDigits = digits(mv.desc);
        const tol = Math.max(1, abs * 0.005);
        let invHit = null;
        if (dDigits) {
          for (const d of docs) {
            if (d.invNos.some((no) => dDigits.includes(no))) { invHit = d; break; }
          }
        }
        if (invHit) return Object.assign({ st: 'inv', doc: invHit.f }, mv);
        const amtHits = docs.filter((d) => d.amounts.some((a) => Math.abs(a - abs) <= tol));
        if (amtHits.length === 1) return Object.assign({ st: 'amt', doc: amtHits[0].f }, mv);
        if (amtHits.length > 1) return Object.assign({ st: 'multi', doc: amtHits[0].f, others: amtHits.length }, mv);
        return Object.assign({ st: 'none', doc: null }, mv);
      });
    }

    const fmtAmt = (n) => (Math.round(n * 100) / 100).toLocaleString('en-EG');
    const stBadge = (r) => r.st === 'inv' ? `<span class="badge badge-approved">${t('bmByInv')}</span>`
      : r.st === 'amt' ? `<span class="badge badge-approved">${t('bmByAmt')}</span>`
      : r.st === 'multi' ? `<span class="badge badge-pending">${t('bmMulti', { n: r.others })}</span>`
      : `<span class="badge badge-rejected">${t('bmNone')}</span>`;

    function paintResults() {
      const out = document.getElementById('bm-out');
      if (!out) return;
      if (!results) { out.innerHTML = ''; return; }
      const unmatched = results.filter((r) => r.st === 'none');
      const matched = results.length - unmatched.length;
      const unSum = unmatched.reduce((a, r) => a + Math.abs(r.amount), 0);
      const shown = results.filter((r) => filter === 'all' ? true : filter === 'none' ? r.st === 'none' : r.st !== 'none');
      out.innerHTML = `
        <div class="stats-row" style="margin-top:14px">
          <div class="stat"><div class="num">${results.length}</div><div class="label">${t('bmMoves', { n: '' }).trim()}</div></div>
          <div class="stat"><div class="num" style="color:var(--primary-deep)">${matched}</div><div class="label">${t('bmMatched')}</div></div>
          <div class="stat"><div class="num" style="color:#c0392b">${unmatched.length}</div><div class="label">${t('bmUnmatched')}</div></div>
        </div>
        ${unmatched.length ? `<p style="text-align:center;color:#c0392b;margin-top:8px">${t('bmUnmatchedSum', { s: fmtAmt(unSum) })}</p>` : ''}
        <div class="chat-tabs" style="margin:12px 0">
          <button class="chat-tab ${filter === 'all' ? 'on' : ''}" data-f="all">${t('bmAll')} (${results.length})</button>
          <button class="chat-tab ${filter === 'none' ? 'on' : ''}" data-f="none">${t('bmUnmatched')} (${unmatched.length})</button>
          <button class="chat-tab ${filter === 'ok' ? 'on' : ''}" data-f="ok">${t('bmMatched')} (${matched})</button>
        </div>
        <div class="notes-box">
          ${shown.length ? shown.map((r) => `
          <div class="activity-row" style="gap:8px;flex-wrap:wrap">
            <span style="color:var(--muted);font-size:.85em;min-width:84px">${r.date ? esc(fmtDate(r.date)) : '—'}</span>
            <span style="flex:1;min-width:140px">${esc(r.desc || '')}</span>
            <b style="direction:ltr">${fmtAmt(r.amount)}</b>
            ${stBadge(r)}
            ${r.doc ? `<a href="#/doc/${r.doc.id}" style="font-size:.85em">📄 ${esc(r.doc.file_name)}</a>` : ''}
          </div>`).join('') : `<div class="empty-state"><div class="t">${t('bmNoneShown')}</div></div>`}
        </div>`;
      out.querySelectorAll('[data-f]').forEach((b) => { b.onclick = () => { filter = b.dataset.f; paintResults(); }; });
    }

    shell(`
      <div class="breadcrumb"><a href="#/home">${t('navHome')}</a> ‹ <a href="#/company/${companyId}">${esc(c.name)}</a> ‹ <b>${t('bmTitle')}</b></div>
      <div class="company-head"><div class="folder-ico">🏦</div><h1>${t('bmTitle')}</h1></div>
      <p style="color:var(--muted);margin-bottom:4px">${esc(c.name)} — ${t('bmSub')}</p>
      <p style="color:var(--muted);font-size:.82rem;margin-bottom:14px">${t('bmNote')}</p>
      ${files.length ? '' : `<div class="notes-box" style="margin-bottom:12px"><div class="empty-state"><div class="t">${t('bmNeedFiles')}</div></div></div>`}
      <div class="notes-box">
        <div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center">
          <button class="btn btn-ghost btn-sm" id="bm-tpl">⬇ ${t('bmTpl')}</button>
          <input type="file" id="bm-file" accept=".xlsx,.xls,.csv" class="input" style="padding:10px;flex:1;min-width:180px">
        </div>
        <p style="color:var(--muted);font-size:.78rem;margin-top:8px">${t('bmCols')}</p>
      </div>
      <div id="bm-out"></div>`, 'sections');

    document.getElementById('bm-tpl').onclick = downloadTpl;
    document.getElementById('bm-file').onchange = async (e) => {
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
        if (!('amount' in map) && !('debit' in map) && !('credit' in map)) throw new Error(t('bmNoCols'));
        moves = aoa.slice(hi + 1)
          .filter((r) => r.some((x) => String(x).trim() !== ''))
          .map((r) => {
            let amount = null;
            if ('debit' in map || 'credit' in map) amount = (num(r[map.credit]) || 0) - (num(r[map.debit]) || 0);
            else amount = num(r[map.amount]);
            return { date: 'date' in map ? dateOf(r[map.date]) : null, desc: 'desc' in map ? String(r[map.desc] || '').trim() : '', amount };
          })
          .filter((m) => m.amount !== null && m.amount !== 0);
        if (!moves.length) throw new Error(t('bmEmpty'));
        matchAll();
        filter = unmatched0() ? 'none' : 'all';
        paintResults();
      } catch (err) {
        toast(err.message || t('bmEmpty'), 'warn');
      }
    };
    function unmatched0() { return results && results.some((r) => r.st === 'none'); }
  }

  return { view };
})();
