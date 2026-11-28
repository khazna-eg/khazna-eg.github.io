// etax.js — ETA e-invoice → Form 10 (نموذج 10) file preparation. 100% client-side; nothing uploaded to the server.
window.Etax = (function () {
  const SALES_COLS = ["DOC_TYP_S", "TAX_TYP", "TYP_SCH", "INVNUM", "CUST_NAME", "CUST_REG_NO", "CUST_FILE_NO", "ADDRESS", "ID", "PHONE", "DOC_TIN_NUM", "PROD_NAME", "PROD_CODE", "STAT_TYPE_S", "COMM_TYPE_S", "PMU", "UNITP", "TAX_CAT", "QOP", "TAMMOUNT", "DISC", "NET_AMM", "TAX_VAL", "TOTAL"];
  const PURCH_COLS = ["DOC_TYP_P", "TAX_TYP", "TYP_SCH", "INVNUM", "CUST_NAME", "CUST_REG_NO", "CUST_FILE_NO", "ADDRESS", "ID", "PHONE", "DOC_TIN_NUM", "PROD_NAME", "PROD_CODE", "STAT_TYPE_P", "COMM_TYPE_P", "PMU", "UNITP", "TAX_CAT", "QOP", "TAMMOUNT", "DISC", "NET_AMM", "TAX_VAL", "TOTAL"];
  const AR_LABELS = {
    DOC_TYP_S: 'نوع المستند', DOC_TYP_P: 'نوع المستند', TAX_TYP: 'نوع الضريبة', TYP_SCH: 'نوع سلع الجدول',
    INVNUM: 'رقم الفاتورة', CUST_NAME: 'اسم العميل / المورد', CUST_REG_NO: 'الرقم القومي / رقم جواز السفر',
    CUST_FILE_NO: 'رقم الملف الضريبي', ADDRESS: 'العنوان', ID: 'الرقم القومي', PHONE: 'رقم الموبيل',
    DOC_TIN_NUM: 'رقم التسجيل الضريبي', PROD_NAME: 'اسم المنتج', PROD_CODE: 'كود المنتج',
    STAT_TYPE_S: 'نوع البيان', STAT_TYPE_P: 'نوع البيان', COMM_TYPE_S: 'نوع السلعة', COMM_TYPE_P: 'نوع السلعة',
    PMU: 'وحدة القياس', UNITP: 'سعر الوحدة', TAX_CAT: 'فئة الضريبة', QOP: 'الكمية',
    TAMMOUNT: 'إجمالي المبيعات', DISC: 'الخصم', NET_AMM: 'صافي المبلغ', TAX_VAL: 'قيمة الضريبة', TOTAL: 'الإجمالي'
  };
  // header synonyms → Form 10 code
  const SYN = [
    [/^(internalID|internalId|الرقم الداخلي|رقم الفاتورة|invoice ?number|invnum)$/i, 'INVNUM'],
    [/^(documentType|نوع المستند|doc_?typ)/i, 'DOC_TYP'],
    [/^(taxpayerActivityCode|نوع الضريبة|tax_?typ)/i, 'TAX_TYP'],
    [/^(اسم العميل|customer ?name|client|اسم المورد|supplier|vendor|cust_?name)/i, 'CUST_NAME'],
    [/^(الرقم القومي|national ?id|رقم جواز|passport|^id$|cust_?reg)/i, 'CUST_REG_NO'],
    [/^(رقم الملف الضريبي|file ?number|cust_?file)/i, 'CUST_FILE_NO'],
    [/^(العنوان|address)/i, 'ADDRESS'],
    [/^(موبايل|موبيل|phone|mobile|رقم الموبيل)/i, 'PHONE'],
    [/^(رقم التسجيل الضريبي|tax ?registration|tin|doc_?tin)/i, 'DOC_TIN_NUM'],
    [/^(اسم المنتج|الوصف|description|item|prod_?name)/i, 'PROD_NAME'],
    [/^(كود المنتج|كود السلعة|item ?code|prod_?code)/i, 'PROD_CODE'],
    [/^(وحدة|unit$|pmu)/i, 'PMU'],
    [/^(سعر الوحدة|unit ?price|unitp)/i, 'UNITP'],
    [/^(الكمية|quantity|qty|qop)/i, 'QOP'],
    [/^(إجمالي المبيعات|total ?sales|subtotal|tammount)/i, 'TAMMOUNT'],
    [/^(الخصم|discount|disc)/i, 'DISC'],
    [/^(صافي|net ?amount|net_?amm)/i, 'NET_AMM'],
    [/^(قيمة الضريبة|ضريبة القيمة المضافة|total ?vat|vat ?amount|tax ?value|tax_?val)/i, 'TAX_VAL'],
    [/^(فئة الضريبة|نسبة الضريبة|tax ?(category|rate)|tax_?cat)/i, 'TAX_CAT'],
    [/^(الإجمالي|القيمة الإجمالية|total$|grand ?total)/i, 'TOTAL'],
    [/^(الحالة|status)/i, '__STATUS__'],
    [/^(تاريخ|date)/i, '__DATE__'],
  ];
  const BAD_STATUS = /(مرفوض|ملغي|rejected|cancelled|canceled|invalid|pending|معلق|قيد)/i;

  let xlsxLib = null;
  async function loadXLSX() {
    if (window.XLSX) return window.XLSX;
    if (xlsxLib) return xlsxLib;
    xlsxLib = new Promise((res, rej) => {
      const s = document.createElement('script');
      s.src = 'https://cdn.jsdelivr.net/npm/xlsx@0.18.5/dist/xlsx.full.min.js';
      s.integrity = 'sha384-vtjasyidUo0kW94K5MXDXntzOJpQgBKXmE7e2Ga4LG0skTTLeBi97eFAXsqewJjw';
      s.crossOrigin = 'anonymous';
      s.onload = () => res(window.XLSX);
      s.onerror = () => rej(new Error('تعذر تحميل مكتبة Excel — اتصلي بالإنترنت وأعيدي المحاولة'));
      document.head.appendChild(s);
    });
    return xlsxLib;
  }

  function csvText(rows, header) {
    const esc = (v) => {
      const s = v === null || v === undefined ? '' : String(v);
      return /[",\n\r]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s;
    };
    const lines = [header.map(esc).join(',')];
    for (const r of rows) lines.push(header.map((h) => esc(r[h])).join(','));
    return '﻿' + lines.join('\r\n');
  }
  function download(name, text, mime) {
    const blob = new Blob([text], { type: mime || 'text/csv;charset=utf-8' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = name;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 4000);
  }
  const num = (v) => {
    if (v === null || v === undefined || v === '') return null;
    const n = Number(String(v).replace(/[,٬\s]/g, '').replace(/[٠-٩]/g, (d) => '٠١٢٣٤٥٦٧٨٩'.indexOf(d)));
    return isNaN(n) ? null : n;
  };

  async function view(shell, t, H) {
    const { esc, toast } = H;
    let raw = [], headers = [], direction = 'sales', mapped = {}, lastResult = null;
    shell(`
      <div class="section-title"><span class="st-ico">🧾</span> ${t('etaxTitle')}</div>
      <div class="card" style="padding:16px">
        <p style="color:var(--muted);font-size:.9rem;margin-bottom:10px">${t('etaxSub')}</p>
        <div class="chat-tabs" style="margin-bottom:10px">
          <button class="chat-tab on" id="et-dir-s">${t('etaxSales')}</button>
          <button class="chat-tab" id="et-dir-p">${t('etaxPurchases')}</button>
        </div>
        <input type="file" id="et-file" accept=".xlsx,.xls,.csv" class="input" style="padding:10px">
        <p style="color:var(--muted);font-size:.78rem;margin-top:8px">${t('etaxNote')}</p>
      </div>
      <div id="et-out"></div>`, 'sections');
    document.getElementById('et-dir-s').onclick = () => { direction = 'sales'; document.getElementById('et-dir-s').classList.add('on'); document.getElementById('et-dir-p').classList.remove('on'); };
    document.getElementById('et-dir-p').onclick = () => { direction = 'purchases'; document.getElementById('et-dir-p').classList.add('on'); document.getElementById('et-dir-s').classList.remove('on'); };

    document.getElementById('et-file').onchange = async (e) => {
      const f = e.target.files && e.target.files[0];
      e.target.value = '';
      if (!f) return;
      try {
        toast(t('etaxReading'), 'ok');
        const X = await loadXLSX();
        const isCsv = /\.csv$/i.test(f.name);
        const wb = isCsv
          ? X.read(await f.text(), { type: 'string' })
          : X.read(await f.arrayBuffer(), { type: 'array' });
        const ws = wb.Sheets[wb.SheetNames[0]];
        const aoa = X.utils.sheet_to_json(ws, { header: 1, defval: '' });
        if (!aoa.length) throw new Error(t('etaxEmpty'));
        // find the header row: the row with the most non-empty cells among the first 5
        let hi = 0, best = -1;
        for (let i = 0; i < Math.min(5, aoa.length); i++) {
          const c = aoa[i].filter((x) => String(x).trim() !== '').length;
          if (c > best) { best = c; hi = i; }
        }
        headers = aoa[hi].map((h, i) => String(h).trim() || ('COL_' + i));
        raw = aoa.slice(hi + 1).filter((r) => r.some((x) => String(x).trim() !== '')).map((r) => {
          const o = {};
          headers.forEach((h, i) => { o[h] = r[i]; });
          return o;
        });
        autoMap();
        renderMapping();
      } catch (e2) { toast(e2.message || String(e2), 'warn'); }
    };

    function guessCol(code) {
      for (const [re, target] of SYN) {
        if (target !== code && !(target === 'DOC_TYP' && code.startsWith('DOC_TYP'))) continue;
        for (const h of headers) if (re.test(h)) return h;
      }
      // already-canonical header?
      if (headers.includes(code)) return code;
      return '';
    }
    function autoMap() {
      mapped = {};
      const cols = direction === 'sales' ? SALES_COLS : PURCH_COLS;
      for (const c of cols) mapped[c] = guessCol(c);
      mapped.__STATUS__ = guessCol('__STATUS__');
      mapped.__DATE__ = guessCol('__DATE__');
    }

    function renderMapping() {
      const cols = direction === 'sales' ? SALES_COLS : PURCH_COLS;
      const key = ['INVNUM', 'CUST_NAME', 'DOC_TIN_NUM', 'TAMMOUNT', 'TAX_VAL', 'TOTAL', 'TAX_CAT', 'PROD_NAME', 'PROD_CODE'];
      const rows = key.map((c) => {
        const opts = ['<option value="">—</option>'].concat(headers.map((h) => `<option value="${esc(h)}" ${mapped[c] === h ? 'selected' : ''}>${esc(h)}</option>`)).join('');
        return `<div style="display:flex;align-items:center;gap:8px;margin-bottom:6px">
          <span style="min-width:150px;font-size:.82rem;font-weight:700">${esc(AR_LABELS[c] || c)}</span>
          <select class="input et-map" data-code="${c}" style="flex:1;padding:6px">${opts}</select>
        </div>`;
      }).join('');
      document.getElementById('et-out').innerHTML = `
        <div class="card" style="padding:16px;margin-top:12px">
          <div class="section-title" style="font-size:1rem"><span class="st-ico">🔗</span> ${t('etaxMap')} <span style="color:var(--muted);font-weight:400;font-size:.8rem">(${raw.length} ${t('etaxRows')})</span></div>
          ${rows}
          <button class="btn btn-primary" id="et-run" style="margin-top:8px">${t('etaxRun')}</button>
        </div>
        <div id="et-res"></div>`;
      document.querySelectorAll('.et-map').forEach((sel) => { sel.onchange = () => { mapped[sel.dataset.code] = sel.value; }; });
      document.getElementById('et-run').onclick = process;
    }

    function process() {
      const cols = direction === 'sales' ? SALES_COLS : PURCH_COLS;
      const docTyp = direction === 'sales' ? 'S' : 'P';
      const kept = [], dropped = [], dupRows = [], badRows = [];
      const seen = new Set();
      for (const r of raw) {
        const o = {};
        for (const c of cols) {
          if (c.startsWith('DOC_TYP')) o[c] = docTyp;
          else if (c.startsWith('STAT_TYPE')) o[c] = 'O';
          else if (c.startsWith('COMM_TYPE')) o[c] = 'GN';
          else o[c] = mapped[c] ? r[mapped[c]] : '';
        }
        const inv = String(o.INVNUM || '').trim();
        const total = num(o.TOTAL);
        if (!inv && total === null) { dropped.push(o); continue; }
        if (mapped.__STATUS__ && BAD_STATUS.test(String(r[mapped.__STATUS__] || ''))) { badRows.push(o); continue; }
        const key = inv + '|' + String(o.PROD_CODE || o.PROD_NAME || '');
        if (inv && seen.has(key)) { dupRows.push(o); continue; }
        seen.add(key);
        kept.push(o);
      }
      // review: totals by tax category
      const byCat = {};
      let sumTotal = 0, sumTax = 0;
      for (const o of kept) {
        const cat = String(o.TAX_CAT || '—');
        if (!byCat[cat]) byCat[cat] = { n: 0, tax: 0, total: 0 };
        byCat[cat].n++;
        byCat[cat].tax += num(o.TAX_VAL) || 0;
        byCat[cat].total += num(o.TOTAL) || 0;
        sumTax += num(o.TAX_VAL) || 0;
        sumTotal += num(o.TOTAL) || 0;
      }
      lastResult = { cols, kept, dropped, dupRows, badRows, byCat, sumTax, sumTotal };
      renderResult();
    }

    const fmt = (n) => (Math.round(n * 100) / 100).toLocaleString('en-EG');

    function renderResult() {
      const { cols, kept, dropped, dupRows, badRows, byCat, sumTax, sumTotal } = lastResult;
      const catRows = Object.keys(byCat).map((c) => `<tr><td>${esc(c)}</td><td>${byCat[c].n}</td><td>${fmt(byCat[c].tax)}</td><td>${fmt(byCat[c].total)}</td></tr>`).join('');
      const preview = kept.slice(0, 15).map((o) => `<tr>${['INVNUM', 'CUST_NAME', 'TAMMOUNT', 'TAX_VAL', 'TOTAL'].map((c) => `<td>${esc(String(o[c] ?? ''))}</td>`).join('')}</tr>`).join('');
      document.getElementById('et-res').innerHTML = `
        <div class="card" style="padding:16px;margin-top:12px">
          <div class="section-title" style="font-size:1rem"><span class="st-ico">✅</span> ${t('etaxReview')}</div>
          <div class="et-stats">
            <div class="et-stat"><b>${kept.length}</b><span>${t('etaxKept')}</span></div>
            <div class="et-stat"><b>${dupRows.length}</b><span>${t('etaxDups')}</span></div>
            <div class="et-stat"><b>${badRows.length}</b><span>${t('etaxBad')}</span></div>
            <div class="et-stat"><b>${dropped.length}</b><span>${t('etaxDropped')}</span></div>
          </div>
          <table class="et-table"><thead><tr><th>${t('etaxCat')}</th><th>#</th><th>${t('etaxTaxSum')}</th><th>${t('etaxTotalSum')}</th></tr></thead>
          <tbody>${catRows}<tr style="font-weight:800"><td>${t('etaxAll')}</td><td>${kept.length}</td><td>${fmt(sumTax)}</td><td>${fmt(sumTotal)}</td></tr></tbody></table>
          <div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:10px">
            <button class="btn btn-primary" id="et-dl-form">⬇️ ${t('etaxDlForm')}</button>
            <button class="btn btn-ghost" id="et-dl-review">⬇️ ${t('etaxDlReview')}</button>
          </div>
          <details style="margin-top:12px"><summary style="cursor:pointer;font-weight:700">${t('etaxPreview')} (${kept.length})</summary>
            <div style="overflow-x:auto"><table class="et-table" style="margin-top:8px"><thead><tr><th>${t('etaxColInv')}</th><th>${t('etaxColName')}</th><th>${t('etaxColSales')}</th><th>${t('etaxColTax')}</th><th>${t('etaxColTotal')}</th></tr></thead><tbody>${preview}</tbody></table></div>
          </details>
          <p style="color:var(--muted);font-size:.78rem;margin-top:10px">${t('etaxPortalNote')}</p>
        </div>`;
      document.getElementById('et-dl-form').onclick = () => {
        download(`form10_${direction}_${new Date().toISOString().slice(0, 10)}.csv`, csvText(kept, cols));
      };
      document.getElementById('et-dl-review').onclick = () => {
        const head = ['القسم', 'رقم الفاتورة', 'الاسم', 'قيمة الضريبة', 'الإجمالي'];
        const rows = [];
        kept.forEach((o) => rows.push({ القسم: 'مقبولة', 'رقم الفاتورة': o.INVNUM, الاسم: o.CUST_NAME, 'قيمة الضريبة': o.TAX_VAL, الإجمالي: o.TOTAL }));
        dupRows.forEach((o) => rows.push({ القسم: 'مكررة', 'رقم الفاتورة': o.INVNUM, الاسم: o.CUST_NAME, 'قيمة الضريبة': o.TAX_VAL, الإجمالي: o.TOTAL }));
        badRows.forEach((o) => rows.push({ القسم: 'مرفوضة/معلقة', 'رقم الفاتورة': o.INVNUM, الاسم: o.CUST_NAME, 'قيمة الضريبة': o.TAX_VAL, الإجمالي: o.TOTAL }));
        dropped.forEach((o) => rows.push({ القسم: 'محذوفة (فارغة)', 'رقم الفاتورة': o.INVNUM, الاسم: o.CUST_NAME, 'قيمة الضريبة': o.TAX_VAL, الإجمالي: o.TOTAL }));
        download(`review_${direction}_${new Date().toISOString().slice(0, 10)}.csv`, csvText(rows, head));
      };
    }
  }

  return { view };
})();
