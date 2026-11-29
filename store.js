/* Haverhill Golf Club admin: sign-in and data (2026-11-30).
   Data lives in the PRIVATE repository haverhill-golf-data (enquiries, applications, email queue, audit). The GitHub key that
   reaches it is kept only encrypted (vault.json in this site's repository): a random master key encrypts the GitHub key, and each
   user's box holds the master key encrypted with their own email + password (PBKDF2 310,000 rounds, AES-GCM). Emails are never
   stored in the vault: a user's id is a hash of their email. Website text is saved to content.json in the website repository. */
(function (root) {
  const CONF = root.HGC_ADMIN_CONF = Object.assign({ owner: 'jasongrimm111-sys', adminRepo: 'haverhill-golf-admin', dataRepo: 'haverhill-golf-data', siteRepo: 'haverhill-golf', branch: 'main', site: 'https://haverhill.grimmittgames.com/' }, root.HGC_ADMIN_CONF || {});
  const te = new TextEncoder(), td = new TextDecoder();
  const b64 = u8 => { let s = ''; u8.forEach(c => s += String.fromCharCode(c)); return btoa(s); };
  const unb64 = s => Uint8Array.from(atob(s), c => c.charCodeAt(0));
  const sha = async s => b64(new Uint8Array(await crypto.subtle.digest('SHA-256', te.encode(s)))).replace(/=+$/, '');
  const norm = e => String(e || '').trim().toLowerCase();
  const ITER = 310000;
  async function keyFrom(email, pass, salt, iter) { const base = await crypto.subtle.importKey('raw', te.encode(norm(email) + '\n' + pass), 'PBKDF2', false, ['deriveKey']); return crypto.subtle.deriveKey({ name: 'PBKDF2', salt, iterations: iter, hash: 'SHA-256' }, base, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']); }
  async function lock(email, pass, secret) { const salt = crypto.getRandomValues(new Uint8Array(16)), iv = crypto.getRandomValues(new Uint8Array(12)); const ct = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, await keyFrom(email, pass, salt, ITER), te.encode(JSON.stringify(secret)))); return { kdf: 'PBKDF2-SHA256', iter: ITER, salt: b64(salt), iv: b64(iv), ct: b64(ct) }; }
  async function unlock(email, pass, box) { const pt = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: unb64(box.iv) }, await keyFrom(email, pass, unb64(box.salt), box.iter), unb64(box.ct)); return JSON.parse(td.decode(pt)); }
  const importK = b => crypto.subtle.importKey('raw', unb64(b), 'AES-GCM', true, ['encrypt', 'decrypt']);
  async function boxWith(kB64, obj) { const iv = crypto.getRandomValues(new Uint8Array(12)); const ct = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, await importK(kB64), te.encode(JSON.stringify(obj)))); return { iv: b64(iv), ct: b64(ct) }; }
  async function openWith(kB64, box) { return JSON.parse(td.decode(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: unb64(box.iv) }, await importK(kB64), unb64(box.ct)))); }
  async function newMaster() { if (!window.crypto || !crypto.subtle) throw new Error('This page must be opened at https://admin.haverhill.grimmittgames.com (secure address). Please reload it there.'); return b64(new Uint8Array(await crypto.subtle.exportKey('raw', await crypto.subtle.generateKey({ name: 'AES-GCM', length: 256 }, true, ['encrypt', 'decrypt'])))); }
  // "keep me signed in": the session is re-encrypted with a key that can't leave this browser (IndexedDB)
  const idb = () => new Promise((res, rej) => { const r = indexedDB.open('hgc-admin', 1); r.onupgradeneeded = () => r.result.createObjectStore('k'); r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); });
  const idbDo = async (mode, fn) => { const db = await idb(); return new Promise((res, rej) => { const tx = db.transaction('k', mode), st = tx.objectStore('k'), q = fn(st); tx.oncomplete = () => res(q && q.result); tx.onerror = () => rej(tx.error); }); };
  async function remember(sess) { const key = await crypto.subtle.generateKey({ name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']), iv = crypto.getRandomValues(new Uint8Array(12)); const ct = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, te.encode(JSON.stringify(sess)))); await idbDo('readwrite', st => st.put(key, 'key')); localStorage.setItem('hgc-admin-keep', JSON.stringify({ iv: b64(iv), ct: b64(ct), until: Date.now() + 30 * 864e5 })); }
  async function recall() { try { const o = JSON.parse(localStorage.getItem('hgc-admin-keep') || 'null'); if (!o || o.until < Date.now()) return null; const key = await idbDo('readonly', st => st.get('key')); if (!key) return null; return JSON.parse(td.decode(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: unb64(o.iv) }, key, unb64(o.ct)))); } catch (e) { return null; } }
  async function forget() { try { localStorage.removeItem('hgc-admin-keep'); await idbDo('readwrite', st => st.delete('key')); } catch (e) {} }

  // ---------- GitHub ----------
  function GH(token) {
    const H = { Authorization: 'Bearer ' + token, Accept: 'application/vnd.github+json', 'X-GitHub-Api-Version': '2022-11-28' };
    const url = (repo, p) => `https://api.github.com/repos/${CONF.owner}/${repo}/contents/${p.split('/').map(encodeURIComponent).join('/')}`;
    const api = async (u, o = {}) => { const r = await fetch(u, { ...o, headers: { ...H, ...(o.headers || {}) }, cache: 'no-store' }); if (r.status === 404) return null; if (!r.ok) { const e = new Error(`GitHub ${r.status}: ${(await r.text()).slice(0, 160)}`); e.status = r.status; throw e; } return r.status === 204 ? {} : r.json(); };
    return {
      repo: repo => api(`https://api.github.com/repos/${CONF.owner}/${repo}`),
      get: async (repo, p) => { const r = await api(url(repo, p) + `?ref=${CONF.branch}&t=${Date.now()}`); if (!r) return null; let text = r.content ? td.decode(unb64(r.content.replace(/\n/g, ''))) : null;
        if (text == null) { const raw = await fetch(url(repo, p) + `?ref=${CONF.branch}`, { headers: { ...H, Accept: 'application/vnd.github.raw+json' }, cache: 'no-store' }); text = await raw.text(); } return { sha: r.sha, data: JSON.parse(text) }; },
      meta: (repo, p) => api(url(repo, p) + `?ref=${CONF.branch}&t=${Date.now()}`),
      list: async (repo, p) => { const r = await api(url(repo, p) + `?ref=${CONF.branch}&t=${Date.now()}`); return Array.isArray(r) ? r : []; },
      putText: (repo, p, text, sha, message) => api(url(repo, p), { method: 'PUT', body: JSON.stringify({ message: message || 'Update ' + p, content: b64(te.encode(text)), sha: sha || undefined, branch: CONF.branch }) }),
      putB64: (repo, p, content, sha, message) => api(url(repo, p), { method: 'PUT', body: JSON.stringify({ message: message || 'Add ' + p, content, sha: sha || undefined, branch: CONF.branch }) }),
      del: (repo, p, sha, message) => api(url(repo, p), { method: 'DELETE', body: JSON.stringify({ message: message || 'Remove ' + p, sha, branch: CONF.branch }) }),
      put: (repo, p, data, sha, message) => api(url(repo, p), { method: 'PUT', body: JSON.stringify({ message: message || 'Update ' + p, content: b64(te.encode(JSON.stringify(data, null, 1) + '\n')), sha: sha || undefined, branch: CONF.branch }) })
    };
  }

  // ---------- session ----------
  const S = { user: null, gh: null, data: { enquiries: [], applications: [], outbox: [], audit: [] }, loadedAt: null };
  async function getVault() {
    if (S.gh) { const r = await S.gh.get(CONF.adminRepo, 'vault.json').catch(() => null); if (r) return r.data; }
    for (const u of ['vault.json?' + Date.now(), `https://raw.githubusercontent.com/${CONF.owner}/${CONF.adminRepo}/${CONF.branch}/vault.json?${Date.now()}`]) { try { const r = await fetch(u, { cache: 'no-store' }); if (r.ok) return await r.json(); } catch (e) {} }
    return null;
  }
  async function saveVault(v) { const cur = await S.gh.get(CONF.adminRepo, 'vault.json'); await S.gh.put(CONF.adminRepo, 'vault.json', v, cur && cur.sha, 'Update sign-in vault (encrypted)'); }
  const sessNow = async () => { let s = null; try { s = JSON.parse(sessionStorage.getItem('hgc-admin-sess') || 'null'); } catch (e) {} return s || await recall(); };
  async function keep(sess, k) { if (k) await remember(sess); else sessionStorage.setItem('hgc-admin-sess', JSON.stringify(sess)); }
  async function start(sess) { S.user = sess.user; S.gh = GH(sess.token); await loadAll(); return S; }
  async function signIn(email, pass, k) {
    const v = await getVault(); if (!v) throw new Error('The admin hasn’t been set up yet');
    const id = await sha('u:' + norm(email)), u = (v.users || []).find(x => x.id === id); if (!u) throw new Error('That email or password isn’t right');
    let sec; try { sec = await unlock(email, pass, u.box); } catch (e) { throw new Error('That email or password isn’t right'); }
    const token = (await openWith(sec.k, v.tokenBox)).token, sess = { token, k: sec.k, user: { id, email: norm(email), name: u.name, role: u.role } };
    await keep(sess, k); const st = await start(sess); audit('Signed in'); return st;
  }
  async function resume() { const s = await sessNow(); if (s && s.token) { try { const v = await getVault(), u = v && (v.users || []).find(x => x.id === s.user.id); if (!u) throw new Error('gone'); s.user.role = u.role; s.user.name = u.name; return await start(s); } catch (e) { await forget(); sessionStorage.removeItem('hgc-admin-sess'); } } return null; }
  async function signOut() { await forget(); sessionStorage.removeItem('hgc-admin-sess'); location.hash = ''; location.reload(); }
  async function checkToken(token) { const gh = GH(token);
    for (const r of [CONF.adminRepo, CONF.dataRepo, CONF.siteRepo]) { const info = await gh.repo(r).catch(e => { throw new Error('GitHub refused the key: ' + e.message); });
      if (!info) throw new Error(`The key can’t see the ${r} repository. Give it access to ${CONF.adminRepo}, ${CONF.dataRepo} and ${CONF.siteRepo}.`);
      if (info.permissions && !info.permissions.push) throw new Error(`The key can read ${r} but can’t save to it. Set Contents to “Read and write”.`); }
    return gh; }
  const Sec = () => root.HGCSecurity, pwCheck = (pass, ctx) => { const why = Sec().passwordProblem(pass, ctx); if (why) throw new Error(why); };
  // first set-up: the first account is an owner
  async function setup({ name, email, pass, token }) {
    pwCheck(pass, { email, name }); S.gh = await checkToken(token);
    if (await getVault()) throw new Error('The admin is already set up. Sign in instead.');
    const k = await newMaster(), id = await sha('u:' + norm(email));
    await saveVault({ v: 1, tokenBox: await boxWith(k, { token }), users: [{ id, name, role: 'owner', protected: true, added: new Date().toISOString(), box: await lock(email, pass, { k }) }] });
    const sess = { token, k, user: { id, email: norm(email), name, role: 'owner' } }; await keep(sess, false);
    const st = await start(sess); audit('Admin set up by ' + name); return st;
  }
  const guard = (u, what) => { if (u && u.protected && S.user.id !== u.id) throw new Error('This account is protected. Only its owner can ' + what + ' it.'); };
  async function users() { return (await getVault()) || { users: [] }; }
  async function addUser({ name, email, pass, role }) { const v = await getVault(), sess = await sessNow(); if (!sess || !sess.k) throw new Error('Sign out and in again, then add the user');
    pwCheck(pass, { email, name }); const id = await sha('u:' + norm(email)); if (v.users.some(u => u.id === id)) throw new Error('That email already has an account.');
    v.users.push({ id, name, role, added: new Date().toISOString(), box: await lock(email, pass, { k: sess.k }) }); await saveVault(v); audit(`User added: ${name} (${role})`); }
  async function setRole(id, role) { const v = await getVault(), u = v.users.find(x => x.id === id); guard(u, 'change'); if (u.role === 'owner' && role !== 'owner' && !v.users.some(x => x.id !== id && x.role === 'owner')) throw new Error('Keep at least one owner'); u.role = role; await saveVault(v); audit(`Role changed: ${u.name} is now ${role}`); }
  async function removeUser(id) { const v = await getVault(), u = v.users.find(x => x.id === id); guard(u, 'remove'); if (u.role === 'owner' && !v.users.some(x => x.id !== id && x.role === 'owner')) throw new Error('Keep at least one owner'); v.users = v.users.filter(x => x.id !== id); await saveVault(v); audit('User removed: ' + u.name); }
  async function renameUser(id, name) { const v = await getVault(), u = v.users.find(x => x.id === id); guard(u, 'rename'); u.name = String(name).trim(); await saveVault(v); if (S.user.id === id) S.user.name = u.name; }
  async function changePassword(cur, next) { pwCheck(next, { email: S.user.email, name: S.user.name }); const v = await getVault(), u = v.users.find(x => x.id === S.user.id);
    const sec = await unlock(S.user.email, cur, u.box).catch(() => { throw new Error('Your current password isn’t right'); }); u.box = await lock(S.user.email, next, sec); delete u.reset; await saveVault(v); audit('Password changed'); }
  async function resetCreate(email) { const sess = await sessNow(); if (!sess || !sess.k) throw new Error('Sign out and in again first');
    const v = await getVault(), id = await sha('u:' + norm(email)), u = v.users.find(x => x.id === id); if (!u) throw new Error('No one signs in with that email.'); guard(u, 'reset');
    const code = Sec().newCode(), until = new Date(Date.now() + 48 * 3600e3).toISOString(); u.reset = { box: await lock(email, code.replace(/-/g, ''), { k: sess.k }), until, by: S.user.name }; await saveVault(v); audit('Password reset code made for ' + u.name); return { code, until, name: u.name }; }
  async function resetUse(email, code, pass, k) { const v = await getVault(), id = await sha('u:' + norm(email)), u = (v.users || []).find(x => x.id === id), bad = 'That email or reset code isn’t right, or the code has expired.';
    if (!u || !u.reset || new Date(u.reset.until) < new Date()) throw new Error(bad); pwCheck(pass, { email, name: u.name });
    let sec; try { sec = await unlock(email, String(code || '').toUpperCase().replace(/[^A-Z0-9]/g, ''), u.reset.box); } catch (e) { throw new Error(bad); }
    const token = (await openWith(sec.k, v.tokenBox)).token; S.gh = GH(token); const cur = await getVault(), me = cur.users.find(x => x.id === id); me.box = await lock(email, pass, { k: sec.k }); delete me.reset; await saveVault(cur); return signIn(email, pass, k); }
  async function bioSetup() { const sess = await sessNow(); const entry = await Sec().bioCreate({ userId: S.user.id, email: S.user.email, name: S.user.name, secret: { k: sess.k } }); const v = await getVault(), u = v.users.find(x => x.id === S.user.id); u.bio = (u.bio || []).slice(-4).concat(entry); await saveVault(v); audit('Fingerprint sign-in set up'); return entry; }
  async function bioSignIn(k) { const v = await getVault(); const { user: u, sec } = await Sec().bioGet(v); const token = (await openWith(sec.k, v.tokenBox)).token; const sess = { token, k: sec.k, user: { id: u.id, email: norm(sec.email), name: u.name, role: u.role } }; await keep(sess, k); return start(sess); }

  // ---------- data ----------
  const FILES = { enquiries: 'enquiries/list.json', applications: 'applications/list.json', outbox: 'outbox.json', audit: 'audit.json' };
  async function loadAll() { const r = await Promise.all(Object.entries(FILES).map(async ([k, f]) => [k, await S.gh.get(CONF.dataRepo, f)])); r.forEach(([k, x]) => { S.data[k] = (x && x.data) || []; }); S.loadedAt = new Date(); }
  // save changed items by id onto the latest copy (the job may have filed new enquiries meanwhile); retries if GitHub says it moved
  async function saveItems(part, items, message) {
    for (let i = 0; i < 4; i++) { const cur = await S.gh.get(CONF.dataRepo, FILES[part]); const list = (cur && cur.data) || [];
      for (const it of items) { const j = list.findIndex(x => x.id === it.id); if (j >= 0) list[j] = it; else list.push(it); }
      try { await S.gh.put(CONF.dataRepo, FILES[part], list, cur && cur.sha, message); S.data[part] = list; return; } catch (e) { if (e.status !== 409 && e.status !== 422) throw e; await new Promise(r => setTimeout(r, 600)); } }
    throw new Error('Couldn’t save just now: please try again'); }
  async function append(part, entries, message) {
    for (let i = 0; i < 4; i++) { const cur = await S.gh.get(CONF.dataRepo, FILES[part]); const list = ((cur && cur.data) || []).concat(entries);
      try { await S.gh.put(CONF.dataRepo, FILES[part], part === 'audit' ? list.slice(-2000) : list, cur && cur.sha, message); S.data[part] = list; return; } catch (e) { if (e.status !== 409 && e.status !== 422) throw e; await new Promise(r => setTimeout(r, 600)); } }
    throw new Error('Couldn’t save just now: please try again'); }
  const email = (to, subject, text, extra = {}) => append('outbox', [{ id: 'm' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5), at: new Date().toISOString(), status: 'queued', by: S.user.name, to, subject, text, ...extra }], 'Email queued: ' + subject);
  function audit(what, ref) { if (!S.gh || !what) return Promise.resolve(); return append('audit', [{ at: new Date().toISOString(), by: S.user ? S.user.name : 'Admin', what, ref: ref || undefined }], 'Activity: ' + what).catch(() => {}); }
  // ---------- website text ----------
  async function content() { const [cat, cur] = await Promise.all([fetch(CONF.site + 'content-catalog.json?' + Date.now(), { cache: 'no-store' }).then(r => r.json()), S.gh.get(CONF.siteRepo, 'content.json')]); return { catalog: cat, text: (cur && cur.data && cur.data.text) || {}, sha: cur && cur.sha }; }
  async function saveContent(text, what, extra = {}) { const cur = await S.gh.get(CONF.siteRepo, 'content.json'), old = (cur && cur.data) || {};
    await S.gh.put(CONF.siteRepo, 'content.json', { ...old, ...extra, text: text || old.text || {}, updated: new Date().toISOString(), by: S.user.name }, cur && cur.sha, 'Website: ' + what); audit('Website: ' + what); }
  async function siteContent() { const [cat, cur, pg] = await Promise.all([fetch(CONF.site + 'content-catalog.json?' + Date.now(), { cache: 'no-store' }).then(r => r.json()), S.gh.get(CONF.siteRepo, 'content.json'), S.gh.get(CONF.siteRepo, 'pages.json')]);
    const c = (cur && cur.data) || {}; return { catalog: cat, text: c.text || {}, img: c.img || {}, notice: c.notice || {}, custom: ((pg && pg.data) || {}).pages || [] }; }
  async function allPages() { const [cat, pg] = await Promise.all([fetch(CONF.site + 'content-catalog.json?' + Date.now(), { cache: 'no-store' }).then(r => r.json()), S.gh ? S.gh.get(CONF.siteRepo, 'pages.json') : null]);
    return cat.pages.concat((((pg && pg.data) || {}).pages || []).map(p => ({ file: p.slug + '.html', title: p.title, custom: true }))); }
  // pictures: made web-sized in the browser (longest side 2000px, JPEG), then saved to img/uploads/ in the website
  async function uploadImage(file) {
    const url = await new Promise((ok, no) => { const r = new FileReader(); r.onload = () => ok(r.result); r.onerror = () => no(new Error('That file could not be read')); r.readAsDataURL(file); });
    const im = await new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => no(new Error('That file isn’t a picture this browser can open (use JPG or PNG)')); i.src = url; });
    const sc = Math.min(1, 2000 / Math.max(im.width, im.height)), c = document.createElement('canvas'); c.width = Math.round(im.width * sc); c.height = Math.round(im.height * sc);
    const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); g.drawImage(im, 0, 0, c.width, c.height);
    const data = c.toDataURL('image/jpeg', .84), name = (file.name.replace(/\.[^.]+$/, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 40) || 'picture') + '-' + Date.now().toString(36) + '.jpg';
    await S.gh.putB64(CONF.siteRepo, 'img/uploads/' + name, data.split(',')[1], undefined, 'Picture: ' + name); audit('Picture uploaded: ' + name);
    return { path: 'uploads/' + name, preview: data, w: c.width, h: c.height }; }
  async function uploads() { return (await S.gh.list(CONF.siteRepo, 'img/uploads')).filter(x => /\.(jpe?g|png|webp)$/i.test(x.name)).map(x => 'uploads/' + x.name); }
  // pages created in the admin: pages.json holds what was entered; <slug>.html is the published page
  async function savePage(pg, html, oldSlug) { const cur = await S.gh.get(CONF.siteRepo, 'pages.json'), list = ((cur && cur.data) || {}).pages || [];
    const at = list.findIndex(x => x.slug === (oldSlug || pg.slug)), rec = { ...pg, updated: new Date().toISOString(), by: S.user.name }; if (at >= 0) list[at] = rec; else list.push(rec);
    const f = pg.slug + '.html', meta = await S.gh.meta(CONF.siteRepo, f); await S.gh.putText(CONF.siteRepo, f, html, meta && meta.sha, 'Page: ' + pg.title);
    if (oldSlug && oldSlug !== pg.slug) { const om = await S.gh.meta(CONF.siteRepo, oldSlug + '.html'); if (om) await S.gh.del(CONF.siteRepo, oldSlug + '.html', om.sha, 'Page renamed: ' + oldSlug); }
    await S.gh.put(CONF.siteRepo, 'pages.json', { pages: list }, cur && cur.sha, 'Pages: ' + pg.title); audit((at >= 0 ? 'Page updated: ' : 'Page created: ') + pg.title); }
  async function deletePage(slug) { const cur = await S.gh.get(CONF.siteRepo, 'pages.json'), list = (((cur && cur.data) || {}).pages || []), pg = list.find(x => x.slug === slug);
    const meta = await S.gh.meta(CONF.siteRepo, slug + '.html'); if (meta) await S.gh.del(CONF.siteRepo, slug + '.html', meta.sha, 'Page removed: ' + slug);
    await S.gh.put(CONF.siteRepo, 'pages.json', { pages: list.filter(x => x.slug !== slug) }, cur && cur.sha, 'Pages: removed ' + slug);
    const m = await S.gh.get(CONF.siteRepo, 'menu.json'); if (m && m.data && m.data.groups && m.data.groups.some(g => g.items.some(i => i.href === slug + '.html'))) { m.data.groups.forEach(g => g.items = g.items.filter(i => i.href !== slug + '.html')); await S.gh.put(CONF.siteRepo, 'menu.json', { ...m.data, custom: true }, m.sha, 'Menu: removed ' + slug); }
    audit('Page removed: ' + ((pg && pg.title) || slug)); }
  async function addToMenu(group, item) { const r = await menu(), m = JSON.parse(JSON.stringify(r.menu)), g = m.groups.find(x => x.title === group); if (!g) throw new Error('That menu section wasn’t found');
    g.items = g.items.filter(i => i.href !== item.href); g.items.push(item); await saveMenu(m, 'added ' + item.label + ' to ' + group); }

  // ---------- the website menu (menu.json in the website repository) ----------
  async function menu() { const [cur, def] = await Promise.all([S.gh.get(CONF.siteRepo, 'menu.json'), fetch(CONF.site + 'menu-default.json?' + Date.now(), { cache: 'no-store' }).then(r => r.json())]); return { menu: (cur && cur.data) || def, def }; }
  async function saveMenu(m, what) { const cur = await S.gh.get(CONF.siteRepo, 'menu.json'); await S.gh.put(CONF.siteRepo, 'menu.json', { ...m, custom: true, updated: new Date().toISOString(), by: S.user.name }, cur && cur.sha, 'Menu: ' + what); audit('Menu: ' + what); }
  async function resetMenu(def) { const cur = await S.gh.get(CONF.siteRepo, 'menu.json'); await S.gh.put(CONF.siteRepo, 'menu.json', { ...def, custom: false }, cur && cur.sha, 'Menu: restored the original'); audit('Menu: restored the original'); }
  // ---------- the customer's conversation page: an encrypted copy in the website (conversations/E-XXXXXX.json). The key is the
  // SHA-256 of the private key in the customer's link, so only that link can read it. Internal notes are never included.
  async function publishConversation(e) {
    if (!e || !e.key) return;
    const doc = { id: e.id, status: e.status, topic: e.topicLabel || e.topic, updated: e.updated, messages: e.messages.filter(m => !m.internal).map(m => ({ from: m.from, at: m.at, text: m.text, by: m.from === 'staff' ? (m.by || 'Haverhill Golf Club') : undefined })) };
    const raw = await crypto.subtle.digest('SHA-256', te.encode(e.key)), key = await crypto.subtle.importKey('raw', raw, 'AES-GCM', false, ['encrypt']), iv = crypto.getRandomValues(new Uint8Array(12));
    const ct = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, te.encode(JSON.stringify(doc))));
    const p = 'conversations/' + e.id + '.json';
    for (let i = 0; i < 3; i++) { try { const cur = await S.gh.get(CONF.siteRepo, p); await S.gh.put(CONF.siteRepo, p, { v: 1, iv: b64(iv), ct: b64(ct) }, cur && cur.sha, 'Conversation ' + e.id + ' (encrypted)'); return; } catch (err) { if (![409, 422].includes(err.status) || i === 2) throw err; } }
  }
  const fid = id => String(id).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');   // account id, safe as a file name
  async function photos() { const files = await S.gh.list(CONF.dataRepo, 'avatars'); if (!files.length) return {};
    const v = await users().catch(() => ({ users: [] })), byId = Object.fromEntries(v.users.map(u => [fid(u.id), u.name])), out = {};
    await Promise.all(files.filter(f => /\.jpg$/.test(f.name)).map(async f => { const id = f.name.replace(/\.jpg$/, ''), m = await S.gh.meta(CONF.dataRepo, 'avatars/' + f.name).catch(() => null);
      if (m && m.content && byId[id]) out[byId[id]] = 'data:image/jpeg;base64,' + m.content.replace(/\n/g, ''); })); return out; }
  async function savePhoto(file) {
    const url = await new Promise((ok, no) => { const r = new FileReader(); r.onload = () => ok(r.result); r.onerror = () => no(new Error('That file could not be read')); r.readAsDataURL(file); });
    const im = await new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => no(new Error('That file isn’t a picture this browser can open (use JPG or PNG)')); i.src = url; });
    const side = Math.min(im.width, im.height), c = document.createElement('canvas'); c.width = c.height = 320; const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, 320, 320);
    g.drawImage(im, (im.width - side) / 2, (im.height - side) / 2, side, side, 0, 0, 320, 320);   // the middle square of the photo
    const data = c.toDataURL('image/jpeg', .86), p = 'avatars/' + fid(S.user.id) + '.jpg', cur = await S.gh.meta(CONF.dataRepo, p);
    await S.gh.putB64(CONF.dataRepo, p, data.split(',')[1], cur && cur.sha, 'Profile picture: ' + S.user.name); return data; }
  async function removePhoto() { const p = 'avatars/' + fid(S.user.id) + '.jpg', cur = await S.gh.meta(CONF.dataRepo, p); if (cur) await S.gh.del(CONF.dataRepo, p, cur.sha, 'Profile picture removed: ' + S.user.name); }
  root.HGCStore = { CONF, S, photos, savePhoto, removePhoto, siteContent, allPages, uploadImage, uploads, savePage, deletePage, addToMenu, publishConversation, menu, saveMenu, resetMenu, getVault, signIn, resume, signOut, setup, users, addUser, setRole, removeUser, renameUser, changePassword, resetCreate, resetUse, bioSetup, bioSignIn, loadAll, saveItems, email, audit, content, saveContent };
})(this);
