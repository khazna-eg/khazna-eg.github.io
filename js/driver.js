// driver.js — Supabase-backed data driver. Same interface as demo.js.
window.SupaDriver = function (cfg) {
  const sb = window.supabase.createClient(cfg.SUPABASE_URL, cfg.SUPABASE_ANON_KEY);
  window.__KHAZNA_SB = sb; // debug/testing handle
  const BUCKET = cfg.BUCKET;
  let currentProfile = null;

  // offline read-through snapshot cache (per user, on-device only)
  let snapKey = null;
  const snap = {
    setUser(uid) { snapKey = uid ? 'khazna-snap-' + uid : null; },
    read(name) { try { if (!snapKey) return null; const all = JSON.parse(localStorage.getItem(snapKey) || '{}'); return all[name] != null ? all[name] : null; } catch (e) { return null; } },
    readFresh(name, ttl) { try { if (!snapKey) return null; const all = JSON.parse(localStorage.getItem(snapKey) || '{}'); if (all[name] == null) return null; const ts = (all._ts && all._ts[name]) || 0; if (Date.now() - ts > ttl) return null; return all[name]; } catch (e) { return null; } },
    age(name) { try { if (!snapKey) return Infinity; const all = JSON.parse(localStorage.getItem(snapKey) || '{}'); if (all[name] == null) return Infinity; const ts = (all._ts && all._ts[name]) || 0; return Date.now() - ts; } catch (e) { return Infinity; } },
    staleAll() { try { if (!snapKey) return; const all = JSON.parse(localStorage.getItem(snapKey) || '{}'); all._ts = {}; localStorage.setItem(snapKey, JSON.stringify(all)); } catch (e) { /* ignore */ } },
    write(name, val) { try { if (!snapKey) return; const all = JSON.parse(localStorage.getItem(snapKey) || '{}'); all[name] = val; all._ts = all._ts || {}; all._ts[name] = Date.now(); all._at = new Date().toISOString(); localStorage.setItem(snapKey, JSON.stringify(all)); } catch (e) { /* storage full/blocked */ } }
  };
  const offlineSim = () => { try { return localStorage.getItem('khazna-offline-sim') === '1'; } catch (e) { return false; } };
  const isNetErr = (e) => offlineSim() || !navigator.onLine || /failed to fetch|networkerror|fetch failed|err_internet|err_network|load failed/i.test(String((e && e.message) || e));

  // stale-while-revalidate: serve the local snapshot instantly, refresh it in the
  // background and notify the app when fresh data differs, so navigation never waits on the network.
  const SWR_TTL = 180000;
  function swr(name, fetcher) {
    const c = window.__KH_FAST === false ? null : snap.readFresh(name, SWR_TTL);
    if (c !== null && c !== undefined) {
      if (snap.age(name) < 20000) return Promise.resolve(c); // fresh enough: serve silently, no extra request
      setTimeout(() => {
        fetcher().then((fresh) => {
          snap.write(name, fresh);
          try { if (window.__KH_ONFRESH && JSON.stringify(fresh) !== JSON.stringify(c)) window.__KH_ONFRESH(name); } catch (e) { /* ignore */ }
        }).catch(() => {});
      }, 0);
      return Promise.resolve(c);
    }
    return fetcher().then((d) => { snap.write(name, d); return d; }).catch((e) => {
      if (isNetErr(e)) { const cc = snap.read(name); if (cc !== null && cc !== undefined) { window.__KHAZNA_OFFLINE_FALLBACK = true; return cc; } }
      throw e;
    });
  }
  // any write marks every snapshot stale so the next read revalidates from the network
  function dirty() { snap.staleAll(); }

  async function profileOf(user) {
    if (!user) { currentProfile = null; snap.setUser(null); return null; }
    snap.setUser(user.id);
    const { data } = await sb.from('profiles').select('*').eq('id', user.id).maybeSingle();
    currentProfile = data ? { id: user.id, email: user.email, name: data.full_name || '', role: data.role, status: data.status, gender: data.gender || '', email_alerts: data.email_alerts !== false, permissions: data.permissions || [], avatar: data.avatar_path || '', chatPrefs: data.chat_prefs || {} } : { id: user.id, email: user.email, name: '', role: 'user', status: 'pending', gender: '', avatar: '', chatPrefs: {} };
    try {
      const { data: gr } = await sb.from('permission_grants').select('permission').eq('grantee', user.id).is('revoked_at', null).gt('expires_at', new Date().toISOString());
      currentProfile.tempPerms = (gr || []).map((r) => r.permission);
    } catch (e) { currentProfile.tempPerms = []; }
    return currentProfile;
  }

  return {
    profileOf,
    async getSession() {
      const { data } = await sb.auth.getSession();
      if (!data.session) return null;
      return profileOf(data.session.user);
    },
    onAuthChange(cb) {
      sb.auth.onAuthStateChange(async (evt, session) => cb(session ? await profileOf(session.user) : null, evt));
    },
    async signIn(email, password) {
      const { data, error } = await sb.auth.signInWithPassword({ email, password });
      if (error) {
        try { await sb.from('login_attempts').insert({ email: String(email || '').slice(0, 120) }); } catch (e2) { /* ignore */ }
        throw error;
      }
      return profileOf(data.user);
    },
    async listLoginAttempts() {
      const { data, error } = await sb.from('login_attempts').select('*').order('created_at', { ascending: false }).limit(50);
      if (error) throw error;
      return data || [];
    },
    async signUp(email, password, name, gender) {
      const { data, error } = await sb.auth.signUp({ email, password, options: { data: { full_name: name, gender: gender || '' } } });
      if (error) throw error;
      return data.user ? profileOf(data.user) : null;
    },
    async signOut() { await sb.auth.signOut(); },
    async saveSignupData(file, info) {
      const uid = currentProfile.id;
      const ext = ((file.name.split('.').pop()) || 'jpg').toLowerCase().replace(/[^a-z0-9]/g, '') || 'jpg';
      const path = uid + '/national-id.' + ext;
      const { error: upErr } = await sb.storage.from('id-cards').upload(path, file, { upsert: true, contentType: file.type || 'image/jpeg' });
      if (upErr) throw upErr;
      const { error } = await sb.from('signup_data').insert({ user_id: uid, full_name: info.name, phone: info.phone, email: info.email, national_id_path: path });
      if (error) throw error;
    },
    async listSignupData() {
      const { data, error } = await sb.from('signup_data').select('*').order('created_at', { ascending: false });
      if (error) throw error;
      return data;
    },
    async viewNationalId(subjectId, path) {
      const { data, error } = await sb.storage.from('id-cards').createSignedUrl(path, 60);
      if (error) throw error;
      await sb.from('id_view_logs').insert({ viewer: currentProfile.id, viewer_name: currentProfile.name || currentProfile.email || '', subject: subjectId });
      return data.signedUrl;
    },
    async listGovDeadlines() {
      return swr('gov', async () => {
        const { data, error } = await sb.from('gov_deadlines').select('*').order('due_date', { ascending: true });
        if (error) throw error;
        return data || [];
      });
    },
    async addGovDeadline(row) {
      dirty();
      const { error } = await sb.from('gov_deadlines').insert(Object.assign({ created_by: currentProfile.id }, row));
      if (error) throw error;
    },
    async deleteGovDeadline(id) {
      dirty();
      const { error } = await sb.from('gov_deadlines').delete().eq('id', id);
      if (error) throw error;
    },
    async deleteUser(target) {
      const { error } = await sb.rpc('admin_delete_user', { target });
      if (error) throw error;
    },
    async grantTemp(grantee, permission, hours) {
      const expires_at = new Date(Date.now() + hours * 3600 * 1000).toISOString();
      const { error } = await sb.from('permission_grants').insert({ grantee, permission, expires_at, granted_by: currentProfile.id });
      if (error) throw error;
    },
    async listGrants() {
      const { data, error } = await sb.from('permission_grants').select('*').order('created_at', { ascending: false }).limit(50);
      if (error) throw error;
      return data;
    },
    async revokeGrant(id) {
      const { error } = await sb.from('permission_grants').update({ revoked_at: new Date().toISOString() }).eq('id', id);
      if (error) throw error;
    },
    async listIdViewLogs() {
      const { data, error } = await sb.from('id_view_logs').select('*').order('viewed_at', { ascending: false }).limit(50);
      if (error) throw error;
      return data;
    },
    async setEmailAlerts(on) {
      dirty();
      const { error } = await sb.rpc('set_my_email_alerts', { p_on: !!on });
      if (error) throw error;
      if (currentProfile) currentProfile.email_alerts = !!on;
    },
    async setGender(g) {
      if (!currentProfile) return;
      const { error } = await sb.from('profiles').update({ gender: g }).eq('id', currentProfile.id);
      if (error) throw error;
      currentProfile.gender = g;
    },
    async resetPassword(email) {
      const { error } = await sb.auth.resetPasswordForEmail(email, { redirectTo: location.origin + location.pathname });
      if (error) throw error;
    },

    async listUsers() {
      const { data, error } = await sb.from('profiles').select('*').order('created_at', { ascending: false });
      if (error) throw error;
      return data;
    },
    async setUserStatus(id, status) {
      const { error } = await sb.from('profiles').update({ status }).eq('id', id);
      if (error) throw error;
    },
    async setUserRole(id, role, permissions) {
      const { error } = await sb.from('profiles').update({ role, permissions: permissions || [] }).eq('id', id);
      if (error) throw error;
    },
    async setUserAccess(id, companyIds) {
      await sb.from('company_access').delete().eq('user_id', id);
      if (companyIds && companyIds.length) {
        const rows = companyIds.map((c) => ({ user_id: id, company_id: c }));
        const { error } = await sb.from('company_access').insert(rows);
        if (error) throw error;
      }
    },
    async getUserAccess(id) {
      const { data } = await sb.from('company_access').select('company_id').eq('user_id', id);
      return (data || []).map((r) => r.company_id);
    },

    async listCompanies() {
      return swr('companies', async () => {
        if (offlineSim()) throw new Error('offline-sim');
        const { data, error } = await sb.from('companies').select('*').order('created_at', { ascending: true });
        if (error) throw error;
        return data;
      });
    },
    async addCompany(name) {
      dirty();
      const { data, error } = await sb.from('companies').insert({ name }).select().single();
      if (error) throw error;
      return data;
    },
    async renameCompany(id, name) {
      dirty();
      const { error } = await sb.from('companies').update({ name }).eq('id', id);
      if (error) throw error;
    },
    async deleteCompany(id) {
      dirty();
      const { error } = await sb.from('companies').delete().eq('id', id);
      if (error) throw error;
    },

    async listFiles(opts) {
      let q = sb.from('files').select('*').order('created_at', { ascending: false });
      if (opts && opts.companyId) q = q.eq('company_id', opts.companyId);
      if (opts && opts.section) q = q.eq('section', opts.section);
      if (opts && opts.trash) q = q.not('deleted_at', 'is', null);
      else q = q.is('deleted_at', null);
      if (opts && opts.archive) q = q.not('archived_at', 'is', null);
      else q = q.is('archived_at', null);
      const snapName = 'files:' + (opts && opts.companyId || '') + ':' + (opts && opts.section || '') + ':' + (opts && opts.trash ? 't' : (opts && opts.archive ? 'a' : 'live'));
      const build = () => {
        let qq = sb.from('files').select('*').order('created_at', { ascending: false });
        if (opts && opts.companyId) qq = qq.eq('company_id', opts.companyId);
        if (opts && opts.section) qq = qq.eq('section', opts.section);
        if (opts && opts.trash) qq = qq.not('deleted_at', 'is', null);
        else qq = qq.is('deleted_at', null);
        if (opts && opts.archive) qq = qq.not('archived_at', 'is', null);
        else qq = qq.is('archived_at', null);
        return qq;
      };
      return swr(snapName, async () => {
        if (offlineSim()) throw new Error('offline-sim');
        const { data, error } = await build();
        if (error) throw error;
        return data;
      });
    },
    async listFilesAll(opts) {
      let q = sb.from('files').select('*').order('created_at', { ascending: false });
      if (opts && opts.companyId) q = q.eq('company_id', opts.companyId);
      if (opts && opts.section) q = q.eq('section', opts.section);
      const snapName = 'filesall:' + (opts && opts.companyId || '') + ':' + (opts && opts.section || '');
      const build = () => {
        let qq = sb.from('files').select('*').order('created_at', { ascending: false });
        if (opts && opts.companyId) qq = qq.eq('company_id', opts.companyId);
        if (opts && opts.section) qq = qq.eq('section', opts.section);
        return qq;
      };
      return swr(snapName, async () => {
        if (offlineSim()) throw new Error('offline-sim');
        const { data, error } = await build();
        if (error) throw error;
        return data;
      });
    },
    async archiveFile(id) {
      dirty();
      const { error } = await sb.from('files').update({ archived_at: new Date().toISOString() }).eq('id', id);
      if (error) throw error;
    },
    async unarchiveFile(id) {
      dirty();
      const { error } = await sb.from('files').update({ archived_at: null }).eq('id', id);
      if (error) throw error;
    },
    async uploadFile(file, rec) {
      // version control: same company+section+file_name continues the version chain
      let rootId = null, version = 1;
      try {
        const { data: prev } = await sb.from('files').select('id, root_id, version')
          .eq('company_id', rec.companyId).eq('section', rec.section).eq('file_name', rec.fileName)
          .order('version', { ascending: false }).limit(1);
        if (prev && prev.length) { rootId = prev[0].root_id || prev[0].id; version = (prev[0].version || 1) + 1; }
      } catch (e) { /* older schema without version columns */ }
      // storage keys must be ASCII-safe; the original (Arabic) name stays in file_name for display
      const extM = rec.fileName.match(/\.[A-Za-z0-9]{1,8}$/);
      const safeBase = rec.fileName.replace(/\.[A-Za-z0-9]{1,8}$/, '').replace(/[^a-zA-Z0-9._-]+/g, '-').replace(/^-+|-+$/g, '') || 'file';
      const safeName = (safeBase + (extM ? extM[0].toLowerCase() : '')).slice(0, 80);
      const path = `${rec.companyId}/${rec.section}/${Date.now()}_${safeName}`;
      let backend = 'supabase';
      try {
        const { data: putUrl, error: pe } = await sb.rpc('b2_presign_put', { object_key: path });
        if (pe || !putUrl) throw new Error('b2 unavailable');
        await new Promise((resolve, reject) => {
          const x = new XMLHttpRequest();
          x.open('PUT', putUrl);
          x.setRequestHeader('Content-Type', file.type || 'application/octet-stream');
          x.upload.onprogress = (pe2) => { if (pe2.total && rec.onProgress) rec.onProgress(pe2.loaded / pe2.total); };
          x.onload = () => { (x.status >= 200 && x.status < 300) ? resolve() : reject(new Error('b2 upload failed: ' + x.status)); };
          x.onerror = () => reject(new Error('b2 network error'));
          x.send(file);
        });
        backend = 'b2';
      } catch (b2e) { backend = 'supabase'; if (rec.onProgress) rec.onProgress(0); }
      if (backend === 'supabase' && rec.onProgress) {
        // XHR path: supabase-js storage upload reports no progress; raw POST gives real upload progress for big files
        const sess = await sb.auth.getSession();
        const token = sess && sess.data && sess.data.session && sess.data.session.access_token;
        const storageUrl = cfg.SUPABASE_URL + '/storage/v1';
        await new Promise((resolve, reject) => {
          const x = new XMLHttpRequest();
          x.open('POST', storageUrl + '/object/' + BUCKET + '/' + path);
          x.setRequestHeader('Authorization', 'Bearer ' + token);
          x.setRequestHeader('apikey', cfg.SUPABASE_ANON_KEY);
          x.setRequestHeader('x-upsert', 'false');
          x.setRequestHeader('Content-Type', file.type || 'application/octet-stream');
          x.upload.onprogress = (pe) => { if (pe.total) rec.onProgress(pe.loaded / pe.total); };
          x.onload = () => { (x.status >= 200 && x.status < 300) ? resolve() : reject(new Error('upload failed: ' + x.status)); };
          x.onerror = () => reject(new Error('upload network error'));
          x.send(file);
        });
      } else if (backend === 'supabase') {
        const { error: upErr } = await sb.storage.from(BUCKET).upload(path, file, { contentType: file.type || 'application/octet-stream' });
        if (upErr) throw upErr;
      }
      const me = (await sb.auth.getUser()).data.user;
      const row = {
        company_id: rec.companyId,
        uploaded_by: me ? me.id : null,
        section: rec.section,
        file_name: rec.fileName,
        storage_path: path,
        size_bytes: file.size,
        mime_type: file.type || '',
        year: rec.year || null,
        sha256: rec.sha256 || null,
        meta: rec.meta || {},
        importance: rec.importance || 'normal',
        content_text: (rec.contentText || '').slice(0, 20000) || null,
        backend
      };
      if (rootId) { row.root_id = rootId; row.version = version; }
      const { data, error } = await sb.from('files').insert(row).select().single();
      if (error) throw error;
      return data;
    },
    async listChat(limit, threadId, before) {
      let q = sb.from('chat_messages').select('*').order('created_at', { ascending: false }).limit(limit || 60);
      q = threadId ? q.eq('thread_id', threadId) : q.is('thread_id', null);
      if (before) q = q.lt('created_at', before);
      if (before) { const r0 = await q; if (r0.error) throw r0.error; return (r0.data || []).reverse(); }
      return swr('chat:' + (threadId || 'group') + ':' + (limit || 60), async () => {
        const { data, error } = await q;
        if (error) throw error;
        return (data || []).reverse();
      });
    },
    async getChatMessage(id) {
      const { data, error } = await sb.from('chat_messages').select('*').eq('id', id).limit(1);
      if (error) throw error;
      return data && data[0] ? data[0] : null;
    },
    async sendChat(kind, body, audioPath, threadId, replyTo, forwarded) {
      dirty();
      const me = (await sb.auth.getUser()).data.user;
      const prof = await sb.from('profiles').select('full_name').eq('id', me.id).single();
      const row = { sender: me.id, sender_name: (prof.data && prof.data.full_name) || me.email || '', kind, body: body || '', audio_path: audioPath || null };
      if (threadId) row.thread_id = threadId;
      if (replyTo) row.reply_to = replyTo;
      if (forwarded) row.forwarded = true;
      const { data, error } = await sb.from('chat_messages').insert(row).select().single();
      if (error) throw error;
      return data;
    },
    subscribeChat(onMsg, threadId) {
      const name = 'chat-live-' + (threadId || 'group');
      const filt = threadId ? `thread_id=eq.${threadId}` : 'thread_id=is.null';
      // supabase-js caches channels by name: a rapid re-entry (double navigation) would .on() after subscribe() and throw
      try {
        (sb.getChannels ? sb.getChannels() : []).forEach((c) => { if (c.topic === 'realtime:' + name) sb.removeChannel(c); });
      } catch (e) { /* ignore */ }
      const ch = sb.channel(name).on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'chat_messages', filter: filt }, (payload) => onMsg(payload.new)).subscribe();
      return () => { try { sb.removeChannel(ch); } catch (e) { /* ignore */ } };
    },
    async listMembers() {
      return swr('members', async () => {
        const { data, error } = await sb.rpc('list_members');
        if (error) throw error;
        return data || [];
      });
    },
    async getOrCreateThread(otherId) {
      const me = (await sb.auth.getUser()).data.user;
      const { data: found } = await sb.from('dm_threads').select('id').or(`and(a.eq.${me.id},b.eq.${otherId}),and(a.eq.${otherId},b.eq.${me.id})`).limit(1);
      if (found && found[0]) return found[0].id;
      const { data, error } = await sb.from('dm_threads').insert({ a: me.id, b: otherId }).select('id').single();
      if (error) {
        const again = await sb.from('dm_threads').select('id').or(`and(a.eq.${me.id},b.eq.${otherId}),and(a.eq.${otherId},b.eq.${me.id})`).limit(1);
        if (again.data && again.data[0]) return again.data[0].id;
        throw error;
      }
      return data.id;
    },
    async listThreads() {
      const me = (await sb.auth.getUser()).data.user;
      const { data: threads, error } = await sb.from('dm_threads').select('*').order('created_at', { ascending: false });
      if (error) throw error;
      const members = await this.listMembers();
      const nameOf = {}; const avatarOf = {}; const seenOf = {};
      members.forEach((m) => { nameOf[m.id] = m.full_name; avatarOf[m.id] = m.avatar_path || ''; seenOf[m.id] = m.last_seen || null; });
      const { data: recent } = await sb.from('chat_messages').select('thread_id, kind, body, created_at').not('thread_id', 'is', null).order('created_at', { ascending: false }).limit(200);
      const lastOf = {};
      (recent || []).forEach((m) => { if (!lastOf[m.thread_id]) lastOf[m.thread_id] = m; });
      return (threads || []).map((t) => {
        const other = t.a === me.id ? t.b : t.a;
        return { id: t.id, otherId: other, otherName: nameOf[other] || '—', otherAvatar: avatarOf[other] || '', lastSeen: seenOf[other] || null, last: lastOf[t.id] || null };
      });
    },
    async markThreadRead(threadId) {
      const me = (await sb.auth.getUser()).data.user;
      await sb.from('dm_reads').upsert({ thread_id: threadId, user_id: me.id, read_at: new Date().toISOString() });
    },
    async threadOtherReadAt(threadId) {
      const me = (await sb.auth.getUser()).data.user;
      const { data } = await sb.from('dm_reads').select('read_at').eq('thread_id', threadId).neq('user_id', me.id).limit(1);
      return data && data[0] ? data[0].read_at : null;
    },
    async uploadChatFile(file, prefix, ext, contentType) {
      const me = (await sb.auth.getUser()).data.user;
      const path = `${prefix}/${me.id}_${Date.now()}.${ext || 'jpg'}`;
      const { error } = await sb.storage.from(BUCKET).upload(path, file, { contentType: contentType || 'image/jpeg', upsert: true });
      if (error) throw error;
      return path;
    },
    async setAvatar(path) {
      const { error } = await sb.rpc('set_avatar', { p: path });
      if (error) throw error;
    },
    async setChatPrefs(prefs) {
      const { error } = await sb.rpc('set_chat_prefs', { p: prefs });
      if (error) throw error;
    },
    async pingSeen() {
      try { await sb.rpc('ping_seen'); } catch (e) { /* ignore */ }
    },
    async markGroupRead() {
      const me = (await sb.auth.getUser()).data.user;
      await sb.from('chat_reads').upsert({ user_id: me.id, read_at: new Date().toISOString() });
    },
    async deleteChatMessage(id) {
      const { error } = await sb.from('chat_messages').update({ deleted: true, body: '', audio_path: null, reactions: {} }).eq('id', id);
      if (error) throw error;
    },
    async editChatMessage(id, body) {
      const { error } = await sb.from('chat_messages').update({ body, edited_at: new Date().toISOString() }).eq('id', id);
      if (error) throw error;
    },
    async starMessage(msgId, on) {
      const me = (await sb.auth.getUser()).data.user;
      if (on) {
        const { error } = await sb.from('chat_stars').upsert({ user_id: me.id, msg_id: msgId });
        if (error) throw error;
      } else {
        const { error } = await sb.from('chat_stars').delete().eq('user_id', me.id).eq('msg_id', msgId);
        if (error) throw error;
      }
    },
    async listStarIds() {
      const { data } = await sb.from('chat_stars').select('msg_id');
      return new Set((data || []).map((r) => r.msg_id));
    },
    async listStarred() {
      const { data } = await sb.from('chat_stars').select('msg_id, created_at').order('created_at', { ascending: false }).limit(100);
      const ids = (data || []).map((r) => r.msg_id);
      if (!ids.length) return [];
      const { data: msgs } = await sb.from('chat_messages').select('*').in('id', ids);
      const byId = {};
      (msgs || []).forEach((m) => { byId[m.id] = m; });
      return ids.map((id) => byId[id]).filter(Boolean);
    },
    async listChatHome() {
      const me0 = (await sb.auth.getUser()).data.user;
      return swr('chathome:' + (me0 ? me0.id : ''), () => this._chatHomeFresh());
    },
    async _chatHomeFresh() {
      const me = (await sb.auth.getUser()).data.user;
      const members = await this.listMembers();
      const nameOf = {}; const avatarOf = {}; const seenOf = {};
      members.forEach((m) => { nameOf[m.id] = m.full_name; avatarOf[m.id] = m.avatar_path || ''; seenOf[m.id] = m.last_seen || null; });
      // group entry
      const { data: myRead } = await sb.from('chat_reads').select('read_at').eq('user_id', me.id).limit(1);
      const groupReadAt = myRead && myRead[0] ? myRead[0].read_at : '1970-01-01';
      const { data: gLast } = await sb.from('chat_messages').select('kind, body, created_at, sender, sender_name').is('thread_id', null).order('created_at', { ascending: false }).limit(1);
      const { count: gUnread } = await sb.from('chat_messages').select('id', { count: 'exact', head: true }).is('thread_id', null).neq('sender', me.id).gt('created_at', groupReadAt);
      const group = { id: 'group', kind: 'group', name: null, avatar: '', lastSeen: null, last: gLast && gLast[0] ? gLast[0] : null, unread: gUnread || 0 };
      // dm entries
      const { data: threads } = await sb.from('dm_threads').select('*').order('created_at', { ascending: false });
      const { data: recent } = await sb.from('chat_messages').select('thread_id, kind, body, created_at, sender, sender_name').not('thread_id', 'is', null).order('created_at', { ascending: false }).limit(300);
      const lastOf = {};
      (recent || []).forEach((m) => { if (!lastOf[m.thread_id]) lastOf[m.thread_id] = m; });
      const { data: myDmReads } = await sb.from('dm_reads').select('thread_id, read_at').eq('user_id', me.id);
      const readOf = {};
      (myDmReads || []).forEach((r) => { readOf[r.thread_id] = r.read_at; });
      const dms = (threads || []).map((t) => {
        const other = t.a === me.id ? t.b : t.a;
        const myReadAt = readOf[t.id] || '1970-01-01';
        const unread = (recent || []).filter((m) => m.thread_id === t.id && m.sender !== me.id && m.created_at > myReadAt).length;
        return { id: t.id, kind: 'dm', otherId: other, name: nameOf[other] || '—', avatar: avatarOf[other] || '', lastSeen: seenOf[other] || null, last: lastOf[t.id] || null, unread };
      });
      const sortKey = (e) => (e.last ? e.last.created_at : '');
      return [group, ...dms].sort((x, y) => (sortKey(y) || '').localeCompare(sortKey(x) || ''));
    },
    typingChannel(onEvent) {
      const ch = sb.channel('khazna-typing');
      ch.on('broadcast', { event: 'typing' }, (p) => onEvent(p.payload)).subscribe();
      return {
        send: (threadKey) => { try { ch.send({ type: 'broadcast', event: 'typing', payload: { t: threadKey, n: (currentProfile && currentProfile.name) || '', u: (currentProfile && currentProfile.id) || '' } }); } catch (e) { /* ignore */ } },
        stop: () => { try { sb.removeChannel(ch); } catch (e) { /* ignore */ } }
      };
    },
    async uploadVoice(blob) {
      const path = `chat/${Date.now()}_${Math.random().toString(36).slice(2, 8)}.webm`;
      const { error } = await sb.storage.from(BUCKET).upload(path, blob, { contentType: 'audio/webm' });
      if (error) throw error;
      return path;
    },
    async uploadChatMedia(blob, ext, contentType) {
      const path = `chat/${Date.now()}_${Math.random().toString(36).slice(2, 8)}.${ext || 'bin'}`;
      const { error } = await sb.storage.from(BUCKET).upload(path, blob, { contentType: contentType || 'application/octet-stream' });
      if (error) throw error;
      return path;
    },
    async listStickers() {
      const { data, error } = await sb.from('stickers').select('*').order('created_at', { ascending: true });
      if (error) throw error;
      return data || [];
    },
    async addMySticker(path) {
      const me = (await sb.auth.getUser()).data.user;
      const { error } = await sb.from('stickers').insert({ owner: me.id, path });
      if (error) throw error;
    },
    async toggleReaction(msgId, emoji) {
      const { error } = await sb.rpc('toggle_chat_reaction', { msg_id: msgId, emoji });
      if (error) throw error;
    },
    // ---- voice calls: WebRTC mesh, table signaling (free STUN, no TURN) ----
    async startCall() {
      const me = (await sb.auth.getUser()).data.user;
      const { data, error } = await sb.from('calls').insert({ started_by: me.id }).select().single();
      if (error) throw error;
      return data;
    },
    async getCall(id) {
      const { data, error } = await sb.from('calls').select('*').eq('id', id).maybeSingle();
      if (error) throw error;
      return data;
    },
    async getActiveCall() {
      const { data, error } = await sb.from('calls').select('*').eq('ended', false).order('started_at', { ascending: false }).limit(1);
      if (error) throw error;
      const c = data && data[0];
      if (!c) return null;
      if (Date.now() - new Date(c.started_at).getTime() > 30 * 60 * 1000) return null;
      return c;
    },
    async endCall(id) {
      const { error } = await sb.from('calls').update({ ended: true }).eq('id', id);
      if (error) throw error;
    },
    async joinCall(callId) {
      const me = (await sb.auth.getUser()).data.user;
      const { error } = await sb.from('call_participants').upsert({ call_id: callId, user_id: me.id });
      if (error) throw error;
    },
    async leaveCall(callId) {
      const me = (await sb.auth.getUser()).data.user;
      const { error } = await sb.from('call_participants').delete().eq('call_id', callId).eq('user_id', me.id);
      if (error) throw error;
    },
    async callParticipants(callId) {
      const { data, error } = await sb.from('call_participants').select('user_id').eq('call_id', callId);
      if (error) throw error;
      return data || [];
    },
    async sendSignal(callId, toUser, kind, payload) {
      const me = (await sb.auth.getUser()).data.user;
      const { error } = await sb.from('call_signals').insert({ call_id: callId, from_user: me.id, to_user: toUser, kind, payload });
      if (error) throw error;
    },
    async fetchSignals(callId, sinceId, meId) {
      const { data, error } = await sb.from('call_signals').select('*').eq('call_id', callId).eq('to_user', meId).gt('id', sinceId).order('id', { ascending: true }).limit(100);
      if (error) throw error;
      return data || [];
    },
    // ---- document approvals ----
    async requestApproval(fileId, note) {
      const me = (await sb.auth.getUser()).data.user;
      const prof = await sb.from('profiles').select('full_name').eq('id', me.id).single();
      const { error } = await sb.from('file_approvals').insert({ file_id: fileId, requested_by: me.id, requested_by_name: (prof.data && prof.data.full_name) || me.email || '', note: note || '' });
      if (error) throw error;
    },
    async latestApprovals(fileIds) {
      if (!fileIds.length) return [];
      let h = 0; const key = fileIds.slice().sort().join(',');
      for (let i = 0; i < key.length; i++) h = ((h * 31 + key.charCodeAt(i)) >>> 0);
      return swr('appr:' + h, async () => {
      const { data, error } = await sb.from('file_approvals').select('*').in('file_id', fileIds).order('created_at', { ascending: false }).limit(200);
      if (error) throw error;
      const byFile = {};
      for (const a of data || []) if (!byFile[a.file_id]) byFile[a.file_id] = a;
      return Object.values(byFile);
      });
    },
    async listPendingApprovals() {
      const { data, error } = await sb.from('file_approvals').select('*, files(file_name, company_id)').eq('status', 'pending').order('created_at', { ascending: false }).limit(100);
      if (error) throw error;
      return data || [];
    },
    async decideApproval(id, status, note) {
      dirty();
      const me = (await sb.auth.getUser()).data.user;
      const { error } = await sb.from('file_approvals').update({ status, decision_note: note || '', decided_by: me.id, decided_at: new Date().toISOString() }).eq('id', id);
      if (error) throw error;
    },
    // ---- recurring documents ----
    async listRecurring() {
      const { data, error } = await sb.from('recurring_docs').select('*').order('day_of_month', { ascending: true });
      if (error) throw error;
      return data || [];
    },
    async addRecurring(companyId, title, day, section) {
      const me = (await sb.auth.getUser()).data.user;
      const { error } = await sb.from('recurring_docs').insert({ company_id: companyId || null, title, day_of_month: day, section: section || '', created_by: me.id });
      if (error) throw error;
    },
    async delRecurring(id) {
      const { error } = await sb.from('recurring_docs').delete().eq('id', id);
      if (error) throw error;
    },
    // ---- notifications ----
    async notifyAdmins(title, body) {
      dirty();
      const { error } = await sb.from('notifications').insert({ title, body, is_read: false });
      if (error) throw error;
    },
    async listNotifications(limit) {
      return swr('notifs:' + (limit || 50), async () => {
        const { data, error } = await sb.from('notifications').select('*').order('created_at', { ascending: false }).limit(limit || 50);
        if (error) throw error;
        return data || [];
      });
    },
    async unreadCount() {
      return swr('notifcount', async () => {
        const { count, error } = await sb.from('notifications').select('id', { count: 'exact', head: true }).eq('is_read', false);
        if (error) throw error;
        return count || 0;
      });
    },
    async markRead(id) {
      dirty();
      const { error } = await sb.from('notifications').update({ is_read: true }).eq('id', id);
      if (error) throw error;
    },
    async markAllRead() {
      dirty();
      const { error } = await sb.from('notifications').update({ is_read: true }).eq('is_read', false);
      if (error) throw error;
    },
    async listAllApprovals() {
      const { data, error } = await sb.from('file_approvals').select('*').order('created_at', { ascending: false }).limit(300);
      if (error) throw error;
      return data || [];
    },
    // ---- tasks ----
    async listTasks() {
      return swr('tasks', async () => {
        const { data, error } = await sb.from('tasks').select('*').order('created_at', { ascending: false }).limit(200);
        if (error) throw error;
        return data || [];
      });
    },
    async addTask(companyId, title, source, assignedTo) {
      dirty();
      const me = (await sb.auth.getUser()).data.user;
      const row = { company_id: companyId || null, title, source: source || 'manual', created_by: me.id };
      if (assignedTo) row.assigned_to = assignedTo;
      const { error } = await sb.from('tasks').insert(row);
      if (error) throw error;
    },
    async listPurOrders() {
      const { data, error } = await sb.from('pur_orders').select('*').order('created_at', { ascending: false }).limit(500);
      if (error) throw error;
      return data || [];
    },
    async addPurOrder(row) {
      dirty();
      row.created_by = (await sb.auth.getUser()).data.user.id;
      const { error } = await sb.from('pur_orders').insert(row);
      if (error) throw error;
    },
    async updPurOrder(id, patch) {
      dirty();
      const { error } = await sb.from('pur_orders').update(patch).eq('id', id);
      if (error) throw error;
    },
    async delPurOrder(id) {
      dirty();
      const { error } = await sb.from('pur_orders').delete().eq('id', id);
      if (error) throw error;
    },
    async listProjects() {
      const { data, error } = await sb.from('prj_projects').select('*').order('created_at', { ascending: false }).limit(500);
      if (error) throw error;
      return data || [];
    },
    async addProject(row) {
      dirty();
      row.created_by = (await sb.auth.getUser()).data.user.id;
      const { error } = await sb.from('prj_projects').insert(row);
      if (error) throw error;
    },
    async updProject(id, patch) {
      dirty();
      const { error } = await sb.from('prj_projects').update(patch).eq('id', id);
      if (error) throw error;
    },
    async delProject(id) {
      dirty();
      const { error } = await sb.from('prj_projects').delete().eq('id', id);
      if (error) throw error;
    },
    async listWarehouses() {
      const { data, error } = await sb.from('wh_warehouses').select('*').order('created_at', { ascending: false }).limit(200);
      if (error) throw error;
      return data || [];
    },
    async addWarehouse(row) {
      dirty();
      row.created_by = (await sb.auth.getUser()).data.user.id;
      const { error } = await sb.from('wh_warehouses').insert(row);
      if (error) throw error;
    },
    async delWarehouse(id) {
      dirty();
      const { error } = await sb.from('wh_warehouses').delete().eq('id', id);
      if (error) throw error;
    },
    async listWhItems() {
      const { data, error } = await sb.from('wh_items').select('*').order('created_at', { ascending: false }).limit(1000);
      if (error) throw error;
      return data || [];
    },
    async addWhItem(row) {
      dirty();
      row.created_by = (await sb.auth.getUser()).data.user.id;
      const { error } = await sb.from('wh_items').insert(row);
      if (error) throw error;
    },
    async delWhItem(id) {
      dirty();
      const { error } = await sb.from('wh_items').delete().eq('id', id);
      if (error) throw error;
    },
    async listWhMoves() {
      const { data, error } = await sb.from('wh_moves').select('*').order('created_at', { ascending: false }).limit(1000);
      if (error) throw error;
      return data || [];
    },
    async addWhMove(row) {
      dirty();
      row.created_by = (await sb.auth.getUser()).data.user.id;
      const { error } = await sb.from('wh_moves').insert(row);
      if (error) throw error;
    },
    async delWhMove(id) {
      dirty();
      const { error } = await sb.from('wh_moves').delete().eq('id', id);
      if (error) throw error;
    },
    async listHrEmployees() {
      const { data, error } = await sb.from('hr_employees').select('*').order('created_at', { ascending: false }).limit(500);
      if (error) throw error;
      return data || [];
    },
    async addHrEmployee(row) {
      dirty();
      row.created_by = (await sb.auth.getUser()).data.user.id;
      const { error } = await sb.from('hr_employees').insert(row);
      if (error) throw error;
    },
    async delHrEmployee(id) {
      dirty();
      const { error } = await sb.from('hr_employees').delete().eq('id', id);
      if (error) throw error;
    },
    async listHrLeave() {
      const { data, error } = await sb.from('hr_leave').select('*').order('from_date', { ascending: false, nullsFirst: false }).limit(500);
      if (error) throw error;
      return data || [];
    },
    async addHrLeave(row) {
      dirty();
      row.created_by = (await sb.auth.getUser()).data.user.id;
      const { error } = await sb.from('hr_leave').insert(row);
      if (error) throw error;
    },
    async delHrLeave(id) {
      dirty();
      const { error } = await sb.from('hr_leave').delete().eq('id', id);
      if (error) throw error;
    },
    async listHrDocs() {
      const { data, error } = await sb.from('hr_docs').select('*').order('expiry_date', { ascending: true, nullsFirst: false }).limit(500);
      if (error) throw error;
      return data || [];
    },
    async addHrDoc(row) {
      dirty();
      row.created_by = (await sb.auth.getUser()).data.user.id;
      const { error } = await sb.from('hr_docs').insert(row);
      if (error) throw error;
    },
    async delHrDoc(id) {
      dirty();
      const { error } = await sb.from('hr_docs').delete().eq('id', id);
      if (error) throw error;
    },
    async assignTask(id, userId) {
      dirty();
      const { error } = await sb.from('tasks').update({ assigned_to: userId || null }).eq('id', id);
      if (error) throw error;
    },
    async setTaskStatus(id, status) {
      dirty();
      const { error } = await sb.from('tasks').update({ status, done_at: status === 'done' ? new Date().toISOString() : null }).eq('id', id);
      if (error) throw error;
    },
    async delTask(id) {
      dirty();
      const { error } = await sb.from('tasks').delete().eq('id', id);
      if (error) throw error;
    },
    async listVersions(rootId) {
      const { data, error } = await sb.from('files').select('*').or(`id.eq.${rootId},root_id.eq.${rootId}`).order('version', { ascending: false });
      if (error) throw error;
      return data;
    },
    async fetchFileBlob(row) {
      if (row && row.backend === 'b2') {
        const { data: u, error: ge } = await sb.rpc('b2_presign_get', { object_key: row.storage_path });
        if (ge || !u) throw ge || new Error('b2 url failed');
        const r = await fetch(u);
        if (!r.ok) throw new Error('b2 download failed: ' + r.status);
        return r.blob();
      }
      const { data, error } = await sb.storage.from(BUCKET).download(row.storage_path);
      if (error) throw error;
      return data;
    },
    async searchFiles(q) {
      const safe = String(q || '').replace(/[%_,()."'\\]/g, ' ').replace(/\s+/g, ' ').trim();
      const archM = /^khz-?0*(\d+)$/i.exec(String(q || '').trim());
      if (archM) {
        const { data: ad, error: ae } = await sb.from('files').select('id, company_id, section, file_name, size_bytes, mime_type, created_at, archive_no, backend, importance')
          .eq('archive_no', parseInt(archM[1], 10)).is('deleted_at', null).limit(5);
        if (!ae && ad) return ad;
      }
      if (safe.length < 2) return [];
      const pat = '%' + safe.split(' ').join('%') + '%';
      const { data, error } = await sb.from('files').select('id, company_id, section, file_name, size_bytes, mime_type, created_at, content_text, backend, importance, archive_no')
        .is('deleted_at', null).is('archived_at', null)
        .or(`file_name.ilike.${pat},content_text.ilike.${pat}`)
        .order('created_at', { ascending: false }).limit(40);
      if (error) throw error;
      return data || [];
    },
    async getFile(id) {
      const { data, error } = await sb.from('files').select('*').eq('id', id).is('deleted_at', null).maybeSingle();
      if (error) throw error;
      return data;
    },
    async getFileUrl(row) {
      if (row && row.backend === 'b2') {
        const { data: u, error: ge } = await sb.rpc('b2_presign_get', { object_key: row.storage_path });
        if (ge || !u) throw ge || new Error('b2 url failed');
        return u;
      }
      const { data, error } = await sb.storage.from(BUCKET).createSignedUrl(row.storage_path, 300);
      if (error) throw error;
      return data.signedUrl;
    },
    async setFileMeta(id, patch) {
      dirty();
      const { error } = await sb.from('files').update(patch).eq('id', id);
      if (error) throw error;
    },
    async getSetting(key) {
      const { data, error } = await sb.from('app_settings').select('value').eq('key', key).maybeSingle();
      if (error) return null;
      return data ? data.value : null;
    },
    async setSetting(key, value) {
      const { error } = await sb.from('app_settings').upsert({ key, value, updated_at: new Date().toISOString() });
      if (error) throw error;
    },
    // ---- classification learning (section corrections) ----
    async listClassRules() {
      const { data, error } = await sb.from('class_rules').select('pattern, section, hits');
      if (error) throw error;
      return data || [];
    },
    async learnClassRule(pattern, section) {
      const me = (await sb.auth.getUser()).data.user;
      const { data, error } = await sb.from('class_rules').select('id, hits').eq('pattern', pattern).maybeSingle();
      if (error) throw error;
      if (data) {
        const { error: e2 } = await sb.from('class_rules').update({ section, hits: data.hits + 1, updated_at: new Date().toISOString() }).eq('id', data.id);
        if (e2) throw e2;
      } else {
        const { error: e3 } = await sb.from('class_rules').insert({ pattern, section, created_by: me.id });
        if (e3) throw e3;
      }
    },
    // ---- transaction document lists (editable by owner/admin) ----
    async listTxDocs(txType) {
      const { data, error } = await sb.from('tx_docs').select('*').eq('tx_type', txType).order('sort', { ascending: true }).order('created_at', { ascending: true });
      if (error) throw error;
      return data || [];
    },
    async addTxDoc(txType, title, sort) {
      const me = (await sb.auth.getUser()).data.user;
      const { error } = await sb.from('tx_docs').insert({ tx_type: txType, title, sort: sort || 0, created_by: me.id });
      if (error) throw error;
    },
    async renameTxDoc(id, title) {
      const { error } = await sb.from('tx_docs').update({ title }).eq('id', id);
      if (error) throw error;
    },
    async deleteTxDoc(id) {
      const { error } = await sb.from('tx_docs').delete().eq('id', id);
      if (error) throw error;
    },
    async reseedTxDocs(txType, titles) {
      const me = (await sb.auth.getUser()).data.user;
      const { error: e1 } = await sb.from('tx_docs').delete().eq('tx_type', txType);
      if (e1) throw e1;
      if (titles.length) {
        const { error } = await sb.from('tx_docs').insert(titles.map((title, i) => ({ tx_type: txType, title, sort: i + 1, created_by: me.id })));
        if (error) throw error;
      }
    },
    async listChecklist(companyId) {
      const { data, error } = await sb.from('checklist_items').select('*').eq('company_id', companyId).order('created_at', { ascending: true });
      if (error) throw error;
      return data || [];
    },
    async addChecklistItem(item) {
      dirty();
      const { error } = await sb.from('checklist_items').insert(item);
      if (error) throw error;
    },
    async toggleChecklistItem(id, done) {
      dirty();
      const { error } = await sb.from('checklist_items').update({ done }).eq('id', id);
      if (error) throw error;
    },
    async deleteChecklistItem(id) {
      dirty();
      const { error } = await sb.from('checklist_items').delete().eq('id', id);
      if (error) throw error;
    },
    async trashFile(id) {
      dirty();
      const { error } = await sb.from('files').update({ deleted_at: new Date().toISOString() }).eq('id', id);
      if (error) throw error;
    },
    async restoreFile(id) {
      dirty();
      const { error } = await sb.from('files').update({ deleted_at: null }).eq('id', id);
      if (error) throw error;
    },
    async deleteFile(row) {
      if (row && row.backend === 'b2') {
        try {
          const { data: du, error: de } = await sb.rpc('b2_presign_delete', { object_key: row.storage_path });
          if (!de && du) await fetch(du, { method: 'DELETE' });
        } catch (e) { /* row delete still proceeds */ }
      } else {
        await sb.storage.from(BUCKET).remove([row.storage_path]);
      }
      const { error } = await sb.from('files').delete().eq('id', row.id);
      if (error) throw error;
    },

    // ---- document requests ----
    async listDocRequests() {
      return swr('docreq', async () => {
        const { data, error } = await sb.from('doc_requests').select('*').order('created_at', { ascending: false }).limit(100);
        if (error) throw error;
        return data || [];
      });
    },
    async createDocRequest(companyId, fromUserId, title, note) {
      dirty();
      const me = (await sb.auth.getUser()).data.user;
      const { error } = await sb.from('doc_requests').insert({ company_id: companyId || null, requested_from: fromUserId, requested_by: me.id, requested_by_name: currentProfile ? (currentProfile.name || currentProfile.email || '') : '', title, note: note || '' });
      if (error) throw error;
      try {
        const { data: tp } = await sb.from('profiles').select('gender').eq('id', fromUserId).maybeSingle();
        const fem = !tp || tp.gender !== 'male';
        const comp = await sb.from('companies').select('name').eq('id', companyId).maybeSingle();
        const cname = (comp.data && comp.data.name) || '';
        await sb.rpc('notify_user', {
          p_user: fromUserId, p_kind: 'doc_request',
          p_title: '📄 ' + 'طلب مستند جديد',
          p_body: ((currentProfile && currentProfile.name) || '') + ' ' + (fem ? 'طلب منكِ' : 'طلب منك') + ': ' + title + (cname ? ' (' + cname + ')' : ''),
          p_link: '#/requests'
        });
      } catch (e) { /* notification best-effort */ }
    },
    async fulfillDocRequest(id, fileId) {
      dirty();
      const { error } = await sb.from('doc_requests').update({ status: 'fulfilled', file_id: fileId, fulfilled_at: new Date().toISOString() }).eq('id', id);
      if (error) throw error;
      try {
        const { data: rq } = await sb.from('doc_requests').select('requested_by,title').eq('id', id).maybeSingle();
        if (rq && rq.requested_by) {
          const fem = !(currentProfile && currentProfile.gender === 'male');
          await sb.rpc('notify_user', {
            p_user: rq.requested_by, p_kind: 'doc_request_done',
            p_title: '✅ تم رفع المستند',
            p_body: ((currentProfile && currentProfile.name) || '') + ' ' + (fem ? 'رفعت' : 'رفع') + ': ' + rq.title,
            p_link: '#/requests'
          });
        }
      } catch (e) { /* notification best-effort */ }
    },
    async cancelDocRequest(id) {
      dirty();
      const { error } = await sb.from('doc_requests').update({ status: 'cancelled' }).eq('id', id);
      if (error) throw error;
    },

    // ---- trash auto-purge (30 days) ----
    async purgeOldTrash(days) {
      const cutoff = new Date(Date.now() - (days || 30) * 86400000).toISOString();
      const { data, error } = await sb.from('files').select('*').not('deleted_at', 'is', null).lt('deleted_at', cutoff).limit(50);
      if (error) throw error;
      let purged = 0;
      for (const row of (data || [])) {
        try { await this.deleteFile(row); purged++; } catch (e) { /* continue */ }
      }
      return purged;
    },

    // ---- storage usage (B2 free tier cap: 10 GB) ----
    async storageUsage() {
      return swr('storage-usage', async () => {
        const { data, error } = await sb.from('files').select('company_id, size_bytes').is('deleted_at', null);
        if (error) throw error;
        const byCompany = {}; let total = 0;
        (data || []).forEach((r) => { const s = r.size_bytes || 0; total += s; byCompany[r.company_id] = (byCompany[r.company_id] || 0) + s; });
        return { total, byCompany, count: (data || []).length };
      });
    },

    // ---- file comments ----
    async listComments(fileId) {
      const { data, error } = await sb.from('file_comments').select('*').eq('file_id', fileId).order('created_at', { ascending: true }).limit(200);
      if (error) throw error;
      return data || [];
    },
    async addComment(fileId, body) {
      dirty();
      const me = (await sb.auth.getUser()).data.user;
      const { error } = await sb.from('file_comments').insert({ file_id: fileId, user_id: me.id, user_name: currentProfile ? (currentProfile.name || currentProfile.email || '') : '', body });
      if (error) throw error;
    },
    async deleteComment(id) {
      dirty();
      const { error } = await sb.from('file_comments').delete().eq('id', id);
      if (error) throw error;
    },

    // ---- custody log ----
    async custodyList(companyId) {
      const { data, error } = await sb.from('custody_log').select('*').eq('company_id', companyId).order('created_at', { ascending: false }).limit(500);
      if (error) throw error;
      return data || [];
    },
    async custodyAdd(entry) {
      dirty();
      const me = (await sb.auth.getUser()).data.user;
      const { data, error } = await sb.from('custody_log').insert({ company_id: entry.companyId, file_id: entry.fileId || null, file_name: entry.fileName, holder: entry.holder, action: entry.action, note: entry.note || null, created_by: me.id, created_by_name: currentProfile ? (currentProfile.name || currentProfile.email || '') : '' }).select().single();
      if (error) throw error;
      return data;
    },

    async getNotes(companyId) {
      return swr('notes:' + companyId, async () => {
        const { data } = await sb.from('notes').select('*').eq('company_id', companyId).maybeSingle();
        return data ? data.content : '';
      });
    },
    async saveNotes(companyId, content) {
      dirty();
      const { error } = await sb.from('notes').upsert({ company_id: companyId, content, updated_at: new Date().toISOString() });
      if (error) throw error;
    },

    async listMinutes(companyId) {
      const { data, error } = await sb.from('minutes').select('*').eq('company_id', companyId).order('meeting_date', { ascending: false });
      if (error) throw error;
      return data || [];
    },
    async addMinute(row) {
      dirty();
      const { data, error } = await sb.from('minutes').insert(row).select().single();
      if (error) throw error;
      return data;
    },
    async updateMinute(id, patch) {
      dirty();
      const { error } = await sb.from('minutes').update(Object.assign({}, patch, { updated_at: new Date().toISOString() })).eq('id', id);
      if (error) throw error;
    },
    async delMinute(id) {
      dirty();
      const { error } = await sb.from('minutes').delete().eq('id', id);
      if (error) throw error;
    },

    async listFilesAll(companyId) {
      let q = sb.from('files').select('id, company_id, section, file_name, uploaded_by, created_at, deleted_at, meta').eq('company_id', companyId).order('created_at', { ascending: false }).limit(2000);
      const { data, error } = await q;
      if (error) throw error;
      return data || [];
    },
    async listActivityCompany(name) {
      const safe = String(name || '').replace(/[%_]/g, ' ');
      const { data, error } = await sb.from('activity').select('*').ilike('action', '%' + safe + '%').order('created_at', { ascending: false }).limit(200);
      if (error) throw error;
      return data || [];
    },
    async listContracts() {
      const { data, error } = await sb.from('contracts').select('*').order('end_date', { ascending: true, nullsFirst: false });
      if (error) throw error;
      return data || [];
    },
    async addContract(row) {
      dirty();
      if (!row.created_by && currentProfile && currentProfile.id) row.created_by = currentProfile.id;
      const { data, error } = await sb.from('contracts').insert(row).select().single();
      if (error) throw error;
      return data;
    },
    async updateContract(id, patch) {
      dirty();
      const { error } = await sb.from('contracts').update(Object.assign({}, patch, { updated_at: new Date().toISOString() })).eq('id', id);
      if (error) throw error;
    },
    async delContract(id) {
      dirty();
      const { error } = await sb.from('contracts').delete().eq('id', id);
      if (error) throw error;
    },

    async createShareLink(companyId, days) {
      dirty();
      const token = crypto.randomUUID().replace(/-/g, '') + crypto.randomUUID().replace(/-/g, '').slice(0, 8);
      const row = { token, company_id: companyId, expires_at: new Date(Date.now() + days * 86400000).toISOString() };
      if (currentProfile && currentProfile.id) row.created_by = currentProfile.id;
      const { error } = await sb.from('share_links').insert(row);
      if (error) throw error;
      return token;
    },
    async listShareLinks() {
      const { data, error } = await sb.from('share_links').select('*').order('created_at', { ascending: false });
      if (error) throw error;
      return data || [];
    },
    async revokeShareLink(id) {
      dirty();
      const { error } = await sb.from('share_links').update({ revoked_at: new Date().toISOString() }).eq('id', id);
      if (error) throw error;
    },
    async getSharedFiles(token) {
      const { data, error } = await sb.rpc('get_shared_files', { p_token: token });
      if (error) throw error;
      return data || [];
    },
    async logActivity(action, detail) {
      await sb.from('activity').insert({
        actor: currentProfile ? currentProfile.id : null,
        actor_name: currentProfile ? (currentProfile.name || currentProfile.email || '') : '',
        action, detail
      });
    },
    async activityFor(userId, limit) {
      const { data, error } = await sb.from('activity').select('*').eq('actor', userId).order('created_at', { ascending: false }).limit(limit || 50);
      if (error) throw error;
      return data;
    },
    async addEmployee(email, password, name) {
      // Secondary client with no session persistence so the admin's session is untouched.
      const tmp = window.supabase.createClient(cfg.SUPABASE_URL, cfg.SUPABASE_ANON_KEY,
        { auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false } });
      const { error } = await tmp.auth.signUp({ email, password, options: { data: { full_name: name, added_by: 'owner' } } });
      if (error) throw error;
      try { await tmp.auth.signOut(); } catch (e) { /* ignore */ }
    },
    async listActivity(limit) {
      return swr('activity:' + (limit || 20), async () => {
        const { data, error } = await sb.from('activity').select('*').order('created_at', { ascending: false }).limit(limit || 20);
        if (error) throw error;
        return data;
      });
    },

    async listAppointments() {
      return swr('appts', async () => {
        const { data, error } = await sb.from('appointments').select('*').order('appt_date', { ascending: true });
        if (error) throw error;
        return data;
      });
    },
    async addAppointment(title, apptDate, note) {
      dirty();
      const { error } = await sb.from('appointments').insert({
        title, appt_date: apptDate, note: note || '',
        created_by: currentProfile ? currentProfile.id : null,
        created_by_name: currentProfile ? (currentProfile.name || currentProfile.email || '') : ''
      });
      if (error) throw error;
    },
    async updateAppointment(id, patch) {
      dirty();
      const { error } = await sb.from('appointments').update(patch).eq('id', id);
      if (error) throw error;
    },
    async deleteAppointment(id) {
      dirty();
      const { error } = await sb.from('appointments').delete().eq('id', id);
      if (error) throw error;
    },

    onFileEvents(cb) {
      return sb.channel('files-changes').on('postgres_changes', { event: '*', schema: 'public', table: 'files' }, cb).subscribe();
    }
  };
};
