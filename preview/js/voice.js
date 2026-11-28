// voice.js — separate voice assistant: listens by mic, answers aloud with a female Arabic voice.
window.VoiceAI = (function () {
  function pickArVoice() {
    if (!window.speechSynthesis) return null;
    const vs = window.speechSynthesis.getVoices().filter((v) => (v.lang || '').toLowerCase().indexOf('ar') === 0);
    const pref = [/salma/i, /laila|layla/i, /mariam|maryam/i, /zariyah/i, /hala/i, /amira/i, /noura|nura/i, /female/i, /google.*arabic/i];
    for (const p of pref) { const f = vs.find((v) => p.test(v.name)); if (f) return f; }
    return vs[0] || null;
  }
  function speak(text, lang) {
    if (!window.speechSynthesis) return;
    try {
      window.speechSynthesis.cancel();
      const u = new SpeechSynthesisUtterance(String(text || '').replace(/[✨🗂️🧾🔍🏛️✅📄🖼️📕📘📗⬆️🎙️🔊🔇🔴💬]/g, ''));
      u.lang = lang === 'ar' ? 'ar-EG' : 'en-US';
      const v = lang === 'ar' ? pickArVoice() : null;
      if (v) u.voice = v;
      u.pitch = 1.08;
      u.rate = 1.0;
      window.speechSynthesis.speak(u);
    } catch (e) { /* ignore */ }
  }

  async function view(shell, t, H) {
    const { S, DB, E, esc } = H;
    await H.loadCompanies();
    const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (window.speechSynthesis) { pickArVoice(); window.speechSynthesis.onvoiceschanged = pickArVoice; }
    shell(`
      <div class="section-title"><span class="st-ico">🎙️</span> ${t('voiceAITitle')}</div>
      <p class="call-note">${t('voiceAISub')}</p>
      <div class="secure-note" style="margin-bottom:8px">${t('voiceMicNote')}</div>
      <div style="text-align:center;margin:18px 0 8px">
        <button id="va-mic" class="va-mic-btn" aria-label="mic">🎙️</button>
        <div id="va-status" style="margin-top:10px;font-weight:700;color:var(--navy)">${SR ? t('voiceTap') : t('voiceNotSupported')}</div>
      </div>
      <div class="chat-log" id="va-chat"></div>
      <div class="chat-input-row">
        <input class="input" id="va-in" placeholder="${t('voiceTypePh')}">
        <button class="btn btn-primary" id="va-send">${t('send')}</button>
      </div>`, 'voice');

    const chat = document.getElementById('va-chat');
    const status = document.getElementById('va-status');
    const micBtn = document.getElementById('va-mic');
    const setStatus = (x) => { status.textContent = x; };
    function bubble(html, me) {
      const d = document.createElement('div');
      d.className = 'chat-bubble ' + (me ? 'me' : 'bot');
      d.innerHTML = html;
      chat.appendChild(d);
      d.scrollIntoView({ behavior: 'smooth', block: 'end' });
      return d;
    }

    async function answer(q) {
      bubble(esc(q), true);
      setStatus(t('voiceThinking'));
      const files = await DB.listFiles({}).catch(() => []);
      const ctx = 'الشركات: ' + (S.companies.map((c) => {
        const n = files.filter((f) => f.company_id === c.id && !f.deleted_at).length;
        return c.name + ' (' + n + ' ملف)';
      }).join('، ') || 'لا يوجد');
      let reply = '';
      try {
        const gWord = (S.user && S.user.gender === 'female') ? 'موظفة مصرية — خاطبيها بالمؤنث دائمًا' : 'موظف مصري — خاطبيه بالمذكر دائمًا';
        const sys = 'إنتي مساعدة صوتية اسمها خزنة، بتكلمي ' + gWord + '. جاوبي بالعامية المصرية، باختصار (جملتين لأربعة)، من غير رموز ولا نقاط ولا markdown. لو السؤال عن ملفات الشركة استخدمي السياق اللي جاي. لو مش عارفة قوليها بصراحة.';
        reply = await Promise.race([
          window.Groq.chat(DB, [{ role: 'system', content: sys }, { role: 'user', content: 'السياق: ' + ctx + '\nالسؤال: ' + q }], { maxTokens: 300 }),
          new Promise((_, rej) => setTimeout(() => rej(new Error('T')), 12000))
        ]);
      } catch (e) { reply = ''; }
      if (!reply) {
        // fallback: rule-based file search
        const p = E.parseQuery(q, S.companies);
        const results = E.runQuery(p, files, S.companies);
        reply = results.length
          ? t('voiceFound', { n: results.length }) + ': ' + results.slice(0, 4).map((f) => f.file_name).join('، ')
          : t('voiceNoAnswer');
      }
      const d = bubble(esc(reply));
      setStatus(t('voiceTap'));
      speak(d.textContent || reply, H.T.lang);
    }

    const inp = document.getElementById('va-in');
    const send = () => { const v = inp.value.trim(); if (v) { inp.value = ''; answer(v); } };
    document.getElementById('va-send').onclick = send;
    inp.onkeydown = (e) => { if (e.key === 'Enter') send(); };

    if (SR) micBtn.onclick = () => {
      const rec = new SR();
      rec.lang = H.T.lang === 'ar' ? 'ar-EG' : 'en-US';
      rec.interimResults = false;
      micBtn.classList.add('listening');
      micBtn.textContent = '🔴';
      setStatus(t('voiceListening'));
      rec.onresult = (e) => {
        micBtn.classList.remove('listening');
        micBtn.textContent = '🎙️';
        const txt = e.results[0][0].transcript;
        if (txt) answer(txt); else setStatus(t('voiceNoHear'));
      };
      rec.onerror = rec.onend = () => {
        micBtn.classList.remove('listening');
        micBtn.textContent = '🎙️';
        if (status.textContent === t('voiceListening')) setStatus(t('voiceNoHear'));
      };
      rec.start();
    };

    bubble(esc(t('voiceHello', { name: S.user.name || '' })));
  }
  return { view };
})();
