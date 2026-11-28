// closecheck.js — fiscal year close checklist (قائمة إقفال السنة المالية).
// Interactive checklist kept in localStorage on the device only; nothing stored in the database.
window.CloseCheck = (function () {
  const LS_KEY = 'khazna-closecheck-v1';
  const STEPS = ['cc1', 'cc2', 'cc3', 'cc4', 'cc5', 'cc6', 'cc7', 'cc8', 'cc9', 'cc10'];

  function load() {
    try { return JSON.parse(localStorage.getItem(LS_KEY) || '{}'); } catch (e) { return {}; }
  }
  function save(state) {
    try { localStorage.setItem(LS_KEY, JSON.stringify(state)); } catch (e) { /* private mode */ }
  }

  async function view(shell, t, H) {
    const { toast } = H;
    let state = load();

    function paint() {
      const done = STEPS.filter((k) => state[k]).length;
      const pct = Math.round((done / STEPS.length) * 100);
      const out = document.getElementById('cc-out');
      out.innerHTML = `
        <div class="stats-row" style="margin-top:14px">
          <div class="stat"><div class="num">${done}/${STEPS.length}</div><div class="label">${t('ccDone')}</div></div>
          <div class="stat"><div class="num" style="color:${pct === 100 ? 'var(--ok)' : 'var(--gold-deep)'}">${pct}%</div><div class="label">${t('ccProgress')}</div></div>
        </div>
        <div class="notes-box" style="margin-top:12px">
          <div style="height:8px;border-radius:99px;background:var(--line,#e5e7eb);overflow:hidden">
            <div style="height:100%;width:${pct}%;background:${pct === 100 ? 'var(--ok)' : 'var(--gold-deep)'};transition:width .3s"></div>
          </div>
          ${pct === 100 ? `<p style="color:var(--ok);font-weight:700;margin-top:8px">🎉 ${t('ccAllDone')}</p>` : ''}
        </div>
        <div class="notes-box" style="margin-top:12px">
          ${STEPS.map((k, i) => `<label class="activity-row" style="gap:10px;cursor:pointer">
            <input type="checkbox" data-cc="${k}" ${state[k] ? 'checked' : ''} style="width:18px;height:18px;accent-color:var(--ok)">
            <span style="flex:1;${state[k] ? 'text-decoration:line-through;color:var(--muted)' : ''}">${i + 1}. ${t(k)}</span>
          </label>`).join('')}
        </div>
        <div style="margin-top:12px"><button class="btn btn-ghost btn-sm" id="cc-reset">↺ ${t('ccReset')}</button></div>`;
      out.querySelectorAll('input[data-cc]').forEach((cb) => {
        cb.onchange = () => {
          state[cb.dataset.cc] = cb.checked;
          save(state);
          paint();
        };
      });
      document.getElementById('cc-reset').onclick = () => {
        state = {};
        save(state);
        paint();
        toast(t('ccResetDone'), 'ok');
      };
    }

    shell(`
      <div class="breadcrumb"><a href="#/home">${t('navHome')}</a> ‹ <b>${t('ccTitle')}</b></div>
      <div class="company-head"><div class="folder-ico">🗃️</div><h1>${t('ccTitle')}</h1></div>
      <p style="color:var(--muted);margin-bottom:4px">${t('ccSub')}</p>
      <p style="color:var(--muted);font-size:.82rem;margin-bottom:14px">${t('ccNote')}</p>
      <div id="cc-out"></div>`, 'sections');
    paint();
  }
  return { view };
})();
