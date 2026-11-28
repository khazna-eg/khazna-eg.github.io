// engines.js — pure, dependency-free helpers: Arabic normalization, file classification,
// data extraction, duplicate hashing, expected-docs checklist, natural-language queries, text diff.
window.Engines = (function () {

  // ---------- normalization ----------
  function normDigits(s) {
    return String(s || '')
      .replace(/[٠-٩]/g, (d) => String(d.charCodeAt(0) - 0x0660))
      .replace(/[۰-۹]/g, (d) => String(d.charCodeAt(0) - 0x06f0));
  }
  function norm(s) {
    return normDigits(s)
      .replace(/[ً-ْٰ]/g, '')
      .replace(/[أإآٱ]/g, 'ا')
      .replace(/ة/g, 'ه')
      .replace(/ى/g, 'ي')
      .replace(/ؤ/g, 'و')
      .replace(/ئ/g, 'ي')
      .replace(/[^\u0600-\u06FFa-zA-Z0-9\s.\-_\/]/g, ' ')
      .replace(/\s+/g, ' ')
      .trim()
      .toLowerCase();
  }

  // ---------- sections ----------
  const SECTIONS = {
    founding: { key: 'founding', name: 'تأسيس', icon: '🏛️', cls: 'sec-founding' },
    tax: { key: 'tax', name: 'ضرايب', icon: '🧾', cls: 'sec-tax' },
    audit: { key: 'audit', name: 'مراجعة', icon: '🔍', cls: 'sec-audit' }
  };

  const SECTION_KW = {
    founding: ['تاسيس', 'عقد', 'سجل', 'تجاري', 'ترخيص', 'رخصه', 'غرفه', 'توكيل', 'محضر', 'جمعيه', 'قانوني', 'تعديل', 'شهاده تسجيل', 'contract', 'license', 'commercial', 'incorpor'],
    tax: ['ضريب', 'اقرار', 'قيمه مضافه', 'مضافه', 'كسب', 'فاتوره', 'فواتير', 'ماموريه', 'خصم', 'تحصيل', 'تسويه', 'tax', 'invoice', 'vat'],
    audit: ['مراجعه', 'ميزانيه', 'قوائم', 'ماليه', 'فحص', 'تقرير', 'ادله', 'مطابقه', 'حسابات ختاميه', 'audit', 'review', 'balance', 'financial statement']
  };

  function keywordHits(text, kws) {
    let n = 0;
    const t = ' ' + text + ' ';
    for (const k of kws) if (t.includes(k)) n++;
    return n;
  }

  // Guess section from file name (+ optional extracted text).
  function guessSection(fileName, text) {
    const n = norm(fileName);
    const tx = text ? norm(text).slice(0, 4000) : '';
    const scores = {};
    for (const k of Object.keys(SECTION_KW)) {
      scores[k] = keywordHits(n, SECTION_KW[k]) * 3 + keywordHits(tx, SECTION_KW[k]);
    }
    let best = null, bestScore = 0;
    for (const k of Object.keys(scores)) if (scores[k] > bestScore) { best = k; bestScore = scores[k]; }
    return { section: best, scores, confident: bestScore >= 3 };
  }

  // Match a file name against known company names. Returns best company id or null.
  function guessCompany(fileName, companies, text) {
    const n = ' ' + norm(fileName) + ' ';
    const tx = text ? ' ' + norm(text).slice(0, 3000) + ' ' : '';
    let best = null, bestScore = 0;
    for (const c of companies) {
      const cn = norm(c.name);
      if (!cn) continue;
      let score = 0;
      if (n.includes(cn)) score += 5;
      if (tx.includes(cn)) score += 3;
      // word-level partial credit (company names like "شركه النور للتجاره")
      const words = cn.split(' ').filter((w) => w.length > 3 && !['شركه', 'للتجاره', 'ش.م.م'].includes(w));
      for (const w of words) { if (n.includes(w)) score += 1; }
      if (score > bestScore) { bestScore = score; best = c; }
    }
    return bestScore >= 2 ? best : null;
  }

  // ---------- data extraction ----------
  function extractData(text) {
    const out = { taxNos: [], dates: [], invoiceNos: [], companyNames: [], amounts: [] };
    if (!text) return out;
    const t = normDigits(text);
    const tn = t.match(/\d{3}[\s-]?\d{3}[\s-]?\d{3}/g);
    if (tn) out.taxNos = [...new Set(tn.map((x) => x.replace(/[\s-]/g, '')))].slice(0, 5);
    const dm = t.match(/\b\d{1,2}[\/\-.]\d{1,2}[\/\-.]\d{2,4}\b/g);
    if (dm) out.dates = [...new Set(dm)].slice(0, 10);
    const im = t.match(/(?:رقم\s*الفاتورة|فاتورة\s*رقم|invoice\s*(?:no|number|#)?)\s*[:#]?\s*([A-Za-z0-9][A-Za-z0-9\-\/]{1,20})/gi);
    if (im) out.invoiceNos = im.map((m) => m.split(/[:#]/).pop().trim()).slice(0, 10);
    const cn = text.match(/شركة\s+([^\n.,،:]{2,50})/g);
    if (cn) out.companyNames = [...new Set(cn.map((x) => x.trim()))].slice(0, 5);
    const am = t.match(/(?:الإجمالي|اجمالي|المبلغ|مبلغ|الصافي|صافي|total|amount|egp|ج\.?\s?م\.?|جنيه)\s*[:=]?\s*(\d[\d,]*(?:\.\d{1,2})?)/gi);
    if (am) {
      const nums = am.map((m) => { const n = parseFloat((m.match(/(\d[\d,]*(?:\.\d{1,2})?)\s*$/) || [])[1].replace(/,/g, '')); return isNaN(n) ? null : n; }).filter((n) => n !== null && n > 0);
      out.amounts = [...new Set(nums)].slice(0, 10);
    }
    return out;
  }

  // ---------- timeline reconstruction (confirmed uploads vs probable in-doc dates) ----------
  function reconstructTimeline(files) {
    const confirmed = files.filter((f) => !f.deleted_at).map((f) => ({ date: f.created_at, label: f.file_name, kind: 'confirmed' }));
    const confirmedDays = new Set(confirmed.map((c) => c.label + '|' + (c.date || '').slice(0, 10)));
    const probable = [];
    for (const f of files) {
      if (f.deleted_at) continue;
      const ex = f.meta && f.meta.extracted;
      if (!ex || !ex.dates) continue;
      for (const ds of ex.dates) {
        const m = ds.match(/(\d{1,2})[\/\-.](\d{1,2})[\/\-.](\d{2,4})/);
        if (!m) continue;
        let yr = +m[3]; if (yr < 100) yr += 2000;
        const d = new Date(yr, +m[2] - 1, +m[1]);
        if (isNaN(d)) continue;
        const iso = d.toISOString();
        if (confirmedDays.has(f.file_name + '|' + iso.slice(0, 10))) continue;
        probable.push({ date: iso, label: f.file_name, kind: 'probable' });
      }
    }
    probable.sort((a, b) => b.date.localeCompare(a.date));
    return { confirmed, probable: probable.slice(0, 20) };
  }

  // ---------- document templates ----------
  function docTemplates() {
    return [
      { id: 'contract', icon: '📜', name: 'عقد تأسيس شركة', body: 'عقد تأسيس شركة\n\nاسم الشركة: ____________________\nنوع الشركة: ____________________\n\nالأطراف:\nالطرف الأول: ____________________\nالطرف الثاني: ____________________\n\nرأس المال: ____________________ ج.م\nحصص الشركاء: ____________________\n\nغرض الشركة: ____________________\n\nمدة الشركة: ____________________\n\nتحريرًا في: ____ / ____ / ______\n\nتوقيع الطرف الأول: ____________    توقيع الطرف الثاني: ____________' },
      { id: 'invoice', icon: '🧾', name: 'فاتورة ضريبية', body: 'فاتورة ضريبية\n\nرقم الفاتورة: ____________    التاريخ: ____ / ____ / ______\n\nالبائع: ____________________\nالرقم الضريبي: ____________________\n\nالمشتري: ____________________\nالرقم الضريبي: ____________________\n\nالبيان | الكمية | السعر | الإجمالي\n____________ | ______ | ______ | ______\n____________ | ______ | ______ | ______\n\nالإجمالي قبل الضريبة: ____________ ج.م\nضريبة القيمة المضافة 14%: ____________ ج.م\nالإجمالي: ____________ ج.م\n\nالتوقيع: ____________' },
      { id: 'receipt', icon: '💵', name: 'إيصال استلام نقدية', body: 'إيصال استلام نقدية\n\nرقم: ____________    التاريخ: ____ / ____ / ______\n\nاستلمنا من السيد/ة: ____________________\nمبلغ وقدره: ____________ ج.م (فقط ____________________ جنيهًا مصريًا لا غير)\n\nوذلك عن: ____________________\n\nالمستلم: ____________    التوقيع: ____________' }
    ];
  }

  // ---------- financial insights (heuristic, from extracted amounts) ----------
  function fileAmount(f) {
    const ex = f.meta && f.meta.extracted;
    if (!ex || !ex.amounts || !ex.amounts.length) return null;
    return Math.max(...ex.amounts);
  }

  function financialInsights(files) {
    const money = files.map((f) => ({ f, amt: fileAmount(f), dt: (f.meta && f.meta.doc_type) || null }))
      .filter((x) => x.amt !== null);
    const sum = (arr) => arr.reduce((a, x) => a + x.amt, 0);
    const invoices = money.filter((x) => x.dt === 'invoice');
    const receipts = money.filter((x) => x.dt === 'receipt' || x.dt === 'payment');
    const months = {};
    for (const f of files) {
      const m = (f.created_at || '').slice(0, 7);
      if (!m) continue;
      months[m] = months[m] || { files: 0, amount: 0 };
      months[m].files += 1;
      const a = fileAmount(f);
      if (a !== null) months[m].amount += a;
    }
    const monthRows = Object.keys(months).sort().slice(-6).map((m) => ({ m, ...months[m] }));
    const receiptAmts = receipts.map((x) => x.amt);
    const matched = invoices.filter((x) => receiptAmts.includes(x.amt));
    const unmatched = invoices.filter((x) => !receiptAmts.includes(x.amt));
    return {
      anyAmounts: money.length > 0,
      invTotal: sum(invoices), invCount: invoices.length,
      recTotal: sum(receipts), recCount: receipts.length,
      monthRows, matched: matched.length, unmatched: unmatched.map((x) => x.f.file_name).slice(0, 6)
    };
  }

  // ---------- doc types ----------
  const DOC_TYPES = [
    { id: 'contract', name: 'عقد التأسيس', section: 'founding', kw: ['عقد التاسيس', 'عقد تاسيس'] },
    { id: 'reg', name: 'السجل التجاري', section: 'founding', kw: ['سجل تجاري', 'السجل التجاري'] },
    { id: 'taxcard', name: 'البطاقة الضريبية', section: 'founding', kw: ['بطاقه ضريبيه', 'البطاقه الضريبيه'] },
    { id: 'license', name: 'الترخيص', section: 'founding', kw: ['ترخيص', 'رخصه'] },
    { id: 'regcert', name: 'شهادة التسجيل', section: 'founding', kw: ['شهاده تسجيل', 'شهاده'] },
    { id: 'return', name: 'إقرار ضريبي', section: 'tax', kw: ['اقرار'] },
    { id: 'invoice', name: 'فاتورة', section: 'tax', kw: ['فاتوره', 'فواتير', 'invoice'] },
    { id: 'receipt', name: 'إيصال استلام', section: 'tax', kw: ['ايصال', 'سند قبض', 'receipt'] },
    { id: 'payment', name: 'سند صرف', section: 'tax', kw: ['سند صرف'] },
    { id: 'vat', name: 'إقرار القيمة المضافة', section: 'tax', kw: ['قيمه مضافه', 'مضافه', 'vat'] },
    { id: 'withhold', name: 'إثبات الخصم والتحصيل', section: 'tax', kw: ['خصم', 'تحصيل'] },
    { id: 'balance', name: 'الميزانية العمومية', section: 'audit', kw: ['ميزانيه'] },
    { id: 'fins', name: 'القوائم المالية', section: 'audit', kw: ['قوائم', 'ماليه'] },
    { id: 'auditrep', name: 'تقرير المراجعة', section: 'audit', kw: ['تقرير المراجعه', 'تقرير الفحص', 'تقرير'] },
    { id: 'recon', name: 'مطابقة الحسابات', section: 'audit', kw: ['مطابقه'] }
  ];

  function guessDocType(fileName, text) {
    const n = norm(fileName);
    const tx = text ? norm(text).slice(0, 3000) : '';
    for (const dt of DOC_TYPES) {
      for (const k of dt.kw) {
        if (n.includes(k)) return dt;
      }
    }
    for (const dt of DOC_TYPES) {
      for (const k of dt.kw) {
        if (tx.includes(k)) return dt;
      }
    }
    return null;
  }

  // ---------- classification learning: section rules from user corrections ----------
  let CLASS_RULES = [];
  function setClassRules(rules) { CLASS_RULES = rules || []; }
  function nameStem(fileName) {
    const n = norm((fileName || '').replace(/\.[^.]+$/, ''));
    const words = n.split(' ').filter((w) => w.length > 2 && !/^\d+$/.test(w));
    return words.slice(0, 3).join('|');
  }
  function rulePatterns(fileName, docTypeId) {
    const pats = [];
    if (docTypeId) pats.push('type:' + docTypeId);
    const stem = nameStem(fileName);
    if (stem) pats.push('name:' + stem);
    return pats;
  }
  function learnedSection(fileName, docTypeId) {
    const pats = rulePatterns(fileName, docTypeId);
    for (const p of pats) {
      const r = CLASS_RULES.find((x) => x.pattern === p);
      if (r) return r.section;
    }
    return null;
  }
  // Suggest a section: learned correction rules win over keyword guessing.
  function suggestSection(fileName, text, docTypeId) {
    const ls = learnedSection(fileName, docTypeId);
    if (ls) return { section: ls, confident: true, learned: true };
    const gs = guessSection(fileName, text);
    return { section: gs.section, confident: gs.confident, learned: false };
  }

  // ---------- auto rename ----------
  function autoName(file, companyName, docType, dateStr) {
    const ext = (file.name.includes('.') ? file.name.split('.').pop() : '').toLowerCase();
    const c = normDigits(companyName || 'شركة').replace(/\s+/g, '-');
    const d = (dateStr || new Date().toISOString().slice(0, 10));
    const t = (docType ? docType.name : 'مستند').replace(/\s+/g, '-');
    return `${c}_${t}_${d}.${ext || 'bin'}`;
  }

  // ---------- expected docs checklist ----------
  const EXPECTED = {
    founding: ['contract', 'reg', 'taxcard', 'license'],
    tax: ['return', 'invoice', 'vat'],
    audit: ['balance', 'fins', 'auditrep']
  };

  function companyCompleteness(companyId, files) {
    const mine = files.filter((f) => f.company_id === companyId && !f.deleted_at && !f.archived);
    const result = { founding: { have: [], missing: [] }, tax: { have: [], missing: [] }, audit: { have: [], missing: [] }, pct: 0 };
    let haveAll = 0, total = 0;
    for (const sec of Object.keys(EXPECTED)) {
      for (const dtId of EXPECTED[sec]) {
        total++;
        const dt = DOC_TYPES.find((d) => d.id === dtId);
        const hit = mine.some((f) => {
          const g = guessDocType(f.file_name, (f.meta && f.meta.text_head) || '');
          return g && g.id === dtId;
        });
        if (hit) { result[sec].have.push(dt.name); haveAll++; }
        else result[sec].missing.push(dt.name);
      }
    }
    result.pct = total ? Math.round((haveAll / total) * 100) : 0;
    return result;
  }

  // ---------- natural-language query ----------
  function parseQuery(text, companies) {
    const q = norm(text);
    const out = { companyId: null, section: null, year: null, latest: /اخر|احدث|latest/.test(q), missing: /ناقص|مفقود|مش موجود/.test(q), all: /كل الشركات|جميع الشركات|كل شركه/.test(q), docType: null, words: [] };
    let best = 0;
    for (const c of companies) {
      const cn = norm(c.name);
      if (cn && q.includes(cn)) { out.companyId = c.id; best = cn.length; break; }
      const words = cn.split(' ').filter((w) => w.length > 3);
      let score = 0;
      for (const w of words) if (q.includes(w)) score += w.length;
      if (score > best) { best = score; out.companyId = c.id; }
    }
    for (const [sec, kws] of Object.entries(SECTION_KW)) {
      if (keywordHits(q, kws) > 0) { out.section = sec; break; }
    }
    const ym = q.match(/\b(19|20)\d{2}\b/);
    if (ym) out.year = parseInt(ym[0], 10);
    const dt = guessDocType(text, '');
    if (dt) out.docType = dt.id;
    out.words = q.split(' ').filter((w) => w.length > 2);
    return out;
  }

  function runQuery(parsed, files, companies) {
    let list = files.filter((f) => !f.deleted_at);
    if (parsed.companyId) list = list.filter((f) => f.company_id === parsed.companyId);
    if (parsed.section) list = list.filter((f) => f.section === parsed.section);
    if (parsed.year) list = list.filter((f) => (f.year || (f.created_at || '').slice(0, 4) * 1) === parsed.year);
    if (parsed.docType) {
      list = list.filter((f) => {
        const g = guessDocType(f.file_name, (f.meta && f.meta.text_head) || '');
        return g && g.id === parsed.docType;
      });
    }
    // word fallback on names
    if (!parsed.section && !parsed.docType && parsed.words.length) {
      const scored = list.map((f) => {
        const n = norm(f.file_name);
        let s = 0;
        for (const w of parsed.words) if (n.includes(w)) s++;
        return { f, s };
      }).filter((x) => x.s > 0);
      if (scored.length) list = scored.sort((a, b) => b.s - a.s).map((x) => x.f);
    }
    list.sort((a, b) => (b.created_at || '').localeCompare(a.created_at || ''));
    if (parsed.latest) list = list.slice(0, 1);
    return list;
  }

  // ---------- duplicate hash ----------
  async function sha256(file) {
    const buf = await file.arrayBuffer();
    const h = await crypto.subtle.digest('SHA-256', buf);
    return [...new Uint8Array(h)].map((b) => b.toString(16).padStart(2, '0')).join('');
  }

  // ---------- simple line diff ----------
  function diffLines(a, b) {
    const A = String(a || '').split(/\r?\n/).slice(0, 400);
    const B = String(b || '').split(/\r?\n/).slice(0, 400);
    const m = A.length, n = B.length;
    const dp = Array.from({ length: m + 1 }, () => new Uint16Array(n + 1));
    for (let i = m - 1; i >= 0; i--) for (let j = n - 1; j >= 0; j--) {
      dp[i][j] = A[i] === B[j] ? dp[i + 1][j + 1] + 1 : Math.max(dp[i + 1][j], dp[i][j + 1]);
    }
    const rows = [];
    let i = 0, j = 0;
    while (i < m && j < n) {
      if (A[i] === B[j]) { rows.push({ t: 'same', v: A[i] }); i++; j++; }
      else if (dp[i + 1][j] >= dp[i][j + 1]) { rows.push({ t: 'del', v: A[i] }); i++; }
      else { rows.push({ t: 'add', v: B[j] }); j++; }
    }
    while (i < m) rows.push({ t: 'del', v: A[i++] });
    while (j < n) rows.push({ t: 'add', v: B[j++] });
    return rows;
  }

  // ---------- Egyptian tax calendar ----------
  function taxReminders(now) {
    const y = now.getFullYear();
    const items = [
      { icon: '🧾', title: 'إقرار ضريبة الدخل السنوي (أفراد/مهن حرة)', date: new Date(y, 2, 31), note: '31 مارس من كل سنة' },
      { icon: '🏢', title: 'إقرار ضريبة الدخل السنوي (شركات)', date: new Date(y, 3, 30), note: 'خلال 4 شهور من نهاية السنة المالية — 30 أبريل لسنة مالية بتخلص 31 ديسمبر' },
      { icon: '📊', title: 'إقرار القيمة المضافة الشهري', monthly: true, note: 'آخر الشهر اللي بعده كل شهر' },
      { icon: '💼', title: 'إقرار الخصم والتحصيل (ربع سنوي)', quarterly: true, note: 'خلال شهر من نهاية كل ربع سنة' }
    ];
    const out = [];
    for (const it of items) {
      if (it.monthly) {
        const next = new Date(y, now.getMonth() + 1, 0); // last day of this month
        if (next < now) next.setMonth(next.getMonth() + 1);
        out.push({ ...it, next });
      } else if (it.quarterly) {
        const qs = [new Date(y, 0, 31), new Date(y, 3, 30), new Date(y, 6, 31), new Date(y, 9, 31)];
        let next = qs.find((d) => d >= now) || new Date(y + 1, 0, 31);
        out.push({ ...it, next });
      } else {
        let next = it.date >= now ? it.date : new Date(y + 1, it.date.getMonth(), it.date.getDate());
        out.push({ ...it, next });
      }
    }
    out.sort((a, b) => a.next - b.next);
    return out.map((it) => ({ ...it, days: Math.ceil((it.next - now) / 86400000) }));
  }

  // ---------- importance ----------
  function importanceOf(file, reminders) {
    if (file.importance === 'urgent') return 'urgent';
    if (file.importance === 'high') return 'high';
    const dt = guessDocType(file.file_name, (file.meta && file.meta.text_head) || '');
    if (dt && ['return', 'vat', 'withhold'].includes(dt.id)) return 'high';
    return 'normal';
  }

  // ---------- confidentiality detection (heuristic) ----------
  const SENSITIVE_KW = [
    ['بطاقه', 'بطاقة الرقم القومي'], ['رقم قومي', 'بطاقة الرقم القومي'], ['passport', 'جواز سفر'], ['جواز', 'جواز سفر'],
    ['حساب بنكي', 'بيانات بنكية'], ['بنك', 'بيانات بنكية'], ['iban', 'بيانات بنكية'], ['bank', 'بيانات بنكية'],
    ['رواتب', 'رواتب الموظفين'], ['مرتبات', 'رواتب الموظفين'], ['payroll', 'رواتب الموظفين'], ['salary', 'رواتب الموظفين'],
    ['توكيل', 'توكيل رسمي'], ['عقد', 'عقد'], ['contract', 'عقد'],
    ['توقيع', 'توقيعات'], ['signature', 'توقيعات'],
    ['تأمينات', 'بيانات تأمينية'], ['insurance', 'بيانات تأمينية'],
    ['رقم ضريبي', 'رقم ضريبي'], ['بطاقه ضريبيه', 'البطاقة الضريبية'], ['سري', 'مصنف سري'], ['confidential', 'مصنف سري']
  ];
  function sensitivityOf(f) {
    const text = norm((f.file_name || '') + ' ' + JSON.stringify(f.meta || {}));
    const hits = [];
    for (const [kw, label] of SENSITIVE_KW) { if (text.includes(norm(kw)) && !hits.includes(label)) hits.push(label); }
    const level = hits.length >= 2 ? 'high' : hits.length === 1 ? 'med' : 'low';
    return { level, hits };
  }

  // ---------- unusual access detection (31) ----------
  function unusualAccess(acts) {
    const out = [];
    const night = {};
    const bursts = {};
    const dls = {};
    for (const a of acts) {
      const who = a.actor_name || a.actor || '?';
      const ts = new Date(a.created_at);
      if (isNaN(ts)) continue;
      const h = ts.getHours();
      if (h >= 0 && h < 5) {
        const k = who + '|' + ts.toISOString().slice(0, 10);
        if (!night[k]) { night[k] = 1; out.push({ txt: (a.action || '') + ' — ' + who, sub: ts.toLocaleString('ar-EG') + ' (' + h + ':00)' }); }
      }
      const bk = who + '|' + Math.floor(ts.getTime() / 600000);
      bursts[bk] = (bursts[bk] || 0) + 1;
      if (bursts[bk] === 12) out.push({ txt: who, sub: ts.toLocaleString('ar-EG') });
      const act = a.action || '';
      if (act.indexOf('حمّل ملف') === 0 || act.indexOf('Downloaded file') === 0) {
        const dk = who + '|' + Math.floor(ts.getTime() / 600000);
        dls[dk] = (dls[dk] || 0) + 1;
        if (dls[dk] === 5) out.push({ txt: who, sub: '⬇×5/10min · ' + ts.toLocaleString('ar-EG') });
      }
    }
    return out.slice(0, 5).map((u, i) => ({ txt: u.txt, sub: u.sub }));
  }

  return { norm, normDigits, SECTIONS, SECTION_KW, DOC_TYPES, EXPECTED, guessSection, guessCompany, setClassRules, rulePatterns, learnedSection, suggestSection, extractData, guessDocType, autoName, companyCompleteness, sensitivityOf, parseQuery, runQuery, sha256, diffLines, taxReminders, importanceOf, fileAmount, financialInsights, reconstructTimeline, docTemplates, unusualAccess };
})();
