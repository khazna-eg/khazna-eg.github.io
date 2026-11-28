// rtc.js — in-app video meetings: WebRTC mesh + Supabase Realtime signaling (free, no external accounts).
window.KhaznaRTC = (function () {
  const ICE = [
    { urls: ['stun:stun.l.google.com:19302', 'stun:stun1.l.google.com:19302'] },
    // NOTE: no TURN for now — the well-known free public TURN (openrelay.metered.ca) is dead (parked DNS).
    // If users on strict carrier NATs report failed connections, add a free-tier TURN (needs an account, e.g. Metered/Cloudflare).
  ];
  const FAKE = () => { try { return localStorage.getItem('khazna_fakecam') === '1'; } catch (e) { return false; } };

  // Test-only media source (headless browsers / devices without a camera): animated canvas + quiet tone.
  function fakeStream(label) {
    const cv = document.createElement('canvas'); cv.width = 320; cv.height = 240;
    const cx = cv.getContext('2d');
    let hue = Math.floor(Math.random() * 360);
    const draw = () => {
      hue = (hue + 1) % 360;
      const g = cx.createLinearGradient(0, 0, 320, 240);
      g.addColorStop(0, 'hsl(' + hue + ',70%,55%)');
      g.addColorStop(1, 'hsl(' + ((hue + 60) % 360) + ',70%,40%)');
      cx.fillStyle = g; cx.fillRect(0, 0, 320, 240);
      cx.fillStyle = '#fff'; cx.font = 'bold 26px sans-serif'; cx.textAlign = 'center';
      cx.fillText(label || 'TEST', 160, 118);
      cx.font = '15px sans-serif';
      cx.fillText(new Date().toLocaleTimeString('en-GB'), 160, 148);
    };
    draw();
    const iv = setInterval(draw, 200);
    const vs = cv.captureStream(10);
    let stream = vs;
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      const ac = new AC();
      const osc = ac.createOscillator(); const g = ac.createGain(); g.gain.value = 0.02;
      const dest = ac.createMediaStreamDestination();
      osc.frequency.value = 440; osc.connect(g); g.connect(dest); osc.start();
      stream = new MediaStream([vs.getVideoTracks()[0], dest.stream.getAudioTracks()[0]]);
      stream.__fakeCleanup = () => { clearInterval(iv); try { osc.stop(); ac.close(); } catch (e) { /* ignore */ } };
    } catch (e) { stream.__fakeCleanup = () => clearInterval(iv); }
    return stream;
  }

  async function getMedia(name) {
    if (FAKE()) return fakeStream(name);
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) throw new Error('no-media');
    return navigator.mediaDevices.getUserMedia({
      video: { width: { ideal: 640 }, height: { ideal: 480 }, facingMode: 'user' },
      audio: { echoCancellation: true, noiseSuppression: true },
    });
  }

  function Room(sb, companyId, me, cb) {
    this.sb = sb; this.companyId = companyId; this.me = me; this.cb = cb;
    this.peerId = (crypto.randomUUID ? crypto.randomUUID() : String(Date.now()) + '-' + Math.random().toString(36).slice(2));
    this.pcs = {}; this.names = {}; this.pendingIce = {}; this.local = null; this.ch = null; this.left = false;
    this.dbg = { sent: 0, recv: 0, sendErr: 0, gatherDone: 0, iceErr: [] };
  }
  Room.prototype = {
    async join() {
      this.local = await getMedia(this.me.name);
      const ch = this.sb.channel('khazna-meet-' + this.companyId);
      this.ch = ch;
      ch.on('presence', { event: 'join' }, (ev) => {
        (ev.newPresences || []).forEach((p) => {
          if (!p.peerId || p.peerId === this.peerId || this.left) return;
          this.names[p.peerId] = p.name || '';
          this.offerTo(p.peerId); // the side that was here first offers: exactly one offerer per pair
        });
      })
        .on('presence', { event: 'sync' }, () => {
          const st = ch.presenceState();
          Object.keys(st).forEach((k) => (st[k] || []).forEach((p) => { if (p.peerId && p.peerId !== this.peerId) this.names[p.peerId] = p.name || ''; }));
          this.emitCount(st);
        })
        .on('presence', { event: 'leave' }, (ev) => {
          (ev.leftPresences || []).forEach((p) => { if (p.peerId) this.dropPeer(p.peerId); });
          this.emitCount();
        })
        .on('broadcast', { event: 'sig' }, (ev) => this.onSignal(ev.payload))
        .on('broadcast', { event: 'chat' }, (ev) => { const m = ev.payload; if (m && m.from !== this.peerId) this.cb.onChat(m); });
      await new Promise((res, rej) => {
        ch.subscribe((st) => { if (st === 'SUBSCRIBED') res(); else if (st === 'CHANNEL_ERROR' || st === 'TIMED_OUT' || st === 'CLOSED') rej(new Error('channel-' + st)); });
      });
      await ch.track({ peerId: this.peerId, name: this.me.name || '', at: Date.now() });
      this.emitCount();
      return this;
    },
    emitCount(st) {
      try {
        const s = st || (this.ch ? this.ch.presenceState() : {});
        let n = 0; Object.keys(s).forEach((k) => { n += (s[k] || []).length; });
        this.cb.onCount(n);
      } catch (e) { /* ignore */ }
    },
    async offerTo(peerId) {
      const pc = this.mkPeer(peerId);
      try {
        await pc.setLocalDescription(await pc.createOffer());
        this.send({ kind: 'offer', to: peerId, sdp: pc.localDescription.sdp });
      } catch (e) { /* ignore */ }
    },
    mkPeer(peerId) {
      if (this.pcs[peerId]) { try { this.pcs[peerId].close(); } catch (e) { /* ignore */ } delete this.pcs[peerId]; }
      const pc = new RTCPeerConnection({ iceServers: ICE });
      this.pcs[peerId] = pc;
      this.local.getTracks().forEach((tr) => pc.addTrack(tr, this.local));
      pc.onicecandidate = (e) => { if (e.candidate) { this.dbg.sent++; this.send({ kind: 'ice', to: peerId, cand: e.candidate.toJSON() }); } else this.dbg.gatherDone++; };
      pc.onicecandidateerror = (e) => { try { this.dbg.iceErr.push(String(e.errorText || e.errorCode)); } catch (x) { /* ignore */ } };
      pc.ontrack = (e) => { this.cb.onStream(peerId, e.streams[0], this.names[peerId] || ''); };
      pc.onconnectionstatechange = () => { if (pc.connectionState === 'failed' || pc.connectionState === 'closed') this.dropPeer(peerId); };
      return pc;
    },
    async onSignal(m) {
      if (!m || m.to !== this.peerId || m.from === this.peerId || this.left) return;
      const from = m.from;
      try {
        if (m.kind === 'offer') {
          const pc = this.pcs[from] || this.mkPeer(from);
          await pc.setRemoteDescription({ type: 'offer', sdp: m.sdp });
          await this.flushIce(from, pc);
          await pc.setLocalDescription(await pc.createAnswer());
          this.send({ kind: 'answer', to: from, sdp: pc.localDescription.sdp });
        } else if (m.kind === 'answer' && this.pcs[from]) {
          await this.pcs[from].setRemoteDescription({ type: 'answer', sdp: m.sdp });
          await this.flushIce(from, this.pcs[from]);
        } else if (m.kind === 'ice') {
          this.dbg.recv++;
          const pc = this.pcs[from];
          if (pc && pc.remoteDescription) await pc.addIceCandidate(m.cand).catch(() => {});
          else (this.pendingIce[from] = this.pendingIce[from] || []).push(m.cand);
        }
      } catch (e) { /* a bad signal should not kill the meeting */ }
    },
    async flushIce(from, pc) {
      const q = this.pendingIce[from] || [];
      this.pendingIce[from] = [];
      for (const c of q) { try { await pc.addIceCandidate(c); } catch (e) { /* ignore */ } }
    },
    send(obj) {
      if (!this.ch || this.left) return;
      obj.from = this.peerId;
      try { this.ch.send({ type: 'broadcast', event: 'sig', payload: obj }); } catch (e) { this.dbg.sendErr++; }
    },
    sendChat(text) {
      const m = { from: this.peerId, name: this.me.name || '', text: text, at: Date.now() };
      if (this.ch && !this.left) { try { this.ch.send({ type: 'broadcast', event: 'chat', payload: m }); } catch (e) { /* ignore */ } }
      return m;
    },
    debugStates() {
      const o = { dbg: this.dbg };
      Object.keys(this.pcs).forEach((k) => { const pc = this.pcs[k]; o[k] = { conn: pc.connectionState, ice: pc.iceConnectionState, gather: pc.iceGatheringState, sig: pc.signalingState, recv: pc.getReceivers().map((rc) => rc.track.kind + ':' + rc.track.readyState + ':' + rc.track.muted) }; });
      return o;
    },
    toggleMute(muted) { if (this.local) this.local.getAudioTracks().forEach((tr) => { tr.enabled = !muted; }); },
    toggleCam(off) { if (this.local) this.local.getVideoTracks().forEach((tr) => { tr.enabled = !off; }); },
    dropPeer(peerId) {
      if (this.pcs[peerId]) { try { this.pcs[peerId].close(); } catch (e) { /* ignore */ } delete this.pcs[peerId]; }
      delete this.names[peerId];
      this.cb.onPeerLeave(peerId);
    },
    async leave() {
      this.left = true;
      Object.keys(this.pcs).forEach((k) => { try { this.pcs[k].close(); } catch (e) { /* ignore */ } });
      this.pcs = {};
      if (this.ch) { try { await this.ch.untrack(); } catch (e) { /* ignore */ } try { this.sb.removeChannel(this.ch); } catch (e) { /* ignore */ } this.ch = null; }
      if (this.local) {
        if (this.local.__fakeCleanup) this.local.__fakeCleanup();
        this.local.getTracks().forEach((tr) => { try { tr.stop(); } catch (e) { /* ignore */ } });
        this.local = null;
      }
    },
  };
  return { Room: Room, getMedia: getMedia };
})();
