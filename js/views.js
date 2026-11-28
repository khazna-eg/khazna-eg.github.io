// views.js — company, section, deadlines, dashboard, admin.
window.Views = (function () {

  async function company(id, shell, H) {
    const { DB, E, t, esc, fmtDate, toast, openModal, closeModal, confirmModal, promptModal, bindGo } = H;
    const companies = await H.loadCompanies();
    const c = companies.find((x) => x.id === id);
    if (!c) { location.hash = '#/home'; return; }
    const files = await DB.listFiles({ companyId: id });
    const comp = E.companyCompleteness(id, files);
    const notes = await DB.getNotes(id);
    try { DB.logActivity(t('viewedCompany', { name: c.name }), ''); } catch (e) { /* ignore */ }
    const secCard = (sec) => {
      const meta = E.SECTIONS[sec];
      const cnt = files.filter((f) => f.section === sec).length;
      const exp = E.EXPECTED[sec].length;
      const have = comp[sec].have.length;
      const pct = Math.round((have / exp) * 100);
      return `<div class="section-card" data-go="#/section/${id}/${sec}">
        <div class="sec-ico ${meta.cls}">${meta.icon}</div>
        <div class="sec-name">${t(sec)}</div>
        <div class="sec-count">${t('filesCount', { n: cnt })} · ${t('completeness')} ${pct}%</div>
        <div class="progress" style="margin-top:10px"><div style="width:${pct}%"></div></div>
      </div>`;
    };
    const timeline = files.slice().sort((a, b) => (b.created_at || '').localeCompare(a.created_at || '')).slice(0, 8);
    const probEvts = E.reconstructTimeline(files).probable.slice(0, 6);
    shell(`
      <div class="breadcrumb"><a href="#/home">${t('navHome')}</a> ‹ <b>${esc(c.name)}</b></div>
      <div class="company-head">
        <div class="folder-ico">🗂️</div>
        <h1>${esc(c.name)}</h1>
        <div class="actions">
          <button class="icon-btn" id="c-excel" title="${t('exportExcel')}">⬇</button>
          <button class="icon-btn" id="c-pdf" title="${t('exportPdf')}">🖨</button>
          <button class="icon-btn" id="c-report" title="${t('report')}">📊</button>
          <button class="icon-btn" id="c-check" title="${t('checklistTitle')}">✅</button>
          <button class="icon-btn" id="c-missing" title="${t('missingTitle')}">🔎</button>
          <button class="icon-btn" id="c-handover" title="${t('handoverTitle')}">📦</button>
          ${(H.S.user && (H.S.user.role === 'admin' || (H.S.user.permissions || []).indexOf('share_links') !== -1)) ? `<button class="icon-btn" id="c-share" title="${t('shareLinkTitle')}">🔗</button>` : ''}
          <button class="icon-btn" id="c-access" title="${t('accessTitle')}">🔑</button>
          <button class="icon-btn" id="c-ren" title="${t('rename')}">✏️</button>
          <button class="icon-btn danger" id="c-del" title="${t('deleteCompany')}">🗑</button>
        </div>
      </div>
      <div class="grid sections-grid">${secCard('founding')}${secCard('tax')}${secCard('audit')}</div>
      <div id="missing-out"></div>
      <div class="notes-box">
        <h3>📝 ${t('notes')}</h3>
        <textarea class="input" id="c-notes" placeholder="${t('notesPh')}">${esc(notes)}</textarea>
        <div style="margin-top:10px;text-align:end"><button class="btn btn-sm btn-primary" id="c-save">${t('save')}</button></div>
      </div>
      <div class="section-title"><span class="st-ico">🕒</span> ${t('timeline')}</div>
      <div class="notes-box">${timeline.length ? timeline.map((f) => `
        <div class="activity-row"><span class="ac-ico">${H.fileIcon(f.mime_type, f.file_name).i}</span>
        <span>${esc(f.file_name)} <span class="file-meta">· ${t(f.section)}</span></span>
        <span class="ac-time">${fmtDate(f.created_at)}</span></div>`).join('') : `<div class="empty-state"><div class="t">${t('noFiles')}</div></div>`}
      </div>
      ${probEvts.length ? `<div class="section-title"><span class="st-ico">🕰️</span> ${t('probTimeline')}</div>
      <div class="notes-box">${probEvts.map((e) => `
        <div class="activity-row"><span class="ac-ico">📄</span>
        <span>${esc(e.label)} <span class="file-meta">· ${t('probEvent')}</span></span>
        <span class="ac-time">${fmtDate(e.date)}</span></div>`).join('')}</div>` : ''}`, 'home');
    bindGo();
    document.getElementById('c-check').onclick = () => { location.hash = '#/checklist/' + id; };
    document.getElementById('c-handover').onclick = async () => {
      openModal(`<h3>📦 ${t('handoverTitle')} — ${esc(c.name)}</h3><p style="color:var(--muted)">${t('handoverLoading')}</p>
        <div class="modal-actions"><button class="btn btn-ghost" onclick="document.getElementById('modal-root').innerHTML=''">${t('close')}</button></div>`);
      const tasks = await DB.listTasks().catch(() => []);
      const appts = await DB.listAppointments().catch(() => []);
      const ct = (tasks || []).filter((x) => x.company_id === id && x.status === 'open');
      const ca = (appts || []).filter((x) => x.company_id === id);
      const facts = [
        'الشركة: ' + c.name,
        'عدد الملفات: ' + files.filter((f) => !f.deleted_at).length,
        'نسب اكتمال الأقسام: تأسيس ' + (comp.founding.total ? Math.round(comp.founding.have.length / comp.founding.total * 100) : 0) + '%، ضرايب ' + (comp.tax.total ? Math.round(comp.tax.have.length / comp.tax.total * 100) : 0) + '%، مراجعة ' + (comp.audit.total ? Math.round(comp.audit.have.length / comp.audit.total * 100) : 0) + '%',
        'مستندات ناقصة: ' + [...comp.founding.missing, ...comp.tax.missing, ...comp.audit.missing].join('، '),
        'مهام مفتوحة: ' + (ct.map((x) => x.title).join('، ') || 'لا يوجد'),
        'مواعيد قادمة: ' + (ca.map((x) => x.title + ' (' + x.appt_date + ')').join('، ') || 'لا يوجد'),
      ].join('\n');
      let body = '';
      try {
        body = await window.Groq.chat(DB, [
          { role: 'system', content: 'اكتبي خطاب تسليم شغل واضح ومختصر لمحاسبة هتستلم الشركة دي. نظميه بنقاط: حالة الملفات، الناقص والمطلوب، المهام المفتوحة، المواعيد القريبة، ونصيحة أولويات الأسبوع الجاي. بالعامية المصرية المحترمة.' },
          { role: 'user', content: facts },
        ], { maxTokens: 800 });
      } catch (e) { body = ''; }
      if (!body) body = facts;
      openModal(`<h3>📦 ${t('handoverTitle')} — ${esc(c.name)}</h3>
        <div style="white-space:pre-wrap;font-size:.92rem;line-height:1.8;max-height:55vh;overflow:auto">${esc(body)}</div>
        <div class="modal-actions">
          <button class="btn btn-primary" id="hv-copy">${t('copyBtn')}</button>
          <button class="btn btn-ghost" onclick="document.getElementById('modal-root').innerHTML=''">${t('close')}</button>
        </div>`);
      document.getElementById('hv-copy').onclick = () => { navigator.clipboard && navigator.clipboard.writeText(body).then(() => toast('📋 ✓', 'ok')).catch(() => {}); };
    };
    const cShare = document.getElementById('c-share');
    if (cShare) cShare.onclick = async () => {
      const renderLinks = async () => {
        const links = (await DB.listShareLinks().catch(() => [])).filter((l) => l.company_id === id && !l.revoked_at && new Date(l.expires_at) > new Date());
        const el = document.getElementById('shl-list');
        if (!el) return;
        el.innerHTML = `<div style="font-weight:700;margin:10px 0 6px">${t('shareActive')}</div>` + (links.length ? links.map((l) => `
          <div class="reminder-row">
            <div class="rem-ico">🔗</div>
            <div><div class="rem-title" style="font-size:.8rem;word-break:break-all">...${esc(l.token.slice(-8))}</div>
            <div class="rem-date">${t('shareEnds')} ${new Date(l.expires_at).toLocaleDateString(H.T.lang === 'ar' ? 'ar-EG' : 'en-GB', { day: 'numeric', month: 'long' })}</div></div>
            <button class="icon-btn" data-shl-copy="${l.token}" title="${t('shareCopy')}">📋</button>
            <button class="icon-btn danger" data-shl-rev="${l.id}" title="${t('shareRevoke')}">🗑</button>
          </div>`).join('') : `<div class="empty-state"><div class="t">${t('shareNone')}</div></div>`);
        el.querySelectorAll('[data-shl-rev]').forEach((b) => b.onclick = async () => {
          await DB.revokeShareLink(b.dataset.shlRev).catch(() => {});
          DB.logActivity('share_revoke', c.name).catch(() => {});
          renderLinks();
        });
        el.querySelectorAll('[data-shl-copy]').forEach((b) => b.onclick = () => {
          const url = location.origin + location.pathname + '#/share/' + b.dataset.shlCopy;
          navigator.clipboard && navigator.clipboard.writeText(url).then(() => toast(t('shareCopied'), 'ok')).catch(() => {});
        });
      };
      openModal(`<h3>🔗 ${t('shareLinkTitle')} — ${esc(c.name)}</h3>
        <p style="font-size:.82rem;color:var(--muted)">${t('shareLinkSub')}</p>
        <div class="field"><label>${t('shareDur')}</label><select id="shl-dur" class="input">
          <option value="1">${t('dur24')}</option><option value="3">${t('dur72')}</option>
          <option value="7" selected>${t('dur168')}</option><option value="30">30 ${H.T.lang === 'ar' ? 'يوم' : 'days'}</option>
        </select></div>
        <div class="modal-actions"><button class="btn btn-primary" id="shl-create">${t('shareCreate')}</button>
        <button class="btn btn-ghost" onclick="document.getElementById('modal-root').innerHTML=''">${t('close')}</button></div>
        <div id="shl-out"></div><div id="shl-list"></div>`);
      renderLinks();
      document.getElementById('shl-create').onclick = async () => {
        const days = +document.getElementById('shl-dur').value;
        try {
          const token = await DB.createShareLink(id, days);
          DB.logActivity('share_create', c.name).catch(() => {});
          const url = location.origin + location.pathname + '#/share/' + token;
          document.getElementById('shl-out').innerHTML = `
            <div class="secure-note" style="margin-top:10px;word-break:break-all;direction:ltr;text-align:left">${esc(url)}</div>
            <div class="modal-actions"><button class="btn btn-primary" id="shl-copy2">${t('shareCopy')}</button></div>`;
          document.getElementById('shl-copy2').onclick = () => {
            navigator.clipboard && navigator.clipboard.writeText(url).then(() => toast(t('shareCopied'), 'ok')).catch(() => {});
          };
          renderLinks();
        } catch (e) { toast(e.message || String(e), 'warn'); }
      };
    };
    document.getElementById('c-access').onclick = async () => {
      const role = (H.S.user && H.S.user.role) || 'user';
      const lines = {
        admin: ['accessL1', 'accessL2', 'accessL3'],
        assistant: ['accessA1', 'accessA2'],
        user: ['accessU1', 'accessU2'],
      }[role] || [];
      openModal(`<h3>🔑 ${t('accessTitle')}</h3>
        <div style="font-size:.92rem;line-height:1.9">
          <div style="margin-bottom:8px"><b>${t('accessYourRole')}:</b> ${esc(t(role === 'admin' ? 'adminRole' : role === 'assistant' ? 'assistantRole' : 'userRole'))}</div>
          <ul style="margin:0 18px">${lines.map((k) => `<li>${esc(t(k, { company: c.name }))}</li>`).join('')}</ul>
        </div>
        ${role === 'user' ? `<div class="modal-actions"><button class="btn btn-primary" id="ac-req">${t('accessReq')}</button>
          <button class="btn btn-ghost" onclick="document.getElementById('modal-root').innerHTML=''">${t('close')}</button></div>`
        : `<div class="modal-actions"><button class="btn btn-ghost" onclick="document.getElementById('modal-root').innerHTML=''">${t('close')}</button></div>`}`);
      const rq = document.getElementById('ac-req');
      if (rq) rq.onclick = async () => {
        try {
          await DB.notifyAdmins(t('accessReqTitle'), t('accessReqBody', { name: (H.S.user && (H.S.user.name || H.S.user.email)) || '', company: c.name }));
          closeModal(); toast('📨 ✓', 'ok');
        } catch (e) {
          try { await DB.logActivity(t('accessReqBody', { name: (H.S.user && (H.S.user.name || H.S.user.email)) || '', company: c.name }), ''); closeModal(); toast('📨 ✓', 'ok'); }
          catch (e2) { toast(e2.message || String(e2), 'warn'); }
        }
      };
    };
    document.getElementById('c-missing').onclick = async () => {
      const out = document.getElementById('missing-out');
      out.innerHTML = `<div class="notes-box" style="margin-top:12px"><div class="empty-state"><div class="big">⏳</div><div class="t">${t('missingLoading')}</div></div></div>`;
      const fileLines = files.map((f) => {
        const d = E.extractData(f.file_name || '');
        const bits = [];
        if (d && d.taxNos && d.taxNos.length) bits.push('رقم ضريبي: ' + d.taxNos[0]);
        if (d && d.dates && d.dates.length) bits.push('تواريخ: ' + d.dates.slice(0, 2).join('، '));
        return '- ' + f.file_name + (bits.length ? ' (' + bits.join('، ') + ')' : '');
      }).join('\n');
      let rows = null;
      try {
        const sys = 'أنتِ محاسبة مصرية خبيرة. هديكي قائمة ملفات شركة. المطلوب: حددي أهم المعلومات الناقصة (أرقام ضريبية، تواريخ، مستندات أساسية) ولكل معلومة اكتبي في أي مستند من الموجود أو المفروض يتوفر ممكن تتلاقى. اكتبي كل سطر بالشكل: المعلومة الناقصة | المصدر المحتمل. من 3 ل 6 أسطر، بدون مقدمات.';
        const txt = await window.Groq.chat(DB, [{ role: 'system', content: sys }, { role: 'user', content: 'الشركة: ' + c.name + '\nالملفات:\n' + (fileLines || '(لا ملفات)') }], { maxTokens: 500 });
        rows = txt.split('\n').map((x) => x.trim()).filter((x) => x.includes('|')).map((x) => { const i = x.indexOf('|'); return [x.slice(0, i).trim(), x.slice(i + 1).trim()]; });
      } catch (e) { rows = null; }
      if (!rows || !rows.length) {
        rows = [];
        for (const sec of Object.keys(E.EXPECTED)) { for (const m of comp[sec].missing) rows.push([m, t(sec)]); }
      }
      out.innerHTML = `<div class="notes-box" style="margin-top:12px">
        <h3>🔎 ${t('missingTitle')}</h3>
        ${rows.length ? rows.map(([a, b]) => `<div class="chk-row"><span>❗</span><span>${esc(a)}</span><span class="chk-src">${t('missingSrc')}: ${esc(b)}</span></div>`).join('') : `<div class="empty-state"><div class="t">${t('missingEmpty')}</div></div>`}
      </div>`;
    };
    document.getElementById('c-save').onclick = async () => {
      await DB.saveNotes(id, document.getElementById('c-notes').value);
      toast(t('saved'), 'ok');
    };
    document.getElementById('c-ren').onclick = async () => {
      const nm = await promptModal(t('rename'), c.name);
      if (!nm) return;
      await DB.renameCompany(id, nm);
      toast(t('saved'), 'ok');
      company(id, shell, H);
    };
    document.getElementById('c-del').onclick = async () => {
      const nm = await promptModal(t('deleteCompanySure'), c.name);
      if (nm === null) return;
      if (E.norm(nm) !== E.norm(c.name)) { toast('✗', 'err'); return; }
      await DB.deleteCompany(id);
      location.hash = '#/home';
    };
    document.getElementById('c-excel').onclick = () => {
      const escCsv = (x) => '"' + String(x == null ? '' : x).replace(/"/g, '""') + '"';
      const rows = [[t('colName'), t('colSection'), t('colYear'), t('colSizeKB'), t('exDates'), t('exTax'), t('exInv')].map(escCsv).join(',')];
      for (const f of files.filter((x) => !x.deleted_at)) {
        const ex = (f.meta && f.meta.extracted) || {};
        rows.push([f.file_name, t(f.section), f.year || '', Math.round((f.size_bytes || 0) / 1024), (ex.dates || []).join(' | '), (ex.taxNos || []).join(' | '), (ex.invoiceNos || []).join(' | ')].map(escCsv).join(','));
      }
      const blob = new Blob(['\ufeff' + rows.join('\n')], { type: 'text/csv;charset=utf-8' });
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = c.name + '.csv';
      a.click();
      URL.revokeObjectURL(a.href);
      toast('⬇ ✓', 'ok');
    };
    document.getElementById('c-pdf').onclick = () => {
      const escH = (x) => String(x == null ? '' : x).replace(/&/g, '&amp;').replace(/</g, '&lt;');
      const bodyRows = files.filter((x) => !x.deleted_at).map((f) => {
        const ex = (f.meta && f.meta.extracted) || {};
        return `<tr><td>${escH(f.file_name)}</td><td>${escH(t(f.section))}</td><td>${escH(f.year || '')}</td><td>${Math.round((f.size_bytes || 0) / 1024)}</td><td>${escH((ex.dates || []).join(' | '))}</td><td>${escH((ex.taxNos || []).join(' | '))}</td><td>${escH((ex.invoiceNos || []).join(' | '))}</td></tr>`;
      }).join('');
      const w = window.open('', '_blank');
      if (!w) { toast('✗', 'err'); return; }
      w.document.write(`<!doctype html><html dir="${document.documentElement.dir || 'rtl'}"><head><meta charset="utf-8"><title>${escH(c.name)}</title><style>body{font-family:sans-serif;padding:24px}h1{font-size:1.3rem}table{border-collapse:collapse;width:100%;font-size:.85rem}td,th{border:1px solid #999;padding:6px 8px;text-align:start}th{background:#eee}</style></head><body><h1>${escH(c.name)} — ${escH((window.APP_CONFIG && window.APP_CONFIG.BRAND) || 'Khazna')}</h1><table><thead><tr><th>${escH(t('colName'))}</th><th>${escH(t('colSection'))}</th><th>${escH(t('colYear'))}</th><th>${escH(t('colSizeKB'))}</th><th>${escH(t('exDates'))}</th><th>${escH(t('exTax'))}</th><th>${escH(t('exInv'))}</th></tr></thead><tbody>${bodyRows}</tbody></table><script>window.onload=function(){window.print();}<\/script></body></html>`);
      w.document.close();
      try { DB.logActivity(t('exportPdf'), c.name); } catch (e) { /* ignore */ }
    };
    document.getElementById('c-report').onclick = async () => {
      const secRow = (sec) => {
        const meta = E.SECTIONS[sec];
        const have = comp[sec].have.map((x) => `✅ ${esc(x)}`).join(' · ') || '—';
        const miss = comp[sec].missing.map((x) => `❌ ${esc(x)}`).join(' · ') || '—';
        return `<div style="margin-bottom:14px"><b>${meta.icon} ${t(sec)}</b> (${comp[sec].have.length}/${E.EXPECTED[sec].length})
          <div style="font-size:.85rem;margin-top:4px"><b>${t('have')}:</b> ${have}</div>
          <div style="font-size:.85rem"><b>${t('missing')}:</b> ${miss}</div></div>`;
      };
      const fin = E.financialInsights(files);
      const fmtAmt = (n) => n.toLocaleString('en-EG', { maximumFractionDigits: 2 }) + ' ' + t('egp');
      const finBlock = fin.anyAmounts ? `
        <div class="section-title" style="margin-top:18px"><span class="st-ico">💰</span> ${t('finInsights')}</div>
        <div class="fin-cards">
          <div class="fin-card"><div class="fin-num">${fmtAmt(fin.invTotal)}</div><div class="fin-lbl">${t('totalInvoices', { n: fin.invCount })}</div></div>
          <div class="fin-card"><div class="fin-num">${fmtAmt(fin.recTotal)}</div><div class="fin-lbl">${t('totalReceipts', { n: fin.recCount })}</div></div>
        </div>
        <div class="section-title" style="margin-top:18px"><span class="st-ico">📈</span> ${t('monthlyCompare')}</div>
        <table class="mini-table"><tr><th>${t('monthCol')}</th><th>${t('filesCol')}</th><th>${t('amountCol')}</th><th>${t('changeCol')}</th></tr>
        ${fin.monthRows.map((r, i) => {
          const prev = i > 0 ? fin.monthRows[i - 1].amount : null;
          const ch = prev === null ? '—' : (prev === 0 ? (r.amount > 0 ? '▲' : '—') : (r.amount >= prev ? '▲ +' : '▼ ') + (prev === 0 ? '' : Math.round((r.amount - prev) / prev * 100) + '%'));
          return `<tr><td>${r.m}</td><td>${r.files}</td><td>${r.amount ? fmtAmt(r.amount) : '—'}</td><td>${ch}</td></tr>`;
        }).join('')}</table>
        <div class="section-title" style="margin-top:18px"><span class="st-ico">🔗</span> ${t('matchedTitle')}</div>
        <div style="font-size:.9rem">✅ ${t('matchedPairs', { n: fin.matched })}
        ${fin.unmatched.length ? `<br>⚠️ ${t('unmatchedInv')}: ${fin.unmatched.map((x) => esc(x)).join(' · ')}` : ''}</div>` : `
        <div class="section-title" style="margin-top:18px"><span class="st-ico">💰</span> ${t('finInsights')}</div>
        <p style="color:var(--muted);font-size:.9rem">${t('noAmounts')}</p>`;
      let actRows = [];
      try { actRows = await DB.listActivity(400); } catch (e) { actRows = []; }
      const accessCount = {};
      for (const f of files) {
        const n = (actRows || []).filter((a) => ((a.action || '') + ' ' + (a.detail || '')).includes(f.file_name)).length;
        if (n > 0) accessCount[f.file_name] = n;
      }
      const topAccess = Object.entries(accessCount).sort((a, b) => b[1] - a[1]).slice(0, 5);
      const accessBlock = topAccess.length ? `
        <div class="section-title" style="margin-top:18px"><span class="st-ico">👁️</span> ${t('accessTitle')}</div>
        ${topAccess.map(([n, cnt]) => `<div class="activity-row"><span class="ac-ico">📄</span><span>${esc(n)}</span><span class="ac-time">${t('accessTimes', { n: cnt })}</span></div>`).join('')}` : '';
      openModal(`<h3>📊 ${t('report')} — ${esc(c.name)}</h3>
        <div style="font-size:2rem;font-weight:800;color:var(--primary-deep)">${comp.pct}% <span style="font-size:.9rem;color:var(--muted)">${t('completeness')}</span></div>
        <div class="progress" style="margin:10px 0 18px"><div style="width:${comp.pct}%"></div></div>
        ${secRow('founding')}${secRow('tax')}${secRow('audit')}
        ${finBlock}
        ${accessBlock}
        <div class="modal-actions"><button class="btn btn-ghost" id="rep-close">${t('close')}</button></div>`);
      document.getElementById('rep-close').onclick = closeModal;
    };
  }

  async function templates(shell, H) {
    const { t, esc } = H;
    const brand = (window.APP_CONFIG && window.APP_CONFIG.BRAND && window.APP_CONFIG.BRAND.ar) || 'خزنة';
    const tpls = Object.entries(window.DocGen.DOCS).map(([id, d]) => ({ id, icon: id === 'contract' ? '📜' : id === 'invoice' ? '🧾' : '💵', name: d.name }));
    shell(`
      <div class="breadcrumb"><a href="#/home">${t('navHome')}</a> ‹ <b>${t('templatesTitle')}</b></div>
      <div class="company-head"><div class="folder-ico">📝</div><h1>${t('templatesTitle')}</h1></div>
      <p style="color:var(--muted);margin-bottom:14px">${t('templatesSub2')}</p>
      <div class="grid feat-grid">
        ${tpls.map((tp) => `<div class="feat-card" style="cursor:default"><div class="feat-ico">${tp.icon}</div><div class="feat-name">${esc(tp.name)}</div>
          <div style="display:flex;gap:6px;justify-content:center;margin-top:10px;flex-wrap:wrap">
            <button class="btn btn-sm btn-primary" onclick="window.__tplOpen('${tp.id}')">🖨️ ${t('tplPrint')}</button>
            <button class="btn btn-sm btn-ghost" onclick="window.__tplWord('${tp.id}')">⬇ ${t('tplWord')}</button>
          </div></div>`).join('')}
      </div>`, 'sections');
    window.__tplOpen = (id) => window.DocGen.openDoc(id, brand);
    window.__tplWord = (id) => window.DocGen.downloadWord(id, brand);
  }

  async function checklist(companyId, shell, H) {
    const { DB, E, t, esc, toast } = H;
    const [companies, files, items] = await Promise.all([
      H.loadCompanies(), DB.listFiles({}), DB.listChecklist(companyId).catch(() => [])]);
    const c = companies.find((x) => x.id === companyId);
    if (!c) { location.hash = '#/home'; return; }
    const comp = E.companyCompleteness(companyId, files);
    const autoSec = (sec) => {
      const meta = E.SECTIONS[sec];
      const rows = [];
      for (const h of comp[sec].have) rows.push(`<div class="chk-row chk-done"><span>✅</span><span>${esc(h)}</span><span class="chk-src">${t('chkAuto')}</span></div>`);
      for (const m of comp[sec].missing) rows.push(`<div class="chk-row"><span>⬜</span><span>${esc(m)}</span><span class="chk-src">${t('chkAuto')}</span></div>`);
      return `<div class="section-title"><span class="st-ico">${meta.icon}</span> ${t(sec)}</div>${rows.join('')}`;
    };
    const customRows = items.length ? items.map((it) => `
      <div class="chk-row ${it.done ? 'chk-done' : ''}">
        <button class="chk-toggle" onclick="window.__chkT('${it.id}', ${it.done ? 'false' : 'true'})">${it.done ? '✅' : '⬜'}</button>
        <span>${esc(it.label)}</span>
        <button class="chk-del" onclick="window.__chkD('${it.id}')">🗑</button>
      </div>`).join('') : `<p style="color:var(--muted);font-size:.9rem">${t('chkNoCustom')}</p>`;
    shell(`
      <div class="breadcrumb"><a href="#/home">${t('navHome')}</a> ‹ <a href="#/company/${c.id}">${esc(c.name)}</a> ‹ <b>${t('checklistTitle')}</b></div>
      <div class="company-head"><div class="folder-ico">✅</div><h1>${t('checklistTitle')}</h1></div>
      <div class="notes-box">
        <div class="section-title"><span class="st-ico">🛡️</span> ${t('chkAutoTitle')}</div>
        ${autoSec('founding')}${autoSec('tax')}${autoSec('audit')}
        <div class="section-title" style="margin-top:18px"><span class="st-ico">✍️</span> ${t('chkCustomTitle')}</div>
        <div style="display:flex;gap:8px;margin-bottom:12px;flex-wrap:wrap">
          <input class="input" id="chk-new" placeholder="${t('chkAddPh')}" style="flex:1;min-width:180px">
          <select class="input" id="chk-sec" style="width:auto">
            <option value="founding">${t('founding')}</option><option value="tax">${t('tax')}</option><option value="audit">${t('audit')}</option>
          </select>
          <button class="btn btn-primary btn-sm" onclick="window.__chkAdd()">${t('chkAddBtn')}</button>
        </div>
        ${customRows}
      </div>`, 'home');
    window.__chkAdd = async () => {
      const label = document.getElementById('chk-new').value.trim();
      if (!label) return;
      await DB.addChecklistItem({ company_id: companyId, label, section: document.getElementById('chk-sec').value, created_by: H.S.user.id });
      toast(t('saved'), 'ok');
      checklist(companyId, shell, H);
    };
    window.__chkT = async (id, done) => { await DB.toggleChecklistItem(id, done); checklist(companyId, shell, H); };
    window.__chkD = async (id) => { await DB.deleteChecklistItem(id); checklist(companyId, shell, H); };
  }

  async function section(companyId, sec, shell, H) {
    const { DB, E, t, T, esc, fmtSize, fmtDate, toast, openModal, closeModal, confirmModal, promptModal, fileIcon, bindGo } = H;
    const companies = await H.loadCompanies();
    const c = companies.find((x) => x.id === companyId);
    if (!c) { location.hash = '#/home'; return; }
    const meta = E.SECTIONS[sec];
    const allFiles = await DB.listFiles({ companyId, section: sec });
    const trash = await DB.listFiles({ companyId, section: sec, trash: true });
    const arch = await DB.listFiles({ companyId, section: sec, archive: true });
    // version control: show only the newest version of each document chain
    const latestByRoot = {};
    for (const f of allFiles) {
      const k = f.root_id || f.id;
      if (!latestByRoot[k] || (f.version || 1) > (latestByRoot[k].version || 1)) latestByRoot[k] = f;
    }
    const files = allFiles.filter((f) => latestByRoot[f.root_id || f.id] === f);
    // group by year
    const groups = {};
    for (const f of files) {
      const y = f.year || (f.created_at || '').slice(0, 4) || '0';
      (groups[y] = groups[y] || []).push(f);
    }
    const years = Object.keys(groups).sort((a, b) => b.localeCompare(a));
    const apprByFile = {};
    try { (await DB.latestApprovals(files.map((x) => x.id))).forEach((a) => { apprByFile[a.file_id] = a; }); } catch (e) { /* ignore */ }
    const folderHint = (f) => {
      try {
        const g = E.guessSection(f.file_name, (f.meta && f.meta.text_head) || '');
        if (g && g.confident && g.section && g.section !== sec) return ` <span class="badge badge-suggest" title="${t('moveSection')}">↪ ${t(g.section)}</span>`;
      } catch (e) { /* ignore */ }
      return '';
    };
    const apprBadge = (f) => {
      const a = apprByFile[f.id]; if (!a) return '';
      const m = { pending: ['badge-pending', t('approvalPending')], approved: ['badge-approved', t('approvalApproved')], rejected: ['badge-rejected', t('approvalRejected')] };
      const [cls, txt] = m[a.status] || m.pending;
      return ` <span class="badge ${cls}">${txt}</span>`;
    };
    const wmLayer = () => {
      const now = new Date();
      const stamp = now.toISOString().slice(0, 16).replace('T', ' ');
      const who = (H.S.user && (H.S.user.full_name || H.S.user.email)) || '';
      const txt = `${(window.APP_CONFIG.BRAND && window.APP_CONFIG.BRAND[T.lang]) || 'خزنة'} · ${who} · ${stamp}`;
      let spans = '';
      for (let i = 0; i < 8; i++) spans += `<div class="wm-line">${esc(txt)} &nbsp;·&nbsp; ${esc(txt)} &nbsp;·&nbsp; ${esc(txt)}</div>`;
      return `<div class="wm-layer">${spans}</div>`;
    };
    const fileRow = (f, inTrash, inArch) => {
      const ic = fileIcon(f.mime_type, f.file_name);
      const imp = E.importanceOf(f);
      const sens = E.sensitivityOf(f);
      const sensBadge = sens.level === 'high' ? ` <span class="badge badge-sensitive" title="${esc(sens.hits.join('، '))}">🔒 ${t('sensitiveHigh')}</span>` : '';
      const voBadge = f.view_only ? ` <span class="badge badge-pending">👁 ${t('viewOnly')}</span>` : '';
      return `<div class="file-row">
        <div class="file-ico ${ic.c}">${ic.i}</div>
        <div style="min-width:0">
          <div class="file-name">${imp === 'high' ? '⭐ ' : imp === 'urgent' ? '🔥 ' : ''}${esc(f.file_name)} ${f.version > 1 ? `<span class="badge badge-pending">v${f.version}</span>` : ''}${apprBadge(f)}${sensBadge}${voBadge}${folderHint(f)}</div>
          <div class="file-meta">${fmtSize(f.size_bytes)} · ${fmtDate(f.created_at)}</div>
        </div>
        <div class="file-actions">
          ${inTrash ? `
            <button class="icon-btn" data-act="restore" data-id="${f.id}" title="${t('restore')}">♻️</button>
            <button class="icon-btn danger" data-act="del" data-id="${f.id}" title="${t('deleteForever')}">🗑</button>` : inArch ? `
            <button class="icon-btn" data-act="preview" data-id="${f.id}" title="${t('preview')}">👁</button>
            <button class="icon-btn" data-act="unarchive" data-id="${f.id}" title="${t('unarchive')}">📤</button>` : `
            <button class="icon-btn" data-act="preview" data-id="${f.id}" title="${t('preview')}">👁</button>
            ${f.version > 1 ? `<button class="icon-btn" data-act="versions" data-id="${f.id}" title="${t('versions')}">🕓</button>` : ''}
            ${((f.view_only || (H.S.user.permissions || []).indexOf('no_download') !== -1) && H.S.user.role !== 'admin') ? '' : `<button class="icon-btn" data-act="download" data-id="${f.id}" title="${t('download')}">⬇</button>`}
            ${H.S.user.role === 'admin' ? `<button class="icon-btn" data-act="viewonly" data-id="${f.id}" title="${t(f.view_only ? 'viewOnlyOff' : 'viewOnlyOn')}">${f.view_only ? '🔓' : '🔏'}</button>` : ''}
            <button class="icon-btn" data-act="data" data-id="${f.id}" title="${t('dataBtn')}">📋</button>
            <button class="icon-btn" data-act="summarize" data-id="${f.id}" title="${t('summarizeBtn')}">🤖</button>
            <button class="icon-btn" data-act="translate" data-id="${f.id}" title="${t('translateBtn')}">🌐</button>
            <button class="icon-btn" data-act="approval" data-id="${f.id}" title="${t('approvalReq')}">✅</button>
            ${folderHint(f) ? `<button class="icon-btn" data-act="movesec" data-id="${f.id}" title="${t('moveSection')}">↪</button>` : ''}
            <button class="icon-btn" data-act="qr" data-id="${f.id}" title="${t('qrBtn')}">🔳</button>
            <button class="icon-btn" data-act="rename" data-id="${f.id}" title="${t('rename')}">✏️</button>
            <button class="icon-btn" data-act="archive" data-id="${f.id}" title="${t('archiveBtn')}">🗄</button>
            <button class="icon-btn danger" data-act="trash" data-id="${f.id}" title="${t('trash')}">🗑</button>`}
        </div>
      </div>`;
    };
    shell(`
      <div class="breadcrumb"><a href="#/home">${t('navHome')}</a> ‹ <a href="#/company/${companyId}">${esc(c.name)}</a> ‹ <b>${meta.icon} ${t(sec)}</b></div>
      <div class="company-head">
        <div class="sec-ico ${meta.cls}" style="width:52px;height:52px;margin:0">${meta.icon}</div>
        <h1>${t(sec)}</h1>
        <div class="actions"><a class="btn btn-primary btn-sm" href="#/upload">⬆ ${t('uploadHere')}</a></div>
      </div>
      ${window.__KHAZNA_PREVIEW && files.length ? `<div class="fv-toggle"><button class="fv-btn" id="fv-list" title="list">☰</button><button class="fv-btn" id="fv-grid" title="grid">▦</button></div>` : ''}
      ${files.length === 0 ? `<div class="empty-state"><div class="big">${meta.icon}</div><div class="t">${t('noFiles')}</div><a class="btn btn-primary" href="#/upload" style="margin-top:12px">${t('uploadHere')}</a></div>` : ''}
      ${years.map((y) => `
        <div class="section-title"><span class="st-ico">📅</span> ${y === '0' ? t('noYear') : t('yearGroup', { y })}</div>
        <div class="file-list">${groups[y].map((f) => fileRow(f, false)).join('')}</div>`).join('')}
      ${trash.length ? `<details class="trash-zone"><summary>${t('trash')} (${trash.length})</summary>
        <div class="file-list">${trash.map((f) => fileRow(f, true)).join('')}</div></details>` : ''}
      ${arch.length ? `<details class="trash-zone"><summary>${t('archive')} (${arch.length})</summary>
        <div class="file-list">${arch.map((f) => fileRow(f, false, true)).join('')}</div></details>` : ''}`, 'home');
    bindGo();
    if (window.__KHAZNA_PREVIEW) {
      const applyFV = (mode) => {
        document.querySelectorAll('.file-list').forEach((el) => el.classList.toggle('files-grid', mode === 'grid'));
        const gl = document.getElementById('fv-grid'), ll = document.getElementById('fv-list');
        if (gl && ll) { gl.classList.toggle('active', mode === 'grid'); ll.classList.toggle('active', mode !== 'grid'); }
        try { localStorage.setItem('khazna_fv', mode); } catch (e) { /* ignore */ }
      };
      const bl = document.getElementById('fv-list'), bg = document.getElementById('fv-grid');
      if (bl && bg) {
        bl.onclick = () => applyFV('list');
        bg.onclick = () => applyFV('grid');
        let saved = 'list';
        try { saved = localStorage.getItem('khazna_fv') || 'list'; } catch (e) { /* ignore */ }
        applyFV(saved);
      }
    }

    const byId = {};
    [...files, ...trash, ...arch].forEach((f) => { byId[f.id] = f; });
    document.querySelectorAll('[data-act]').forEach((btn) => {
      btn.onclick = async () => {
        const f = byId[btn.dataset.id];
        const act = btn.dataset.act;
        try {
          if (act === 'preview' || act === 'download') {
            try { DB.logActivity(t(act === 'download' ? 'downloadedFile' : 'viewedFile', { name: f.file_name }), ''); } catch (e) { /* ignore */ }
            const url = await DB.getFileUrl(f);
            if (act === 'download') {
              const sv = E.sensitivityOf(f);
              if (sv.level === 'high') {
                const ok = await new Promise((res) => {
                  openModal(`<h3>🔒 ${t('shareWarnTitle')}</h3><p style="margin:8px 0">${t('shareWarnBody')}</p><ul style="margin:0 18px 8px;font-size:.9rem">${sv.hits.map((h) => `<li>${esc(h)}</li>`).join('')}</ul><div class="modal-actions"><button class="btn btn-primary" id="sw-yes">${t('shareWarnGo')}</button><button class="btn btn-ghost" id="sw-no">${t('cancel')}</button></div>`);
                  document.getElementById('sw-yes').onclick = () => { closeModal(); res(true); };
                  document.getElementById('sw-no').onclick = () => { closeModal(); res(false); };
                });
                if (!ok) return;
              }
              window.open(url, '_blank'); return;
            }
            const isImg = (f.mime_type || '').startsWith('image/');
            const isPdf = (f.mime_type || '').includes('pdf') || f.file_name.toLowerCase().endsWith('.pdf');
            if (isImg) openModal(`<h3>${esc(f.file_name)}</h3><div class="wm-wrap"><img class="preview-img" src="${url}">${wmLayer()}</div><div class="modal-actions"><button class="btn btn-ghost" onclick="document.getElementById('modal-root').innerHTML=''">${t('close')}</button></div>`, true);
            else if (isPdf) openModal(`<h3>${esc(f.file_name)}</h3><div class="wm-wrap"><iframe class="preview-frame" src="${url}"></iframe>${wmLayer()}</div><div class="modal-actions"><button class="btn btn-ghost" onclick="document.getElementById('modal-root').innerHTML=''">${t('close')}</button></div>`, true);
            else if ((f.view_only || (H.S.user.permissions || []).indexOf('no_download') !== -1) && H.S.user.role !== 'admin') { toast(t('viewOnlyNoPreview'), 'warn'); }
            else window.open(url, '_blank');
          } else if (act === 'versions') {
            const rootId = f.root_id || f.id;
            const vers = await DB.listVersions(rootId);
            openModal(`<h3>🕓 ${t('versions')} — ${esc(f.file_name)}</h3>
              <div class="file-list">${vers.map((v) => `
                <div class="user-row">
                  <div class="info"><div class="nm"><b>v${v.version || 1}</b> ${v.id === f.id ? `<span class="badge badge-approved">${t('currentVersion')}</span>` : ''}</div>
                  <div class="em">${fmtSize(v.size_bytes)} · ${fmtDate(v.created_at)}</div></div>
                  <div class="actions"><label class="mini"><input type="checkbox" class="cmp-pick" value="${v.id}"> ${t('compareBtn')}</label></div>
                </div>`).join('')}</div>
              <div class="modal-actions">
                <button class="btn btn-primary" id="cmp-go">${t('compareSelected')}</button>
                <button class="btn btn-ghost" id="cmp-cancel">${t('cancel')}</button>
              </div>
              <div id="cmp-out" style="margin-top:12px"></div>`);
            document.getElementById('cmp-cancel').onclick = closeModal;
            document.getElementById('cmp-go').onclick = async () => {
              const picks = [...document.querySelectorAll('.cmp-pick:checked')].map((x) => x.value);
              if (picks.length !== 2) { toast(t('selectTwo'), 'warn'); return; }
              const a = vers.find((v) => v.id === picks[0]);
              const b = vers.find((v) => v.id === picks[1]);
              const out = document.getElementById('cmp-out');
              out.innerHTML = `<div class="empty-state"><div class="t">⏳</div></div>`;
              try {
                const [ta, tb] = await Promise.all([extractText(a), extractText(b)]);
                if (ta == null || tb == null) { out.innerHTML = `<p style="color:var(--muted)">${t('unsupportedCompare')}</p>`; return; }
                const d = lineDiff(ta, tb);
                out.innerHTML = `<div class="cmp-summary"><span class="cmp-add">+ ${d.added} ${t('addedLines')}</span> · <span class="cmp-del">− ${d.removed} ${t('removedLines')}</span></div>
                  <div class="cmp-box" dir="auto">${d.html}</div>`;
              } catch (e) { out.innerHTML = `<p style="color:var(--muted)">${esc(e.message || String(e))}</p>`; }
            };
          } else if (act === 'data') {
            const ex = (f.meta && f.meta.extracted) || null;
            const row = (label, arr) => arr && arr.length ? `<div style="margin-bottom:10px"><b>${label}:</b><br>${arr.map((x) => `<span class="mini" style="margin:2px;display:inline-block">${esc(x)}</span>`).join('')}</div>` : '';
            openModal(`<h3>📋 ${t('extractedTitle')}</h3>
              ${ex ? row(t('exTax'), ex.taxNos) + row(t('exDates'), ex.dates) + row(t('exInv'), ex.invoiceNos) + row(t('exCompany'), ex.companyNames) : ''}
              ${!ex || (!ex.taxNos.length && !ex.dates.length && !ex.invoiceNos.length && !ex.companyNames.length) ? `<p style="color:var(--muted)">${t('exNone')}</p>` : ''}
              <div class="modal-actions"><button class="btn btn-ghost" onclick="document.getElementById('modal-root').innerHTML=''">${t('close')}</button></div>`);
          } else if (act === 'summarize') {
            const head = (f.meta && f.meta.text_head) || '';
            openModal(`<h3>🤖 ${t('summarizeTitle')}</h3><p style="color:var(--muted)">${t('summarizing')}</p>
              <div class="modal-actions"><button class="btn btn-ghost" onclick="document.getElementById('modal-root').innerHTML=''">${t('close')}</button></div>`);
            try {
              if (!head.trim()) { openModal(`<h3>🤖 ${t('summarizeTitle')}</h3><p style="color:var(--muted)">${t('noText')}</p>
                <div class="modal-actions"><button class="btn btn-ghost" onclick="document.getElementById('modal-root').innerHTML=''">${t('close')}</button></div>`); return; }
              const sum = await window.Groq.summarize(DB, f.file_name, head, T.lang);
              await DB.setFileMeta(f.id, { meta: { ...(f.meta || {}), summary: sum } }).catch(() => {});
              openModal(`<h3>🤖 ${t('summarizeTitle')} — ${esc(f.file_name)}</h3>
                <div style="white-space:pre-wrap;font-size:.95rem;line-height:1.7">${esc(sum)}</div>
                <div class="modal-actions"><button class="btn btn-ghost" onclick="document.getElementById('modal-root').innerHTML=''">${t('close')}</button></div>`);
            } catch (e) {
              openModal(`<h3>🤖 ${t('summarizeTitle')}</h3><p style="color:var(--muted)">${e && e.code === 'NO_KEY' ? t('aiKeyMissing') : t('aiError')}</p>
                <div class="modal-actions"><button class="btn btn-ghost" onclick="document.getElementById('modal-root').innerHTML=''">${t('close')}</button></div>`);
            }
          } else if (act === 'translate') {
            const head = (f.meta && f.meta.text_head) || '';
            openModal(`<h3>🌐 ${t('translateTitle')}</h3><p style="color:var(--muted)">${t('translating')}</p>
              <div class="modal-actions"><button class="btn btn-ghost" onclick="document.getElementById('modal-root').innerHTML=''">${t('close')}</button></div>`);
            try {
              if (!head.trim()) { openModal(`<h3>🌐 ${t('translateTitle')}</h3><p style="color:var(--muted)">${t('noText')}</p>
                <div class="modal-actions"><button class="btn btn-ghost" onclick="document.getElementById('modal-root').innerHTML=''">${t('close')}</button></div>`); return; }
              const sys = 'أنتِ مترجمة محترفة. لو النص عربي ترجميه للإنجليزي، ولو إنجليزي ترجميه للعربي. اكتبي الترجمة فقط بدون أي تعليق.';
              const tr = await window.Groq.chat(DB, [{ role: 'system', content: sys }, { role: 'user', content: head.slice(0, 4000) }], { maxTokens: 1400 });
              openModal(`<h3>🌐 ${t('translateTitle')} — ${esc(f.file_name)}</h3>
                <div class="tr-grid">
                  <div class="tr-col"><div class="tr-head">${t('trOriginal')}</div><div class="tr-body">${esc(head.slice(0, 4000))}</div></div>
                  <div class="tr-col"><div class="tr-head">${t('trTranslated')}</div><div class="tr-body">${esc(tr)}</div></div>
                </div>
                <div class="modal-actions"><button class="btn btn-ghost" onclick="document.getElementById('modal-root').innerHTML=''">${t('close')}</button></div>`, true);
            } catch (e) {
              openModal(`<h3>🌐 ${t('translateTitle')}</h3><p style="color:var(--muted)">${e && e.code === 'NO_KEY' ? t('aiKeyMissing') : t('aiError')}</p>
                <div class="modal-actions"><button class="btn btn-ghost" onclick="document.getElementById('modal-root').innerHTML=''">${t('close')}</button></div>`);
            }
          } else if (act === 'movesec') {
            const g = E.guessSection(f.file_name, (f.meta && f.meta.text_head) || '');
            if (!g || !g.section) return;
            await DB.setFileMeta(f.id, { section: g.section });
            await DB.logActivity(t('msgMoved', { name: f.file_name }), t(g.section));
            toast('↪ ✓', 'ok');
            section(companyId, sec, shell, H);
          } else if (act === 'approval') {
            const note = await promptModal(t('approvalReq'), '');
            if (note === null || note === undefined) return;
            await DB.requestApproval(f.id, note || '');
            await DB.logActivity(t('msgApprovalReq', { name: f.file_name }), '');
            toast('✓', 'ok');
            section(companyId, sec, shell, H);
          } else if (act === 'viewonly') {
            await DB.setFileMeta(f.id, { view_only: !f.view_only });
            await DB.logActivity(t(!f.view_only ? 'viewOnlyOn' : 'viewOnlyOff'), f.file_name).catch(() => {});
            toast(t(!f.view_only ? 'viewOnlySet' : 'viewOnlyUnset'), 'ok');
            section(companyId, sec, shell, H);
          } else if (act === 'qr') {
            const link = location.origin + location.pathname + '#/doc/' + f.id;
            const qr = qrcode(0, 'M'); qr.addData(link); qr.make();
            openModal(`<h3>🔳 ${t('qrTitle')}</h3><p style="margin:6px 0;font-size:.9rem">${esc(f.file_name)}</p><div style="text-align:center;margin:10px 0"><img src="${qr.createDataURL(6, 4)}" style="width:220px;max-width:70vw;border-radius:12px;background:#fff;padding:8px"></div><p style="font-size:.85rem;opacity:.85">${t('qrNote')}</p>`);
            try { DB.logActivity(t('qrBtn'), f.file_name); } catch (e) { /* ignore */ }
          } else if (act === 'rename') {
            const nm = await promptModal(t('rename'), f.file_name);
            if (!nm) return;
            await DB.setFileMeta(f.id, { file_name: nm });
            toast(t('saved'), 'ok');
            section(companyId, sec, shell, H);
          } else if (act === 'trash') {
            await DB.trashFile(f.id);
            await DB.logActivity(t('trash'), f.file_name);
            toast('🗑', 'ok');
            section(companyId, sec, shell, H);
          } else if (act === 'archive') {
            await DB.archiveFile(f.id);
            await DB.logActivity(t('archiveBtn'), f.file_name);
            toast('🗄 ✓', 'ok');
            section(companyId, sec, shell, H);
          } else if (act === 'unarchive') {
            await DB.unarchiveFile(f.id);
            await DB.logActivity(t('unarchive'), f.file_name);
            toast('📤 ✓', 'ok');
            section(companyId, sec, shell, H);
          } else if (act === 'restore') {
            await DB.restoreFile(f.id);
            toast(t('restore') + ' ✓', 'ok');
            section(companyId, sec, shell, H);
          } else if (act === 'del') {
            if (!(await confirmModal(t('deleteForever') + '؟')) ) return;
            await DB.deleteFile(f);
            toast(t('del') + ' ✓', 'ok');
            section(companyId, sec, shell, H);
          }
        } catch (e) { toast(e.message || 'Error', 'err'); }
      };
    });
    if (window.__khaznaOpenFile) {
      const oid = window.__khaznaOpenFile; window.__khaznaOpenFile = null;
      const ob = document.querySelector('[data-act="preview"][data-id="' + oid + '"]');
      if (ob) ob.click();
    }
  }

  // ---------- version compare helpers ----------
  async function ensureTesseractCmp() {
    if (window.Tesseract) return;
    await new Promise((res, rej) => {
      const sc = document.createElement('script');
      sc.src = 'https://cdn.jsdelivr.net/npm/tesseract.js@5.1.0/dist/tesseract.min.js';
      sc.integrity = 'sha384-1zP4ZOtlk2FXAOiUArpMuWf7INJJKe/ROfYFAVSeUa11DEfXdKWGiPI3dVma2Gt0';
      sc.crossOrigin = 'anonymous';
      sc.onload = res; sc.onerror = rej;
      document.head.appendChild(sc);
    });
  }
  async function extractText(f) {
    const mt = (f.mime_type || '').toLowerCase();
    const nm = (f.file_name || '').toLowerCase();
    const DBx = window.__KHAZNA_DB;
    const blob = await DBx.fetchFileBlob(f);
    if (mt.startsWith('text/') || /\.(txt|md|csv|json)$/.test(nm)) return await blob.text();
    if (mt.startsWith('image/') || /\.(png|jpe?g|webp|bmp)$/.test(nm)) {
      await ensureTesseractCmp();
      const r = await window.Tesseract.recognize(blob, 'ara+eng');
      return (r && r.data && r.data.text) || '';
    }
    return null; // unsupported for text compare (pdf/docx need heavier parsers)
  }
  function lineDiff(a, b) {
    const A = a.split(/\r?\n/), B = b.split(/\r?\n/);
    const n = A.length, m = B.length;
    const dp = Array.from({ length: n + 1 }, () => new Uint16Array(m + 1));
    for (let i = n - 1; i >= 0; i--) for (let j = m - 1; j >= 0; j--)
      dp[i][j] = A[i] === B[j] ? dp[i + 1][j + 1] + 1 : Math.max(dp[i + 1][j], dp[i][j + 1]);
    let html = '', added = 0, removed = 0, i = 0, j = 0;
    const escH = (x) => x.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
    while (i < n && j < m) {
      if (A[i] === B[j]) { html += `<div class="cmp-same">${escH(A[i]) || '&nbsp;'}</div>`; i++; j++; }
      else if (dp[i + 1][j] >= dp[i][j + 1]) { html += `<div class="cmp-del">− ${escH(A[i])}</div>`; removed++; i++; }
      else { html += `<div class="cmp-add">+ ${escH(B[j])}</div>`; added++; j++; }
    }
    while (i < n) { html += `<div class="cmp-del">− ${escH(A[i])}</div>`; removed++; i++; }
    while (j < m) { html += `<div class="cmp-add">+ ${escH(B[j])}</div>`; added++; j++; }
    return { html, added, removed };
  }

  async function dates(shell, H) {
    const { DB, t, esc } = H;
    const appts = await DB.listAppointments();
    let govRows = [], comps = [];
    try { govRows = await DB.listGovDeadlines(); } catch (e) { govRows = []; }
    try { comps = await H.loadCompanies(); } catch (e) { comps = []; }
    const compName = (cid) => { const c = comps.find((x) => x.id === cid); return c ? c.name : ''; };
    const nextOcc = (r) => {
      const base = new Date(r.due_date + 'T00:00:00');
      const today = new Date(new Date().toDateString());
      if (r.recur === 'monthly') {
        const d = new Date(today.getFullYear(), today.getMonth(), base.getDate());
        if (d < today) d.setMonth(d.getMonth() + 1);
        return d;
      }
      if (r.recur === 'yearly') {
        const d = new Date(today.getFullYear(), base.getMonth(), base.getDate());
        if (d < today) d.setFullYear(d.getFullYear() + 1);
        return d;
      }
      return base;
    };
    const govList = govRows.map((r) => { const d = nextOcc(r); return { r, d, days: Math.ceil((d - new Date(new Date().toDateString())) / 86400000) }; }).filter((x) => x.days >= 0).sort((a, b) => a.days - b.days);
    const files = await DB.listFiles({});
    // expiry candidates: extracted dates within next 120 days
    const now = new Date();
    const expiring = [];
    for (const f of files) {
      const ex = f.meta && f.meta.extracted;
      if (!ex || !ex.dates) continue;
      for (const d of ex.dates) {
        const m = d.match(/(\d{1,2})[\/\-.](\d{1,2})[\/\-.](\d{2,4})/);
        if (!m) continue;
        let yr = +m[3]; if (yr < 100) yr += 2000;
        const dt = new Date(yr, +m[2] - 1, +m[1]);
        const days = Math.ceil((dt - now) / 86400000);
        if (days >= 0 && days <= 120) expiring.push({ f, dt, days });
      }
    }
    expiring.sort((a, b) => a.days - b.days);
    const badge = (days) => {
      const cls = days <= 14 ? 'urgent' : days <= 45 ? 'soon' : 'later';
      const txt = days === 0 ? t('today') : days < 0 ? t('overdue', { n: -days }) : t('daysLeft', { n: days });
      return `<span class="rem-days ${cls}">${txt}</span>`;
    };
    const apptDays = (dstr) => Math.ceil((new Date(dstr + 'T00:00:00') - new Date(new Date().toDateString())) / 86400000);
    // deadline conflict detector: days carrying 3+ commitments
    const loadByDay = {};
    for (const r of appts) { const k = r.appt_date; loadByDay[k] = (loadByDay[k] || 0) + 1; }
    for (const x of expiring) { const k = x.dt.toISOString().slice(0, 10); loadByDay[k] = (loadByDay[k] || 0) + 1; }
    const conflicts = Object.entries(loadByDay).filter(([k, n]) => n >= 3 && k >= now.toISOString().slice(0, 10)).sort((a, b) => a[0].localeCompare(b[0]));
    shell(`
      ${conflicts.length ? `<div class="conflict-banner">⚠️ ${t('conflictWarn', { n: conflicts.length })}: ${conflicts.slice(0, 5).map(([k, n]) => `${new Date(k + 'T00:00:00').toLocaleDateString(H.T.lang === 'ar' ? 'ar-EG' : 'en-GB')} (${n})`).join(' · ')}</div>` : ''}
      <div class="section-title"><span class="st-ico">🗓️</span> ${t('myAppts')}
        <button class="btn btn-sm btn-primary" id="ap-add">${t('addAppt')}</button></div>
      ${appts.length ? `<div class="file-list">
        ${appts.map((r) => `<div class="reminder-row">
          <div class="rem-ico">📌</div>
          <div><div class="rem-title">${esc(r.title)}</div><div class="rem-date">${r.note ? esc(r.note) + ' · ' : ''}${new Date(r.appt_date + 'T00:00:00').toLocaleDateString(H.T.lang === 'ar' ? 'ar-EG' : 'en-GB')}</div></div>
          ${badge(apptDays(r.appt_date))}
          <div class="actions">
            <button class="icon-btn" data-ap-edit="${r.id}" title="${t('rename')}">✏️</button>
            <button class="icon-btn danger" data-ap-del="${r.id}" title="${t('del')}">🗑</button>
          </div>
        </div>`).join('')}
      </div>` : `<div class="empty-state"><div class="t">${t('noAppts')}</div></div>`}
      <div class="section-title"><span class="st-ico">🏛️</span> ${t('govTitle')}
        <span><button class="btn btn-sm btn-ghost" id="gv-seed">${t('govSeed')}</button>
        <button class="btn btn-sm btn-primary" id="gv-add">${t('govAdd')}</button></span></div>
      <div style="font-size:.78rem;color:var(--muted);margin:-4px 0 8px">${t('govNote')}</div>
      ${govList.length ? `<div class="file-list">
        ${govList.slice(0, 30).map((x) => `<div class="reminder-row">
          <div class="rem-ico">🏛️</div>
          <div><div class="rem-title">${esc(x.r.title)}${compName(x.r.company_id) ? ` <span style="color:var(--muted);font-weight:400">· ${esc(compName(x.r.company_id))}</span>` : ''}</div><div class="rem-date">${x.d.toLocaleDateString(H.T.lang === 'ar' ? 'ar-EG' : 'en-GB')}${x.days <= 7 ? ` · <b style="color:#dc2626">${t('govWeek')}</b>` : ''}</div></div>
          ${badge(x.days)}
          <div class="actions"><button class="icon-btn danger" data-gv-del="${x.r.id}" title="${t('del')}">🗑</button></div>
        </div>`).join('')}
      </div>` : `<div class="empty-state"><div class="t">${t('noAppts')}</div></div>`}
      <div class="section-title"><span class="st-ico">⏰</span> ${t('expiringDocs')}</div>
      ${expiring.length ? `<div class="file-list">${expiring.slice(0, 20).map((x) => `
        <div class="reminder-row">
          <div class="rem-ico">📄</div>
          <div><div class="rem-title">${esc(x.f.file_name)}</div><div class="rem-date">${x.dt.toLocaleDateString(H.T.lang === 'ar' ? 'ar-EG' : 'en-GB')}</div></div>
          ${badge(x.days)}
        </div>`).join('')}</div>` : `<div class="empty-state"><div class="t">${t('noExpiring')}</div></div>`}`, 'dates');

    const apptForm = (appt) => {
      H.openModal(`<h3>${t('addAppt')}</h3>
        <div class="field"><label>${t('apptTitle')}</label><input id="ap-title" class="input" type="text" value="${appt ? esc(appt.title) : ''}"></div>
        <div class="field"><label>${t('apptDate')}</label><input id="ap-date" class="input" type="date" value="${appt ? appt.appt_date : ''}"></div>
        <div class="field"><label>${t('apptNote')}</label><input id="ap-note" class="input" type="text" value="${appt ? esc(appt.note || '') : ''}"></div>
        <div class="modal-actions"><button class="btn btn-primary" id="ap-save">${t('save')}</button>
        <button class="btn btn-ghost" id="ap-cancel">${t('cancel')}</button></div>`);
      document.getElementById('ap-cancel').onclick = H.closeModal;
      document.getElementById('ap-save').onclick = async () => {
        const title = document.getElementById('ap-title').value.trim();
        const date = document.getElementById('ap-date').value;
        const note = document.getElementById('ap-note').value.trim();
        if (!title || !date) { H.toast(t('fillAll'), 'warn'); return; }
        if (appt) await DB.updateAppointment(appt.id, { title, appt_date: date, note });
        else await DB.addAppointment(title, date, note);
        await DB.logActivity(t('msgApptAdded'), title);
        H.closeModal(); H.toast(t('saved'), 'ok'); dates(shell, H);
      };
    };
    const gvAdd = document.getElementById('gv-add');
    if (gvAdd) gvAdd.onclick = () => {
      if (!comps.length) { H.toast(t('fillAll'), 'warn'); return; }
      H.openModal(`<h3>🏛️ ${t('govAdd')}</h3>
        <div class="field"><label>${t('pickCompany')}</label><select id="gv-comp" class="input">${comps.map((c) => `<option value="${c.id}">${esc(c.name)}</option>`).join('')}</select></div>
        <div class="field"><label>${t('apptTitle')}</label><input id="gv-title" class="input" type="text"></div>
        <div class="field"><label>${t('apptDate')}</label><input id="gv-date" class="input" type="date" dir="ltr"></div>
        <div class="modal-actions"><button class="btn btn-primary" id="gv-save">${t('save')}</button>
        <button class="btn btn-ghost" id="gv-cancel">${t('cancel')}</button></div>`);
      document.getElementById('gv-cancel').onclick = H.closeModal;
      document.getElementById('gv-save').onclick = async () => {
        const cid = document.getElementById('gv-comp').value;
        const tt = document.getElementById('gv-title').value.trim();
        const dd = document.getElementById('gv-date').value;
        if (!cid || !tt || !dd) { H.toast(t('fillAll'), 'warn'); return; }
        try { await DB.addGovDeadline({ company_id: cid, kind: 'custom', title: tt, due_date: dd, recur: 'none' }); H.closeModal(); H.toast('✓', 'ok'); dates(shell, H); }
        catch (e) { H.toast(e.message || String(e), 'warn'); }
      };
    };
    const gvSeed = document.getElementById('gv-seed');
    if (gvSeed) gvSeed.onclick = async () => {
      if (!comps.length) { H.toast(t('fillAll'), 'warn'); return; }
      H.openModal(`<h3>✨ ${t('govSeed')}</h3>
        <div class="field"><label>${t('pickCompany')}</label><select id="gv-comp2" class="input">${comps.map((c) => `<option value="${c.id}">${esc(c.name)}</option>`).join('')}</select></div>
        <div class="modal-actions"><button class="btn btn-primary" id="gv-seed-go">${t('ok')}</button>
        <button class="btn btn-ghost" id="gv-cancel2">${t('cancel')}</button></div>`);
      document.getElementById('gv-cancel2').onclick = H.closeModal;
      document.getElementById('gv-seed-go').onclick = async () => {
        const cid = document.getElementById('gv-comp2').value;
        const STD = [
          ['tax_annual', 'الإقرار الضريبي السنوي للشركة', '-04-30', 'yearly'],
          ['vat_monthly', 'إقرار ضريبة القيمة المضافة الشهري', '-15', 'monthly'],
          ['ins_monthly', 'سداد التأمينات الاجتماعية الشهري', '-15', 'monthly'],
          ['payroll_monthly', 'إقرار ضريبة المرتبات الشهري', '-15', 'monthly']
        ];
        try {
          const existing = govRows.filter((r) => r.company_id === cid).map((r) => r.kind);
          let added = 0;
          for (const [kind, title, tail, recur] of STD) {
            if (existing.indexOf(kind) !== -1) continue;
            const yr = new Date().getFullYear();
            const due = recur === 'yearly' ? yr + tail : yr + '-01' + tail;
            await DB.addGovDeadline({ company_id: cid, kind, title, due_date: due, recur });
            added++;
          }
          H.closeModal(); H.toast(added ? t('govSeeded') : t('govAlready'), 'ok'); dates(shell, H);
        } catch (e) { H.toast(e.message || String(e), 'warn'); }
      };
    };
    document.querySelectorAll('[data-gv-del]').forEach((b) => b.onclick = async () => {
      try { await DB.deleteGovDeadline(b.dataset.gvDel); H.toast('✓', 'ok'); dates(shell, H); }
      catch (e) { H.toast(e.message || String(e), 'warn'); }
    });
    document.getElementById('ap-add').onclick = () => apptForm(null);
    document.querySelectorAll('[data-ap-edit]').forEach((btn) => btn.onclick = () => apptForm(appts.find((x) => x.id === btn.dataset.apEdit)));
    document.querySelectorAll('[data-ap-del]').forEach((btn) => btn.onclick = async () => {
      const ok = await H.confirmModal(t('del') + ': ' + (appts.find((x) => x.id === btn.dataset.apDel) || {}).title + '؟');
      if (!ok) return;
      await DB.deleteAppointment(btn.dataset.apDel);
      H.toast(t('saved'), 'ok'); dates(shell, H);
    });
  }

  async function board(shell, H) {
    const { DB, E, t, esc, bindGo } = H;
    const companies = await H.loadCompanies();
    const files = await DB.listFiles({});
    const now0 = new Date(new Date().toDateString());
    const rems = (await DB.listAppointments()).map((r) => ({ icon: '📌', title: r.title, days: Math.ceil((new Date(r.appt_date + 'T00:00:00') - now0) / 86400000) })).filter((r) => r.days >= 0).slice(0, 3);
    const rows = companies.map((c) => {
      const comp = E.companyCompleteness(c.id, files);
      const bar = (sec) => {
        const exp = E.EXPECTED[sec].length;
        const pct = Math.round((comp[sec].have.length / exp) * 100);
        return `<div style="flex:1"><div style="font-size:.72rem;font-weight:700;color:var(--muted)">${E.SECTIONS[sec].icon} ${t(sec)} ${pct}%</div>
          <div class="progress"><div style="width:${pct}%"></div></div></div>`;
      };
      const missingAll = [...comp.founding.missing, ...comp.tax.missing, ...comp.audit.missing];
      return `<div class="notes-box" style="cursor:pointer" data-go="#/company/${c.id}">
        <div style="display:flex;align-items:center;gap:10px;margin-bottom:10px">
          <b style="font-size:1.02rem">🗂️ ${esc(c.name)}</b>
          <span class="mini" style="margin-inline-start:auto">${t('healthScore')}: <b>${comp.pct}%</b></span>
        </div>
        <div style="display:flex;gap:10px">${bar('founding')}${bar('tax')}${bar('audit')}</div>
        ${missingAll.length ? `<div style="margin-top:8px;font-size:.78rem;color:var(--danger);font-weight:700">${t('missing')}: ${missingAll.slice(0, 4).map(esc).join('، ')}${missingAll.length > 4 ? '…' : ''}</div>` : `<div style="margin-top:8px;font-size:.78rem;color:var(--primary-deep);font-weight:700">✅</div>`}
      </div>`;
    }).join('');
    const urgent = files.filter((f) => E.importanceOf(f) !== 'normal').slice(0, 6);
    shell(`
      <div class="section-title"><span class="st-ico">📊</span> ${t('boardTitle')}</div>
      ${rows || `<div class="empty-state"><div class="t">${t('emptyCompanies')}</div></div>`}
      <div class="section-title"><span class="st-ico">⭐</span> ${t('urgentFiles')}</div>
      <div class="notes-box">${urgent.length ? urgent.map((f) => `
        <div class="activity-row"><span class="ac-ico">${E.importanceOf(f) === 'urgent' ? '🔥' : '⭐'}</span><span>${esc(f.file_name)}</span><span class="ac-time">${t(f.section)}</span></div>`).join('') : `<div class="empty-state"><div class="t">—</div></div>`}</div>
      <div class="section-title"><span class="st-ico">🗓️</span> ${t('upcoming')}</div>
      <div class="notes-box">${rems.length ? rems.map((r) => `
        <div class="activity-row"><span class="ac-ico">${r.icon}</span><span>${esc(r.title)}</span><span class="ac-time">${r.days === 0 ? t('today') : t('daysLeft', { n: r.days })}</span></div>`).join('') : `<div class="empty-state"><div class="t">${t('noAppts')}</div></div>`}</div>`, 'board');
    bindGo();
  }

  // ---------- smart work center ----------
  async function work(shell, H) {
    const { DB, E, t, esc, toast } = H;
    const [companies, files, tasks, recs] = await Promise.all([
      H.loadCompanies(), DB.listFiles({}), DB.listTasks().catch(() => []), DB.listRecurring().catch(() => [])]);
    const now = new Date();
    const mKey = now.toISOString().slice(0, 7);
    const live = files.filter((f) => !f.deleted_at);
    const compName = (cid) => { const c = companies.find((x) => x.id === cid); return c ? c.name : ''; };

    // --- missing-information prediction: recurring due this month not uploaded + docs expiring within 30d ---
    const predicted = [];
    for (const r of recs) {
      const cname = r.company_id ? compName(r.company_id) : '';
      const hit = live.some((f) => (f.created_at || '').slice(0, 7) === mKey &&
        (!r.company_id || f.company_id === r.company_id) &&
        (E.norm(f.file_name).includes(E.norm(r.title).slice(0, 8)) || E.norm(r.title).includes(E.norm(f.file_name).slice(0, 8))));
      if (!hit && r.day_of_month >= now.getDate() - 3) predicted.push({ icon: '🔁', text: `${r.title}${cname ? ' — ' + cname : ''}`, why: `${t('recDay')} ${r.day_of_month}` });
    }
    for (const f of live) {
      const ex = f.meta && f.meta.extracted;
      if (!ex || !ex.dates) continue;
      for (const ds of ex.dates) {
        const m = ds.match(/(\d{1,2})[\/\-.](\d{1,2})[\/\-.](\d{2,4})/);
        if (!m) continue;
        let yr = +m[3]; if (yr < 100) yr += 2000;
        const days = Math.ceil((new Date(yr, +m[2] - 1, +m[1]) - now) / 86400000);
        if (days >= 0 && days <= 30) { predicted.push({ icon: '⏰', text: f.file_name, why: t('daysLeft', { n: days }) }); break; }
      }
    }

    // --- smart task creation from gaps: missing expected docs not already tasked ---
    const openTaskTitles = new Set(tasks.filter((x) => x.status === 'open').map((x) => E.norm(x.title)));
    const suggestions = [];
    for (const c of companies) {
      const comp = E.companyCompleteness(c.id, files);
      for (const sec of Object.keys(E.SECTIONS)) {
        for (const miss of comp[sec].missing.slice(0, 6)) {
          const title = `${miss} — ${c.name}`;
          if (!openTaskTitles.has(E.norm(title))) suggestions.push({ cid: c.id, title, sec });
        }
      }
    }

    // --- document quality checker: tiny files + scanned PDFs with no text layer ---
    const quality = [];
    for (const f of live) {
      if ((f.size_bytes || 0) > 0 && (f.size_bytes || 0) < 15360) quality.push({ f, issue: t('qTiny') });
      else if (((f.mime_type || '').includes('pdf') || f.file_name.toLowerCase().endsWith('.pdf')) && f.meta && f.meta.text_head !== undefined && !(f.meta.text_head || '').trim()) quality.push({ f, issue: t('qScan') });
    }

    // --- data consistency checker: conflicting tax numbers within one company + future dates ---
    const consist = [];
    for (const c of companies) {
      const taxSets = new Map();
      for (const f of live.filter((x) => x.company_id === c.id)) {
        const ex = f.meta && f.meta.extracted;
        if (!ex || !ex.taxNos) continue;
        for (const tn of ex.taxNos) { const k = E.normDigits(tn); if (k) taxSets.set(k, f.file_name); }
      }
      if (taxSets.size > 1) consist.push({ text: c.name, issue: t('cTaxConflict', { n: taxSets.size }) });
    }
    for (const f of live) {
      const ex = f.meta && f.meta.extracted;
      if (!ex || !ex.dates) continue;
      for (const ds of ex.dates) {
        const m = ds.match(/(\d{1,2})[\/\-.](\d{1,2})[\/\-.](\d{2,4})/);
        if (!m) continue;
        let yr = +m[3]; if (yr < 100) yr += 2000;
        const dt = new Date(yr, +m[2] - 1, +m[1]);
        if (dt - now > 370 * 86400000) { consist.push({ text: f.file_name, issue: t('cFutureDate', { d: ds }) }); break; }
      }
    }

    const openTasks = tasks.filter((x) => x.status === 'open');
    const doneTasks = tasks.filter((x) => x.status === 'done');
    shell(`
      <div class="section-title"><span class="st-ico">🧠</span> ${t('workTitle')}
        <button class="btn btn-sm btn-ghost" id="wk-sample">${t('sampleBtn')}</button></div>
      <div class="section-title" style="margin-top:6px"><span class="st-ico">🔮</span> ${t('predictedTitle')}</div>
      ${predicted.length ? `<div class="file-list">${predicted.slice(0, 10).map((p) => `
        <div class="reminder-row"><div class="rem-ico">${p.icon}</div>
        <div><div class="rem-title">${esc(p.text)}</div><div class="rem-date">${esc(p.why)}</div></div></div>`).join('')}</div>`
        : `<div class="empty-state"><div class="t">${t('noIssues')} ✓</div></div>`}
      <div class="section-title"><span class="st-ico">🪄</span> ${t('suggestedTasks')}</div>
      ${suggestions.length ? `<div class="file-list">${suggestions.slice(0, 12).map((s2, i2) => `
        <div class="reminder-row"><div class="rem-ico">📄</div>
        <div><div class="rem-title">${esc(s2.title)}</div><div class="rem-date">${t(s2.sec)}</div></div>
        <div class="actions"><button class="btn btn-sm btn-primary" data-sug="${i2}">${t('acceptTask')}</button></div></div>`).join('')}</div>`
        : `<div class="empty-state"><div class="t">${t('noIssues')} ✓</div></div>`}
      <div class="section-title"><span class="st-ico">✅</span> ${t('openTasks')} (${openTasks.length})</div>
      ${openTasks.length ? `<div class="file-list">${openTasks.map((tk) => `
        <div class="reminder-row"><div class="rem-ico">${tk.source === 'auto' ? '🪄' : '📌'}</div>
        <div><div class="rem-title">${esc(tk.title)}</div><div class="rem-date">${tk.company_id ? esc(compName(tk.company_id)) + ' · ' : ''}${H.fmtDate(tk.created_at)}</div></div>
        <div class="actions">
          <button class="icon-btn" data-done="${tk.id}" title="${t('taskDone')}">✔️</button>
          <button class="icon-btn danger" data-tdel="${tk.id}" title="${t('del')}">🗑</button>
        </div></div>`).join('')}</div>` : `<div class="empty-state"><div class="t">${t('noIssues')}</div></div>`}
      ${doneTasks.length ? `<details class="trash-zone"><summary>${t('doneTasks')} (${doneTasks.length})</summary>
        <div class="file-list">${doneTasks.slice(0, 20).map((tk) => `<div class="reminder-row" style="opacity:.6"><div class="rem-ico">✔️</div>
        <div><div class="rem-title" style="text-decoration:line-through">${esc(tk.title)}</div></div></div>`).join('')}</div></details>` : ''}
      <div class="section-title"><span class="st-ico">🔍</span> ${t('qualityTitle')} (${quality.length})</div>
      ${quality.length ? `<div class="file-list">${quality.slice(0, 10).map((q2) => `
        <div class="reminder-row"><div class="rem-ico">⚠️</div>
        <div><div class="rem-title">${esc(q2.f.file_name)}</div><div class="rem-date">${q2.issue} · ${esc(compName(q2.f.company_id))}</div></div></div>`).join('')}</div>`
        : `<div class="empty-state"><div class="t">${t('noIssues')} ✓</div></div>`}
      <div class="section-title"><span class="st-ico">🧭</span> ${t('consistTitle')} (${consist.length})</div>
      ${consist.length ? `<div class="file-list">${consist.slice(0, 10).map((c2) => `
        <div class="reminder-row"><div class="rem-ico">🧭</div>
        <div><div class="rem-title">${esc(c2.text)}</div><div class="rem-date">${c2.issue}</div></div></div>`).join('')}</div>`
        : `<div class="empty-state"><div class="t">${t('noIssues')} ✓</div></div>`}`, 'sections');
    document.getElementById('wk-sample').onclick = () => {
      if (!live.length) { toast(t('noFiles'), 'warn'); return; }
      const pool = live.slice();
      const picks = [];
      while (picks.length < Math.min(5, pool.length)) picks.push(pool.splice(Math.floor(Math.random() * pool.length), 1)[0]);
      H.openModal(`<h3>🎲 ${t('sampleTitle')}</h3>
        <div class="file-list">${picks.map((f) => `<div class="reminder-row"><div class="rem-ico">📄</div>
          <div><div class="rem-title">${esc(f.file_name)}</div><div class="rem-date">${esc(compName(f.company_id))} · ${t(f.section)} · ${H.fmtDate(f.created_at)}</div></div></div>`).join('')}</div>
        <div class="modal-actions"><button class="btn btn-ghost" id="smp-close">${t('close')}</button></div>`);
      document.getElementById('smp-close').onclick = H.closeModal;
    };
    document.querySelectorAll('[data-sug]').forEach((b) => b.onclick = async () => {
      const s2 = suggestions[+b.dataset.sug];
      try { await DB.addTask(s2.cid, s2.title, 'auto'); toast('✓', 'ok'); work(shell, H); } catch (e) { toast(e.message || String(e), 'warn'); }
    });
    document.querySelectorAll('[data-done]').forEach((b) => b.onclick = async () => {
      try { await DB.setTaskStatus(b.dataset.done, 'done'); toast('✓', 'ok'); work(shell, H); } catch (e) { toast(e.message || String(e), 'warn'); }
    });
    document.querySelectorAll('[data-tdel]').forEach((b) => b.onclick = async () => {
      try { await DB.delTask(b.dataset.tdel); toast('🗑', 'ok'); work(shell, H); } catch (e) { toast(e.message || String(e), 'warn'); }
    });
  }

  // ---------- notifications ----------
  async function notifications(shell, H) {
    const { DB, t, esc, toast } = H;
    const items = await DB.listNotifications(80);
    const ico = { upload: '⬆', approval_req: '✅', approval_done: '📋', info: '🔔' };
    shell(`
      <div class="section-title"><span class="st-ico">🔔</span> ${t('notifTitle')}
        <button class="btn btn-sm btn-ghost" id="nt-all">${t('markAllRead')}</button></div>
      ${items.length ? `<div class="file-list">${items.map((n) => `
        <div class="reminder-row ${n.is_read ? '' : 'notif-unread'}" data-nt="${n.id}" data-link="${esc(n.link || '')}">
          <div class="rem-ico">${ico[n.kind] || '🔔'}</div>
          <div><div class="rem-title">${esc(n.title)}</div><div class="rem-date">${n.body ? esc(n.body) + ' · ' : ''}${H.fmtDate(n.created_at)}</div></div>
        </div>`).join('')}</div>` : `<div class="empty-state"><div class="t">${t('notifEmpty')}</div></div>`}`, 'sections');
    document.getElementById('nt-all').onclick = async () => {
      await DB.markAllRead(); notifications(shell, H);
    };
    document.querySelectorAll('[data-nt]').forEach((r) => r.onclick = async () => {
      try { await DB.markRead(r.dataset.nt); } catch (e) { /* ignore */ }
      if (r.dataset.link) location.hash = r.dataset.link; else notifications(shell, H);
    });
  }

  // ---------- company comparison ----------
  async function compare(shell, H) {
    const { DB, E, t, esc } = H;
    const companies = await H.loadCompanies();
    const files = await DB.listFiles({});
    const q = location.hash.split('/');
    const a = q[2] || (companies[0] && companies[0].id) || '';
    const b = q[3] || (companies[1] && companies[1].id) || '';
    const card = (cid) => {
      const c = companies.find((x) => x.id === cid);
      if (!c) return `<div class="empty-state"><div class="t">?</div></div>`;
      const comp = E.companyCompleteness(cid, files);
      const mine = files.filter((f) => f.company_id === cid && !f.deleted_at);
      const secRow = (sec) => `<div class="cmp-line"><span>${t(sec)}</span><b>${mine.filter((f) => f.section === sec).length}</b></div>`;
      const missing = comp.founding.missing.length + comp.tax.missing.length + comp.audit.missing.length;
      return `<div class="cmp-card">
        <div class="cmp-name">🗂️ ${esc(c.name)}</div>
        <div class="cmp-big">${comp.pct}%</div>
        <div class="cmp-sub">${t('completeness')}</div>
        ${secRow('founding')}${secRow('tax')}${secRow('audit')}
        <div class="cmp-line"><span>${t('missingDocs')}</span><b>${missing}</b></div>
        <div class="cmp-line"><span>${t('filesCount', { n: mine.length })}</span></div>
      </div>`;
    };
    shell(`
      <div class="section-title"><span class="st-ico">⚖️</span> ${t('compareTitle')}</div>
      <div class="cmp-picks">
        <select class="input" id="cmp-a">${companies.map((c) => `<option value="${c.id}" ${c.id === a ? 'selected' : ''}>${esc(c.name)}</option>`).join('')}</select>
        <select class="input" id="cmp-b">${companies.map((c) => `<option value="${c.id}" ${c.id === b ? 'selected' : ''}>${esc(c.name)}</option>`).join('')}</select>
      </div>
      <div class="cmp-grid">${card(a)}${card(b)}</div>`, 'sections');
    const go = () => { location.hash = '#/compare/' + document.getElementById('cmp-a').value + '/' + document.getElementById('cmp-b').value; };
    document.getElementById('cmp-a').onchange = go;
    document.getElementById('cmp-b').onchange = go;
  }

  // ---------- monthly closing assistant ----------
  async function closing(shell, H) {
    const { DB, E, t, esc } = H;
    const companies = await H.loadCompanies();
    const files = await DB.listFiles({});
    const now = new Date();
    const mKey = now.toISOString().slice(0, 7);
    const monthName = now.toLocaleDateString(H.T.lang === 'ar' ? 'ar-EG' : 'en-GB', { month: 'long', year: 'numeric' });
    const card = (c) => {
      const mine = files.filter((f) => f.company_id === c.id && !f.deleted_at);
      const thisMonth = mine.filter((f) => (f.created_at || '').slice(0, 7) === mKey);
      const rows = Object.keys(E.SECTIONS).map((sec) => {
        const inSec = mine.filter((f) => f.section === sec);
        const inMonth = thisMonth.filter((f) => f.section === sec);
        return { sec, total: inSec.length, month: inMonth.length };
      });
      const done = rows.filter((r) => r.month > 0).length;
      return `<div class="cmp-card">
        <div class="cmp-name">🗂️ ${esc(c.name)}</div>
        ${rows.map((r) => `<div class="cmp-line"><span>${E.SECTIONS[r.sec].icon} ${t(r.sec)}</span>
          <b>${r.month > 0 ? '✅ ' + t('closingGot', { n: r.month }) : '⬜ ' + t('closingNone')}</b></div>`).join('')}
        <div class="progress" style="margin-top:10px"><div style="width:${Math.round((done / rows.length) * 100)}%"></div></div>
      </div>`;
    };
    shell(`
      <div class="section-title"><span class="st-ico">🧾</span> ${t('closingTitle')} — ${monthName}</div>
      <p class="call-note">${t('closingSub')}</p>
      ${companies.length ? `<div class="cmp-grid">${companies.map(card).join('')}</div>` : `<div class="empty-state"><div class="t">${t('noAppts')}</div></div>`}
      <div class="section-title"><span class="st-ico">📊</span> ${t('invSumTitle')}</div>
      <p class="call-note">${t('invSumSub')}</p>
      ${companies.length ? `<div class="field" style="max-width:320px"><select id="inv-comp" class="input"><option value="">${t('invPick')}</option>${companies.map((c) => `<option value="${c.id}">${esc(c.name)}</option>`).join('')}</select></div><div id="inv-out"></div>` : ''}`, 'sections');

    // ---------- monthly invoice summary ----------
    const invKw = /(فاتور|invoice|مبيعات|مشتريات|بيع|شراء|sales|purchas)/i;
    const invKindOf = (name) => /(مبيعات|بيع|sales)/i.test(name) ? 'sales' : (/(مشتريات|شراء|purchas)/i.test(name) ? 'purch' : 'other');
    const invAmountOf = (name) => {
      const m = name.replace(/[,٬]/g, '').match(/(\d+(?:\.\d+)?)/g);
      if (!m) return null;
      const nums = m.map(Number).filter((n) => n >= 10);
      return nums.length ? Math.max.apply(null, nums) : null;
    };
    const numLoc = (n) => n.toLocaleString(H.T.lang === 'ar' ? 'ar-EG' : 'en-GB');
    const runInv = async (cid) => {
      const out = document.getElementById('inv-out');
      if (!out) return;
      if (!cid) { out.innerHTML = ''; return; }
      const cand = files.filter((f) => f.company_id === cid && !f.deleted_at && (f.created_at || '').slice(0, 7) === mKey && invKw.test(f.file_name));
      if (!cand.length) { out.innerHTML = `<div class="empty-state"><div class="t">${t('invNone')}</div></div>`; return; }
      out.innerHTML = `<div class="empty-state"><div class="big">⏳</div></div>`;
      let aiFail = false;
      const ai = {};
      try {
        const sys = 'صنف كل ملف: مبيعات أو مشتريات أو أخرى، واستخرج المبلغ لو مكتوب في الاسم. اكتب سطرًا لكل ملف بالشكل: رقم|sales|purch|other|المبلغ أو - بدون أي شرح.';
        const list = cand.map((f, i) => (i + 1) + '. ' + f.file_name).join('\n');
        const txt = await Promise.race([
          window.Groq.chat(DB, [{ role: 'system', content: sys }, { role: 'user', content: list }], { maxTokens: 500 }),
          new Promise((_, rej) => setTimeout(() => rej(new Error('T')), 12000))
        ]);
        txt.split('\n').forEach((ln) => {
          const m = ln.match(/(\d+)\s*\|\s*(sales|purch|other)\s*\|\s*([\d.]+|-)/i);
          if (m) ai[+m[1]] = { kind: m[2].toLowerCase() === 'purch' ? 'purch' : (m[2].toLowerCase() === 'sales' ? 'sales' : 'other'), amount: m[3] === '-' ? null : +m[3] };
        });
      } catch (e) { aiFail = true; }
      const rows = cand.map((f, i) => {
        const meta = f.meta || {};
        const guess = ai[i + 1] || {};
        const kind = meta.inv_kind || guess.kind || invKindOf(f.file_name);
        const amount = meta.inv_amount != null ? meta.inv_amount : (guess.amount != null ? guess.amount : invAmountOf(f.file_name));
        return { f, kind, amount };
      });
      const render = () => {
        const tot = (k) => rows.filter((r) => r.kind === k && r.amount != null && r.amount !== '').reduce((n, r) => n + (+r.amount || 0), 0);
        out.innerHTML = `${aiFail ? `<div class="secure-note" style="margin-bottom:8px">⚠️ ${t('invAiFail')}</div>` : ''}
        <div class="cmp-grid" style="margin-bottom:10px">
          <div class="cmp-card"><div class="cmp-name">📈 ${t('invSales')}</div><div style="font-size:1.4rem;font-weight:800;color:var(--green,#16a34a)">${numLoc(tot('sales'))}</div></div>
          <div class="cmp-card"><div class="cmp-name">📉 ${t('invPurch')}</div><div style="font-size:1.4rem;font-weight:800;color:#dc2626">${numLoc(tot('purch'))}</div></div>
        </div>
        <div class="file-list">
        ${rows.map((r, i) => `<div class="reminder-row">
          <div class="rem-ico">🧾</div>
          <div><div class="rem-title" style="cursor:pointer;text-decoration:underline" data-inv-open="${i}">${esc(r.f.file_name)}</div></div>
          <select class="input" style="width:auto;padding:6px 10px;font-size:.8rem" data-inv-kind="${i}">
            <option value="sales"${r.kind === 'sales' ? ' selected' : ''}>${t('invSalesOne')}</option>
            <option value="purch"${r.kind === 'purch' ? ' selected' : ''}>${t('invPurchOne')}</option>
            <option value="other"${r.kind === 'other' ? ' selected' : ''}>${t('invOther')}</option>
          </select>
          <input class="input" style="width:110px;padding:6px 10px;font-size:.8rem" type="number" min="0" step="any" placeholder="${t('invAmountPh')}" value="${r.amount != null ? r.amount : ''}" data-inv-amt="${i}">
        </div>`).join('')}
        </div>
        <div class="call-note" style="margin-top:8px">${t('invNote')}</div>`;
        document.querySelectorAll('[data-inv-kind]').forEach((sel) => sel.onchange = () => {
          const r = rows[+sel.dataset.invKind]; r.kind = sel.value;
          DB.setFileMeta(r.f.id, { meta: { ...(r.f.meta || {}), inv_kind: r.kind, inv_amount: r.amount } }).catch(() => {});
          render();
        });
        document.querySelectorAll('[data-inv-amt]').forEach((inp) => inp.onchange = () => {
          const r = rows[+inp.dataset.invAmt]; r.amount = inp.value === '' ? null : +inp.value;
          DB.setFileMeta(r.f.id, { meta: { ...(r.f.meta || {}), inv_kind: r.kind, inv_amount: r.amount } }).catch(() => {});
          render();
        });
        document.querySelectorAll('[data-inv-open]').forEach((el) => el.onclick = async () => {
          const r = rows[+el.dataset.invOpen];
          try { const url = await DB.getFileUrl(r.f); window.open(url, '_blank'); } catch (e) { H.toast(e.message || String(e), 'warn'); }
        });
      };
      render();
    };
    const invSel = document.getElementById('inv-comp');
    if (invSel) invSel.onchange = () => runInv(invSel.value);
  }

  // ---------- financial calendar ----------
  async function calendar(shell, H) {
    const { DB, t, esc, toast } = H;
    const now = new Date();
    const yr = now.getFullYear(), mo = now.getMonth();
    const monthName = now.toLocaleDateString(H.T.lang === 'ar' ? 'ar-EG' : 'en-GB', { month: 'long', year: 'numeric' });
    const [appts, recs, companies] = await Promise.all([DB.listAppointments(), DB.listRecurring().catch(() => []), H.loadCompanies()]);
    const compName = (cid) => { const c = companies.find((x) => x.id === cid); return c ? c.name : ''; };
    const dim = new Date(yr, mo + 1, 0).getDate();
    const firstDow = new Date(yr, mo, 1).getDay(); // 0=Sun
    const byDay = {};
    const push = (d, html) => { (byDay[d] = byDay[d] || []).push(html); };
    for (const a of appts) {
      const dt = new Date(a.appt_date + 'T00:00:00');
      if (dt.getFullYear() === yr && dt.getMonth() === mo) push(dt.getDate(), `<div class="cal-ev cal-appt">📌 ${esc(a.title)}</div>`);
    }
    for (const r of recs) {
      if (r.day_of_month <= dim) push(r.day_of_month, `<div class="cal-ev cal-rec">🔁 ${esc(r.title)}${r.company_id ? ' · ' + esc(compName(r.company_id)) : ''}</div>`);
    }
    const cells = [];
    for (let i = 0; i < firstDow; i++) cells.push('<div class="cal-day cal-pad"></div>');
    for (let d = 1; d <= dim; d++) {
      const isToday = d === now.getDate();
      cells.push(`<div class="cal-day${isToday ? ' cal-today' : ''}"><div class="cal-num">${d}</div>${(byDay[d] || []).join('')}</div>`);
    }
    shell(`
      <div class="section-title"><span class="st-ico">📅</span> ${t('calTitle')} — ${monthName}
        <button class="btn btn-sm btn-primary" id="rec-add">${t('addRecurring')}</button></div>
      <div class="cal-grid">${cells.join('')}</div>
      <div class="section-title"><span class="st-ico">🔁</span> ${t('recurringDocs')}</div>
      <div class="file-list">${recs.length ? recs.map((r) => `
        <div class="reminder-row">
          <div class="rem-ico">🔁</div>
          <div><div class="rem-title">${esc(r.title)}</div><div class="rem-date">${t('recDay')} ${r.day_of_month}${r.company_id ? ' · ' + esc(compName(r.company_id)) : ' · ' + t('recAll')}</div></div>
          <div class="actions"><button class="icon-btn danger" data-rec-del="${r.id}" title="${t('del')}">🗑</button></div>
        </div>`).join('') : `<div class="empty-state"><div class="t">${t('noAppts')}</div></div>`}</div>`, 'sections');
    document.getElementById('rec-add').onclick = () => {
      H.openModal(`<h3>${t('addRecurring')}</h3>
        <div class="field"><label>${t('recTitle')}</label><input id="rc-title" class="input" type="text"></div>
        <div class="field"><label>${t('recDay')}</label><input id="rc-day" class="input" type="number" min="1" max="28" value="1"></div>
        <div class="field"><label>${t('recCompany')}</label><select id="rc-comp" class="input">
          <option value="">${t('recAll')}</option>
          ${companies.map((c) => `<option value="${c.id}">${esc(c.name)}</option>`).join('')}
        </select></div>
        <div class="modal-actions"><button class="btn btn-primary" id="rc-save">${t('save')}</button>
        <button class="btn btn-ghost" id="rc-cancel">${t('cancel')}</button></div>`);
      document.getElementById('rc-cancel').onclick = H.closeModal;
      document.getElementById('rc-save').onclick = async () => {
        const title = document.getElementById('rc-title').value.trim();
        const day = Math.min(28, Math.max(1, +document.getElementById('rc-day').value || 1));
        const cid = document.getElementById('rc-comp').value || null;
        if (!title) { toast(t('fillAll'), 'warn'); return; }
        await DB.addRecurring(cid, title, day, '');
        H.closeModal(); toast(t('saved'), 'ok'); calendar(shell, H);
      };
    };
    document.querySelectorAll('[data-rec-del]').forEach((b) => b.onclick = async () => {
      await DB.delRecurring(b.dataset.recDel);
      toast('🗑', 'ok'); calendar(shell, H);
    });
  }

  async function admin(shell, H) {
    const { DB, t, esc, toast } = H;
    let apprs = [];
    try { apprs = await DB.listPendingApprovals(); } catch (e) { /* ignore */ }
    let acts = [];
    try { acts = await DB.listActivity(60); } catch (e) { /* ignore */ }
    const fmtDT = (x) => new Date(x).toLocaleString(H.T.lang === 'ar' ? 'ar-EG' : 'en-GB', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
    const users = await DB.listUsers();
    const companies = await H.loadCompanies();
    const pending = users.filter((u) => u.status === 'pending');
    const others = users.filter((u) => u.status !== 'pending');
    const isOwner = H.S.user.role === 'admin';
    const isProtected = (u) => !!u.protected || u.id === H.S.user.id; // the original owner (Karma) and your own account can never be demoted or removed
    let sdRows = [];
    if (isOwner) { try { sdRows = await DB.listSignupData(); } catch (e) { sdRows = []; } }
    const nmOf = (u) => { if (!u) return ''; const sd = sdRows.find((r) => r.user_id === u.id); return u.full_name || (sd && sd.full_name) || (sd && sd.email) || u.id; };
    const badge = (u) => u.role === 'admin' ? `<span class="badge badge-admin">${t('adminRole')}</span>` : u.status === 'approved' ? `<span class="badge badge-approved">${t('approve')} ✓</span>` : `<span class="badge badge-rejected">${t('reject')}</span>`;
    const groqKey = await DB.getSetting('groq_key').catch(() => null);
    shell(`
      <details class="notes-box" style="padding:12px 16px">
        <summary style="cursor:pointer;font-weight:700;color:var(--navy)">⚙️ ${t('advSettings')}</summary>
        <div style="margin-top:10px">
          <div class="section-title" style="margin-top:4px"><span class="st-ico">🤖</span> ${t('aiSettings')}</div>
          <div style="font-size:.9rem;color:var(--muted);margin-bottom:8px">${groqKey ? t('aiKeySet') : t('aiKeyMissing')}</div>
          <div style="display:flex;gap:8px;flex-wrap:wrap">
            <input class="input" type="password" id="groq-key" placeholder="${t('aiKeyPh')}" autocomplete="off" style="flex:1;min-width:200px">
            <button class="btn btn-primary btn-sm" onclick="window.__groqSave()">${t('save')}</button>
          </div>
        </div>
      </details>
      <div class="section-title"><span class="st-ico">📋</span> ${t('auditTitle')} <button class="btn btn-sm btn-primary" id="audit-btn">${t('auditBtn')}</button></div>
      <div class="section-title"><span class="st-ico">🕵️</span> ${t('actLogTitle')}</div>
      <p class="call-note">${t('actLogSub')}</p>
      <div class="notes-box">${acts.length ? acts.map((a) => `
        <div class="activity-row"><span class="ac-ico">👤</span>
        <span><b>${esc(a.actor_name || '—')}</b> · ${esc(a.action)}</span>
        <span class="ac-time">${fmtDT(a.created_at)}</span></div>`).join('') : `<div class="empty-state"><div class="t">${t('actLogEmpty')}</div></div>`}
      </div>
      <div class="section-title"><span class="st-ico">✅</span> ${t('approvalsAdmin')} (${apprs.length})</div>
      <div class="file-list">${apprs.length ? apprs.map((a) => `
        <div class="user-row">
          <div class="info"><div class="nm">${esc((a.files && a.files.file_name) || '-')}</div>
          <div class="em">${esc(a.requested_by_name || '')}${a.note ? ' · ' + esc(a.note) : ''}</div></div>
          <div class="actions">
            <button class="btn btn-sm btn-primary" data-aa="${a.id}">${t('approve')}</button>
            <button class="btn btn-sm btn-danger" data-ar="${a.id}">${t('reject')}</button>
          </div>
        </div>`).join('') : `<div class="empty-state"><div class="t">${t('noApprovals')}</div></div>`}</div>
      <div class="section-title"><span class="st-ico">🛡️</span> ${t('adminPending')} (${pending.length})</div>
      <div class="file-list">${pending.length ? pending.map((u) => `
        <div class="user-row">
          <div class="info"><div class="nm">${esc(u.full_name || '-')}</div><div class="em">${esc(u.email)}</div></div>
          <div class="actions">
            <button class="btn btn-sm btn-primary" data-ap="${u.id}">${t('approve')}</button>
            <button class="btn btn-sm btn-danger" data-rj="${u.id}">${t('reject')}</button>
            ${isOwner ? `<button class="btn btn-sm btn-ghost" data-rmuser="${u.id}" data-nm="${esc(nmOf(u))}">🗑 ${t('removeUser')}</button>` : ''}
          </div>
        </div>`).join('') : `<div class="empty-state"><div class="t">✓</div></div>`}</div>
      <div class="section-title"><span class="st-ico">👥</span> ${t('adminUsers')}</div>
      <div class="file-list">${others.map((u) => `
        <div class="user-row">
          <div class="info"><div class="nm">${esc(u.full_name || '-')} ${badge(u)}</div><div class="em">${esc(u.email)}</div></div>
          <div class="actions">
            ${u.role !== 'admin' ? `<button class="btn btn-sm btn-ghost" data-access="${u.id}">${t('access')}</button>` : ''}
            ${isOwner && u.status === 'approved' && !isProtected(u) ? (u.role === 'admin'
              ? `<button class="btn btn-sm btn-ghost" data-rmowner="${u.id}" data-nm="${esc(nmOf(u))}">👑 ${t('removeCoOwner')}</button>`
              : `<button class="btn btn-sm btn-ghost" data-mkowner="${u.id}" data-nm="${esc(nmOf(u))}">👑 ${t('makeCoOwner')}</button>`) : ''}
          </div>
        </div>`).join('')}</div>`, 'admin');
    document.querySelectorAll('[data-aa]').forEach((b) => b.onclick = async () => {
      try {
        await DB.decideApproval(b.dataset.aa, 'approved', '');
        const a = apprs.find((x) => x.id === b.dataset.aa);
        await DB.logActivity(t('msgApprovalDone', { name: (a && a.files && a.files.file_name) || '' }), '');
        toast('✓', 'ok'); admin(shell, H);
      } catch (e) { toast(e.message || String(e), 'warn'); }
    });
    document.querySelectorAll('[data-ar]').forEach((b) => b.onclick = async () => {
      try {
        await DB.decideApproval(b.dataset.ar, 'rejected', '');
        toast('✓', 'ok'); admin(shell, H);
      } catch (e) { toast(e.message || String(e), 'warn'); }
    });
    document.querySelectorAll('[data-mkowner]').forEach((b) => b.onclick = () => {
      H.openModal(`<h3>👑 ${t('coOwnerTitle')}</h3>
        <p style="line-height:1.9">${t('coOwnerWarn', { name: esc(b.dataset.nm || '') })}</p>
        <div class="modal-actions"><button class="btn btn-primary" id="co-go">${t('coOwnerGo')}</button>
        <button class="btn btn-ghost" id="co-cancel">${t('cancel')}</button></div>`);
      document.getElementById('co-cancel').onclick = H.closeModal;
      document.getElementById('co-go').onclick = async () => {
        try {
          await DB.setUserRole(b.dataset.mkowner, 'admin', []);
          await DB.logActivity(t('coOwnerDone', { name: b.dataset.nm || '' }), '').catch(() => {});
          H.closeModal(); toast(t('coOwnerDone', { name: b.dataset.nm || '' }), 'ok'); admin(shell, H);
        } catch (e) { H.closeModal(); toast(e.message || String(e), 'warn'); }
      };
    });
    document.querySelectorAll('[data-rmowner]').forEach((b) => b.onclick = () => {
      H.openModal(`<h3>👑 ${t('removeCoOwner')}</h3>
        <p style="line-height:1.9">${t('removeCoOwnerWarn', { name: esc(b.dataset.nm || '') })}</p>
        <div class="modal-actions"><button class="btn btn-danger" id="rco-go">${t('removeCoOwner')}</button>
        <button class="btn btn-ghost" id="rco-cancel">${t('cancel')}</button></div>`);
      document.getElementById('rco-cancel').onclick = H.closeModal;
      document.getElementById('rco-go').onclick = async () => {
        try {
          await DB.setUserRole(b.dataset.rmowner, 'user', []);
          await DB.logActivity(t('removeCoOwnerDone', { name: b.dataset.nm || '' }), '').catch(() => {});
          H.closeModal(); toast(t('removeCoOwnerDone', { name: b.dataset.nm || '' }), 'ok'); admin(shell, H);
        } catch (e) { H.closeModal(); toast(e.message || String(e), 'warn'); }
      };
    });
    const ab = document.getElementById('audit-btn');
    if (ab) ab.onclick = async () => {
      try {
        let grants2 = [], logs2 = [], sd2 = [];
        try { grants2 = await DB.listGrants(); } catch (e) { /* ignore */ }
        try { logs2 = await DB.listIdViewLogs(); } catch (e) { /* ignore */ }
        try { sd2 = await DB.listSignupData(); } catch (e) { /* ignore */ }
        const nmOf2 = (u) => { if (!u) return '-'; const sd = sd2.find((r) => r.user_id === u.id); return u.full_name || (sd && sd.full_name) || (sd && sd.email) || u.id; };
        const act = grants2.filter((g) => !g.revoked_at && new Date(g.expires_at) > new Date());
        const ownerU = users.find((u) => u.role === 'admin');
        const assistants = users.filter((u) => u.role === 'assistant');
        const pend = users.filter((u) => u.status === 'pending');
        const L = [];
        L.push('📋 ' + t('auditTitle') + ' — ' + new Date().toLocaleString('en-GB'));
        L.push('');
        L.push(t('auditUsers') + ': ' + users.length + ' (' + t('adminPending') + ': ' + pend.length + ')');
        L.push(t('ownerRole') + ': ' + nmOf2(ownerU));
        L.push(t('assistantRole') + ': ' + (assistants.length ? assistants.map((u) => nmOf2(u) + ' [' + ((u.permissions || []).join(', ') || '-') + ']').join(' | ') : '-'));
        L.push(t('activeGrants') + ': ' + (act.length ? act.map((g) => { const gu = users.find((x) => x.id === g.grantee); return (gu ? nmOf2(gu) : g.grantee) + ' → ' + g.permission + ' ' + t('grantUntil') + ' ' + H.fmtDate(g.expires_at); }).join(' | ') : '-'));
        L.push(t('idViewsLog') + ': ' + logs2.length + (logs2.length ? ' — ' + logs2.slice(0, 10).map((l) => (l.viewer_name || '-') + ' ' + H.fmtDate(l.viewed_at)).join(' | ') : ''));
        const txt = L.join('\n');
        H.openModal(`<h3>📋 ${t('auditTitle')}</h3><pre style="white-space:pre-wrap;font-size:.85rem;background:#f8fafc;padding:12px;border-radius:10px;max-height:50vh;overflow:auto">${esc(txt)}</pre>
          <div class="modal-actions"><button class="btn btn-primary" id="audit-copy">${t('copyBtn')}</button>
          <button class="btn btn-ghost" id="audit-close">${t('close')}</button></div>`);
        document.getElementById('audit-close').onclick = H.closeModal;
        document.getElementById('audit-copy').onclick = async () => {
          try { await navigator.clipboard.writeText(txt); H.toast('✓', 'ok'); }
          catch (e) { const ta = document.createElement('textarea'); ta.value = txt; document.body.appendChild(ta); ta.select(); document.execCommand('copy'); ta.remove(); H.toast('✓', 'ok'); }
        };
      } catch (e) { H.toast(e.message || String(e), 'warn'); }
    };
    window.__groqSave = async () => {
      const k = document.getElementById('groq-key').value.trim();
      if (!k) return;
      await DB.setSetting('groq_key', k);
      toast(t('saved'), 'ok');
      admin(shell, H);
    };
    document.querySelectorAll('[data-ap]').forEach((b) => b.onclick = async () => {
      await DB.setUserStatus(b.dataset.ap, 'approved');
      const u = users.find((x) => x.id === b.dataset.ap);
      await DB.logActivity(t('msgApproved', { name: (u && u.full_name) || '' }), '');
      toast('✓', 'ok'); admin(shell, H);
    });
    document.querySelectorAll('[data-rj]').forEach((b) => b.onclick = async () => {
      await DB.setUserStatus(b.dataset.rj, 'rejected');
      toast('✓', 'ok'); admin(shell, H);
    });
    document.querySelectorAll('[data-access]').forEach((b) => b.onclick = async () => {
      const uid = b.dataset.access;
      const current = await DB.getUserAccess(uid);
      const all = current.length === 0;
      H.openModal(`<h3>${t('access')}</h3>
        <div class="field"><label><input type="checkbox" id="ac-all" ${all ? 'checked' : ''}> ${t('accessAll')}</label></div>
        <div id="ac-list" style="${all ? 'opacity:.4;pointer-events:none' : ''}">
          ${companies.map((c) => `<div class="field"><label><input type="checkbox" class="ac-c" value="${c.id}" ${current.includes(c.id) ? 'checked' : ''}> ${esc(c.name)}</label></div>`).join('')}
        </div>
        <div class="modal-actions"><button class="btn btn-primary" id="ac-save">${t('save')}</button>
        <button class="btn btn-ghost" id="ac-cancel">${t('cancel')}</button></div>`);
      document.getElementById('ac-all').onchange = (e) => {
        document.getElementById('ac-list').style.opacity = e.target.checked ? '.4' : '1';
        document.getElementById('ac-list').style.pointerEvents = e.target.checked ? 'none' : 'auto';
      };
      document.getElementById('ac-save').onclick = async () => {
        const allChecked = document.getElementById('ac-all').checked;
        const ids = allChecked ? [] : [...document.querySelectorAll('.ac-c:checked')].map((x) => x.value);
        await DB.setUserAccess(uid, ids);
        H.closeModal(); toast(t('saved'), 'ok');
      };
      document.getElementById('ac-cancel').onclick = H.closeModal;
    });
  }


  async function employees(shell, H) {
    const { DB, t, esc, toast } = H;
    const isOwner = H.S.user.role === 'admin';
    const isProtected = (u) => !!u.protected || u.id === H.S.user.id; // the original owner (Karma) and your own account can never be demoted or removed from the team page
    const users = await DB.listUsers();
    let grants = [], sdRows = [];
    if (isOwner) { try { grants = await DB.listGrants(); } catch (e) { grants = []; } try { sdRows = await DB.listSignupData(); } catch (e) { sdRows = []; } }
    const nmOf = (u) => { if (!u) return ''; const sd = sdRows.find((r) => r.user_id === u.id); return u.full_name || (sd && sd.full_name) || (sd && sd.email) || u.id; };
    const activeGrants = grants.filter((g) => !g.revoked_at && new Date(g.expires_at) > new Date());
    const owners = users.filter((u) => u.role === 'admin');
    const emps = users.filter((u) => u.role !== 'admin');
    const pending = emps.filter((u) => u.status === 'pending');
    const active = emps.filter((u) => u.status !== 'pending');
    const badge = (u) => u.role === 'assistant'
      ? `<span class="badge badge-admin">🤝 ${t('assistantRole')}</span>`
      : u.status === 'approved' ? `<span class="badge badge-approved">${t('approve')} ✓</span>` : `<span class="badge badge-rejected">${t('reject')}</span>`;
    shell(`
      ${owners.map((o) => `<div class="user-row owner-row">
        <div class="info"><div class="nm">${esc(nmOf(o) || '-')} <span class="badge badge-admin">👑 ${o.gender === 'male' ? t('ownerRoleM') : t('ownerRole')}</span></div><div class="em">${esc(o.email || '')}</div></div>
        ${isOwner && !isProtected(o) ? `<div class="actions"><button class="btn btn-sm btn-ghost" data-rmowner="${o.id}" data-nm="${esc(nmOf(o))}">👑 ${t('removeCoOwner')}</button></div>` : ''}
      </div>`).join('')}
      ${isOwner ? `<div class="section-title"><span class="st-ico">➕</span> ${t('addEmployee')}
        <button class="btn btn-sm btn-primary" id="emp-add">${t('addEmployee')}</button></div>` : ''}
      <div class="section-title"><span class="st-ico">⏳</span> ${t('adminPending')} (${pending.length})</div>
      <div class="file-list">${pending.length ? pending.map((u) => `
        <div class="user-row">
          <div class="info"><div class="nm">${esc(u.full_name || '-')} <span class="badge badge-pending">⏳</span></div><div class="em">${esc(u.email)}</div></div>
          <div class="actions">
            <button class="btn btn-sm btn-primary" data-ap="${u.id}">${t('approve')}</button>
            <button class="btn btn-sm btn-danger" data-rj="${u.id}">${t('reject')}</button>
          </div>
        </div>`).join('') : `<div class="empty-state"><div class="t">✓</div></div>`}</div>
      <div class="section-title"><span class="st-ico">👥</span> ${t('navEmployees')} (${active.length})</div>
      <div class="file-list">${active.length ? active.map((u) => `
        <div class="user-row">
          <div class="info"><div class="nm">${esc(u.full_name || '-')} ${badge(u)}</div><div class="em">${esc(u.email)}</div></div>
          <div class="actions">
            ${isOwner && u.status === 'approved' && !isProtected(u) ? (u.role === 'admin'
              ? `<button class="btn btn-sm btn-ghost" data-rmowner="${u.id}" data-nm="${esc(nmOf(u))}">👑 ${t('removeCoOwner')}</button>`
              : u.role === 'assistant'
              ? `<button class="btn btn-sm btn-ghost" data-perms="${u.id}">${t('permsBtn')}</button>
                 <button class="btn btn-sm btn-ghost" data-tg-temp="${u.id}">⏳ ${t('tempGrant')}</button>
                 <button class="btn btn-sm btn-ghost" data-rmassist="${u.id}">${t('removeAssistant')}</button>
                 <button class="btn btn-sm btn-ghost" data-mkowner="${u.id}" data-nm="${esc(nmOf(u))}">👑 ${t('makeCoOwner')}</button>`
              : `<button class="btn btn-sm btn-ghost" data-perms="${u.id}">${t('permsBtn')}</button>
                 <button class="btn btn-sm btn-ghost" data-mkassist="${u.id}">${t('makeAssistant')}</button>
                 <button class="btn btn-sm btn-ghost" data-mkowner="${u.id}" data-nm="${esc(nmOf(u))}">👑 ${t('makeCoOwner')}</button>`) : ''}
            ${isOwner && !isProtected(u) ? `<button class="btn btn-sm btn-ghost" data-act-log="${u.id}">${t('empActivity')}</button>
            <button class="btn btn-sm btn-ghost" data-rmuser="${u.id}" data-nm="${esc(nmOf(u))}">🗑 ${t('removeUser')}</button>` : ''}
          </div>
        </div>
        ${isOwner ? `<div id="emp-log-${u.id}" class="notes-box" style="display:none"></div>` : ''}`).join('') : `<div class="empty-state"><div class="t">${t('noEmployees')}</div></div>`}</div>
      ${isOwner ? `<div class="section-title"><span class="st-ico">⏳</span> ${t('activeGrants')} (${activeGrants.length})</div>
      <div class="file-list">${activeGrants.length ? activeGrants.map((g) => { const gu = users.find((x) => x.id === g.grantee); return `
        <div class="user-row">
          <div class="info"><div class="nm">${esc(gu ? nmOf(gu) : g.grantee)} <span class="badge badge-pending">🪪</span></div><div class="em">${t('grantUntil')} ${H.fmtDate(g.expires_at)}</div></div>
          <div class="actions"><button class="btn btn-sm btn-danger" data-rg="${g.id}">${t('grantRevoke')}</button></div>
        </div>`; }).join('') : `<div class="empty-state"><div class="t">${t('noGrants')}</div></div>`}</div>` : ''}`, 'employees');

    if (isOwner) {
      document.getElementById('emp-add').onclick = () => {
        H.openModal(`<h3>${t('addEmployee')}</h3>
          <div class="field"><label>${t('fullName')}</label><input id="em-name" class="input" type="text"></div>
          <div class="field"><label>${t('email')}</label><input id="em-email" class="input" type="email" dir="ltr"></div>
          <div class="field"><label>${t('password')}</label><input id="em-pass" class="input" type="password" dir="ltr"></div>
          <div class="modal-actions"><button class="btn btn-primary" id="em-save">${t('save')}</button>
          <button class="btn btn-ghost" id="em-cancel">${t('cancel')}</button></div>`);
        document.getElementById('em-cancel').onclick = H.closeModal;
        document.getElementById('em-save').onclick = async () => {
          const nm = document.getElementById('em-name').value.trim();
          const em = document.getElementById('em-email').value.trim();
          const pw = document.getElementById('em-pass').value;
          if (!nm || !em || pw.length < 6) { toast(t('fillAll'), 'warn'); return; }
          try {
            await DB.addEmployee(em, pw, nm);
            H.closeModal(); toast(t('msgEmployeeAdded'), 'ok'); employees(shell, H);
          } catch (e) { toast(e.message || String(e), 'warn'); }
        };
      };
      document.querySelectorAll('[data-mkassist]').forEach((b) => b.onclick = async () => {
        try {
          await DB.setUserRole(b.dataset.mkassist, 'assistant', ['approve_users']);
          const u = users.find((x) => x.id === b.dataset.mkassist);
          await DB.logActivity(t('msgAssistantSet', { name: (u && u.full_name) || '' }), '');
          toast('✓', 'ok'); employees(shell, H);
        } catch (e) { toast(e.message || String(e), 'warn'); }
      });
      document.querySelectorAll('[data-perms]').forEach((b) => b.onclick = () => {
        const u = users.find((x) => x.id === b.dataset.perms);
        if (!u) return;
        const perms = (u.permissions || []);
        const boxes = [['view_ids', t('permViewIds')], ['share_links', t('permShareLinks')], ['no_download', t('permNoDownload')]];
        H.openModal(`<h3>${t('permsTitle', { name: esc(nmOf(u)) })}</h3>
          <div class="tx-list">${boxes.map(([k, label]) => `<label class="chk-row"><input type="checkbox" class="pm-cb" value="${k}" ${perms.indexOf(k) !== -1 ? 'checked' : ''}> <span>${label}</span></label>`).join('')}</div>
          <div class="modal-actions"><button class="btn btn-primary" id="pm-save">${t('save')}</button>
          <button class="btn btn-ghost" id="pm-cancel">${t('cancel')}</button></div>`);
        document.getElementById('pm-cancel').onclick = H.closeModal;
        document.getElementById('pm-save').onclick = async () => {
          const next = [...document.querySelectorAll('.pm-cb:checked')].map((x) => x.value);
          const base = (u.role === 'assistant' && next.indexOf('approve_users') === -1 && (u.permissions || []).indexOf('approve_users') !== -1) ? ['approve_users', ...next] : next;
          try {
            await DB.setUserRole(u.id, u.role, base);
            await DB.logActivity(t('permsTitle', { name: nmOf(u) }), base.join(', ') || '-').catch(() => {});
            H.closeModal(); toast(t('permsSaved'), 'ok'); employees(shell, H);
          } catch (e) { toast(e.message || String(e), 'warn'); }
        };
      });
      document.querySelectorAll('[data-rmuser]').forEach((b) => b.onclick = () => {
        const nm = b.dataset.nm || '';
        H.openModal(`<h3>🗑 ${t('removeUserTitle')}</h3>
          <div class="secure-note" style="margin-bottom:12px">⚠️ ${t('removeUserWarn', { name: esc(nm) })}</div>
          <div class="modal-actions"><button class="btn btn-danger" id="rm-go">${t('removeUserGo')}</button>
          <button class="btn btn-ghost" id="rm-cancel">${t('cancel')}</button></div>`);
        document.getElementById('rm-cancel').onclick = H.closeModal;
        document.getElementById('rm-go').onclick = async () => {
          try {
            await DB.deleteUser(b.dataset.rmuser);
            await DB.logActivity(t('removeUserDone', { name: nm }), '');
            H.closeModal(); toast(t('removeUserDone', { name: nm }), 'ok'); employees(shell, H);
          } catch (e) { toast(e.message || String(e), 'warn'); }
        };
      });
      document.querySelectorAll('[data-tg-temp]').forEach((b) => b.onclick = () => {
        const u = users.find((x) => x.id === b.dataset.tgTemp);
        H.openModal(`<h3>⏳ ${t('tempGrantTitle')}</h3>
          <div style="margin-bottom:10px;color:var(--muted)">${t('tempGrantFor', { name: esc(u ? nmOf(u) : '') })}</div>
          <div class="modal-actions" style="flex-direction:column;gap:8px">
            <button class="btn btn-primary" data-dur="24">${t('dur24')}</button>
            <button class="btn btn-primary" data-dur="72">${t('dur72')}</button>
            <button class="btn btn-primary" data-dur="168">${t('dur168')}</button>
            <button class="btn btn-ghost" id="tg-cancel">${t('cancel')}</button>
          </div>`);
        document.getElementById('tg-cancel').onclick = H.closeModal;
        document.querySelectorAll('[data-dur]').forEach((db2) => db2.onclick = async () => {
          try {
            await DB.grantTemp(b.dataset.tgTemp, 'view_ids', Number(db2.dataset.dur));
            await DB.logActivity(t('tempGrantTitle') + ': ' + (u ? nmOf(u) : '') + ' (' + db2.dataset.dur + 'h)', '');
            H.closeModal(); toast('✓', 'ok'); employees(shell, H);
          } catch (e) { toast(e.message || String(e), 'warn'); }
        });
      });
      document.querySelectorAll('[data-rg]').forEach((b) => b.onclick = async () => {
        try { await DB.revokeGrant(b.dataset.rg); toast('✓', 'ok'); employees(shell, H); }
        catch (e) { toast(e.message || String(e), 'warn'); }
      });
      document.querySelectorAll('[data-mkowner]').forEach((b) => b.onclick = () => {
        H.openModal(`<h3>👑 ${t('coOwnerTitle')}</h3>
          <p style="line-height:1.9">${t('coOwnerWarn', { name: esc(b.dataset.nm || '') })}</p>
          <div class="modal-actions"><button class="btn btn-primary" id="co-go">${t('coOwnerGo')}</button>
          <button class="btn btn-ghost" id="co-cancel">${t('cancel')}</button></div>`);
        document.getElementById('co-cancel').onclick = H.closeModal;
        document.getElementById('co-go').onclick = async () => {
          try {
            await DB.setUserRole(b.dataset.mkowner, 'admin', []);
            await DB.logActivity(t('coOwnerDone', { name: b.dataset.nm || '' }), '').catch(() => {});
            H.closeModal(); toast(t('coOwnerDone', { name: b.dataset.nm || '' }), 'ok'); employees(shell, H);
          } catch (e) { H.closeModal(); toast(e.message || String(e), 'warn'); }
        };
      });
      document.querySelectorAll('[data-rmowner]').forEach((b) => b.onclick = () => {
        H.openModal(`<h3>👑 ${t('removeCoOwner')}</h3>
          <p style="line-height:1.9">${t('removeCoOwnerWarn', { name: esc(b.dataset.nm || '') })}</p>
          <div class="modal-actions"><button class="btn btn-danger" id="rco-go">${t('removeCoOwner')}</button>
          <button class="btn btn-ghost" id="rco-cancel">${t('cancel')}</button></div>`);
        document.getElementById('rco-cancel').onclick = H.closeModal;
        document.getElementById('rco-go').onclick = async () => {
          try {
            await DB.setUserRole(b.dataset.rmowner, 'user', []);
            await DB.logActivity(t('removeCoOwnerDone', { name: b.dataset.nm || '' }), '').catch(() => {});
            H.closeModal(); toast(t('removeCoOwnerDone', { name: b.dataset.nm || '' }), 'ok'); employees(shell, H);
          } catch (e) { H.closeModal(); toast(e.message || String(e), 'warn'); }
        };
      });
      document.querySelectorAll('[data-rmassist]').forEach((b) => b.onclick = async () => {
        try {
          await DB.setUserRole(b.dataset.rmassist, 'user', []);
          const u = users.find((x) => x.id === b.dataset.rmassist);
          await DB.logActivity(t('msgAssistantRemoved', { name: (u && u.full_name) || '' }), '');
          toast('✓', 'ok'); employees(shell, H);
        } catch (e) { toast(e.message || String(e), 'warn'); }
      });
      document.querySelectorAll('[data-act-log]').forEach((b) => b.onclick = async () => {
        const box = document.getElementById('emp-log-' + b.dataset.actLog);
        if (box.style.display === 'none') {
          box.style.display = '';
          box.innerHTML = `<div class="empty-state"><div class="t">…</div></div>`;
          const rows = await DB.activityFor(b.dataset.actLog, 50);
          box.innerHTML = rows.length ? rows.map((a) => `
            <div class="activity-row"><span class="ac-ico">•</span><span>${esc(a.action)}${a.detail ? ' — ' + esc(a.detail) : ''}</span><span class="ac-time">${H.fmtDate(a.created_at)}</span></div>`).join('')
            : `<div class="empty-state"><div class="t">${t('noActivity')}</div></div>`;
        } else { box.style.display = 'none'; }
      });
    }
    document.querySelectorAll('[data-ap]').forEach((b) => b.onclick = async () => {
      try {
        await DB.setUserStatus(b.dataset.ap, 'approved');
        const u = emps.find((x) => x.id === b.dataset.ap);
        await DB.logActivity(t('msgApproved', { name: (u && u.full_name) || '' }), '');
        toast('✓', 'ok'); employees(shell, H);
      } catch (e) { toast(e.message || String(e), 'warn'); }
    });
    document.querySelectorAll('[data-rj]').forEach((b) => b.onclick = async () => {
      try {
        await DB.setUserStatus(b.dataset.rj, 'rejected');
        toast('✓', 'ok'); employees(shell, H);
      } catch (e) { toast(e.message || String(e), 'warn'); }
    });
  }

  function linkify(raw, esc) {
    const re = /(https?:\/\/[^\s<>"']+)/g;
    let out = '', lastIdx = 0, mm;
    while ((mm = re.exec(raw)) !== null) {
      out += esc(raw.slice(lastIdx, mm.index));
      const u = mm[1];
      out += `<a class="wa-link" href="${esc(u)}" target="_blank" rel="noopener">${esc(u.length > 42 ? u.slice(0, 40) + '…' : u)}</a>`;
      lastIdx = mm.index + u.length;
    }
    out += esc(raw.slice(lastIdx));
    return out;
  }

  function presenceText(lastSeen, t) {
    if (!lastSeen) return '';
    const ms = Date.parse(lastSeen);
    if (!ms) return '';
    const diff = Date.now() - ms;
    if (diff < 120000) return t('online');
    const d = (lastSeen || '').slice(0, 10);
    const today = new Date().toISOString().slice(0, 10);
    const yest = new Date(Date.now() - 86400000).toISOString().slice(0, 10);
    const time = new Date(ms).toLocaleTimeString('ar-EG', { hour: '2-digit', minute: '2-digit' });
    if (d === today) return t('lastSeen') + ' ' + time;
    if (d === yest) return t('lastSeen') + ' ' + t('yesterday') + ' ' + time;
    return t('lastSeen') + ' ' + new Date(ms).toLocaleDateString('ar-EG', { day: 'numeric', month: 'short' });
  }

  async function dm(shell, H) {
    // WhatsApp-style chat home: group entry + DM entries, avatars, previews, unread badges
    const { DB, t, esc, toast } = H;
    let items = [];
    try { items = await DB.listChatHome(); } catch (e) { toast(e.message || String(e), 'warn'); }
    const prefs0 = (H.S.user && H.S.user.chatPrefs) || {};
    const pinned = new Set(prefs0.pinned || []);
    const muted = Object.assign({}, prefs0.muted || {});
    const savePrefs = async () => {
      const p2 = Object.assign({}, (H.S.user && H.S.user.chatPrefs) || {}, { pinned: [...pinned], muted });
      H.S.user.chatPrefs = p2;
      try { await DB.setChatPrefs(p2); } catch (e) { /* ignore */ }
    };
    items = [...items].sort((a, b) => (pinned.has(b.id) ? 1 : 0) - (pinned.has(a.id) ? 1 : 0));
    const rows = items.map((it) => {
      const last = it.last ? (it.last.kind === 'text' ? it.last.body : it.last.kind === 'image' ? '📷 ' + t('attachPhoto') : it.last.kind === 'voice' ? '🎙️ ' + t('voiceMsg') : '🌟 ' + t('stickers')) : '';
      const pinIco = pinned.has(it.id) ? ' <span class="dm-pin">📌</span>' : '';
      const muteIco = muted[it.id] ? ' <span class="dm-mute">🔇</span>' : '';
      const unread = it.unread ? `<span class="unread-badge${muted[it.id] ? ' muted' : ''}">${it.unread > 99 ? '99+' : it.unread}</span>` : '';
      const ava = it.avatar ? `<span class="dm-ava" data-ava="${esc(it.avatar)}">👤</span>` : `<span class="dm-ava">${it.kind === 'group' ? '👥' : '👤'}</span>`;
      const sub = it.kind === 'dm' ? `<span class="dm-presence">${esc(presenceText(it.lastSeen, t))}</span>` : '';
      const time = it.last ? `<span class="dm-time">${esc(H.fmtTime(it.last.created_at))}</span>` : '';
      return `<button class="dm-row" data-kind="${it.kind}" data-id="${esc(it.id)}">
        ${ava}
        <span class="dm-main"><span class="dm-name">${esc(it.kind === 'group' ? t('chatTitle') : it.name)}${pinIco}${muteIco}</span><span class="dm-last">${esc(String(last).slice(0, 60))}</span>${sub}</span>
        <span class="dm-side">${time}${unread}</span>
      </button>`;
    }).join('');
    shell(`
      <div class="wa-list-head">
        <div class="wa-head-row">
          <button class="wa-ios-back" onclick="location.hash='#/sections'" title="${t('back')}">›</button>
          <span style="flex:1"></span>
          <button class="dm-ava me-ava" id="me-ava" title="${t('setAvatar')}">👤</button>
          <button class="icon-btn wa-ios-act" id="dm-starred" title="${t('starredTitle')}">⭐</button>
          <button class="icon-btn wa-ios-act" id="dm-new" title="${t('newChat')}">✎</button>
        </div>
        <div class="wa-list-title">${t('chats')}</div>
      </div>
      <div class="dm-list">${rows || `<div class="empty-state"><div class="t">${t('dmEmpty')}</div></div>`}</div>
      <input type="file" id="me-ava-in" accept="image/*" style="display:none">`, 'sections', { full: true });
    if (H.S.user && H.S.user.avatar) {
      DB.getFileUrl({ storage_path: H.S.user.avatar }).then((url) => {
        const el = document.getElementById('me-ava');
        if (el) el.innerHTML = `<img src="${url}" alt="">`;
      }).catch(() => {});
    }
    document.getElementById('me-ava').onclick = () => document.getElementById('me-ava-in').click();
    document.getElementById('me-ava-in').onchange = async (e) => {
      const f = e.target.files && e.target.files[0];
      e.target.value = '';
      if (!f) return;
      try {
        const ext = (f.name.split('.').pop() || 'jpg').toLowerCase();
        const path = await DB.uploadChatFile(f, 'avatars', ext, f.type);
        await DB.setAvatar(path);
        H.S.user.avatar = path;
        document.getElementById('me-ava').innerHTML = `<img src="${URL.createObjectURL(f)}" alt="">`;
        toast(t('saved') + ' ✓', 'ok');
      } catch (e2) { toast(e2.message || String(e2), 'warn'); }
    };
    document.querySelectorAll('.dm-row').forEach((b) => {
      b.onclick = () => { location.hash = b.dataset.kind === 'group' ? '#/room/group' : '#/room/' + b.dataset.id; };
      const rowMenu = (x, y) => {
        const id = b.dataset.id;
        const isPinned = pinned.has(id);
        const isMuted = !!muted[id];
        const old = document.getElementById('msg-menu'); if (old) old.remove();
        const menu = document.createElement('div');
        menu.id = 'msg-menu'; menu.className = 'msg-menu';
        menu.innerHTML = `<button data-act="pin">${isPinned ? '📌 ' + t('unpin') : '📌 ' + t('pin')}</button><button data-act="mute">${isMuted ? '🔔 ' + t('unmute') : '🔇 ' + t('mute')}</button>`;
        menu.style.left = Math.min(x, innerWidth - 180) + 'px';
        menu.style.top = Math.min(y, innerHeight - 160) + 'px';
        document.body.appendChild(menu);
        menu.querySelectorAll('button').forEach((btn) => btn.onclick = async (ev) => {
          ev.stopPropagation(); menu.remove();
          if (btn.dataset.act === 'pin') { if (pinned.has(id)) pinned.delete(id); else pinned.add(id); }
          else { if (muted[id]) delete muted[id]; else muted[id] = true; }
          await savePrefs();
          dm(shell, H);
        });
        setTimeout(() => document.addEventListener('click', () => menu.remove(), { once: true }), 10);
      };
      b.addEventListener('contextmenu', (e) => { e.preventDefault(); rowMenu(e.clientX, e.clientY); });
      let lpt = null;
      b.addEventListener('touchstart', (e) => { const tc = e.touches[0]; lpt = setTimeout(() => { e.preventDefault(); rowMenu(tc.clientX, tc.clientY); }, 500); }, { passive: false });
      b.addEventListener('touchend', () => clearTimeout(lpt));
      b.addEventListener('touchmove', () => clearTimeout(lpt));
    });
    document.getElementById('dm-starred').onclick = async () => {
      let list = [];
      try { list = await DB.listStarred(); } catch (e) { /* ignore */ }
      const html = list.filter((m) => !m.deleted).map((m) => {
        const body = m.kind === 'text' ? m.body : m.kind === 'image' ? '📷 ' + t('attachPhoto') : m.kind === 'voice' ? '🎙️ ' + t('voiceMsg') : '🌟 ' + t('stickers');
        return `<button class="dm-row star-jump" data-tid="${m.thread_id || 'group'}"><span class="dm-ava">⭐</span><span class="dm-main"><span class="dm-name">${esc(m.sender_name || '')}</span><span class="dm-last">${esc(String(body || '').slice(0, 60))}</span></span></button>`;
      }).join('') || `<div class="empty-state"><div class="t">${t('dmEmpty')}</div></div>`;
      H.openModal(`<h3>${t('starredTitle')}</h3>` + html);
      document.querySelectorAll('.star-jump').forEach((b2) => {
        b2.onclick = () => { H.closeModal(); location.hash = b2.dataset.tid === 'group' ? '#/room/group' : '#/room/' + b2.dataset.tid; };
      });
    };
    items.forEach(async (it) => {
      if (!it.avatar) return;
      try {
        const url = await DB.getFileUrl({ storage_path: it.avatar });
        const el = document.querySelector(`.dm-row[data-id="${it.id}"] .dm-ava`);
        if (el) el.innerHTML = `<img src="${url}" alt="">`;
      } catch (e) { /* ignore */ }
    });
    document.getElementById('dm-new').onclick = async () => {
      try {
        const members = (await DB.listMembers()).filter((m) => m.id !== H.S.user.id);
        if (!members.length) { toast(t('dmEmpty'), 'warn'); return; }
        H.openModal(`<h3>${t('dmPick')}</h3>` + members.map((m) => `<button class="dm-row dm-pick" data-uid="${m.id}"><span class="dm-ava">👤</span><span class="dm-main"><span class="dm-name">${esc(m.full_name)}</span></span></button>`).join(''));
        document.querySelectorAll('.dm-pick').forEach((b) => {
          b.onclick = async () => {
            try {
              const tid = await DB.getOrCreateThread(b.dataset.uid);
              H.closeModal();
              location.hash = '#/room/' + tid;
            } catch (e) { toast(e.message || String(e), 'warn'); }
          };
        });
      } catch (e) { toast(e.message || String(e), 'warn'); }
    };
  }

  async function chat(shell, H, threadId, threadTitle) {
    const { DB, t, esc, toast, openModal, closeModal, confirmModal } = H;
    const myId = H.S.user.id;
    let live = true;
    if (threadId && !threadTitle) {
      try {
        const mine = await DB.listThreads();
        const th = mine.find((x) => x.id === threadId);
        if (th) threadTitle = th.otherName;
      } catch (e) { /* title optional */ }
    }
    const rtoken = (window.__chatRt = (window.__chatRt || 0) + 1);
    const rxOf = (m) => JSON.stringify(m.reactions || {});
    const reactionsHtml = (m) => {
      const r = m.reactions || {};
      const chips = Object.keys(r).filter((e) => (r[e] || []).length).map((e) => {
        const n = r[e].length; const mine = r[e].includes(myId);
        return `<button class="rx-chip${mine ? ' mine' : ''}" data-rx="${m.id}" data-e="${esc(e)}">${esc(e)}${n > 1 ? ' ' + n : ''}</button>`;
      }).join('');
      return `<div class="rx-row" data-rxrow="${m.id}">${chips}<button class="rx-add" data-rxadd="${m.id}">😊</button></div>`;
    };
    const msgHtml = async (m) => {
      const mine = m.sender === myId;
      let content = '';
      let bare = false;
      if (m.kind === 'voice' && m.audio_path) {
        const url = await DB.getFileUrl({ storage_path: m.audio_path });
        content = `<audio controls preload="none" src="${url}" style="max-width:220px"></audio>`;
      } else if (m.kind === 'image' && m.audio_path) {
        const url = await DB.getFileUrl({ storage_path: m.audio_path });
        content = `<img class="chat-img" src="${url}" loading="lazy" alt="">`;
      } else if (m.kind === 'sticker') {
        bare = true;
        if (m.audio_path) {
          const url = await DB.getFileUrl({ storage_path: m.audio_path });
          content = `<img class="chat-sticker" src="${url}" loading="lazy" alt="">`;
        } else {
          content = `<div class="chat-sticker-emoji">${esc(m.body)}</div>`;
        }
      } else content = linkify(m.body || '', esc);
      const ts = Date.parse(m.created_at) || 0;
      const day = (m.created_at || '').slice(0, 10);
      if (m.deleted || m.kind === 'deleted') {
        return `<div class="chat-row ${mine ? 'mine' : ''}" data-mid="${m.id}" data-ts="${ts}" data-day="${day}">
          <div class="wa-bubble wa-deleted">🚫 ${t('deletedMsg')}</div>
        </div>`;
      }
      const readMark = mine && threadId && otherReadMs && otherReadMs >= ts;
      const ticks = mine ? `<span class="wa-ticks${readMark ? ' read' : ''}">${readMark || !threadId ? '✓✓' : '✓'}</span>` : '';
      const editedMark = m.edited_at ? ` <span class="wa-edited">${t('edited')}</span>` : '';
      const starMark = starIds.has(m.id) ? '<span class="wa-star">⭐</span>' : '';
      const meta = `<span class="wa-meta">${H.fmtTime(m.created_at)}${editedMark}${starMark}${ticks}</span>`;
      const fwdRow = m.forwarded ? `<div class="wa-fwd">↪︎ ${t('forwarded')}</div>` : '';
      const senderRow = (!mine && !threadId) ? `<div class="chat-sender" onclick="event.stopPropagation();window.__profile('${esc(m.sender)}')">${esc(m.sender_name || '')}</div>` : '';
      const avaCell = (!mine && !threadId)
        ? `<span class="wa-msg-ava" onclick="event.stopPropagation();window.__profile('${esc(m.sender)}')" style="cursor:pointer">${avaUrlOf[m.sender] ? `<img src="${esc(avaUrlOf[m.sender])}" alt="">` : '👤'}</span>`
        : '';
      let quote = '';
      if (m.reply_to && byId[m.reply_to]) {
        const q = byId[m.reply_to];
        const qBody = q.kind === 'text' ? q.body : q.kind === 'image' ? '📷' : q.kind === 'voice' ? '🎙️' : q.kind === 'sticker' ? '🌟' : (q.body || '');
        quote = `<div class="wa-quote" data-qto="${q.id}"><div class="wa-quote-name">${esc(q.sender_name || '')}</div><div class="wa-quote-body">${esc(String(qBody).slice(0, 80))}</div></div>`;
      }
      if (bare) {
        return `<div class="chat-row ${mine ? 'mine' : ''}" data-mid="${m.id}" data-ts="${ts}" data-day="${day}">
          <div class="wa-msgline">${avaCell}<div class="chat-sticker-wrap">${fwdRow}${senderRow}${quote}${content}
          <div class="wa-meta wa-meta-bare">${H.fmtTime(m.created_at)}${editedMark}${starMark}</div>${reactionsHtml(m)}</div></div>
        </div>`;
      }
      return `<div class="chat-row ${mine ? 'mine' : ''}" data-mid="${m.id}" data-ts="${ts}" data-day="${day}">
        <div class="wa-msgline">${avaCell}<div class="wa-bubble">${fwdRow}${senderRow}${quote}${content}${meta}</div></div>${reactionsHtml(m)}
      </div>`;
    };
    const prefs = (H.S.user && H.S.user.chatPrefs) || {};
    let otherReadMs = null;
    const msgs = await DB.listChat(100, threadId || null);
    if (rtoken !== window.__chatRt) return; // a newer render superseded this one
    if (threadId) {
      try { const ra = await DB.threadOtherReadAt(threadId); otherReadMs = ra ? Date.parse(ra) : null; } catch (e) { /* ignore */ }
      DB.markThreadRead(threadId).catch(() => {});
    } else {
      DB.markGroupRead().catch(() => {});
    }
    const seen = new Set(msgs.map((m) => m.id));
    const byId = {};
    msgs.forEach((m) => { byId[m.id] = m; });
    // room header data (avatar + presence) for DMs
    let roomAva = threadId ? '👤' : '💬', roomStatus = '', roomOtherId = null;
    if (threadId) {
      try {
        const ths = await DB.listThreads();
        const th = ths.find((x) => x.id === threadId);
        if (th) {
          roomOtherId = th.otherId;
          threadTitle = th.otherName;
          if (th.otherAvatar) {
            roomAva = 'IMG:' + th.otherAvatar;
          }
          roomStatus = presenceText(th.lastSeen, t);
        }
      } catch (e) { /* optional */ }
    }
    // members + avatars (for group sender avatars, profile popups, forward targets)
    const avaUrlOf = {};
    const memberOf = {};
    try {
      const mems = await DB.listMembers();
      mems.forEach((m) => { memberOf[m.id] = m; });
      const withAva = mems.filter((m) => m.avatar_path);
      const urls = await Promise.all(withAva.map((m) => DB.getFileUrl({ storage_path: m.avatar_path }).catch(() => null)));
      withAva.forEach((m, i) => { if (urls[i]) avaUrlOf[m.id] = urls[i]; });
    } catch (e) { /* optional */ }
    let starIds = new Set();
    try { starIds = await DB.listStarIds(); } catch (e) { /* optional */ }
    const roleLabel = (r) => r === 'admin' ? t('adminRole') : r === 'assistant' ? t('assistantRole') : t('userRole');
    window.__profile = (uid) => {
      const m = memberOf[uid];
      if (!m) return;
      const ava = avaUrlOf[uid] ? `<img src="${avaUrlOf[uid]}" alt="">` : '👤';
      openModal(`<h3>${t('profileTitle')}</h3>
        <div class="profile-pop">
          <span class="profile-pop-ava">${ava}</span>
          <div class="profile-pop-name">${esc(m.full_name || '')}</div>
          <div class="profile-pop-role">${esc(roleLabel(m.role))}</div>
          <div class="profile-pop-seen">${esc(presenceText(m.last_seen, t))}</div>
          ${uid !== myId ? `<button class="btn btn-primary" id="pp-dm">💬 ${t('sendDm')}</button>` : ''}
        </div>`);
      const b = document.getElementById('pp-dm');
      if (b) b.onclick = async () => {
        try {
          const tid = await DB.getOrCreateThread(uid);
          closeModal();
          location.hash = '#/room/' + tid;
        } catch (e) { toast(e.message || String(e), 'warn'); }
      };
    };
    const dayOf = (iso) => (iso || '').slice(0, 10);
    const dateLabel = (iso) => {
      const d = dayOf(iso);
      const today = dayOf(new Date().toISOString());
      const yest = dayOf(new Date(Date.now() - 86400000).toISOString());
      if (d === today) return t('today');
      if (d === yest) return t('yesterday');
      return H.fmtDate(iso);
    };
    const sepHtml = (iso) => `<div class="wa-date"><span>${dateLabel(iso)}</span></div>`;
    const parts = [];
    let prevDay = '';
    for (const m of msgs) {
      if (dayOf(m.created_at) !== prevDay) { prevDay = dayOf(m.created_at); parts.push(sepHtml(m.created_at)); }
      parts.push(await msgHtml(m));
    }
    const topBar = `<div class="wa-topbar">
      <button class="icon-btn" onclick="location.hash='#/chat'" style="font-size:1.5rem">›</button>
      <span class="wa-top-ava" id="room-ava" ${roomOtherId ? `onclick="window.__profile('${esc(roomOtherId)}')" style="cursor:pointer"` : ''}>${roomAva.startsWith('IMG:') ? '👤' : roomAva}</span>
      <div class="wa-top-info" ${roomOtherId ? `onclick="window.__profile('${esc(roomOtherId)}')" style="cursor:pointer"` : ''}>
        <div class="wa-top-name">${esc(threadId ? (threadTitle || t('tabPrivate')) : t('chatTitle'))}</div>
        <div class="wa-top-status" id="room-status">${esc(roomStatus)}</div>
      </div>
      <button class="icon-btn" id="room-search-btn" title="🔍">🔍</button>
      <button class="icon-btn" id="chat-theme" title="${t('themeTitle')}">🎨</button>
      ${threadId ? '' : '<button class="icon-btn" id="call-start" onclick="window.__callStart()" title="' + t('callStart') + '">📞</button>'}
    </div>`;
    shell(`
      ${topBar}
      <div id="room-search" style="display:none"><input class="input" id="room-search-in" placeholder="${t('searchPh')}"></div>
      ${threadId ? '' : `<div id="call-banner"></div>
      <div id="call-overlay"></div>`}
      <div class="chat-box" id="chat-box">${parts.join('') || `<div class="empty-state"><div class="t">${t('chatEmpty')}</div></div>`}</div>
      <div class="chat-composer-wrap">
        <div id="reply-bar" style="display:none"></div>
        <div id="emoji-slot"></div>
        <div class="chat-composer">
          <button class="icon-btn" id="chat-emoji" title="😊" onclick="window.__chatEmoji()">😊</button>
          <button class="icon-btn" id="chat-attach" title="${t('sendPhoto')}">📎</button>
          <input class="input" id="chat-in" placeholder="${t('chatPh')}" onkeydown="if(event.key==='Enter')window.__chatSend()">
          <button class="btn-send" id="rc-act" title="${t('voiceMsg')}" data-mode="mic">🎙️</button>
        </div>
      </div>
      <input type="file" id="chat-img-in" accept="image/*" style="display:none">`, 'sections', { full: true });
    if (roomAva.startsWith('IMG:')) {
      DB.getFileUrl({ storage_path: roomAva.slice(4) }).then((u) => { const el = document.getElementById('room-ava'); if (el) el.innerHTML = `<img src="${u}" alt="">`; }).catch(() => {});
    }
    document.getElementById('room-search-btn').onclick = () => {
      const sr = document.getElementById('room-search');
      const show = sr.style.display === 'none';
      sr.style.display = show ? 'block' : 'none';
      if (show) { document.getElementById('room-search-in').focus(); }
      else {
        document.getElementById('room-search-in').value = '';
        box.querySelectorAll('.chat-row,.wa-date').forEach((el) => { el.style.display = ''; });
      }
    };
    document.getElementById('room-search-in').addEventListener('input', (e) => {
      const q = (e.target.value || '').trim().toLowerCase();
      box.querySelectorAll('.chat-row').forEach((row) => {
        if (!q) { row.style.display = ''; return; }
        const m = byId[row.dataset.mid];
        row.style.display = (m && (m.body || '').toLowerCase().includes(q)) ? '' : 'none';
      });
      box.querySelectorAll('.wa-date').forEach((el) => { el.style.display = q ? 'none' : ''; });
    });
    const box = document.getElementById('chat-box');
    box.scrollTop = box.scrollHeight;
    const applyPrefs = async () => {
      const p = (H.S.user && H.S.user.chatPrefs) || {};
      box.style.setProperty('--wa-mine', p.mine || '#d9fdd3');
      if (p.wallpaper === 'WHITE') {
        box.style.backgroundImage = '';
        box.classList.add('bg-white');
        box.classList.remove('has-wallpaper');
      } else if (p.wallpaper) {
        box.classList.remove('bg-white');
        try {
          const url = await DB.getFileUrl({ storage_path: p.wallpaper });
          box.style.backgroundImage = `url("${url}")`;
          box.classList.add('has-wallpaper');
        } catch (e) { box.style.backgroundImage = ''; }
      } else {
        box.style.backgroundImage = '';
        box.classList.remove('has-wallpaper', 'bg-white');
      }
    };
    applyPrefs();
    const refreshTicks = () => {
      box.querySelectorAll('.chat-row.mine .wa-ticks').forEach((el) => {
        const ts = +(el.closest('.chat-row').dataset.ts || 0);
        const rd = otherReadMs && otherReadMs >= ts;
        el.classList.toggle('read', !!rd);
        el.textContent = rd || !threadId ? '✓✓' : '✓';
      });
    };
    document.getElementById('chat-theme').onclick = () => {
      const p = (H.S.user && H.S.user.chatPrefs) || {};
      const colors = ['#d9fdd3', '#cfe9ff', '#ffe3ec', '#fff3c4', '#e8defc', '#ffd9c2'];
      H.openModal(`<h3>${t('themeTitle')}</h3>
        <div class="theme-lbl">${t('themeBubble')}</div>
        <div class="theme-swatches">${colors.map((c) => `<button class="theme-sw${(p.mine || '#d9fdd3') === c ? ' on' : ''}" data-c="${c}" style="background:${c}"></button>`).join('')}</div>
        <div class="theme-lbl">${t('themeBg')}</div>
        <div class="theme-bgs">
          <button class="btn btn-ghost btn-sm" data-bg="">${t('themeBgDefault')}</button>
          <button class="btn btn-ghost btn-sm" data-bg="white">${t('themeBgWhite')}</button>
          <button class="btn btn-ghost btn-sm" id="theme-bg-up">${t('themeBgPhoto')}</button>
          <input type="file" id="theme-bg-in" accept="image/*" style="display:none">
        </div>
        <div class="theme-lbl">${t('toneLbl')}</div>
        <div class="theme-bgs">
          <button class="btn btn-ghost btn-sm" data-tone="ding">🔔 Ding</button>
          <button class="btn btn-ghost btn-sm" data-tone="pop">🫧 Pop</button>
          <button class="btn btn-ghost btn-sm" data-tone="chime">🎵 Chime</button>
          <button class="btn btn-ghost btn-sm" data-tone="off">${t('toneOff')}</button>
        </div>
        <div class="modal-actions"><button class="btn btn-ghost" id="theme-reset">${t('themeReset')}</button></div>`);
      let sel = p.mine || '#d9fdd3';
      document.querySelectorAll('.theme-sw').forEach((b) => {
        b.onclick = async () => {
          sel = b.dataset.c;
          document.querySelectorAll('.theme-sw').forEach((x) => x.classList.toggle('on', x === b));
          const np = { ...(H.S.user.chatPrefs || {}), mine: sel };
          H.S.user.chatPrefs = np;
          try { await DB.setChatPrefs(np); applyPrefs(); } catch (e) { toast(e.message || String(e), 'warn'); }
        };
      });
      document.querySelectorAll('[data-bg]').forEach((b) => {
        b.onclick = async () => {
          const np = { ...(H.S.user.chatPrefs || {}) };
          if (b.dataset.bg === 'white') np.wallpaper = 'WHITE';
          else delete np.wallpaper;
          H.S.user.chatPrefs = np;
          try { await DB.setChatPrefs(np); applyPrefs(); } catch (e) { toast(e.message || String(e), 'warn'); }
        };
      });
      document.querySelectorAll('[data-tone]').forEach((b) => {
        b.onclick = async () => {
          const np = { ...(H.S.user.chatPrefs || {}), tone: b.dataset.tone };
          H.S.user.chatPrefs = np;
          if (b.dataset.tone !== 'off' && window.Tones) window.Tones.play(b.dataset.tone);
          try { await DB.setChatPrefs(np); } catch (e) { toast(e.message || String(e), 'warn'); }
        };
      });
      document.getElementById('theme-bg-up').onclick = () => document.getElementById('theme-bg-in').click();
      document.getElementById('theme-bg-in').onchange = async (e) => {
        const f = e.target.files && e.target.files[0];
        if (!f) return;
        try {
          const ext = (f.name.split('.').pop() || 'jpg').toLowerCase();
          const path = await DB.uploadChatFile(f, 'wallpapers', ext, f.type);
          const np = { ...(H.S.user.chatPrefs || {}), wallpaper: path };
          H.S.user.chatPrefs = np;
          await DB.setChatPrefs(np);
          applyPrefs();
          toast(t('saved') + ' ✓', 'ok');
        } catch (e2) { toast(e2.message || String(e2), 'warn'); }
      };
      document.getElementById('theme-reset').onclick = async () => {
        H.S.user.chatPrefs = {};
        try { await DB.setChatPrefs({}); applyPrefs(); H.closeModal(); } catch (e) { toast(e.message || String(e), 'warn'); }
      };
    };
    const lastRx = new Map(msgs.map((m) => [m.id, rxOf(m)]));
    const refreshRx = async (mid) => {
      try {
        const all = await DB.listChat(60, threadId || null);
        const m = all.find((x) => x.id === mid);
        if (!m) return;
        lastRx.set(mid, rxOf(m));
        const rowEl = box.querySelector(`[data-rxrow="${mid}"]`);
        if (rowEl) rowEl.outerHTML = reactionsHtml(m);
      } catch (e) { /* ignore */ }
    };
    box.addEventListener('click', async (e) => {
      const pick = e.target.closest('[data-rxpick]');
      const chip = e.target.closest('[data-rx]');
      const add = e.target.closest('[data-rxadd]');
      if (pick) {
        const mid = pick.dataset.rxpick;
        const bar = box.querySelector(`[data-rxbar="${mid}"]`); if (bar) bar.remove();
        try { await DB.toggleReaction(mid, pick.dataset.e); await refreshRx(mid); } catch (e2) { toast(e2.message || String(e2), 'warn'); }
        return;
      }
      if (chip) {
        try { await DB.toggleReaction(chip.dataset.rx, chip.dataset.e); await refreshRx(chip.dataset.rx); } catch (e2) { toast(e2.message || String(e2), 'warn'); }
        return;
      }
      if (add) {
        const mid = add.dataset.rxadd;
        const had = box.querySelector(`[data-rxbar="${mid}"]`);
        box.querySelectorAll('.rx-bar').forEach((b) => b.remove());
        if (had) return;
        const row = box.querySelector(`[data-mid="${mid}"]`);
        if (!row) return;
        row.insertAdjacentHTML('beforeend', `<div class="rx-bar" data-rxbar="${mid}">${['❤️', '👍', '😂', '😮', '😢', '🙏'].map((em) => `<button class="rx-chip" data-rxpick="${mid}" data-e="${em}">${em}</button>`).join('')}</div>`);
      }
    });
    const appendMsg = async (m) => {
      if (rtoken !== window.__chatRt) return;
      if (seen.has(m.id)) return;
      if (m.sender !== myId) {
        const p = (H.S.user && H.S.user.chatPrefs) || {};
        const tone = p.tone || 'ding';
        const mutedHere = p.muted && p.muted[threadId || 'group'];
        if (tone !== 'off' && !mutedHere && window.Tones) window.Tones.play(tone);
      }
      seen.add(m.id);
      byId[m.id] = m;
      lastRx.set(m.id, rxOf(m));
      const emp = box.querySelector('.empty-state'); if (emp) emp.remove();
      const day = dayOf(m.created_at);
      const rows = box.querySelectorAll('.chat-row');
      const lastDay = rows.length ? (rows[rows.length - 1].dataset.day || '') : '';
      if (day !== lastDay) box.insertAdjacentHTML('beforeend', sepHtml(m.created_at));
      box.insertAdjacentHTML('beforeend', await msgHtml(m));
      box.scrollTop = box.scrollHeight;
    };
    const unsub = DB.subscribeChat((m) => { if (live && rtoken === window.__chatRt) appendMsg(m); }, threadId || null);
    // polling fallback so messages arrive even if realtime is unavailable
    const poll = setInterval(async () => {
      if (!live || rtoken !== window.__chatRt) { clearInterval(poll); return; }
      try {
        if (threadId) {
          DB.markThreadRead(threadId).catch(() => {});
          DB.threadOtherReadAt(threadId).then((ra) => {
            const ms = ra ? Date.parse(ra) : null;
            if (ms !== otherReadMs) { otherReadMs = ms; refreshTicks(); }
          }).catch(() => {});
        } else {
          DB.markGroupRead().catch(() => {});
        }
        (await DB.listChat(60, threadId || null)).forEach((m) => {
          if (!seen.has(m.id)) { appendMsg(m); return; }
          if (lastRx.get(m.id) !== rxOf(m)) {
            lastRx.set(m.id, rxOf(m));
            const rowEl = box.querySelector(`[data-rxrow="${m.id}"]`);
            if (rowEl) rowEl.outerHTML = reactionsHtml(m);
          }
        });
      } catch (e) { /* ignore */ }
    }, 4000);
    window.addEventListener('hashchange', () => { live = false; clearInterval(poll); clearInterval(incTimer); endCallLocal(true); unsub(); }, { once: true });
    // ---------- reply state + message actions menu (long-press / right-click) ----------
    let replyTo = null;
    window.__chatReplyClear = () => {
      replyTo = null;
      const rb = document.getElementById('reply-bar');
      if (rb) { rb.style.display = 'none'; rb.innerHTML = ''; }
    };
    const kindBody = (m) => m.kind === 'text' ? (m.body || '') : m.kind === 'image' ? '📷 ' + t('attachPhoto') : m.kind === 'voice' ? '🎙️ ' + t('voiceMsg') : m.kind === 'sticker' ? (m.body || '🌟') : (m.body || '');
    const setReply = (m) => {
      replyTo = m.id;
      const rb = document.getElementById('reply-bar');
      if (!rb) return;
      rb.innerHTML = `<div class="wa-replybar"><div class="wa-quote"><div class="wa-quote-name">${esc(m.sender_name || '')}</div><div class="wa-quote-body">${esc(kindBody(m).slice(0, 80))}</div></div><button class="icon-btn" onclick="window.__chatReplyClear()">✕</button></div>`;
      rb.style.display = 'block';
      const inp = document.getElementById('chat-in'); if (inp) inp.focus();
    };
    const closeMenu = () => { const mm = document.getElementById('msg-menu'); if (mm) mm.remove(); };
    const RX_EMOJIS = ['❤️', '👍', '😂', '😮', '😢', '🙏'];
    const openRxBar = (m, x, y) => {
      closeMenu();
      const bar = document.createElement('div');
      bar.id = 'msg-menu'; bar.className = 'msg-menu rx-bar';
      bar.innerHTML = RX_EMOJIS.map((em) => `<button data-em="${em}">${em}</button>`).join('');
      bar.style.left = Math.min(x, innerWidth - 240) + 'px';
      bar.style.top = Math.max(8, y - 50) + 'px';
      document.body.appendChild(bar);
      bar.querySelectorAll('button').forEach((b) => b.onclick = async (ev) => {
        ev.stopPropagation(); closeMenu();
        const em = b.dataset.em;
        const cur = (m.reactions || {})[myId];
        m.reactions = m.reactions || {};
        if (cur === em) { delete m.reactions[myId]; } else { m.reactions[myId] = em; }
        lastRx.set(m.id, rxOf(m));
        const rowEl = box.querySelector(`[data-rxrow="${m.id}"]`);
        if (rowEl) rowEl.outerHTML = reactionsHtml(m);
        try { await DB.toggleReaction(m.id, em); } catch (e) { /* ignore */ }
      });
      setTimeout(() => document.addEventListener('click', closeMenu, { once: true }), 10);
    };
    const openMenu = (m, x, y) => {
      if (m.deleted) return;
      closeMenu();
      const mine = m.sender === myId;
      const menu = document.createElement('div');
      menu.id = 'msg-menu'; menu.className = 'msg-menu';
      const starred = starIds.has(m.id);
      const items = [
        `<button data-act="reply">↩️ ${t('reply')}</button>`,
        `<button data-act="react">😊 ${t('react')}</button>`,
        `<button data-act="star">${starred ? '⭐ ' + t('unstar') : '☆ ' + t('star')}</button>`,
        m.kind === 'text' ? `<button data-act="copy">📋 ${t('copy')}</button>` : '',
        `<button data-act="fwd">↪︎ ${t('forward')}</button>`,
        (mine && m.kind === 'text') ? `<button data-act="edit">✏️ ${t('edit')}</button>` : '',
        mine ? `<button data-act="del" class="danger">🗑️ ${t('del')}</button>` : ''
      ];
      menu.innerHTML = items.join('');
      menu.style.left = Math.min(x, innerWidth - 180) + 'px';
      menu.style.top = Math.min(y, innerHeight - 220) + 'px';
      document.body.appendChild(menu);
      menu.querySelectorAll('button').forEach((b) => b.onclick = async (ev) => {
        ev.stopPropagation();
        const act = b.dataset.act;
        closeMenu();
        if (act === 'reply') setReply(m);
        else if (act === 'react') openRxBar(m, x, y);
        else if (act === 'copy') { try { await navigator.clipboard.writeText(m.body || ''); toast('✓', 'ok'); } catch (e) { /* ignore */ } }
        else if (act === 'star') {
          const on = !starIds.has(m.id);
          if (on) starIds.add(m.id); else starIds.delete(m.id);
          DB.starMessage(m.id, on).catch(() => {});
          const row = box.querySelector(`[data-mid="${m.id}"]`);
          if (row) row.outerHTML = await msgHtml(m);
        }
        else if (act === 'fwd') window.__forward(m);
        else if (act === 'edit') {
          editing = m;
          const rb = document.getElementById('reply-bar');
          if (rb) {
            rb.innerHTML = `<div class="wa-replybar"><div class="wa-quote"><div class="wa-quote-name">✏️ ${t('editBar')}</div><div class="wa-quote-body">${esc((m.body || '').slice(0, 80))}</div></div><button class="icon-btn" onclick="window.__chatEditClear()">✕</button></div>`;
            rb.style.display = 'block';
          }
          const inp = document.getElementById('chat-in');
          if (inp) { inp.value = m.body || ''; inp.focus(); setMode(); }
        }
        else if (act === 'del') {
          const ok = await confirmModal(t('del') + '؟');
          if (!ok) return;
          try {
            await DB.deleteChatMessage(m.id);
            m.deleted = true; m.kind = 'deleted';
            const row = box.querySelector(`[data-mid="${m.id}"]`);
            if (row) row.outerHTML = await msgHtml(m);
          } catch (e) { toast(e.message || String(e), 'warn'); }
        }
      });
      setTimeout(() => document.addEventListener('click', closeMenu, { once: true }), 10);
    };
    box.addEventListener('contextmenu', (e) => {
      const row = e.target.closest('.chat-row');
      if (!row || !row.dataset.mid) return;
      e.preventDefault();
      const m = byId[row.dataset.mid];
      if (m) openMenu(m, e.clientX, e.clientY);
    });
    let lpTimer = null;
    box.addEventListener('touchstart', (e) => {
      const row = e.target.closest('.chat-row');
      if (!row || !row.dataset.mid) return;
      const tch = e.touches[0];
      lpTimer = setTimeout(() => {
        const m = byId[row.dataset.mid];
        if (m) { e.preventDefault(); openMenu(m, tch.clientX, tch.clientY); }
      }, 500);
    }, { passive: false });
    box.addEventListener('touchend', () => clearTimeout(lpTimer));
    box.addEventListener('touchmove', () => clearTimeout(lpTimer));
    // tap a quote to jump to the original message
    box.addEventListener('click', (e) => {
      const q = e.target.closest('.wa-quote[data-qto]');
      if (!q) return;
      const target = box.querySelector(`[data-mid="${q.dataset.qto}"]`);
      if (target) { target.scrollIntoView({ block: 'center', behavior: 'smooth' }); target.classList.add('flash'); setTimeout(() => target.classList.remove('flash'), 900); }
    });

    // ---------- typing indicator (broadcast) ----------
    const typKey = threadId || 'group';
    let typChan = null, typLast = 0;
    try {
      typChan = DB.typingChannel((p) => {
        if (!p || p.u === myId || p.t !== typKey) return;
        const el = document.getElementById('room-status');
        if (el) {
          el.textContent = (p.n ? p.n + ' ' : '') + t('typing');
          clearTimeout(window.__typTo);
          window.__typTo = setTimeout(() => {
            const el2 = document.getElementById('room-status');
            if (el2) el2.textContent = roomStatus;
          }, 3500);
        }
      });
    } catch (e) { typChan = null; }
    const typingPing = () => {
      const now = Date.now();
      if (typChan && now - typLast > 3000) { typLast = now; try { typChan.send(typKey); } catch (e) { /* ignore */ } }
    };

    // ---------- edit state + forward ----------
    let editing = null;
    window.__chatEditClear = () => {
      editing = null;
      const rb = document.getElementById('reply-bar');
      if (rb) { rb.style.display = 'none'; rb.innerHTML = ''; }
      const inp = document.getElementById('chat-in');
      if (inp) { inp.value = ''; setMode(); }
    };
    window.__forward = (m) => {
      const others = Object.values(memberOf).filter((x) => x.id !== myId);
      openModal(`<h3>${t('forwardTo')}</h3>
        <button class="dm-row dm-pick" data-fwd-group="1"><span class="dm-ava">👥</span><span class="dm-main"><span class="dm-name">${t('chatTitle')}</span></span></button>
        ${others.map((x) => `<button class="dm-row dm-pick" data-fwd-uid="${x.id}"><span class="dm-ava">👤</span><span class="dm-main"><span class="dm-name">${esc(x.full_name || '')}</span></span></button>`).join('')}`);
      document.querySelectorAll('[data-fwd-group],[data-fwd-uid]').forEach((b) => {
        b.onclick = async () => {
          try {
            const tid = b.dataset.fwdGroup ? null : await DB.getOrCreateThread(b.dataset.fwdUid);
            await DB.sendChat(m.kind, m.body, m.audio_path, tid, null, true);
            closeModal();
            toast('✓', 'ok');
            if (tid === (threadId || null) || (!tid && !threadId)) { const nm = await DB.listChat(1, threadId || null); if (nm[0]) appendMsg(nm[0]); }
          } catch (e) { toast(e.message || String(e), 'warn'); }
        };
      });
    };

    // ---------- composer: mic/send toggle ----------
    const rcBtn = document.getElementById('rc-act');
    const inpEl = document.getElementById('chat-in');
    const setMode = () => {
      const has = (inpEl.value || '').trim().length > 0;
      rcBtn.dataset.mode = has ? 'send' : 'mic';
      rcBtn.textContent = has ? '➤' : '🎙️';
    };
    inpEl.addEventListener('input', () => { setMode(); typingPing(); });
    rcBtn.onclick = () => { if (rcBtn.dataset.mode === 'send') window.__chatSend(); else window.__chatMic(); };
    setMode();

    // ---------- attach menu ----------
    document.getElementById('chat-attach').onclick = (e) => {
      closeMenu();
      const menu = document.createElement('div');
      menu.id = 'msg-menu'; menu.className = 'msg-menu attach-menu';
      menu.innerHTML = `<button data-act="photo">📷 ${t('attachPhoto')}</button><button data-act="stk">🌟 ${t('attachSticker')}</button>`;
      const r = e.target.getBoundingClientRect();
      menu.style.left = Math.min(r.left, innerWidth - 190) + 'px';
      menu.style.top = Math.max(8, r.top - 110) + 'px';
      document.body.appendChild(menu);
      menu.querySelectorAll('button').forEach((b) => b.onclick = (ev) => {
        ev.stopPropagation(); closeMenu();
        if (b.dataset.act === 'photo') document.getElementById('chat-img-in').click();
        else window.__chatStickers();
      });
      setTimeout(() => document.addEventListener('click', closeMenu, { once: true }), 10);
    };

    window.__chatSend = async () => {
      const inp = document.getElementById('chat-in');
      const v = (inp.value || '').trim();
      if (!v) return;
      inp.value = '';
      setMode();
      if (editing) {
        const em = editing;
        window.__chatEditClear();
        try {
          await DB.editChatMessage(em.id, v);
          em.body = v;
          em.edited_at = new Date().toISOString();
          const row = box.querySelector(`[data-mid="${em.id}"]`);
          if (row) row.outerHTML = await msgHtml(em);
        } catch (e) { toast(e.message || String(e), 'warn'); }
        return;
      }
      const rt = replyTo;
      window.__chatReplyClear();
      try { const m = await DB.sendChat('text', v, null, threadId || null, rt); appendMsg(m); } catch (e) { toast(e.message || String(e), 'warn'); }
    };
    window.__chatImage = () => document.getElementById('chat-img-in').click();
    document.getElementById('chat-img-in').onchange = async (e) => {
      const f = e.target.files && e.target.files[0];
      e.target.value = '';
      if (!f) return;
      try {
        const ext = (f.name.split('.').pop() || 'jpg').toLowerCase();
        const path = await DB.uploadChatMedia(f, ext, f.type);
        const rt = replyTo; window.__chatReplyClear();
        const m = await DB.sendChat('image', '', path, threadId || null, rt);
        appendMsg(m);
      } catch (e2) { toast(e2.message || String(e2), 'warn'); }
    };
    window.__chatStickers = () => {
      window.Stickers.open(DB, {
        t, esc, toast, title: t('stickers'),
        onPick: async (p) => {
          try {
            const m = p.type === 'image' ? await DB.sendChat('sticker', '', p.path, threadId || null) : await DB.sendChat('sticker', p.emoji, null, threadId || null);
            appendMsg(m);
          } catch (e2) { toast(e2.message || String(e2), 'warn'); }
        }
      });
    };
    let emojiOpen = false;
    window.__chatEmoji = () => {
      const slot = document.getElementById('emoji-slot');
      if (emojiOpen) { slot.innerHTML = ''; emojiOpen = false; return; }
      slot.innerHTML = '';
      slot.appendChild(window.Stickers.emojiPanel((em) => {
        const inp = document.getElementById('chat-in');
        const s = inp.selectionStart || inp.value.length, en = inp.selectionEnd || inp.value.length;
        inp.value = inp.value.slice(0, s) + em + inp.value.slice(en);
        inp.focus();
        inp.selectionStart = inp.selectionEnd = s + em.length;
      }));
      emojiOpen = true;
    };
    // voice messages: tap to start, tap again to stop and send
    let rec = null, chunks = [];
    window.__chatMic = async () => {
      const btn = document.getElementById('rc-act');
      if (rec && rec.state === 'recording') { rec.stop(); return; }
      try {
        const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
        chunks = [];
        rec = new MediaRecorder(stream);
        rec.ondataavailable = (e) => { if (e.data.size) chunks.push(e.data); };
        rec.onstop = async () => {
          btn.classList.remove('recording');
          stream.getTracks().forEach((tr) => tr.stop());
          if (!chunks.length) return;
          try {
            const blob = new Blob(chunks, { type: 'audio/webm' });
            const path = await DB.uploadVoice(blob);
            const m = await DB.sendChat('voice', '', path, threadId || null);
            appendMsg(m);
          } catch (e) { toast(e.message || String(e), 'warn'); }
        };
        rec.start();
        btn.classList.add('recording');
        toast(t('recording'), 'ok');
      } catch (e) { toast(t('micDenied'), 'warn'); }
    };

    // ---------- voice calls (WebRTC mesh + Supabase table signaling, free STUN) ----------
    let callId = null, pcs = {}, localStream = null, muted = false, lastSig = 0, sigTimer = null, partTimer = null, incTimer = null, inCall = false;
    const RTC_CFG = { iceServers: [{ urls: ['stun:stun.l.google.com:19302', 'stun:stun1.l.google.com:19302'] }] };
    const renderOverlay = () => {
      const o = document.getElementById('call-overlay'); if (!o) return;
      if (!inCall) { o.innerHTML = ''; return; }
      DB.callParticipants(callId).then((ps) => {
        const o2 = document.getElementById('call-overlay'); if (!o2 || !inCall) return;
        o2.innerHTML = `<div class="call-live">
          <span class="call-dot"></span> <b>${t('callActive', { n: ps.length })}</b>
          <button class="btn btn-ghost btn-sm" onclick="window.__callMute()">${muted ? t('callUnmute') : t('callMute')}</button>
          <button class="btn btn-primary btn-sm" onclick="window.__callEnd()">${t('callEnd')}</button>
        </div>`;
      }).catch(() => {});
    };
    const mkPeer = (other) => {
      const pc = new RTCPeerConnection(RTC_CFG); pcs[other] = pc;
      localStream.getTracks().forEach((tr) => pc.addTrack(tr, localStream));
      pc.onicecandidate = (e) => { if (e.candidate) DB.sendSignal(callId, other, 'cand', e.candidate.toJSON()).catch(() => {}); };
      pc.ontrack = (e) => {
        let a = document.getElementById('call-aud-' + other);
        if (!a) { a = document.createElement('audio'); a.id = 'call-aud-' + other; a.autoplay = true; document.body.appendChild(a); }
        a.srcObject = e.streams[0];
      };
      return pc;
    };
    const endCallLocal = async (remote) => {
      const cid = callId;
      inCall = false; callId = null;
      clearInterval(sigTimer); clearInterval(partTimer);
      Object.values(pcs).forEach((pc) => { try { pc.close(); } catch (e) { /* ignore */ } }); pcs = {};
      document.querySelectorAll('[id^="call-aud-"]').forEach((a) => a.remove());
      if (localStream) { localStream.getTracks().forEach((tr) => tr.stop()); localStream = null; }
      renderOverlay();
      if (!remote && cid) {
        try {
          await DB.leaveCall(cid);
          const ps = await DB.callParticipants(cid);
          if (!ps.length) await DB.endCall(cid);
        } catch (e) { /* ignore */ }
      }
    };
    const pollSigs = async () => {
      if (!callId) return;
      try {
        const rows = await DB.fetchSignals(callId, lastSig, myId);
        for (const r of rows) {
          lastSig = Math.max(lastSig, r.id);
          const from = r.from_user;
          try {
            if (r.kind === 'offer') {
              const pc = mkPeer(from);
              await pc.setRemoteDescription({ type: 'offer', sdp: r.payload.sdp });
              const ans = await pc.createAnswer(); await pc.setLocalDescription(ans);
              await DB.sendSignal(callId, from, 'answer', { sdp: ans.sdp });
            } else if (r.kind === 'answer' && pcs[from]) {
              await pcs[from].setRemoteDescription({ type: 'answer', sdp: r.payload.sdp });
            } else if (r.kind === 'cand' && pcs[from]) {
              await pcs[from].addIceCandidate(r.payload).catch(() => {});
            }
          } catch (e) { /* a bad signal shouldn't kill the call */ }
        }
        const c = await DB.getCall(callId);
        if (!c || c.ended) endCallLocal(true);
      } catch (e) { /* keep polling */ }
    };
    const startTimers = () => { sigTimer = setInterval(pollSigs, 1500); partTimer = setInterval(renderOverlay, 3000); };
    const getMic = async () => {
      try { localStream = await navigator.mediaDevices.getUserMedia({ audio: true }); return true; }
      catch (e) { toast(t('micDenied'), 'warn'); return false; }
    };
    window.__callStart = async () => {
      if (inCall) return;
      if (!(await getMic())) return;
      try {
        const c = await DB.startCall(); callId = c.id; lastSig = 0; inCall = true;
        await DB.joinCall(callId);
        startTimers(); renderOverlay(); toast(t('callStarted'), 'ok');
      } catch (e) { toast(e.message || String(e), 'warn'); endCallLocal(true); }
    };
    window.__callJoin = async () => {
      if (inCall) return;
      let c = null;
      try { c = await DB.getActiveCall(); } catch (e) { /* ignore */ }
      if (!c) { toast(t('callNone'), 'warn'); return; }
      if (!(await getMic())) return;
      try {
        callId = c.id; lastSig = 0; inCall = true;
        const ps = await DB.callParticipants(callId);
        await DB.joinCall(callId);
        for (const p of ps) {
          if (p.user_id === myId) continue;
          const pc = mkPeer(p.user_id);
          const off = await pc.createOffer(); await pc.setLocalDescription(off);
          await DB.sendSignal(callId, p.user_id, 'offer', { sdp: off.sdp });
        }
        startTimers(); renderOverlay();
      } catch (e) { toast(e.message || String(e), 'warn'); endCallLocal(true); }
    };
    window.__callMute = () => {
      muted = !muted;
      if (localStream) localStream.getAudioTracks().forEach((tr) => { tr.enabled = !muted; });
      renderOverlay();
    };
    window.__callEnd = () => { endCallLocal(false); };
    // incoming-call banner: poll for an active call I'm not in
    const checkIncoming = async () => {
      if (!live || inCall) return;
      try {
        const c = await DB.getActiveCall();
        const b = document.getElementById('call-banner'); if (!b) return;
        if (c && c.started_by !== myId) {
          const ps = await DB.callParticipants(c.id);
          if (!ps.some((p) => p.user_id === myId)) {
            if (!b.querySelector('.call-incoming')) b.innerHTML = `<div class="call-incoming">📞 ${t('callIncoming')}
              <button class="btn btn-primary btn-sm" onclick="window.__callJoin()">${t('callJoin')}</button>
              <button class="btn btn-ghost btn-sm" onclick="this.closest('.call-incoming').remove()">${t('callDismiss')}</button></div>`;
            return;
          }
        }
        if (b.innerHTML) b.innerHTML = '';
      } catch (e) { /* ignore */ }
    };
    incTimer = setInterval(checkIncoming, 3000); checkIncoming();
  }

  // ---------- signup data (owner + permitted assistants only) ----------
  function signupData(shell, H) {
    const t = H.t, esc = H.esc, DB = H.DB, S = H.S;
    (async () => {
      let rows = [], logs = [];
      try { rows = await DB.listSignupData(); } catch (e) { rows = []; }
      if (S.user.role === 'admin') { try { logs = await DB.listIdViewLogs(); } catch (e) { logs = []; } }
      shell(`
        <div class="section-title"><span class="st-ico">🪪</span> ${t('signdataTitle')} (${rows.length})</div>
        <div class="file-list">${rows.length ? rows.map((r) => `
          <div class="user-row">
            <div class="info"><div class="nm">${esc(r.full_name || '-')}</div><div class="em">${esc(r.email || '')} · ${esc(r.phone || '-')} · ${H.fmtDate(r.created_at)}</div></div>
            <div class="actions"><button class="btn btn-sm btn-primary" data-view-id="${r.user_id}" data-path="${esc(r.national_id_path || '')}">${t('idViewBtn')}</button></div>
          </div>`).join('') : `<div class="empty-state"><div class="t">${t('signdataEmpty')}</div></div>`}</div>
        ${S.user.role === 'admin' ? `<div class="section-title"><span class="st-ico">🧾</span> ${t('idViewsLog')} (${logs.length})</div>
        <div class="file-list">${logs.length ? logs.map((l) => `
          <div class="user-row"><div class="info"><div class="nm">${esc(l.viewer_name || '-')}</div><div class="em">${H.fmtDate(l.viewed_at)}</div></div></div>`).join('') : `<div class="empty-state"><div class="t">✓</div></div>`}</div>` : ''}
      `, 'employees');
      document.querySelectorAll('[data-view-id]').forEach((b) => b.onclick = async () => {
        try {
          const url = await DB.viewNationalId(b.dataset.viewId, b.dataset.path);
          const res = await fetch(url);
          if (!res.ok) throw new Error('fetch ' + res.status);
          const blob = await res.blob();
          const objUrl = URL.createObjectURL(blob);
          const viewer = (S.user && (S.user.name || S.user.email)) || '';
          const stamp = new Date();
          const stampTxt = stamp.toLocaleString('en-GB');
          const wmTxt = `${viewer} · ${stampTxt} · ${t('idWmTxt')}`;
          const img = await new Promise((res2, rej) => { const im = new Image(); im.onload = () => res2(im); im.onerror = rej; im.src = objUrl; });
          const maxW = 720;
          const sc = Math.min(1, maxW / img.width);
          const cw = Math.round(img.width * sc), ch = Math.round(img.height * sc);
          const cv = document.createElement('canvas');
          cv.width = cw; cv.height = ch;
          const cx = cv.getContext('2d');
          cx.drawImage(img, 0, 0, cw, ch);
          cx.save();
          cx.globalAlpha = 0.28;
          cx.fillStyle = '#0f172a';
          cx.font = Math.max(14, Math.round(cw / 34)) + 'px sans-serif';
          cx.translate(cw / 2, ch / 2);
          cx.rotate(-Math.PI / 6);
          const stepY = Math.max(56, Math.round(ch / 7));
          for (let y = -ch; y <= ch; y += stepY) { cx.fillText(wmTxt, -cw, y); cx.fillText(wmTxt, 0, y + Math.round(stepY / 2)); }
          cx.restore();
          try {
            const qr = qrcode(0, 'M');
            qr.addData(`KHAZNA-ID-VIEW|${viewer}|${stamp.toISOString()}|${t('idWmTxt')}`);
            qr.make();
            const qimg = await new Promise((res2, rej) => { const im = new Image(); im.onload = () => res2(im); im.onerror = rej; im.src = qr.createDataURL(4, 2); });
            const qs = Math.max(72, Math.round(cw / 5));
            cx.globalAlpha = 0.92;
            cx.fillStyle = '#ffffff';
            cx.fillRect(cw - qs - 12, ch - qs - 12, qs + 8, qs + 8);
            cx.drawImage(qimg, cw - qs - 8, ch - qs - 8, qs, qs);
            cx.globalAlpha = 1;
          } catch (qe) { /* QR optional */ }
          URL.revokeObjectURL(objUrl);
          cv.style.maxWidth = '100%'; cv.style.borderRadius = '12px';
          cv.oncontextmenu = (ev) => { ev.preventDefault(); return false; };
          cv.ondragstart = () => false;
          H.openModal(`<h3>🪪 ${t('idPhotoLabel')}</h3><div class="wm-wrap" id="id-cv-wrap"></div>
            <div style="font-size:.82rem;color:#64748b;margin-top:6px">${t('idWmNote')}</div>
            <div class="modal-actions"><button class="btn btn-ghost" onclick="document.getElementById('modal-root').innerHTML=''">${t('close')}</button></div>`, true);
          const wrap = document.getElementById('id-cv-wrap');
          if (wrap) wrap.appendChild(cv);
          if (S.user.role === 'admin') setTimeout(() => signupData(shell, H), 800);
        } catch (e) { H.toast(e.message || String(e), 'warn'); }
      });
    })();
  }

  // ---------- your access page (all roles) ----------
  function access(shell, H) {
    const t = H.t, esc = H.esc, DB = H.DB;
    const role = (H.S.user && H.S.user.role) || 'user';
    const comp = t('allCompanies');
    const lines = { admin: ['accessL1', 'accessL2', 'accessL3'], assistant: ['accessA1', 'accessA2'], user: ['accessU1', 'accessU2'] }[role] || [];
    shell(`
      <div class="section-title"><span class="st-ico">🔑</span> ${t('accessTitle')}</div>
      <div class="notes-box">
        <div style="margin-bottom:8px"><b>${t('accessYourRole')}:</b> ${esc(t(role === 'admin' ? 'adminRole' : role === 'assistant' ? 'assistantRole' : 'userRole'))}</div>
        <ul style="margin:0 18px;line-height:2">${lines.map((k) => `<li>${esc(t(k, { company: comp }))}</li>`).join('')}</ul>
      </div>
      ${role === 'user' ? `<div style="margin-top:12px"><button class="btn btn-primary" id="ac-req2">${t('accessReq')}</button></div>` : ''}
    `, 'account');
    const rq = document.getElementById('ac-req2');
    if (rq) rq.onclick = async () => {
      const nm = (H.S.user && (H.S.user.name || H.S.user.email)) || '';
      try { await DB.notifyAdmins(t('accessReqTitle'), t('accessReqBody', { name: nm, company: comp })); H.toast('📨 ✓', 'ok'); }
      catch (e) { try { await DB.logActivity(t('accessReqBody', { name: nm, company: comp }), ''); H.toast('📨 ✓', 'ok'); } catch (e2) { H.toast(e2.message || String(e2), 'warn'); } }
    };
  }

  return { company, section, checklist, templates, dates, board, admin, employees, chat, dm, calendar, compare, closing, notifications, work, signupData, access };
})();
