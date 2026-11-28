// docgen.js — proper printable/Word documents for templates. Free, client-side, RTL.
window.DocGen = (() => {

  const blank = (w) => `<span class="blank" style="min-width:${w || 140}px"></span>`;
  const dotted = (label, w) => `<span class="fld"><span class="fld-l">${label}</span>${blank(w)}</span>`;

  const CSS = `
    @page { size: A4; margin: 18mm 16mm; }
    * { box-sizing: border-box; }
    body { font-family: 'Cairo','Tajawal',sans-serif; direction: rtl; color: #111; margin: 0; background: #f3f4f6; }
    .sheet { background: #fff; max-width: 800px; margin: 24px auto; padding: 48px 44px; box-shadow: 0 2px 14px rgba(0,0,0,.12); }
    .lh { display: flex; justify-content: space-between; align-items: center; border-bottom: 3px double #0e7c66; padding-bottom: 12px; margin-bottom: 26px; }
    .lh .brand { font-size: 1.3rem; font-weight: 800; color: #0e7c66; }
    .lh .docno { font-size: .85rem; color: #555; }
    h1 { text-align: center; font-size: 1.5rem; margin: 6px 0 24px; color: #0e7c66; }
    h2 { font-size: 1.05rem; margin: 22px 0 8px; color: #0b5c4d; border-inline-start: 4px solid #0e7c66; padding-inline-start: 8px; }
    p, li { font-size: .98rem; line-height: 2.1; margin: 4px 0; }
    .blank { display: inline-block; border-bottom: 1.5px dotted #555; height: 1.1em; vertical-align: baseline; }
    .fld { white-space: nowrap; }
    .fld-l { font-weight: 700; margin-inline-end: 4px; }
    table.items { width: 100%; border-collapse: collapse; margin: 14px 0; }
    table.items th, table.items td { border: 1px solid #333; padding: 8px 10px; text-align: center; font-size: .95rem; height: 30px; }
    table.items th { background: #e8f5f2; }
    .totals { margin-top: 10px; width: 55%; margin-inline-start: auto; }
    .totals td { padding: 6px 10px; border: 1px solid #333; font-size: .95rem; }
    .totals .g { background: #e8f5f2; font-weight: 800; }
    .sigs { display: flex; justify-content: space-between; margin-top: 48px; text-align: center; }
    .sigs .sig { width: 30%; }
    .sigs .line { margin-top: 42px; border-top: 1.5px solid #333; padding-top: 6px; font-weight: 700; }
    .stamp { width: 110px; height: 110px; border: 2px dashed #999; border-radius: 50%; margin: 30px auto 0; display: flex; align-items: center; justify-content: center; color: #999; font-size: .8rem; }
    .toolbar { position: sticky; top: 0; background: #0e7c66; padding: 10px; text-align: center; z-index: 9; }
    .toolbar button { background: #fff; color: #0e7c66; border: none; border-radius: 10px; padding: 10px 22px; font-family: inherit; font-weight: 800; font-size: 1rem; cursor: pointer; margin: 0 4px; }
    @media print { .toolbar { display: none; } body { background: #fff; } .sheet { box-shadow: none; margin: 0; max-width: none; padding: 0; } }
  `;

  function letterhead(brand, docName) {
    return `<div class="lh"><div class="brand">${brand}</div><div class="docno">${docName}<br>التاريخ: ${blank(110)}</div></div>`;
  }

  function contract(brand) {
    return letterhead(brand, 'عقد تأسيس') + `
    <h1>عقد تأسيس شركة ذات مسئولية محدودة</h1>
    <p>إنه في يوم ${blank(60)} الموافق ${blank(150)} حرر هذا العقد بين كلٍّ من:</p>
    <p><b>الطرف الأول:</b> السيد/ ${blank(260)} ويحمل بطاقة رقم قومي ${blank(160)}</p>
    <p><b>الطرف الثاني:</b> السيد/ ${blank(260)} ويحمل بطاقة رقم قومي ${blank(160)}</p>
    <p>وقد اتفق الطرفان، وهما بكامل أهليتهما القانونية، على تأسيس شركة ذات مسئولية محدودة وفقًا لأحكام القانون المصري، وذلك بالشروط الآتية:</p>
    <h2>البند الأول: اسم الشركة وغرضها</h2>
    <p>اسم الشركة: ${blank(320)}</p>
    <p>غرض الشركة: ${blank(420)}</p>
    <h2>البند الثاني: المركز الرئيسي</h2>
    <p>يقع المركز الرئيسي للشركة في: ${blank(400)}</p>
    <h2>البند الثالث: رأس المال</h2>
    <p>رأس مال الشركة مبلغ وقدره ${blank(140)} جنيهًا مصريًا (فقط ${blank(300)} جنيهًا مصريًا لا غير)، موزعًا على حصص متساوية قيمة كلٍّ منها ${blank(100)} جنيهًا.</p>
    <p>حصة الطرف الأول: ${blank(100)} حصة بنسبة ${blank(70)}٪ &nbsp;·&nbsp; حصة الطرف الثاني: ${blank(100)} حصة بنسبة ${blank(70)}٪</p>
    <h2>البند الرابع: مدة الشركة</h2>
    <p>مدة الشركة ${blank(80)} سنة تبدأ من تاريخ قيدها بالسجل التجاري.</p>
    <h2>البند الخامس: الإدارة</h2>
    <p>يتولى إدارة الشركة: ${blank(320)}، وله من الصلاحيات ${blank(280)}</p>
    <h2>البند السادس: أحكام عامة</h2>
    <p>١. يخضع هذا العقد لأحكام القانون المصري، وتختص محاكم ${blank(160)} بنزاعاته.</p>
    <p>٢. حرر هذا العقد من نسختين أصليتين بيد كل طرف نسخة للعمل بموجبها.</p>
    <div class="sigs">
      <div class="sig"><div class="line">الطرف الأول</div></div>
      <div class="sig"><div class="stamp">الختم</div></div>
      <div class="sig"><div class="line">الطرف الثاني</div></div>
    </div>`;
  }

  function invoice(brand) {
    return letterhead(brand, 'فاتورة ضريبية') + `
    <h1>فاتورة ضريبية</h1>
    <p>${dotted('رقم الفاتورة:', 120)} &nbsp;&nbsp; ${dotted('التاريخ:', 130)} &nbsp;&nbsp; ${dotted('رقم التسجيل الضريبي:', 170)}</p>
    <h2>بيانات البائع</h2>
    <p>${dotted('الاسم:', 260)} &nbsp;&nbsp; ${dotted('العنوان:', 300)}</p>
    <h2>بيانات المشتري</h2>
    <p>${dotted('الاسم:', 260)} &nbsp;&nbsp; ${dotted('الرقم الضريبي:', 170)} &nbsp;&nbsp; ${dotted('العنوان:', 260)}</p>
    <table class="items">
      <tr><th style="width:8%">م</th><th>البيان</th><th style="width:12%">الكمية</th><th style="width:16%">سعر الوحدة</th><th style="width:16%">الإجمالي</th></tr>
      ${[1, 2, 3, 4, 5].map((i) => `<tr><td>${i}</td><td></td><td></td><td></td><td></td></tr>`).join('')}
    </table>
    <table class="totals">
      <tr><td>الإجمالي قبل الضريبة</td><td style="width:40%"></td></tr>
      <tr><td>ضريبة القيمة المضافة (14٪)</td><td></td></tr>
      <tr><td>خصم (إن وجد)</td><td></td></tr>
      <tr class="g"><td>الإجمالي المستحق</td><td></td></tr>
    </table>
    <p style="margin-top:14px">${dotted('فقط وقدره:', 360)} جنيهًا مصريًا لا غير.</p>
    <div class="sigs">
      <div class="sig"><div class="line">توقيع البائع</div></div>
      <div class="sig"><div class="stamp">الختم</div></div>
      <div class="sig"><div class="line">توقيع المستلم</div></div>
    </div>`;
  }

  function receipt(brand) {
    return letterhead(brand, 'إيصال استلام') + `
    <h1>إيصال استلام نقدية</h1>
    <p>${dotted('رقم الإيصال:', 140)} &nbsp;&nbsp; ${dotted('التاريخ:', 150)}</p>
    <p style="margin-top:18px">استلمنا نحن ${blank(320)}</p>
    <p>من السيد المحترم/ ${blank(360)}</p>
    <p>مبلغًا وقدره ${blank(160)} جنيهًا مصريًا</p>
    <p>فقط ${blank(420)} جنيهًا مصريًا لا غير،</p>
    <p>وذلك عن: ${blank(430)}</p>
    <p>وذلك عن فترة/ بند: ${blank(330)}</p>
    <p>وهذا إيصال منا بذلك، دون أي مسئولية أخرى تترتب علينا قبل الغير.</p>
    <div class="sigs">
      <div class="sig"><div class="line">المستلم</div></div>
      <div class="sig"><div class="stamp">الختم</div></div>
      <div class="sig"><div class="line">المراجعة</div></div>
    </div>`;
  }

  const DOCS = {
    contract: { name: 'عقد تأسيس شركة', render: contract },
    invoice: { name: 'فاتورة ضريبية', render: invoice },
    receipt: { name: 'إيصال استلام نقدية', render: receipt }
  };

  function html(id, brand) {
    const d = DOCS[id];
    return `<!DOCTYPE html><html lang="ar" dir="rtl"><head><meta charset="utf-8">
      <title>${d.name}</title>
      <link href="https://fonts.googleapis.com/css2?family=Cairo:wght@400;700;800&display=swap" rel="stylesheet">
      <style>${CSS}</style></head><body>
      <div class="toolbar"><button onclick="window.print()">🖨️ اطبعي أو احفظي PDF</button></div>
      <div class="sheet">${d.render(brand)}</div></body></html>`;
  }

  function openDoc(id, brand) {
    const blob = new Blob([html(id, brand || 'خزنة')], { type: 'text/html;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    window.open(url, '_blank');
    setTimeout(() => URL.revokeObjectURL(url), 60000);
  }

  function downloadWord(id, brand) {
    const blob = new Blob(['﻿' + html(id, brand || 'خزنة')], { type: 'application/msword' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = DOCS[id].name + '.doc';
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 4000);
  }

  return { openDoc, downloadWord, DOCS };
})();
