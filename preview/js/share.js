// share.js — public read-only accountant view of ONE company's folder via an expiring token.
window.SharePage = (() => {
  const esc = (x) => String(x == null ? '' : x).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  async function view(token) {
    const app = document.getElementById('app');
    const DB = window.__KHAZNA_DB;
    app.innerHTML = `<div class="auth-wrap"><div class="auth-card" style="max-width:640px">
      <div class="logo-lg"><img src="assets/logo.svg" alt=""><div class="t1">خزنة</div><div class="t2">رابط مشاركة للمحاسب</div></div>
      <div id="sh-body"><div class="empty-state"><div class="big">⏳</div></div></div>
    </div></div>`;
    const body = document.getElementById('sh-body');
    let rows = [];
    try { rows = await DB.getSharedFiles(token); } catch (e) { rows = []; }
    if (!rows.length) {
      body.innerHTML = `<div class="empty-state"><div class="big">🔗</div><div class="t">اللينك ده انتهى أو اتلغى</div></div>`;
      return;
    }
    const comp = rows[0].company_name;
    const exp = new Date(rows[0].link_expires_at).toLocaleDateString('ar-EG', { day: 'numeric', month: 'long', year: 'numeric' });
    body.innerHTML = `
      <div style="font-weight:800;color:var(--navy);margin-bottom:4px">🗂️ ${esc(comp)}</div>
      <div style="font-size:.78rem;color:var(--muted);margin-bottom:4px">عرض قراءة فقط — ينتهي في ${esc(exp)}</div>
      <div style="font-size:.78rem;color:var(--muted);margin-bottom:10px">الملفات شديدة الحساسية (بطاقات، رواتب، بيانات بنكية، توكيلات) مش مشمولة في المشاركة</div>
      <div class="file-list">${rows.map((r, i) => `<div class="reminder-row">
        <div class="rem-ico">📄</div>
        <div><div class="rem-title">${esc(r.file_name)}</div><div class="rem-date">${Math.round((r.size_bytes || 0) / 1024)} KB · ${new Date(r.uploaded_at).toLocaleDateString('ar-EG')}</div></div>
        <button class="btn btn-sm btn-primary" data-sh-open="${i}">فتح</button>
      </div>`).join('')}</div>`;
    body.querySelectorAll('[data-sh-open]').forEach((b) => b.onclick = async () => {
      b.disabled = true;
      try { const url = await DB.getFileUrl({ storage_path: rows[+b.dataset.shOpen].storage_path }); window.open(url, '_blank'); } catch (e) { /* expired */ }
      b.disabled = false;
    });
  }
  return { view };
})();
