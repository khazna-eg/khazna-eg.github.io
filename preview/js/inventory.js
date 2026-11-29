// inventory.js — warehouses & stock (المخازن والمخزون): warehouses, items, in/out movements.
// All data stored in the database and shared with the team. Stock = sum(in) - sum(out), computed on read.
window.Inventory = (function () {
  const fmt = (n) => (Math.round((+n || 0) * 100) / 100).toLocaleString('en-EG');

  async function view(shell, t, H) {
    const { DB, esc, toast } = H;

    async function render() {
      const [whs, items, moves] = await Promise.all([
        DB.listWarehouses().catch(() => []), DB.listWhItems().catch(() => []), DB.listWhMoves().catch(() => [])]);
      const whName = (id) => { const w = whs.find((x) => x.id === id); return w ? w.name : '—'; };
      const stock = {};
      moves.forEach((m) => { stock[m.item_id] = (stock[m.item_id] || 0) + (m.direction === 'out' ? -1 : 1) * (+m.qty || 0); });
      const lowCount = items.filter((it) => it.min_qty != null && (stock[it.id] || 0) <= it.min_qty).length;

      shell(`
      <div class="section-title"><span class="st-ico">🏬</span> ${t('whTitle')}</div>
      <p class="call-note">${t('whSub')}</p>
      <div class="stats-row">
        <div class="stat"><div class="num">${whs.length}</div><div class="label">${t('whWarehouses')}</div></div>
        <div class="stat"><div class="num">${items.length}</div><div class="label">${t('whItems')}</div></div>
        <div class="stat"><div class="num">${lowCount}</div><div class="label">${t('whLow')}</div></div>
      </div>

      <div class="section-title"><span class="st-ico">🏬</span> ${t('whWarehouses')} (${whs.length})</div>
      <div class="notes-box" style="display:flex;gap:8px;flex-wrap:wrap">
        <input class="input" id="whw-name" placeholder="${t('whNamePh')}" style="flex:2;min-width:130px">
        <input class="input" id="whw-loc" placeholder="${t('whLocPh')}" style="flex:1;min-width:110px">
        <button class="btn btn-primary btn-sm" id="whw-add">${t('whAddWh')}</button>
      </div>
      ${whs.length ? `<div class="file-list">${whs.map((w) => `
        <div class="reminder-row"><div class="rem-ico">🏬</div>
        <div><div class="rem-title">${esc(w.name)}</div><div class="rem-date">${esc(w.location || '')}</div></div>
        <div class="actions"><button class="icon-btn danger" data-whdel="${w.id}" title="${t('del')}">🗑</button></div></div>`).join('')}</div>`
        : `<div class="empty-state"><div class="t">${t('whNoWh')}</div></div>`}

      <div class="section-title"><span class="st-ico">📦</span> ${t('whItems')} (${items.length})</div>
      <div class="notes-box" style="display:flex;gap:8px;flex-wrap:wrap;align-items:center">
        <input class="input" id="whi-name" placeholder="${t('whItemPh')}" style="flex:2;min-width:130px">
        <select class="input" id="whi-wh" style="flex:1;min-width:110px"><option value="">${t('whPickWh')}</option>${whs.map((w) => `<option value="${w.id}">${esc(w.name)}</option>`).join('')}</select>
        <input class="input" id="whi-unit" placeholder="${t('whUnitPh')}" style="width:90px">
        <input class="input" id="whi-min" type="number" min="0" step="any" placeholder="${t('whMinPh')}" style="width:110px" title="${t('whMinPh')}">
        <button class="btn btn-primary btn-sm" id="whi-add">${t('whAddItem')}</button>
      </div>
      ${items.length ? `<div class="file-list">${items.map((it) => {
        const q = stock[it.id] || 0;
        const low = it.min_qty != null && q <= it.min_qty;
        return `
        <div class="reminder-row"><div class="rem-ico">${low ? '🟠' : '📦'}</div>
        <div><div class="rem-title">${esc(it.name)}${it.unit ? ' (' + esc(it.unit) + ')' : ''}</div>
        <div class="rem-date">${esc(whName(it.warehouse_id))}${it.min_qty != null ? ' · ' + t('whMinPh') + ': ' + fmt(it.min_qty) : ''}</div></div>
        <div class="actions"><span class="badge ${low ? 'badge-pending' : 'badge-approved'}">${fmt(q)}</span>
        <button class="icon-btn danger" data-itemdel="${it.id}" title="${t('del')}">🗑</button></div></div>`;
      }).join('')}</div>` : `<div class="empty-state"><div class="t">${t('whNoItems')}</div></div>`}

      <div class="section-title"><span class="st-ico">🔄</span> ${t('whMoves')} (${moves.length})</div>
      <div class="notes-box" style="display:flex;gap:8px;flex-wrap:wrap;align-items:center">
        <select class="input" id="whm-item" style="flex:1;min-width:130px"><option value="">${t('whPickItem')}</option>${items.map((it) => `<option value="${it.id}">${esc(it.name)} — ${esc(whName(it.warehouse_id))}</option>`).join('')}</select>
        <select class="input" id="whm-dir" style="width:auto"><option value="in">${t('whIn')}</option><option value="out">${t('whOut')}</option></select>
        <input class="input" id="whm-qty" type="number" min="0" step="any" placeholder="${t('whQty')}" style="width:90px">
        <input class="input" id="whm-note" placeholder="${t('whNotePh')}" style="flex:1;min-width:100px">
        <button class="btn btn-primary btn-sm" id="whm-add">${t('whAddMove')}</button>
      </div>
      ${moves.length ? `<div class="file-list">${moves.slice(0, 30).map((m) => {
        const it = items.find((x) => x.id === m.item_id);
        return `
        <div class="reminder-row"><div class="rem-ico">${m.direction === 'out' ? '📤' : '📥'}</div>
        <div><div class="rem-title">${it ? esc(it.name) : '—'} — ${m.direction === 'out' ? t('whOut') : t('whIn')} ${fmt(m.qty)}${it && it.unit ? ' ' + esc(it.unit) : ''}</div>
        <div class="rem-date">${m.move_date ? H.fmtDate(m.move_date) : H.fmtDate(m.created_at)}${m.note ? ' · ' + esc(m.note) : ''}</div></div>
        <div class="actions"><button class="icon-btn danger" data-mvdel="${m.id}" title="${t('del')}">🗑</button></div></div>`;
      }).join('')}</div>` : `<div class="empty-state"><div class="t">${t('whNoMoves')}</div></div>`}`, 'sections');

      document.getElementById('whw-add').onclick = async () => {
        const name = document.getElementById('whw-name').value.trim();
        if (!name) { toast(t('whNameReq'), 'warn'); return; }
        try {
          await DB.addWarehouse({ name, location: document.getElementById('whw-loc').value.trim() || null });
          toast('✓', 'ok'); render();
        } catch (e) { toast(e.message || String(e), 'warn'); }
      };
      document.querySelectorAll('[data-whdel]').forEach((b) => b.onclick = async () => {
        try { await DB.delWarehouse(b.dataset.whdel); toast('🗑', 'ok'); render(); } catch (e) { toast(e.message || String(e), 'warn'); }
      });
      document.getElementById('whi-add').onclick = async () => {
        const name = document.getElementById('whi-name').value.trim();
        if (!name) { toast(t('whItemReq'), 'warn'); return; }
        try {
          await DB.addWhItem({
            name,
            warehouse_id: document.getElementById('whi-wh').value || null,
            unit: document.getElementById('whi-unit').value.trim() || null,
            min_qty: document.getElementById('whi-min').value === '' ? null : +document.getElementById('whi-min').value,
          });
          toast('✓', 'ok'); render();
        } catch (e) { toast(e.message || String(e), 'warn'); }
      };
      document.querySelectorAll('[data-itemdel]').forEach((b) => b.onclick = async () => {
        try { await DB.delWhItem(b.dataset.itemdel); toast('🗑', 'ok'); render(); } catch (e) { toast(e.message || String(e), 'warn'); }
      });
      document.getElementById('whm-add').onclick = async () => {
        const item = document.getElementById('whm-item').value;
        const qty = +document.getElementById('whm-qty').value;
        if (!item) { toast(t('whPickItemFirst'), 'warn'); return; }
        if (!qty || qty <= 0) { toast(t('whQtyReq'), 'warn'); return; }
        try {
          await DB.addWhMove({
            item_id: item,
            direction: document.getElementById('whm-dir').value,
            qty,
            move_date: new Date().toISOString().slice(0, 10),
            note: document.getElementById('whm-note').value.trim() || null,
          });
          toast('✓', 'ok'); render();
        } catch (e) { toast(e.message || String(e), 'warn'); }
      };
      document.querySelectorAll('[data-mvdel]').forEach((b) => b.onclick = async () => {
        try { await DB.delWhMove(b.dataset.mvdel); toast('🗑', 'ok'); render(); } catch (e) { toast(e.message || String(e), 'warn'); }
      });
    }

    await render();
  }

  return { view };
})();
