// calc.js — smart accounting calculator: VAT, discounts, percentages, expenses.
// 100% client-side, nothing stored (expense list kept in localStorage only).
window.Calc = (function () {
  const num = (v) => {
    if (v === null || v === undefined || v === '') return null;
    const n = Number(String(v).replace(/[,٬\s]/g, '').replace(/[٠-٩]/g, (d) => '٠١٢٣٤٥٦٧٨٩'.indexOf(d)));
    return isNaN(n) ? null : n;
  };
  const fmt = (n) => n === null || n === undefined || isNaN(n) ? '—' : (Math.round(n * 100) / 100).toLocaleString('en-EG');
  const LS_KEY = 'khazna_calc_expenses';

  async function view(shell, t, H) {
    const { esc, toast } = H;
    let tab = 'vat';
    let expenses = [];
    try { expenses = JSON.parse(localStorage.getItem(LS_KEY) || '[]'); } catch (e) { expenses = []; }

    const tabs = [['vat', '🧾 ' + t('calcVat')], ['disc', '🏷️ ' + t('calcDisc')], ['pct', '٪ ' + t('calcPct')], ['exp', '💸 ' + t('calcExp')]];

    function resultBox(id) { return `<div id="${id}" style="margin-top:12px"></div>`; }
    const resCard = (rows) => `<div class="notes-box">${rows.map(([l, v, strong]) => `
      <div class="activity-row" style="gap:8px"><span style="flex:1;color:var(--muted)">${l}</span><b style="direction:ltr;${strong ? 'font-size:1.15em;color:var(--primary-deep)' : ''}">${v}</b></div>`).join('')}</div>`;

    function tabBody() {
      if (tab === 'vat') return `
        <div class="notes-box">
          <div class="activity-row" style="gap:8px"><span style="flex:1">${t('calcAmount')}</span><input class="input" id="cv-amt" inputmode="decimal" style="width:150px;direction:ltr;text-align:right"></div>
          <div class="activity-row" style="gap:8px"><span style="flex:1">${t('calcVatRate')}</span><input class="input" id="cv-rate" inputmode="decimal" value="14" style="width:150px;direction:ltr;text-align:right"></div>
        </div>
        <div style="display:flex;gap:8px;justify-content:center;margin-top:10px;flex-wrap:wrap">
          <button class="btn btn-primary btn-sm" id="cv-add">${t('calcVatAdd')}</button>
          <button class="btn btn-ghost btn-sm" id="cv-rem">${t('calcVatRem')}</button>
        </div>${resultBox('cv-out')}`;
      if (tab === 'disc') return `
        <div class="notes-box">
          <div class="activity-row" style="gap:8px"><span style="flex:1">${t('calcPrice')}</span><input class="input" id="cd-price" inputmode="decimal" style="width:150px;direction:ltr;text-align:right"></div>
          <div class="activity-row" style="gap:8px"><span style="flex:1">${t('calcDiscPct')}</span><input class="input" id="cd-pct" inputmode="decimal" style="width:150px;direction:ltr;text-align:right"></div>
        </div>${resultBox('cd-out')}`;
      if (tab === 'pct') return `
        <div class="notes-box">
          <div class="activity-row" style="gap:8px;flex-wrap:wrap"><span style="flex:1;min-width:120px">${t('calcPctOf')}</span>
            <input class="input" id="cp-p1" inputmode="decimal" style="width:90px;direction:ltr;text-align:right"> % <span>${t('calcOf')}</span>
            <input class="input" id="cp-v1" inputmode="decimal" style="width:120px;direction:ltr;text-align:right"></div>
          <hr style="border:none;border-top:1px solid var(--line,#e5e5e5);margin:8px 0">
          <div class="activity-row" style="gap:8px;flex-wrap:wrap">
            <input class="input" id="cp-v2" inputmode="decimal" style="width:120px;direction:ltr;text-align:right">
            <span style="flex:1;min-width:100px;text-align:center">${t('calcIsWhatPct')}</span>
            <input class="input" id="cp-v3" inputmode="decimal" style="width:120px;direction:ltr;text-align:right"></div>
          <hr style="border:none;border-top:1px solid var(--line,#e5e5e5);margin:8px 0">
          <div class="activity-row" style="gap:8px;flex-wrap:wrap"><span style="flex:1;min-width:140px">${t('calcChange')}</span>
            <input class="input" id="cp-old" inputmode="decimal" placeholder="${t('calcOld')}" style="width:110px;direction:ltr;text-align:right">
            <input class="input" id="cp-new" inputmode="decimal" placeholder="${t('calcNew')}" style="width:110px;direction:ltr;text-align:right"></div>
        </div>${resultBox('cp-out')}`;
      return `
        <div class="notes-box">
          <div class="activity-row" style="gap:8px">
            <input class="input" id="ce-name" placeholder="${t('calcExpName')}" style="flex:1">
            <input class="input" id="ce-amt" inputmode="decimal" placeholder="${t('calcAmount')}" style="width:120px;direction:ltr;text-align:right">
            <button class="btn btn-primary btn-sm" id="ce-add">＋</button>
          </div>
        </div>
        <div id="ce-list"></div>`;
    }

    function paint() {
      shell(`
      <div class="breadcrumb"><a href="#/home">${t('navHome')}</a> ‹ <b>${t('calcTitle')}</b></div>
      <div class="company-head"><div class="folder-ico">🧮</div><h1>${t('calcTitle')}</h1></div>
      <p style="color:var(--muted);margin-bottom:14px">${t('calcSub')}</p>
      <div class="chat-tabs" style="margin-bottom:12px">${tabs.map(([id, l]) => `<button class="chat-tab ${tab === id ? 'on' : ''}" data-tab="${id}">${l}</button>`).join('')}</div>
      <div id="calc-body">${tabBody()}</div>`, 'sections');
      document.querySelectorAll('[data-tab]').forEach((b) => { b.onclick = () => { tab = b.dataset.tab; paint(); }; });
      bindTab();
    }

    function bindTab() {
      if (tab === 'vat') {
        const run = (mode) => {
          const amt = num(document.getElementById('cv-amt').value);
          const rate = num(document.getElementById('cv-rate').value);
          const out = document.getElementById('cv-out');
          if (amt === null || rate === null) { out.innerHTML = ''; return; }
          let net, vat, gross;
          if (mode === 'add') { net = amt; vat = amt * rate / 100; gross = amt + vat; }
          else { gross = amt; net = amt / (1 + rate / 100); vat = gross - net; }
          out.innerHTML = resCard([
            [t('calcNet'), fmt(net)],
            [t('calcVatAmt', { r: rate }), fmt(vat)],
            [t('calcGross'), fmt(gross), true],
          ]);
        };
        document.getElementById('cv-add').onclick = () => run('add');
        document.getElementById('cv-rem').onclick = () => run('rem');
        document.getElementById('cv-amt').oninput = () => run('add');
        document.getElementById('cv-rate').oninput = () => run('add');
      }
      if (tab === 'disc') {
        const run = () => {
          const price = num(document.getElementById('cd-price').value);
          const pct = num(document.getElementById('cd-pct').value);
          const out = document.getElementById('cd-out');
          if (price === null || pct === null) { out.innerHTML = ''; return; }
          const saved = price * pct / 100;
          out.innerHTML = resCard([
            [t('calcSaved'), fmt(saved)],
            [t('calcFinal'), fmt(price - saved), true],
          ]);
        };
        document.getElementById('cd-price').oninput = run;
        document.getElementById('cd-pct').oninput = run;
      }
      if (tab === 'pct') {
        const run = () => {
          const p1 = num(document.getElementById('cp-p1').value), v1 = num(document.getElementById('cp-v1').value);
          const v2 = num(document.getElementById('cp-v2').value), v3 = num(document.getElementById('cp-v3').value);
          const o = num(document.getElementById('cp-old').value), n = num(document.getElementById('cp-new').value);
          const rows = [];
          if (p1 !== null && v1 !== null) rows.push([t('calcRes1', { p: p1, v: fmt(v1) }), fmt(p1 * v1 / 100), true]);
          if (v2 !== null && v3) rows.push([t('calcRes2'), fmt(v2 / v3 * 100) + '%', true]);
          if (o && n !== null) { const ch = (n - o) / Math.abs(o) * 100; rows.push([t('calcRes3'), (ch >= 0 ? '+' : '') + fmt(ch) + '%', true]); }
          document.getElementById('cp-out').innerHTML = rows.length ? resCard(rows) : '';
        };
        ['cp-p1', 'cp-v1', 'cp-v2', 'cp-v3', 'cp-old', 'cp-new'].forEach((id) => { document.getElementById(id).oninput = run; });
      }
      if (tab === 'exp') {
        const paintList = () => {
          const total = expenses.reduce((a, e) => a + e.amt, 0);
          document.getElementById('ce-list').innerHTML = (expenses.length ? `<div class="notes-box" style="margin-top:12px">
            ${expenses.map((e, i) => `<div class="activity-row" style="gap:8px"><span style="flex:1">${esc(e.name)}</span><b style="direction:ltr">${fmt(e.amt)}</b><button class="icon-btn danger ce-rm" data-i="${i}">🗑</button></div>`).join('')}
            <div class="activity-row" style="gap:8px;border-top:1px solid var(--line,#e5e5e5);padding-top:8px"><span style="flex:1"><b>${t('calcTotal')}</b></span><b style="direction:ltr;color:var(--primary-deep);font-size:1.15em">${fmt(total)}</b></div>
          </div>
          <div style="text-align:center;margin-top:8px"><button class="btn btn-ghost btn-sm" id="ce-clear">🗑 ${t('calcClear')}</button></div>` : '');
          document.querySelectorAll('.ce-rm').forEach((b) => { b.onclick = () => { expenses.splice(+b.dataset.i, 1); localStorage.setItem(LS_KEY, JSON.stringify(expenses)); paintList(); }; });
          const clr = document.getElementById('ce-clear');
          if (clr) clr.onclick = () => { expenses = []; localStorage.setItem(LS_KEY, '[]'); paintList(); };
        };
        const add = () => {
          const name = document.getElementById('ce-name').value.trim();
          const amt = num(document.getElementById('ce-amt').value);
          if (!name || amt === null) { toast(t('fillAll'), 'warn'); return; }
          expenses.push({ name, amt });
          localStorage.setItem(LS_KEY, JSON.stringify(expenses));
          document.getElementById('ce-name').value = ''; document.getElementById('ce-amt').value = '';
          paintList();
        };
        document.getElementById('ce-add').onclick = add;
        document.getElementById('ce-amt').onkeydown = (e) => { if (e.key === 'Enter') add(); };
        paintList();
      }
    }

    paint();
  }

  return { view };
})();
