// groq.js — Groq free-tier chat client. Key comes from app_settings (Supabase), never from the repo.
window.Groq = (() => {
  const ENDPOINT = 'https://api.groq.com/openai/v1/chat/completions';
  const MODEL = 'openai/gpt-oss-120b';
  let keyCache = null;

  async function getKey(DB) {
    if (keyCache) return keyCache;
    const k = await DB.getSetting('groq_key');
    if (k) keyCache = k;
    return k || null;
  }

  async function chat(DB, messages, opts) {
    const key = await getKey(DB);
    if (!key) { const e = new Error('NO_KEY'); e.code = 'NO_KEY'; throw e; }
    const res = await fetch(ENDPOINT, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Authorization': 'Bearer ' + key },
      body: JSON.stringify({ model: MODEL, messages, temperature: (opts && opts.temperature) || 0.3, max_tokens: (opts && opts.maxTokens) || 800 })
    });
    if (!res.ok) { const e = new Error('GROQ_' + res.status); e.code = 'GROQ_' + res.status; throw e; }
    const j = await res.json();
    return (j.choices && j.choices[0] && j.choices[0].message && j.choices[0].message.content || '').trim().replace(/\*\*/g, '').replace(/^#+\s*/gm, '');
  }

  async function summarize(DB, fileName, textHead, lang) {
    const sys = lang === 'en'
      ? 'You are a precise Egyptian accounting-office assistant. Summarize the document in 3-5 short English bullet points: document type, parties, amounts, dates, and anything needing review. Plain text only.'
      : 'إنتي مساعدة مكتب محاسبة مصري. لخّصي المستند ده في ٣-٥ نقط قصيرة بالعربي: نوع المستند، الأطراف، المبالغ، التواريخ، وأي حاجة محتاجة مراجعة. نص عادي بس.';
    return chat(DB, [{ role: 'system', content: sys }, { role: 'user', content: 'اسم الملف: ' + fileName + '\n\nنص المستند:\n' + (textHead || '').slice(0, 6000) }], { maxTokens: 500 });
  }

  return { chat, summarize, getKey, MODEL };
})();
