// purchasing.js — purchasing center (المشتريات): purchase orders with supplier, cost and status.
// Shared team data. Totals are plain sums of the recorded orders — nothing is estimated.
window.Purchasing = (function () {
  const fmt = (n) => (Math.round((+n || 0) * 100) / 100).toLocaleString('en-EG');

  async function view(shell, t, H) {
    const { DB, esc, toast } = H;

    async function render() {
      const rows = await DB.listPurOrders().catch(() => []);
      const total = (r) => (+r.qty || 0) * (+r.unit_cost || 0);
      const ordered = rows.filter((r) => r.status === 'ordered');
      const received = rows.filter((r) => r.status === 'received');
      const spendOrdered = ordered.reduce((s, r) => s + total(r), 0);
      const spendReceived = received.reduce((s, r) => s + total(r), 0);

      const badge = (r) => {
        if (r.status === 'received') return `<span class="badge badge-approved">${t('purReceived')}</span>`;
        if (r.status === 'cancelled') return `<span class="badge badge-rejected">${t('purCancelled')}</span>`;
        return `<span class="badge badge-pending">${t('purOrdered')}</span>`;
      };

      shell(`
      <div class="section-title"><span class="st-ico">🛒</span> ${t('purTitle')}</div>
      <p class="call-note">${t('purSub')}</p>
      <div class="stats-row">
        <div class="stat"><div class="num">${ordered.length}</div><div class="label">${t('purOrdered')}</div></div>
        <div class="stat"><div class="num">${received.length}</div><div class="label">${t('purReceived')}</div></div>
        <div class="stat"><div class="num">${fmt(spendOrdered)}</div><div class="label">${t('purSpendOrdered')}</div></div>
        <div class="stat"><div class="num">${fmt(spendReceived)}</div><div class="label">${t('purSpendReceived')}</div></div>
      </div>

      <div class="notes-box" style="display:flex;gap:8px;flex-wrap:wrap;align-items:center">
        <input class="input" id="pur-item" placeholder="${t('purItemPh')}" style="flex:2;min-width:130px">
        <input class="input" id="pur-supplier" placeholder="${t('purSupplierPh')}" style="flex:1;min-width:110px">
        <input class="input" id="pur-qty" type="number" min="0" step="any" placeholder="${t('purQty')}" style="width:80px">
        <input class="input" id="pur-cost" type="number" min="0" step="any" placeholder="${t('purCost')}" style="width:100px">
        <input class="input" id="pur-note" placeholder="${t('purNotePh')}" style="flex:1;min-width:100px">
        <button class="btn btn-primary btn-sm" id="pur-add">${t('purAdd')}</button>
      </div>

      ${rows.length ? `<div class="file-list">${rows.map((r) => `
        <div class="reminder-row"><div class="rem-ico">${r.status === 'received' ? '📦' : r.status === 'cancelled' ? '✖️' : '🛒'}</div>
        <div><div class="rem-title">${esc(r.item)}${r.supplier ? ' — ' + esc(r.supplier) : ''}</div>
        <div class="rem-date">${r.qty != null ? fmt(r.qty) : ''}${r.unit_cost != null ? ' × ' + fmt(r.unit_cost) : ''}${total(r) ? ' = ' + fmt(total(r)) : ''}${r.order_date ? ' · ' + H.fmtDate(r.order_date) : ''}${r.note ? ' · ' + esc(r.note) : ''}</div></div>
        <div class="actions">${badge(r)}
        ${r.status === 'ordered' ? `<button class="icon-btn" data-recv="${r.id}" title="${t('purMarkReceived')}">📦</button><button class="icon-btn" data-cancel="${r.id}" title="${t('purMarkCancelled')}">✖️</button>` : ''}
        <button class="icon-btn danger" data-del="${r.id}" title="${t('del')}">🗑</button></div></div>`).join('')}</div>`
        : `<div class="empty-state"><div class="t">${t('purNone')}</div></div>`}`, 'sections');

      document.getElementById('pur-add').onclick = async () => {
        const item = document.getElementById('pur-item').value.trim();
        if (!item) { toast(t('purItemReq'), 'warn'); return; }
        try {
          await DB.addPurOrder({
            item,
            supplier: document.getElementById('pur-supplier').value.trim() || null,
            qty: document.getElementById('pur-qty').value === '' ? null : +document.getElementById('pur-qty').value,
            unit_cost: document.getElementById('pur-cost').value === '' ? null : +document.getElementById('pur-cost').value,
            order_date: new Date().toISOString().slice(0, 10),
            note: document.getElementById('pur-note').value.trim() || null,
          });
          toast('✓', 'ok'); render();
        } catch (e) { toast(e.message || String(e), 'warn'); }
      };
      document.querySelectorAll('[data-recv]').forEach((b) => b.onclick = async () => {
        try { await DB.updPurOrder(b.dataset.recv, { status: 'received' }); toast('📦', 'ok'); render(); } catch (e) { toast(e.message || String(e), 'warn'); }
      });
      document.querySelectorAll('[data-cancel]').forEach((b) => b.onclick = async () => {
        try { await DB.updPurOrder(b.dataset.cancel, { status: 'cancelled' }); toast('✖️', 'ok'); render(); } catch (e) { toast(e.message || String(e), 'warn'); }
      });
      document.querySelectorAll('[data-del]').forEach((b) => b.onclick = async () => {
        try { await DB.delPurOrder(b.dataset.del); toast('🗑', 'ok'); render(); } catch (e) { toast(e.message || String(e), 'warn'); }
      });
    }

    await render();
  }

  return { view };
})();
