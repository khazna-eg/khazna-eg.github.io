// txcheck.js — Auto Document Checklist by transaction type (Groq free key, static fallback).
window.TxCheck = (() => {
  const TYPES = [
    ['incorporate', 'تأسيس شركة جديدة', 'Incorporating a new company (Egypt)'],
    ['vat_reg', 'قيد ضريبة القيمة المضافة', 'VAT registration (Egypt)'],
    ['annual_return', 'الإقرار الضريبي السنوي', 'Annual corporate tax return (Egypt)'],
    ['edit_reg', 'تعديل السجل التجاري', 'Amending the commercial registry (Egypt)'],
    ['license_renew', 'تجديد رخصة النشاط', 'Renewing the activity license (Egypt)'],
    ['import_export', 'بطاقة استيرادية/تصديرية', 'Import/export card (Egypt)'],
    ['poa', 'توكيل رسمي للمحاسب', 'Official power of attorney for the accountant (Egypt)'],
    ['close_year', 'قفلة السنة المالية', 'Financial year closing (Egypt)']
  ];
  const FALLBACK = {
    incorporate: ['عقد التأسيس موثق', 'البطاقات الضريبية للشركاء', 'صور بطاقات الرقم القومي للشركاء', 'مستخرج السجل التجاري', 'إيصال مرافق لمقر الشركة', 'عقد إيجار/ملكية المقر', 'نموذج التوقيعات المعتمدة من البنك'],
    vat_reg: ['البطاقة الضريبية', 'السجل التجاري', 'عقد التأسيس', 'عقد المقر', 'إيصال مرافق حديث', 'صورة بطاقة الممول القانوني', 'نموذج التسجيل في ض.ق.م'],
    annual_return: ['القوائم المالية المعتمدة', 'كشف حساب بنكي سنوي', 'إقرارات ض.ق.م عن السنة', 'سجل المشتريات والمبيعات', 'حصيلة الخصم والتحصيل (نموذج 41)', 'البطاقة الضريبية'],
    edit_reg: ['السجل التجاري الحالي', 'قرار الشركاء بالتعديل', 'عقد التعديل موثق', 'صور بطاقات الشركاء الجدد (إن وجد)', 'مستند سداد الرسوم'],
    license_renew: ['الرخصة الحالية', 'السجل التجاري', 'البطاقة الضريبية', 'عقد المقر ساري', 'إيصال مرافق حديث', 'صورة بطاقة صاحب النشاط'],
    import_export: ['البطاقة الضريبية', 'السجل التجاري', 'مستخرج حديث من السجل', 'عقد المقر', 'صورة بطاقة الممول القانوني', 'شهادة التأمينات الاجتماعية'],
    poa: ['مستند التوكيل من الشهر العقاري', 'صورة بطاقة الموكل', 'السجل التجاري', 'البطاقة الضريبية'],
    close_year: ['القوائم المالية', 'كشوف المخزون', 'إقرارات السنة الضريبية', 'كشوف الحسابات البنكية', 'سجلات الأستاذ', 'محضر الجرد']
  };
  let checked = {};
  async function view(shell, t, H) {
    const { esc, bindGo, DB, toast } = H;
    shell(`
      <div class="section-title"><span class="st-ico">📋</span> ${t('txTitle')}</div>
      <div class="tour-card">
        <div class="tour-head"><span class="tour-ico">🧾</span><div><div class="tour-title">${t('txExplain')}</div><div class="tour-sub">${t('txNote')}</div></div></div>
        <div class="field"><select class="input" id="tx-type" style="min-height:48px;font-size:1rem">
          <option value="">${t('txPick')}</option>
          ${TYPES.map(([k, ar]) => `<option value="${k}">${ar}</option>`).join('')}
        </select></div>
        <div id="tx-out"></div>
      </div>`, 'sections');
    bindGo();
    const sel = document.getElementById('tx-type');
    const run = async () => {
      const k = sel.value;
      const out = document.getElementById('tx-out');
      if (!k) { out.innerHTML = ''; return; }
      const [, arName, enName] = TYPES.find(([kk]) => kk === k);
      out.innerHTML = `<div class="empty-state"><div class="big">⏳</div><div class="t">${t('txLoading')}</div></div>`;
      let docs = null, aiFailed = false;
      try {
        const sys = 'أنت خبير إجراءات حكومية وضريبية مصرية. اكتب قائمة المستندات المطلوبة فقط، كل مستند في سطر واحد بدون ترقيم ولا شرح ولا مقدمات. 5 إلى 10 مستندات.';
        const timeout = new Promise((_, rej) => setTimeout(() => rej(new Error('TX_TIMEOUT')), 12000));
        const txt = await Promise.race([
          window.Groq.chat(DB, [{ role: 'system', content: sys }, { role: 'user', content: 'نوع المعاملة: ' + arName + ' (' + enName + ')' }], { maxTokens: 400 }),
          timeout
        ]);
        docs = txt.split('\n').map((x) => x.replace(/^[-•*\d.)\s]+/, '').trim()).filter((x) => x.length > 2);
      } catch (err) { docs = null; aiFailed = true; }
      if (!docs || !docs.length) docs = FALLBACK[k] || [];
      const cnt = () => docs.reduce((n, d, i) => n + (checked[k + ':' + i] ? 1 : 0), 0);
      const render = () => {
        const done = cnt();
        out.innerHTML = `${aiFailed ? `<div class="secure-note" style="margin-bottom:8px">⚠️ ${t('txGroqFail')}</div>` : ''}
          <div style="display:flex;align-items:center;gap:10px;margin-bottom:8px">
            <div style="flex:1;height:8px;background:#e2e8f0;border-radius:99px;overflow:hidden"><div id="tx-bar" style="height:100%;width:${docs.length ? Math.round(done / docs.length * 100) : 0}%;background:var(--green,#16a34a);border-radius:99px;transition:width .3s"></div></div>
            <div id="tx-cnt" style="font-size:.85rem;font-weight:700;color:var(--navy);white-space:nowrap">${t('txProgress', { done, total: docs.length })}</div>
          </div>
          <div class="tx-list">${docs.map((d, i) => `
          <label class="chk-row" style="cursor:pointer;display:flex;align-items:center;gap:10px;padding:12px;border:1px solid #e2e8f0;border-radius:12px;margin-bottom:8px;background:#fff;-webkit-tap-highlight-color:transparent">
            <input type="checkbox" data-tx="${i}" ${checked[k + ':' + i] ? 'checked' : ''} style="width:22px;height:22px;flex:none;accent-color:#16a34a"><span style="font-size:.95rem;line-height:1.6">${esc(d)}</span>
          </label>`).join('')}</div>
          <div style="margin-top:8px;font-size:.78rem;color:var(--muted)">${t('txSource')}</div>`;
        out.querySelectorAll('[data-tx]').forEach((cb) => {
          const upd = () => {
            checked[k + ':' + cb.dataset.tx] = cb.checked;
            const d2 = cnt();
            const bar = document.getElementById('tx-bar'), c2 = document.getElementById('tx-cnt');
            if (bar) bar.style.width = Math.round(d2 / docs.length * 100) + '%';
            if (c2) c2.textContent = t('txProgress', { done: d2, total: docs.length });
            if (d2 === docs.length && docs.length) H.toast('🎉', 'ok');
          };
          cb.addEventListener('change', upd);
          cb.addEventListener('click', upd);
        });
      };
      render();
    };
    sel.addEventListener('change', run);
    sel.addEventListener('input', run);
  }
  return { view };
})();
