// stickers.js — shared sticker picker. Used by team chat and anywhere stickers are needed.
// Pack images live in private Supabase storage (never the public repo); emoji-art stickers are inline.
window.Stickers = (() => {
  const EMOJI_ART = ['💖', '😂', '🔥', '👏', '🎉', '😍', '🤍', '😴', '💪', '🧿', '☕', '🌹', '✨', '🥺', '😅', '🙏', '😎', '🤔', '💔', '⭐', '🌸', '🍰', '🧸', '💯'];
  const EMOJI_PICK = '😀😁😂🤣😊😍😘🥰😎🤩🥳😇🙃😉😋😜🤪😏😌😴🤤😷🤒🤕🤢🥴😵🤯😳🥺😢😭😤😠😡🤬🤗🤝👍👎👏🙌🙏💪🫶❤️🧡💛💚💙💜🖤🤍💔💕💖💗✨🔥🎉🎊🌹🌸🌙⭐☀️🌈☕🍰🎂🍩🧿🇪🇬'.split(/(\u200d|.[\u{1f3fb}-\u{1f3ff}]?)/u).filter((x) => x.trim());

  // open(DB, { title, onPick }) — onPick({ type: 'image'|'emoji', path?, emoji? })
  async function open(DB, opts) {
    const { t, esc, toast } = opts;
    const overlay = document.createElement('div');
    overlay.className = 'modal-overlay';
    overlay.innerHTML = `<div class="modal wide stk-modal">
      <h3>${esc(opts.title || t('stickers'))}</h3>
      <div class="stk-grid" id="stk-grid"><div class="empty-state"><div class="t">⏳</div></div></div>
      <div class="stk-upload-row">
        <button class="btn btn-ghost btn-sm" id="stk-add">➕ ${esc(t('addSticker'))}</button>
        <input type="file" id="stk-file" accept="image/webp,image/png,image/gif" style="display:none">
      </div>
      <div class="stk-emoji-title">${esc(t('bigEmoji'))}</div>
      <div class="stk-grid stk-emoji-grid">${EMOJI_ART.map((e) => `<button class="stk-cell stk-emoji" data-e="${e}">${e}</button>`).join('')}</div>
      <div class="modal-actions"><button class="btn btn-ghost" id="stk-close">${esc(t('close') || 'قفل')}</button></div>
    </div>`;
    document.body.appendChild(overlay);
    const close = () => overlay.remove();
    overlay.addEventListener('click', (e) => { if (e.target === overlay) close(); });
    overlay.querySelector('#stk-close').onclick = close;

    overlay.querySelectorAll('.stk-emoji').forEach((b) => {
      b.onclick = () => { close(); opts.onPick({ type: 'emoji', emoji: b.dataset.e }); };
    });

    const grid = overlay.querySelector('#stk-grid');
    try {
      const rows = await DB.listStickers();
      const urls = await Promise.all(rows.map((r) => DB.getFileUrl({ storage_path: r.path })));
      const cells = rows.map((r, i) => `<button class="stk-cell" data-path="${esc(r.path)}"><img src="${urls[i]}" loading="lazy" alt=""></button>`);
      grid.innerHTML = cells.join('') || `<div class="empty-state"><div class="t">—</div></div>`;
      grid.querySelectorAll('.stk-cell').forEach((b) => {
        b.onclick = () => { close(); opts.onPick({ type: 'image', path: b.dataset.path }); };
      });
    } catch (e) {
      grid.innerHTML = `<div class="empty-state"><div class="t">⚠️</div></div>`;
    }

    overlay.querySelector('#stk-add').onclick = () => overlay.querySelector('#stk-file').click();
    overlay.querySelector('#stk-file').onchange = async (e) => {
      const f = e.target.files && e.target.files[0];
      if (!f) return;
      try {
        const ext = (f.name.split('.').pop() || 'webp').toLowerCase();
        const path = await DB.uploadChatMedia(f, ext, f.type);
        await DB.addMySticker(path);
        toast(t('saved') + ' ✓', 'ok');
        close();
        open(DB, opts); // reopen to show the new sticker
      } catch (e2) { toast(e2.message || String(e2), 'warn'); }
    };
  }

  // emojiPanel(anchorEl, onPick) — small emoji grid that inserts into a text input
  function emojiPanel(onPick) {
    const d = document.createElement('div');
    d.className = 'emoji-panel';
    d.innerHTML = EMOJI_PICK.map((e) => `<button class="emoji-cell">${e}</button>`).join('');
    d.querySelectorAll('.emoji-cell').forEach((b) => {
      b.onclick = () => onPick(b.textContent);
    });
    return d;
  }

  return { open, emojiPanel };
})();
