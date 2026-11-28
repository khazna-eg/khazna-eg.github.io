// upload.js — upload pipeline with AI auto-sort (classify, dedupe, rename).
window.Upload = (function () {
  // v144: client-side image compression before upload (saves B2 storage; no libraries).
  async function maybeCompress(file) {
    try {
      if (!file || !/^image\/(jpeg|png|webp)$/.test(file.type || '')) return { file, note: null };
      if (file.size <= 800 * 1024) return { file, note: null };
      const bmp = await createImageBitmap(file);
      const MAX = 2048;
      const scale = Math.min(1, MAX / Math.max(bmp.width, bmp.height));
      const w = Math.max(1, Math.round(bmp.width * scale));
      const h = Math.max(1, Math.round(bmp.height * scale));
      const cv = document.createElement('canvas');
      cv.width = w; cv.height = h;
      cv.getContext('2d').drawImage(bmp, 0, 0, w, h);
      if (bmp.close) bmp.close();
      const blob = await new Promise((res) => cv.toBlob(res, 'image/jpeg', 0.82));
      if (!blob || blob.size >= file.size) return { file, note: null };
      const name = (file.name || 'image').replace(/\.(png|webp|jpg|jpeg)$/i, '') + '.jpg';
      return { file: new File([blob], name, { type: 'image/jpeg' }), note: { from: file.size, to: blob.size } };
    } catch (e) { return { file, note: null }; }
  }
  let jsPdfP = null;
  function loadJsPdf() {
    if (window.jspdf && window.jspdf.jsPDF) return Promise.resolve(window.jspdf.jsPDF);
    if (!jsPdfP) jsPdfP = new Promise((res, rej) => {
      const sc = document.createElement('script');
      sc.src = 'https://cdn.jsdelivr.net/npm/jspdf@2.5.2/dist/jspdf.umd.min.js';
      sc.onload = () => (window.jspdf && window.jspdf.jsPDF) ? res(window.jspdf.jsPDF) : rej(new Error('jspdf missing'));
      sc.onerror = () => { jsPdfP = null; rej(new Error('jspdf load failed')); };
      document.head.appendChild(sc);
    });
    return jsPdfP;
  }
  function fitPage(img) {
    return new Promise((res) => {
      const im = new Image();
      im.onload = () => {
        const MAX = 1600;
        let w = im.naturalWidth, h = im.naturalHeight;
        if (Math.max(w, h) > MAX) { const k = MAX / Math.max(w, h); w = Math.round(w * k); h = Math.round(h * k); }
        const cv = document.createElement('canvas'); cv.width = w; cv.height = h;
        cv.getContext('2d').drawImage(im, 0, 0, w, h);
        res({ url: cv.toDataURL('image/jpeg', 0.85), w, h });
      };
      im.onerror = () => res(null);
      im.src = img;
    });
  }
  async function buildScanPdf(pages, name) {
    const JsPDF = await loadJsPdf();
    const doc = new JsPDF({ unit: 'mm', format: 'a4' });
    for (let i = 0; i < pages.length; i++) {
      const pg = pages[i];
      if (i > 0) doc.addPage();
      const pw = 210, ph = 297, m = 8;
      const k = Math.min((pw - 2 * m) / pg.w, (ph - 2 * m) / pg.h);
      const w = pg.w * k, h = pg.h * k;
      doc.addImage(pg.url, 'JPEG', (pw - w) / 2, (ph - h) / 2, w, h);
    }
    const blob = doc.output('blob');
    return new File([blob], name, { type: 'application/pdf' });
  }

  async function view(shell, t, H) {
    const { S, DB, E, esc, toast, openModal, closeModal } = H;
    await H.loadCompanies();
    shell(`
      <div class="section-title"><span class="st-ico">📥</span> ${t('smartInbox')}</div>
      <div class="muted" style="margin-bottom:10px">${t('smartInboxSub')}</div>
      <div class="dropzone" id="dz">
        <div class="big">📂</div>
        <div class="t1">${t('uploadTitle')}</div>
        <div class="t2">${t('uploadSub')}</div>
        <input type="file" id="dz-in" multiple style="display:none">
      </div>
      <div style="margin-top:12px"><button class="btn btn-ghost btn-block" id="scan-btn">📷 ${t('scanBtn')}</button></div>
      <input type="file" id="scan-in" accept="image/*" capture="environment" style="display:none">
            <div class="upload-list" id="ul"></div>
      <div style="margin-top:18px;display:none" id="up-bar-wrap">
        <button class="btn btn-primary btn-block" id="up-go">${t('uploadAll')}</button>
      </div>`, 'upload');

    const rows = [];
    const dz = document.getElementById('dz');
    const inp = document.getElementById('dz-in');
    dz.onclick = () => inp.click();
    dz.ondragover = (e) => { e.preventDefault(); dz.classList.add('over'); };
    dz.ondragleave = () => dz.classList.remove('over');
    dz.ondrop = (e) => { e.preventDefault(); dz.classList.remove('over'); addFiles(e.dataTransfer.files); };
    inp.onchange = () => addFiles(inp.files);

    // ---- camera scan to PDF ----
    const scanPages = [];
    const scanIn = document.getElementById('scan-in');
    function scanRender() {
      const grid = document.getElementById('scan-grid');
      grid.innerHTML = scanPages.length ? scanPages.map((p, i) => `
        <div style="position:relative;border:1px solid var(--border,#e5e7eb);border-radius:10px;overflow:hidden">
          <img src="${p.url}" style="width:100%;height:110px;object-fit:cover;display:block">
          <div style="position:absolute;inset-inline-start:6px;top:6px;background:rgba(0,0,0,.55);color:#fff;border-radius:8px;padding:1px 8px;font-size:.75rem">${t('scanPage', { n: i + 1 })}</div>
          <button data-sdel="${i}" style="position:absolute;inset-inline-end:6px;top:6px;background:rgba(220,38,38,.9);color:#fff;border:none;border-radius:8px;padding:1px 8px;cursor:pointer">✕</button>
        </div>`).join('') : `<div class="empty-state"><div class="big">📷</div><div class="t">${t('scanEmpty')}</div></div>`;
      document.getElementById('scan-make').disabled = !scanPages.length;
      grid.querySelectorAll('[data-sdel]').forEach((b) => { b.onclick = () => { scanPages.splice(+b.dataset.sdel, 1); scanRender(); }; });
    }
    document.getElementById('scan-btn').onclick = () => {
      openModal(`<h3>📷 ${t('scanTitle')}</h3>
        <div id="scan-grid" style="display:grid;grid-template-columns:repeat(2,1fr);gap:10px;margin:12px 0"></div>
        <div class="modal-actions" style="display:flex;gap:10px;flex-wrap:wrap">
          <button class="btn btn-ghost" id="scan-add">➕ ${t('scanAdd')}</button>
          <button class="btn btn-primary" id="scan-make">${t('scanMake')}</button>
          <button class="btn btn-ghost" id="scan-close">${t('close')}</button>
        </div>`);
      scanRender();
      document.getElementById('scan-close').onclick = () => closeModal();
      document.getElementById('scan-add').onclick = () => scanIn.click();
      document.getElementById('scan-make').onclick = async () => {
        if (!scanPages.length) return;
        const btn = document.getElementById('scan-make');
        btn.disabled = true; btn.textContent = '⏳ ' + t('scanWorking');
        try {
          const now = new Date();
          const stamp = now.getFullYear() + String(now.getMonth() + 1).padStart(2, '0') + String(now.getDate()).padStart(2, '0') + '-' + String(now.getHours()).padStart(2, '0') + String(now.getMinutes()).padStart(2, '0');
          const pdf = await buildScanPdf(scanPages, 'مسح-' + stamp + '.pdf');
          scanPages.length = 0;
          closeModal();
          addFiles([pdf]);
        } catch (e) { toast(t('scanErr')); btn.disabled = false; btn.textContent = t('scanMake'); }
      };
    };
    scanIn.onchange = () => {
      const f = scanIn.files && scanIn.files[0];
      scanIn.value = '';
      if (!f) return;
      const rd = new FileReader();
      rd.onload = async () => {
        const pg = await fitPage(rd.result);
        if (pg) { scanPages.push(pg); scanRender(); }
      };
      rd.readAsDataURL(f);
    };

    async function addFiles(list) {
      const existing = await DB.listFiles({});
      const hashes = new Set(existing.map((f) => f.sha256).filter(Boolean));
      for (const file of list) {
        const row = { file, companyId: null, section: null, docType: null, newName: file.name, dup: false, confident: false };
        rows.push(row);
        renderRows();
        // async analysis
        const BIG = 8 * 1024 * 1024, OCR_MAX = 5 * 1024 * 1024;
        try {
          let text = '';
          if (file.size <= BIG) {
            const hash = await E.sha256(file);
            row.sha256 = hash;
            row.dup = hashes.has(hash);
            if ((file.type || '').includes('pdf') || file.name.toLowerCase().endsWith('.pdf')) {
              text = await extractPdfText(file, 12).catch(() => '');
            } else if ((file.type || '').startsWith('image/') && file.size <= OCR_MAX) {
              row.ocr = true; renderRows();
              text = await ocrImage(file).catch(() => '');
              row.ocr = false;
            } else if ((file.type || '').startsWith('text/') || /\.(txt|csv|json|md|xml|log)$/i.test(file.name)) {
              text = (await file.text()).slice(0, 60000);
            }
          }
          row.textHead = text.slice(0, 1500);
          row.contentText = (text || '').slice(0, 20000);
          row.extracted = E.extractData(text);
          row.docType = E.guessDocType(file.name, text);
          const gs = E.suggestSection(file.name, text, row.docType && row.docType.id);
          row.section = gs.section;
          row.confident = gs.confident;
          row.learned = gs.learned;
          row.aiSection = gs.section;
          const gc = E.guessCompany(file.name, S.companies, text);
          row.companyId = gc ? gc.id : null;
          const c = S.companies.find((x) => x.id === row.companyId);
          if (c) row.newName = E.autoName(file, c.name.replace(/^شركة\s*/, ''), row.docType, (row.extracted.dates[0] || '').split('/').reverse().join('-'));
        } catch (e) { /* keep defaults */ }
        renderRows();
      }
    }

    function renderRows() {
      const ul = document.getElementById('ul');
      ul.innerHTML = rows.map((r, i) => `
        <div class="upload-row" style="${!r.companyId ? 'border-color:var(--gold)' : ''}">
          <div class="top">
            <span class="file-pill">📄 <span>${esc(r.file.name)}</span></span>
            ${r.dup ? `<span class="badge badge-rejected">${t('duplicateWarn')}</span>` : ''}
            ${r.ocr ? `<span class="badge badge-pending">⏳ ${t('ocrReading')}</span>` : ''}
            ${r.learned ? `<span class="suggestion">${t('learnBadge')}</span>` : r.companyId ? `<span class="suggestion">✨ ${t('suggestedByAI')}</span>` : `<span class="badge badge-pending">${t('needsCompany')}</span>`}
          </div>
          <div class="pickers">
            <select class="input" data-row="${i}" data-f="company">
              <option value="">${t('pickCompany')}</option>
              ${S.companies.map((c) => `<option value="${c.id}" ${r.companyId === c.id ? 'selected' : ''}>${esc(c.name)}</option>`).join('')}
              <option value="__new" ${r.companyId === '__new' ? 'selected' : ''}>${t('chipNewCompany')}</option>
            </select>
            <select class="input" data-row="${i}" data-f="section">
              <option value="">${t('pickSection')}</option>
              ${['founding', 'tax', 'audit'].map((s) => `<option value="${s}" ${r.section === s ? 'selected' : ''}>${t(s)}</option>`).join('')}
            </select>
          </div>
          <div class="pickers" style="margin-top:10px;grid-template-columns:1fr">
            <input class="input" data-row="${i}" data-f="name" value="${esc(r.newName)}" placeholder="${t('newName')}">
          </div>
          ${r.companyId === '__new' ? `<div class="pickers" style="margin-top:10px;grid-template-columns:1fr"><input class="input" data-row="${i}" data-f="newc" placeholder="${t('newCompanyPh')}" value="${esc(r.newCompany || '')}"></div>` : ''}
          <div class="progress" id="prog-${i}" style="display:none"><div style="width:0%"></div></div>
        </div>`).join('');
      document.getElementById('up-bar-wrap').style.display = rows.length ? 'block' : 'none';
      ul.querySelectorAll('select,input').forEach((el) => {
        el.onchange = el.oninput = () => {
          const r = rows[+el.dataset.row];
          const f = el.dataset.f;
          if (f === 'company') r.companyId = el.value || null;
          if (f === 'section') r.section = el.value || null;
          if (f === 'name') r.newName = el.value;
          if (f === 'newc') r.newCompany = el.value;
          if (f === 'company') renderRows();
        };
      });
    }

    document.getElementById('up-go').onclick = async () => {
      for (const r of rows) {
        if (r.companyId === '__new') {
          if (!r.newCompany) { toast(t('needsCompany'), 'err'); return; }
          const c = await DB.addCompany(r.newCompany);
          S.companies.push(c);
          r.companyId = c.id;
        }
        if (!r.companyId || !r.section) { toast(t('needsCompany'), 'err'); return; }
        if (r.section !== r.aiSection) {
          const pats = E.rulePatterns(r.file.name, r.docType && r.docType.id);
          if (pats.length) DB.learnClassRule(pats[0], r.section).then(() => DB.listClassRules()).then((rs) => E.setClassRules(rs)).catch(() => {});
        }
      }
      let done = 0;
      for (let i = 0; i < rows.length; i++) {
        const r = rows[i];
        const prog = document.getElementById('prog-' + i);
        if (prog) { prog.style.display = 'block'; prog.firstElementChild.style.width = '50%'; }
        const cz = await maybeCompress(r.file);
        if (cz.note) r.compressed = cz.note;
        let upSha = r.sha256;
        if (cz.note) { try { upSha = await E.sha256(cz.file); } catch (e) { upSha = null; } }
        await DB.uploadFile(cz.file, {
          onProgress: (p) => { const el = document.getElementById('prog-' + i); if (el) el.firstElementChild.style.width = (5 + Math.round(90 * p)) + '%'; },
          companyId: r.companyId, section: r.section, fileName: (cz.note && r.newName === r.file.name) ? cz.file.name : (r.newName || cz.file.name),
          sha256: upSha, year: r.extracted && r.extracted.dates[0] ? +(r.extracted.dates[0].match(/\d{4}/) || [null])[0] || null : null,
          contentText: r.contentText || '',
          meta: { text_head: r.textHead || '', extracted: r.extracted || null, doc_type: r.docType ? r.docType.id : null, compressed: cz.note ? { from: cz.note.from, to: cz.note.to } : undefined },
          importance: r.docType && ['return', 'vat', 'withhold'].includes(r.docType.id) ? 'high' : 'normal'
        });
        if (prog) prog.firstElementChild.style.width = '100%';
        done++;
      }
      await DB.logActivity(t('msgUploaded', { n: done }), '');
      toast(t('uploaded') + ' ✓', 'ok');
      const nComp = rows.filter((r) => r.compressed).length;
      if (nComp) {
        const saved = rows.reduce((a, r) => a + (r.compressed ? r.compressed.from - r.compressed.to : 0), 0);
        toast('🗜️ ' + t('compressNote', { n: nComp, s: (saved / 1048576).toFixed(1) + ' MB' }), 'ok');
      }
      try {
        const u = await DB.storageUsage();
        const pct = u.total / (10 * 1024 * 1024 * 1024) * 100;
        if (pct >= 90) toast('🚨 ' + t('storageWarn90', { p: Math.round(pct) }), 'warn');
        else if (pct >= 80) toast('⚠️ ' + t('storageWarn80', { p: Math.round(pct) }), 'warn');
      } catch (e) { /* ignore */ }
      const first = rows[0];
      location.hash = '#/section/' + first.companyId + '/' + first.section;
    };
  }

  // Lazy pdf.js for in-browser text extraction (free, no server).
  let pdfReady = null;
  function ensurePdfJs() {
    if (pdfReady) return pdfReady;
    pdfReady = new Promise((res, rej) => {
      const s = document.createElement('script');
      s.src = 'https://cdn.jsdelivr.net/npm/pdfjs-dist@3.11.174/build/pdf.min.js';
      s.integrity = 'sha384-/1qUCSGwTur9vjf/z9lmu/eCUYbpOTgSjmpbMQZ1/CtX2v/WcAIKqRv+U1DUCG6e';
      s.crossOrigin = 'anonymous';
      s.onload = () => {
        window.pdfjsLib.GlobalWorkerOptions.workerSrc = 'https://cdn.jsdelivr.net/npm/pdfjs-dist@3.11.174/build/pdf.worker.min.js';
        res();
      };
      s.onerror = rej;
      document.head.appendChild(s);
    });
    return pdfReady;
  }
  // Lazy Tesseract.js for on-device OCR of photos/scans (free, AR+EN).
  let tessReady = null;
  function ensureTesseract() {
    if (tessReady) return tessReady;
    tessReady = new Promise((res, rej) => {
      const s = document.createElement('script');
      s.src = 'https://cdn.jsdelivr.net/npm/tesseract.js@5.1.0/dist/tesseract.min.js';
      s.integrity = 'sha384-1zP4ZOtlk2FXAOiUArpMuWf7INJJKe/ROfYFAVSeUa11DEfXdKWGiPI3dVma2Gt0';
      s.crossOrigin = 'anonymous';
      s.onload = res;
      s.onerror = rej;
      document.head.appendChild(s);
    });
    return tessReady;
  }
  async function ocrImage(file) {
    await ensureTesseract();
    const url = URL.createObjectURL(file);
    try {
      const res = await window.Tesseract.recognize(url, 'ara+eng', {
        workerPath: 'https://cdn.jsdelivr.net/npm/tesseract.js@5.1.0/dist/worker.min.js',
        corePath: 'https://cdn.jsdelivr.net/npm/tesseract.js-core@5.1.0/tesseract-core.wasm.js',
        langPath: 'https://tessdata.projectnaptha.com/4.0.0'
      });
      return (res && res.data && res.data.text) || '';
    } finally { URL.revokeObjectURL(url); }
  }

  async function extractPdfText(file, maxPages) {
    await ensurePdfJs();
    const buf = await file.arrayBuffer();
    const pdf = await window.pdfjsLib.getDocument({ data: buf }).promise;
    const n = Math.min(pdf.numPages, maxPages || 3);
    let out = '';
    for (let p = 1; p <= n; p++) {
      const page = await pdf.getPage(p);
      const tc = await page.getTextContent();
      out += tc.items.map((i) => i.str).join(' ') + '\n';
    }
    return out;
  }

  return { view, extractPdfText };
})();
