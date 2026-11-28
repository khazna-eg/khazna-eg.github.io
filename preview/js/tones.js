// tones.js — generated notification tones (WebAudio, no audio files, fully free)
window.Tones = (() => {
  let ctx = null;
  const ac = () => {
    if (!ctx) ctx = new (window.AudioContext || window.webkitAudioContext)();
    if (ctx.state === 'suspended') ctx.resume();
    return ctx;
  };
  // unlock on first user gesture (iOS Safari requires it)
  const unlock = () => { try { ac(); } catch (e) { /* ignore */ } document.removeEventListener('click', unlock); };
  document.addEventListener('click', unlock);

  const note = (c, freq, at, dur, type, vol) => {
    const o = c.createOscillator(); const g = c.createGain();
    o.type = type || 'sine'; o.frequency.value = freq;
    g.gain.setValueAtTime(0, c.currentTime + at);
    g.gain.linearRampToValueAtTime(vol || 0.22, c.currentTime + at + 0.015);
    g.gain.exponentialRampToValueAtTime(0.001, c.currentTime + at + dur);
    o.connect(g); g.connect(c.destination);
    o.start(c.currentTime + at); o.stop(c.currentTime + at + dur + 0.05);
  };
  const play = (name) => {
    try {
      const c = ac();
      if (name === 'ding') { note(c, 880, 0, 0.18); note(c, 1174.7, 0.09, 0.3); }
      else if (name === 'pop') { note(c, 520, 0, 0.09, 'triangle', 0.3); note(c, 780, 0.05, 0.12, 'triangle', 0.25); }
      else if (name === 'chime') { note(c, 659.3, 0, 0.22); note(c, 830.6, 0.1, 0.22); note(c, 987.8, 0.2, 0.35); }
    } catch (e) { /* no audio */ }
  };
  return { play };
})();
