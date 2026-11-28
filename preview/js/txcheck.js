// txcheck.js — Document checklist by transaction type. Lists live in the DB (tx_docs)
// and are editable by the owner/admin; defaults seeded from FALLBACK below.
window.TxCheck = (() => {
  const TYPES = [
    ['incorporate', 'تأسيس شركة جديدة'],
    ['vat_reg', 'قيد ضريبة القيمة المضافة'],
    ['annual_return', 'الإقرار الضريبي السنوي'],
    ['edit_reg', 'تعديل السجل التجاري'],
    ['license_renew', 'تجديد رخصة النشاط'],
    ['import_export', 'بطاقة استيرادية/تصديرية'],
    ['poa', 'توكيل رسمي للمحاسب'],
    ['close_year', 'قفلة السنة المالية']
  ];
  // Factory defaults — used only by the "restore defaults" button.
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
  const LS_KEY = 'khazna_txchk';
  const loadChecked = () => { try { return JSON.parse(localStorage.getItem(LS_KEY) || '{}'); } catch (e) { return {}; } };
  const saveChecked = (c) => { try { localStorage.setItem(LS_KEY, JSON.stringify(c)); } catch (e) { /* ignore */ } };

  async function view(shell, t, H) {
    const { esc, bindGo, DB, toast } = H;
    const isAdmin = H.S.user && H.S.user.role === 'admin';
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
    let docs = [], curType = '', checked = loadChecked();

    const cnt = () => docs.reduce((n, d) => n + ((checked[curType] || {})[d.id] ? 1 : 0), 0);

    const render = () => {
      const out = document.getElementById('tx-out');
      if (!curType) { out.innerHTML = ''; return; }
      const done = cnt();
      out.innerHTML = `
        <div style="display:flex;align-items:center;gap:10px;margin-bottom:8px">
          <div style="flex:1;height:8px;background:#e2e8f0;border-radius:99px;overflow:hidden"><div id="tx-bar" style="height:100%;width:${docs.length ? Math.round(done / docs.length * 100) : 0}%;background:var(--green,#16a34a);border-radius:99px;transition:width .3s"></div></div>
          <div id="tx-cnt" style="font-size:.85rem;font-weight:700;color:var(--navy);white-space:nowrap">${t('txProgress', { done, total: docs.length })}</div>
        </div>
        <div class="tx-list">${docs.length ? docs.map((d) => `
        <div class="chk-row" style="display:flex;align-items:center;gap:10px;padding:12px;border:1px solid #e2e8f0;border-radius:12px;margin-bottom:8px;background:#fff">
          <input type="checkbox" data-tx="${d.id}" ${(checked[curType] || {})[d.id] ? 'checked' : ''} style="width:22px;height:22px;flex:none;accent-color:#16a34a;cursor:pointer">
          <span style="font-size:.95rem;line-height:1.6;flex:1">${esc(d.title)}</span>
          ${isAdmin ? `<button class="icon-btn" data-ed="${d.id}" title="${t('edit')}" style="flex:none">✏️</button>
          <button class="icon-btn danger" data-del="${d.id}" title="${t('txDel')}" style="flex:none">🗑</button>` : ''}
        </div>`).join('') : `<p style="color:var(--muted);font-size:.9rem">${t('txEmptyList')}</p>`}</div>
        ${isAdmin ? `
        <div style="display:flex;gap:8px;margin-top:10px;flex-wrap:wrap">
          <input class="input" id="tx-new" placeholder="${t('txAddPh')}" style="flex:1;min-width:180px">
          <button class="btn btn-primary btn-sm" id="tx-add">${t('txAdd')}</button>
          <button class="btn btn-ghost btn-sm" id="tx-reseed">${t('txRestore')}</button>
        </div>` : ''}
        <div style="margin-top:8px;font-size:.78rem;color:var(--muted)">${t('txSource')}</div>`;
      out.querySelectorAll('[data-tx]').forEach((cb) => {
        cb.addEventListener('change', () => {
          (checked[curType] = checked[curType] || {})[cb.dataset.tx] = cb.checked;
          saveChecked(checked);
          const d2 = cnt();
          const bar = document.getElementById('tx-bar'), c2 = document.getElementById('tx-cnt');
          if (bar) bar.style.width = (docs.length ? Math.round(d2 / docs.length * 100) : 0) + '%';
          if (c2) c2.textContent = t('txProgress', { done: d2, total: docs.length });
          if (docs.length && d2 === docs.length) H.toast('🎉', 'ok');
        });
      });
      if (isAdmin) {
        out.querySelectorAll('[data-del]').forEach((b) => {
          b.onclick = async () => {
            try { await DB.deleteTxDoc(b.dataset.del); toast(t('saved'), 'ok'); await run(); } catch (e) { toast(e.message || String(e), 'warn'); }
          };
        });
        out.querySelectorAll('[data-ed]').forEach((b) => {
          b.onclick = () => {
            const d = docs.find((x) => x.id === b.dataset.ed);
            if (!d) return;
            const row = b.closest('.chk-row');
            const span = row.querySelector('span');
            span.innerHTML = `<input class="input" id="tx-ed-${d.id}" value="${esc(d.title)}" style="font-size:.95rem;padding:6px 10px">`;
            const inp = document.getElementById('tx-ed-' + d.id);
            inp.focus();
            const commit = async () => {
              const v = (inp.value || '').trim();
              if (v && v !== d.title) {
                try { await DB.renameTxDoc(d.id, v); toast(t('saved'), 'ok'); } catch (e) { toast(e.message || String(e), 'warn'); }
              }
              await run();
            };
            inp.onkeydown = (e) => { if (e.key === 'Enter') commit(); if (e.key === 'Escape') run(); };
            inp.onblur = commit;
          };
        });
        const addBtn = document.getElementById('tx-add');
        if (addBtn) addBtn.onclick = async () => {
          const inp = document.getElementById('tx-new');
          const v = (inp.value || '').trim();
          if (!v) return;
          try {
            await DB.addTxDoc(curType, v, docs.length ? Math.max.apply(null, docs.map((d) => d.sort || 0)) + 1 : 1);
            toast(t('saved'), 'ok');
            await run();
          } catch (e) { toast(e.message || String(e), 'warn'); }
        };
        const rsBtn = document.getElementById('tx-reseed');
        if (rsBtn) rsBtn.onclick = async () => {
          try {
            await DB.reseedTxDocs(curType, FALLBACK[curType] || []);
            toast(t('saved'), 'ok');
            await run();
          } catch (e) { toast(e.message || String(e), 'warn'); }
        };
      }
    };

    const run = async () => {
      curType = sel.value;
      const out = document.getElementById('tx-out');
      if (!curType) { out.innerHTML = ''; return; }
      out.innerHTML = `<div class="empty-state"><div class="big">⏳</div><div class="t">${t('txLoading')}</div></div>`;
      try { docs = await DB.listTxDocs(curType); } catch (e) { docs = []; toast(e.message || String(e), 'warn'); }
      render();
    };
    sel.addEventListener('change', run);
    sel.addEventListener('input', run);
  }
  return { view };
})();
