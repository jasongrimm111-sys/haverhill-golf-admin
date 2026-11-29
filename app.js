/* Haverhill Golf Club admin (2026-11-30): overview, enquiries (with every email sent), membership applications, website text,
   menu, users and roles. Interface pieces (icons, dialogs, email viewer) are in ui.js. */
(function () {
  const St = window.HGCStore, Sec = window.HGCSecurity, UI = window.HGCUI, S = St.S, C = St.CONF;
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const { icon, avatar, esc, toast } = UI;
  const when = at => at ? new Date(at).toLocaleString('en-GB', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' }) : '';
  const plural = (n, w) => n + ' ' + w + (n === 1 ? '' : 's');
  const ago = at => { const m = Math.round((Date.now() - new Date(at)) / 60000); return m < 1 ? 'just now' : m < 60 ? plural(m, 'minute') + ' ago' : m < 1440 ? plural(Math.round(m / 60), 'hour') + ' ago' : plural(Math.round(m / 1440), 'day') + ' ago'; };
  const dur = ms => { const h = ms / 3600e3; return h < 1 ? plural(Math.max(1, Math.round(h * 60)), 'minute') : h < 48 ? (Math.round(h * 10) / 10) + (Math.round(h * 10) === 10 ? ' hour' : ' hours') : plural(Math.round(h / 24), 'day'); };
  const first = n => String(n || '').trim().split(/\s+/).find(w => !/^(mr|mrs|ms|miss|dr)\.?$/i.test(w)) || 'there';
  const ROLES = { owner: ['Owner', 'Everything, including users and roles', ['overview', 'enquiries', 'applications', 'pages', 'text', 'menu', 'users', 'activity']], manager: ['Manager', 'Enquiries, applications, pages and menu', ['overview', 'enquiries', 'applications', 'pages', 'text', 'menu', 'activity']],
    membership: ['Membership secretary', 'Applications and enquiries', ['overview', 'applications', 'enquiries']], staff: ['Enquiries team', 'Enquiries only', ['overview', 'enquiries']], editor: ['Website editor', 'Pages, wording and menu', ['pages', 'text', 'menu']] };
  const can = what => ((ROLES[S.user && S.user.role] || ROLES.staff)[2]).includes(what);
  const TOPICS = { general: 'General enquiry', golf: 'Tee times & green fees', membership: 'Membership', lessons: 'Lessons & Swing Studio', society: 'Society or golf day', meeting: 'Meeting or conference', function: 'Private function or wedding', wake: 'Wake or celebration of life', sponsor: 'Sponsorship', other: 'Something else' };
  const APP_ST = { new: 'New', review: 'In review', accepted: 'Accepted', declined: 'Declined', withdrawn: 'Withdrawn' };
  const DETAIL = { group: 'Group or company', players: 'Golfers', dates: 'Preferred dates', catering: 'Catering', date: 'Date', guests: 'Guests' };
  const view = $('#view'), app = $('#app');
  const busy = async (btn, fn, label = 'Saving…') => { const t = btn.innerHTML; btn.disabled = true; btn.textContent = label; try { await fn(); } catch (e) { toast(e.message, 'bad'); } finally { if (btn.isConnected) { btn.disabled = false; btn.innerHTML = t; } } };

  // ---------- loading and welcome (like the spa: at least 2.4 seconds, then "Welcome, Name") ----------
  const LOAD_MIN = 2400, nap = ms => new Promise(r => setTimeout(r, ms));
  const loader = (on, text) => { const L = $('#loading'); L.hidden = !on; if (on) $('b', L).textContent = 'Haverhill Golf Club'; if (text) $('p', L).textContent = text.replace(/…$/, ''); };
  const greet = name => { const f = first(name); if (!f || f === 'there') return false; $('#loading b').textContent = `Welcome, ${f}`; $('#loading p').textContent = 'Getting things ready'; return true; };
  async function settle(t0, name) { const fresh = name && greet(name); await nap(Math.max(LOAD_MIN - (Date.now() - t0), fresh ? 1400 : 0)); }

  // ---------- sign in / set up ----------
  async function authScreen() {
    const v = await St.getVault().catch(() => null), hints = (Sec.hints() || []).filter(h => h.rp === Sec.rpId());
    app.hidden = true; loader(false); const a = $('#auth'); a.hidden = false;
    const card = $('#authCard');
    const go = async (fn, text, errId) => { const t0 = Date.now(); loader(true, text); try { await fn(); await settle(t0, S.user && S.user.name); a.hidden = true; boot2(); } catch (err) { loader(false); $(errId).textContent = err.message; } };
    const signIn = () => { card.innerHTML = `<img class="auth-crest" src="crest.png" alt="" width="64" height="64"><p class="eyebrow">Welcome back</p><h1>Sign in</h1><p class="muted">For Haverhill Golf Club staff only.</p>
      <form id="si" class="form"><label class="f">Email<input class="inp" name="email" type="email" autocomplete="username" required></label><label class="f">Password<input class="inp" name="pass" type="password" autocomplete="current-password" required></label>
      <label class="chk"><input type="checkbox" name="keep"> <span>Keep me signed in on this device for 30 days</span></label><button class="btn pri wide" type="submit">Sign in</button><p class="err" id="siErr"></p></form>
      ${hints.length && Sec.bioAvailable ? '<button class="btn wide" id="bio">Sign in with fingerprint or face</button>' : ''}
      <p class="small"><a href="#" id="toReset">Forgotten your password?</a></p>`;
      $('#si').onsubmit = e => { e.preventDefault(); const f = e.target; $('#siErr').textContent = ''; go(() => St.signIn(f.email.value, f.pass.value, f.keep.checked), 'Signing you in…', '#siErr'); };
      const b = $('#bio'); if (b) b.onclick = () => go(() => St.bioSignIn(false), 'Signing you in…', '#siErr');
      $('#toReset').onclick = e => { e.preventDefault(); reset(); }; };
    const reset = () => { card.innerHTML = `<img class="auth-crest" src="crest.png" alt="" width="64" height="64"><h1>Reset your password</h1><p class="muted">Ask an owner for a reset code, then choose a new password.</p>
      <form id="rs" class="form"><label class="f">Email<input class="inp" name="email" type="email" required></label><label class="f">Reset code<input class="inp" name="code" required placeholder="XXXX-XXXX-XXXX-XXXX" autocomplete="off"></label><label class="f">New password<input class="inp" name="pass" type="password" autocomplete="new-password" required></label><div id="meter"></div>
      <button class="btn pri wide" type="submit">Set password and sign in</button><p class="err" id="rsErr"></p></form><p class="small"><a href="#" id="back">Back to sign in</a></p>`;
      Sec.meter($('#rs').pass, () => ({ email: $('#rs').email.value }), $('#meter'));
      $('#rs').onsubmit = e => { e.preventDefault(); const f = e.target; go(() => St.resetUse(f.email.value, f.code.value, f.pass.value, false), 'Setting your password…', '#rsErr'); };
      $('#back').onclick = e => { e.preventDefault(); signIn(); }; };
    const setup = () => { card.innerHTML = `<img class="auth-crest" src="crest.png" alt="" width="64" height="64"><p class="eyebrow">First time</p><h1>Set up the admin</h1><p class="muted">Create the first account. You will be the owner and can add other people afterwards.</p>
      <form id="su" class="form"><label class="f">Your name<input class="inp" name="name" required autocomplete="name"></label><label class="f">Email<input class="inp" name="email" type="email" required autocomplete="username"></label>
      <label class="f">Password<input class="inp" name="pass" type="password" required autocomplete="new-password"></label><div id="meter"></div>
      <label class="f"><span class="lt">GitHub key <small>Fine-grained token with Contents read and write on ${C.adminRepo}, ${C.dataRepo} and ${C.siteRepo}</small></span><input class="inp" name="token" required autocomplete="off" spellcheck="false"></label>
      <p class="small muted">${icon('lock', 14)} The key is encrypted with your password before it is saved, and is never stored in readable form.</p>
      <button class="btn pri wide" type="submit">Create my account</button><p class="err" id="suErr"></p></form>`;
      Sec.meter($('#su').pass, () => ({ email: $('#su').email.value, name: $('#su').name.value }), $('#meter'));
      $('#su').onsubmit = e => { e.preventDefault(); const f = e.target; go(() => St.setup({ name: f.name.value.trim(), email: f.email.value, pass: f.pass.value, token: f.token.value.trim() }), 'Setting up…', '#suErr'); }; };
    v ? signIn() : setup();
  }

  // ---------- shell ----------
  const NAV = [['overview', 'Overview'], ['enquiries', 'Enquiries'], ['applications', 'Applications'], ['pages', 'Pages'], ['text', 'Miscellaneous text'], ['menu', 'Menu'], ['users', 'Users & roles'], ['activity', 'Activity'], ['account', 'My account']];
  const TITLES = { overview: 'Overview', enquiries: 'Enquiries', enquiry: 'Enquiry', applications: 'Applications', application: 'Application', pages: 'Pages', text: 'Miscellaneous text', menu: 'Menu', users: 'Users & roles', activity: 'Activity', account: 'My account' };
  const navOpen = o => { document.body.classList.toggle('nav-open', o); document.documentElement.classList.toggle('nav-lock', o); };
  function shell() {
    const nE = S.data.enquiries.filter(e => e.status !== 'closed' && e.needsReply).length, nA = S.data.applications.filter(a => a.status === 'new').length;
    $('#side').innerHTML = `<div class="side-top"><a class="brand" href="#/${can('overview') ? 'overview' : 'pages'}"><img src="crest.png" alt=""><span><b>Haverhill Golf Club</b><small>Admin</small></span></a><button class="icon-btn side-x" id="sideX" aria-label="Close menu">${icon('x', 20)}</button></div>
      <nav>${NAV.filter(([k]) => k === 'account' || can(k)).map(([k, t]) => `<a href="#/${k}" data-r="${k}">${icon(k)}<span>${t}</span>${k === 'enquiries' && nE ? `<span class="cnt">${nE}</span>` : k === 'applications' && nA ? `<span class="cnt">${nA}</span>` : ''}</a>`).join('')}</nav>
      <div class="me">${avatar(S.user.name, 34)}<span><b>${esc(S.user.name)}</b><small>${esc((ROLES[S.user.role] || [''])[0])}</small></span><button class="icon-btn" id="out" title="Sign out" aria-label="Sign out">${icon('out')}</button></div>`;
    $('#out').onclick = async () => { if (await UI.confirmBox('Sign out?', 'You will need your password to sign in again.', 'Sign out')) St.signOut(); };
    $('#sideX').onclick = () => navOpen(false);
    $$('#side nav a').forEach(a => a.onclick = () => navOpen(false));
    document.title = (nE ? `(${nE}) ` : '') + 'Admin · Haverhill Golf Club';
  }
  const stamp = () => { const s = $('#stamp'); if (s && S.loadedAt) s.textContent = 'Updated ' + ago(S.loadedAt); };
  async function boot2() { app.hidden = false; loader(false); shell();
    St.photos().then(p => { Object.assign(UI.photos, p); if (Object.keys(p).length) { shell(); markNav(); route(); } }).catch(() => {});
    if (!location.hash || location.hash === '#/') location.hash = '#/' + (can('overview') ? 'overview' : 'pages'); else route();
    setInterval(stamp, 30000);
    setInterval(async () => { if (document.hidden) return; try { const sig = () => JSON.stringify([S.data.enquiries.length, S.data.applications.length, S.data.outbox.length]), before = sig(); await St.loadAll(); stamp(); if (sig() !== before) { shell(); markNav(); if (/^#\/(overview|enquiries|applications)/.test(location.hash)) route(); } } catch (e) {} }, 120000); }
  const markNav = () => { const name = location.hash.replace(/^#\/?/, '').split('/')[0]; $$('#side nav a').forEach(x => x.classList.toggle('on', x.dataset.r === (name === 'enquiry' ? 'enquiries' : name === 'application' ? 'applications' : name))); };
  async function route() {
    const [name, a, b, c] = location.hash.replace(/^#\/?/, '').split('/').map(decodeURIComponent);
    markNav(); $('#crumb').textContent = TITLES[name] || ''; stamp();
    const V = { overview: [overview, 'overview'], enquiries: [enquiries, 'enquiries'], enquiry: [enquiry, 'enquiries'], applications: [applications, 'applications'], application: [application, 'applications'], pages: [() => { const P = PV(); return a === 'new' ? P.custom(null) : a === 'edit' ? P.edit(b, c) : a === 'custom' ? P.custom(b) : P.list(); }, 'pages'], text: [text, 'text'], menu: [() => window.HGCMenuView(view, St, toast, busy, esc), 'menu'], users: [usersV, 'users'], activity: [activity, 'activity'], account: [account, null] }[name];
    navOpen(false);
    if (!V || (V[1] && !can(V[1]))) { view.innerHTML = `<div class="empty">${icon('lock', 28)}<p>You don’t have access to this page.</p></div>`; return; }
    view.classList.remove('in'); void view.offsetWidth;
    try { await V[0](a, b); } catch (e) { console.error(e); view.innerHTML = `<div class="note bad">Something went wrong: ${esc(e.message)}</div>`; }
    view.classList.add('in'); scrollTo(0, 0); centreTab();
  }
  addEventListener('hashchange', () => { if (S.user) route(); });
  let pv = null; const PV = () => pv || (pv = window.HGCPagesView(view, St, { busy, when, can }));
  // on phones the tab strip scrolls sideways: keep the chosen tab in view
  const centreTab = () => { const t = $('.tabs'), on = t && $('a.on', t); if (on && t.scrollWidth > t.clientWidth) t.scrollLeft = on.offsetLeft - (t.clientWidth - on.offsetWidth) / 2; };

  // ---------- shared ----------
  const eState = e => e.status === 'closed' ? 'closed' : e.needsReply ? 'reply' : 'waiting';
  // after reopening: needs a reply if the customer sent the last message (internal notes don't count)
  const lastFromThem = e => { const m = e.messages.filter(x => !x.internal).pop(); return !!m && m.from !== 'staff'; };
  const E_LABEL = { reply: 'Needs a reply', waiting: 'Awaiting their response', closed: 'Closed' };
  const mailsFor = id => S.data.outbox.filter(m => m.ref === id).sort((x, y) => String(x.at).localeCompare(String(y.at)));
  const openMail = mid => { const m = S.data.outbox.find(x => x.id === mid); if (m) UI.viewEmail(m, C.site, when); };
  const mailList = (list, emptyText) => list.length ? `<div class="mails">${list.map(m => `<button class="mail-row" data-mail="${esc(m.id)}"><span class="mail-ic ${m.kind === 'alert' ? 'club' : ''}">${icon('mail', 16)}</span>
      <span class="grow"><b>${esc(m.subject)}</b><small>${m.kind === 'alert' ? 'To the club' : 'To ' + esc(m.to)} · ${esc(UI.KIND[m.kind] || 'Email')}${m.by ? ' · by ' + esc(m.by) : ''}</small></span>
      <span class="mail-meta-r">${UI.status(m)}<small>${when(m.sent || m.at)}</small></span>${icon('chev', 16)}</button>`).join('')}</div>` : `<p class="muted small">${emptyText}</p>`;
  const bindMails = () => $$('[data-mail]').forEach(b => b.onclick = () => openMail(b.dataset.mail));
  const searchBox = (id, ph, val) => `<label class="search">${icon('search', 17)}<input class="inp" id="${id}" type="search" placeholder="${ph}" value="${esc(val)}"></label>`;

  // ---------- overview ----------
  function overview() {
    const E = S.data.enquiries, A = S.data.applications, now = Date.now(), h = new Date().getHours();
    const reply = E.filter(e => eState(e) === 'reply').sort((x, y) => (x.updated || x.created).localeCompare(y.updated || y.created));
    const waiting = E.filter(e => eState(e) === 'waiting'), newA = A.filter(a => a.status === 'new'), review = A.filter(a => a.status === 'review');
    const firstReply = E.map(e => { const s = e.messages.find(m => m.from === 'staff' && !m.internal); return s && now - new Date(e.created) < 90 * 864e5 ? new Date(s.at) - new Date(e.created) : null; }).filter(x => x != null);
    const avg = firstReply.length ? firstReply.reduce((a, b) => a + b, 0) / firstReply.length : null;
    const closed30 = E.filter(e => e.status === 'closed' && now - new Date(e.updated || e.created) < 30 * 864e5).length;
    const types = Object.entries(TOPICS).map(([k, t]) => [t, E.filter(e => e.topic === k && now - new Date(e.created) < 90 * 864e5).length]).filter(x => x[1]).sort((a, b) => b[1] - a[1]), max = Math.max(1, ...types.map(x => x[1]));
    const tile = (n, label, sub, href, hot, ic) => `<a class="stat ${hot ? 'hot' : ''}" href="${href}"><span class="stat-ic">${icon(ic, 20)}</span><b>${n}</b><span>${label}</span><small>${sub}</small></a>`;
    view.innerHTML = `<div class="vh"><div><p class="eyebrow">${new Date().toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long' })}</p><h1>Good ${h < 12 ? 'morning' : h < 18 ? 'afternoon' : 'evening'}, ${esc(first(S.user.name))}</h1>
      <p class="muted">${!can('enquiries') ? '' : reply.length ? `${reply.length} ${reply.length === 1 ? 'enquiry needs' : 'enquiries need'} a reply; the oldest has waited ${ago(reply[0].updated || reply[0].created).replace(' ago', '')}.` : 'You’re all caught up with enquiries.'}</p></div></div>
      <div class="stats">${can('enquiries') ? tile(reply.length, 'Need a reply', reply.length ? 'Oldest ' + ago(reply[0].updated || reply[0].created) : 'All caught up', '#/enquiries/reply', reply.length, 'enquiries') + tile(waiting.length, 'Awaiting their response', 'Replied, waiting to hear back', '#/enquiries/waiting', false, 'clock') : ''}
        ${can('applications') ? tile(newA.length, 'New applications', review.length + ' in review', '#/applications/new', newA.length, 'applications') : ''}
        ${can('enquiries') ? tile(avg == null ? '–' : dur(avg), 'Average first reply', closed30 + ' closed in the last 30 days', '#/enquiries/all', false, 'trend') : ''}</div>
      <div class="cols">${can('enquiries') ? `<div class="card"><div class="card-h"><h3>Waiting for a reply</h3><a href="#/enquiries/reply" class="small">View all</a></div>
          ${reply.length ? `<div class="mini">${reply.slice(0, 6).map(e => `<a class="mini-row" href="#/enquiry/${e.id}">${avatar(e.name, 32)}<span class="grow"><b>${esc(e.name)}</b><small>${esc(e.topicLabel || TOPICS[e.topic])}</small></span><span class="since">${ago(e.updated || e.created)}</span></a>`).join('')}</div>` : `<div class="empty sm">${icon('inboxDone', 28)}<p>Nothing needs a reply.</p></div>`}</div>` : '<div></div>'}
        <div>${can('enquiries') && types.length ? `<div class="card"><div class="card-h"><h3>Enquiries by type</h3><span class="small muted">Last 90 days</span></div><div class="bars">${types.map(([t, n]) => `<div class="bar"><span>${esc(t)}</span><i style="--w:${Math.round(n / max * 100)}%"></i><b>${n}</b></div>`).join('')}</div></div>` : ''}
          ${can('activity') ? `<div class="card"><div class="card-h"><h3>Recent activity</h3><a href="#/activity" class="small">View all</a></div><ul class="feed">${S.data.audit.slice(-6).reverse().map(a => `<li>${avatar(a.by, 26)}<span><b>${esc(a.by)}</b> ${esc(a.what)}<small>${ago(a.at)}</small></span></li>`).join('') || '<li class="muted small">Nothing yet.</li>'}</ul></div>` : ''}</div></div>`;
  }

  // ---------- enquiries ----------
  let eq = { q: '', type: '' };
  function enquiries(tab) {
    tab = ['reply', 'waiting', 'closed', 'all'].includes(tab) ? tab : 'reply';
    const all = S.data.enquiries.slice().sort((x, y) => (y.updated || y.created).localeCompare(x.updated || x.created)), n = k => all.filter(e => k === 'all' || eState(e) === k).length;
    const q = eq.q.toLowerCase(), rows = all.filter(e => (tab === 'all' || eState(e) === tab) && (!eq.type || e.topic === eq.type) && (!q || [e.id, e.name, e.email, e.phone, e.topicLabel, ...e.messages.map(m => m.text), ...Object.values(e.details || {})].join(' ').toLowerCase().includes(q)));
    const list = () => rows.length ? rows.map(e => { const last = e.messages[e.messages.length - 1] || {}, st = eState(e); return `<a class="row st-${st}" href="#/enquiry/${e.id}">${avatar(e.name)}<span class="grow"><span class="row-t"><b>${esc(e.name)}</b><span class="tag">${esc(e.topicLabel || TOPICS[e.topic] || e.topic)}</span></span><span class="snip">${last.from === 'staff' ? (last.internal ? 'Note: ' : 'You: ') : ''}${esc((last.text || '').slice(0, 160))}</span></span><span class="meta">${st === 'reply' ? '<span class="dot" title="Needs a reply"></span>' : ''}<span>${ago(e.updated || e.created)}</span><small>${esc(e.id)}</small></span>${icon('chev', 16)}</a>`; }).join('') : `<div class="empty">${icon(tab === 'reply' && !eq.q && !eq.type ? 'inboxDone' : 'search', 30)}<p>${eq.q || eq.type ? 'Nothing matches your search.' : tab === 'reply' ? 'Nothing needs a reply. Nice work.' : 'Nothing here yet.'}</p></div>`;
    view.innerHTML = `<div class="vh"><div><p class="eyebrow">Inbox</p><h1>Enquiries</h1><p class="muted">Every message from the website’s contact form. Replies are emailed with a private link to the conversation.</p></div></div>
      <div class="tabs">${[['reply', 'Needs a reply'], ['waiting', 'Awaiting response'], ['closed', 'Closed'], ['all', 'All']].map(([k, t]) => `<a href="#/enquiries/${k}" class="${k === tab ? 'on' : ''}">${t}<span class="cnt ${k === 'reply' && n(k) ? 'hot' : ''}">${n(k)}</span></a>`).join('')}</div>
      <div class="filters">${searchBox('q', 'Search by name, email, reference or wording', eq.q)}<select class="inp" id="ty"><option value="">All types</option>${Object.entries(TOPICS).map(([k, t]) => `<option value="${k}" ${eq.type === k ? 'selected' : ''}>${t}</option>`).join('')}</select></div>
      <div class="list">${list()}</div>`;
    const qi = $('#q'); qi.oninput = () => { eq.q = qi.value; const pos = qi.selectionStart; enquiries(tab); const n2 = $('#q'); n2.focus(); n2.setSelectionRange(pos, pos); };
    $('#ty').onchange = e => { eq.type = e.target.value; enquiries(tab); }; centreTab();
  }
  const replyEmail = (e, t, by) => { const link = `${C.site}enquiry.html?t=${e.id}&k=${e.key}`;
    return { to: e.email, subject: `Re: your enquiry to Haverhill Golf Club (${e.id})`, heading: 'A reply to your enquiry', image: 'holes/hole-11-1.jpg', kind: 'enquiry-reply', ref: e.id,
      text: `Dear ${first(e.name)},\n\n${t}\n\nKind regards,\n${by}\nHaverhill Golf Club\n\nTo reply, or to see the whole conversation, please use your private link:\n\nView and reply: ${link}\n\nReplies to this email are not read, so please use the link above.` }; };
  // keeps the customer's conversation page up to date (an encrypted copy on the website)
  const pub = async e => { try { await St.publishConversation(e); e.published = e.updated || e.created; } catch (err) { console.warn('conversation page not updated', err); } };
  function enquiry(id, sub) {
    const e = S.data.enquiries.find(x => x.id === id); if (!e) { view.innerHTML = `<div class="empty">${icon('search', 30)}<p>That enquiry wasn’t found. <a href="#/enquiries">Back to enquiries</a></p></div>`; return; }
    const st = eState(e), link = `${C.site}enquiry.html?t=${e.id}&k=${e.key}`, mails = mailsFor(e.id), toThem = mails.filter(m => m.kind !== 'alert'), toClub = mails.filter(m => m.kind === 'alert');
    const tab = sub === 'emails' ? 'emails' : 'conversation';
    const mailOf = (m, i) => { if (m.internal) return null; if (m.from === 'staff') return toThem.find(x => x.kind === 'enquiry-reply' && String(x.text).includes(String(m.text).slice(0, 200))); return i === 0 ? toThem.find(x => x.kind === 'enquiry-received') : null; };
    const notes = e.messages.filter(m => m.internal), noteCard = list => `<div class="card notes"><div class="card-h"><h3>Internal notes</h3><span class="small muted">Only seen here</span></div>
      ${list.length ? list.map(m => `<div class="msg note">${avatar(m.by, 28)}<div class="bubble"><div class="who"><b>${esc(m.by)}</b><span>${when(m.at)}</span></div><div class="txt">${esc(m.text).replace(/\n/g, '<br>')}</div></div></div>`).join('') : '<p class="small muted">No notes yet.</p>'}
      <div class="note-new"><textarea class="inp" id="noteTxt" rows="3" placeholder="Add a note for the team…"></textarea><button class="btn" id="note">${icon('note', 16)} Add note</button></div></div>`;
    const thread = e.messages.filter(m => !m.internal).map((m, i) => { const who = m.internal ? m.by : m.from === 'staff' ? (m.by || 'Club') : e.name, ml = mailOf(m, i);
      return `<div class="msg ${m.internal ? 'note' : m.from === 'staff' ? 'staff' : 'guest'}">${avatar(who, 32)}<div class="bubble"><div class="who"><b>${esc(m.internal ? who : m.from === 'staff' ? who : first(e.name))}</b>${m.internal ? ' <span class="tag">Internal note</span>' : ''}<span>${when(m.at)}</span></div><div class="txt">${esc(m.text).replace(/\n/g, '<br>')}</div>
        ${ml ? `<button class="mail-link" data-mail="${esc(ml.id)}"><span class="ml-i">${icon('mail', 15)}</span><span class="ml-t">${m.from === 'staff' ? 'Emailed to them' : 'Confirmation emailed'}</span>${UI.status(ml)}<span class="ml-v">View email ${icon('chev', 14)}</span></button>` : ''}</div></div>`; }).join('');
    view.innerHTML = `<a class="back" href="#/enquiries">${icon('back', 16)} All enquiries</a>
      <div class="vh person"><div class="ph">${avatar(e.name, 56)}<div><p class="eyebrow">${esc(e.id)} · ${esc(e.topicLabel || TOPICS[e.topic])}</p><h1>${esc(e.name)}</h1><p class="pills"><span class="pill ${st}">${E_LABEL[st]}</span><span class="muted small">Received ${when(e.created)}</span></p></div></div>
      <div class="acts">${st === 'closed' ? `<button class="btn" id="reopen">Reopen</button>` : `<button class="btn" id="close">${icon('check', 16)} Close enquiry</button>`}</div></div>
      <div class="cols"><div>
        <div class="seg"><a href="#/enquiry/${e.id}" class="${tab === 'conversation' ? 'on' : ''}">${icon('chat', 16)} Conversation</a><a href="#/enquiry/${e.id}/emails" class="${tab === 'emails' ? 'on' : ''}">${icon('mail', 16)} Emails <span class="cnt">${mails.length}</span></a></div>
        ${tab === 'conversation' ? `<div class="card"><div class="thread">${thread}</div>
          ${st === 'closed' ? `<div class="composer closed-box">${icon('lock', 18)}<div><b>This enquiry is closed</b><p class="small muted">Reopen it to send ${esc(first(e.name))} a reply.</p></div><button class="btn" id="reopen2">Reopen to reply</button></div>` : `<div class="composer"><label class="f">Reply to ${esc(first(e.name))}<textarea class="inp" id="msg" rows="6" placeholder="Just answer their last message…"></textarea></label>
            <p class="hint">${icon('mail', 14)} No need for a greeting or sign-off: the email adds “Dear ${esc(first(e.name))},” at the top and “Kind regards, ${esc(S.user.name)}” at the end. Use Preview email to see it.</p>
            <div class="acts"><button class="btn pri" id="send">${icon('send', 16)} Send reply</button><button class="btn" id="preview">${icon('eye', 16)} Preview email</button><label class="chk"><input type="checkbox" id="closeToo"> <span>Close the enquiry too</span></label></div>
            <p class="small muted">Emailed to ${esc(e.email)} with a private link so they can reply.</p></div>`}</div>
          ${e.chat ? `<details class="card"><summary><b>Their “Ask the club” chat</b></summary><pre class="chat">${esc(e.chat)}</pre></details>` : ''}`
        : `<div class="card"><div class="card-h"><h3>Emails to ${esc(first(e.name))}</h3><span class="small muted">${toThem.length}</span></div>${mailList(toThem, 'No emails have been sent to them yet.')}
            <p class="small muted mail-note">${icon('chat', 14)} ${esc(first(e.name))} replies through their private conversation page rather than by email, so their messages appear in the Conversation tab.</p></div>
          <div class="card"><div class="card-h"><h3>Alerts sent to the club</h3><span class="small muted">${toClub.length}</span></div>${mailList(toClub, 'No alerts for this enquiry.')}</div>`}
      </div>
      <div><div class="card"><h3>Contact</h3><dl><dt>Email</dt><dd><a href="mailto:${esc(e.email)}">${esc(e.email)}</a></dd>${e.phone ? `<dt>Phone</dt><dd><a href="tel:${esc(e.phone.replace(/\s/g, ''))}">${esc(e.phone)}</a></dd>` : ''}
          <dt>Type</dt><dd><span class="tag">${esc(e.topicLabel || TOPICS[e.topic] || e.topic)}</span></dd>
          ${Object.entries(e.details || {}).map(([k, v]) => `<dt>${esc(DETAIL[k] || k)}</dt><dd>${esc(v)}</dd>`).join('')}${e.page ? `<dt>Sent from</dt><dd>${esc(e.page)}</dd>` : ''}</dl>
          <a class="btn sm ghost link-btn" href="${esc(link)}" target="_blank" rel="noopener">${icon('link', 14)} Their conversation page</a><p class="small muted">What they see. Changes appear there about a minute after you make them.</p></div>
        ${noteCard(notes)}
        <div class="card"><h3>History</h3><ul class="hist">${(e.history || []).slice().reverse().map(h => `<li><span class="hist-dot"></span><span><b>${esc(h.what)}</b>${h.by ? ' · ' + esc(h.by) : ''}<small>${when(h.at)}</small></span></li>`).join('')}</ul></div></div></div>`;
    bindMails();
    if (e.key && (!e.published || e.published < (e.updated || e.created))) pub(e).then(() => { if (e.published) St.saveItems('enquiries', [e], `Enquiry ${e.id}: conversation page published`).catch(() => {}); });
    const save = (what, btn) => busy(btn, async () => { e.updated = new Date().toISOString(); (e.history = e.history || []).push({ at: e.updated, what, by: S.user.name }); await pub(e); await St.saveItems('enquiries', [e], `Enquiry ${e.id}: ${what}`); St.audit(`Enquiry ${e.id}: ${what}`, e.id); shell(); markNav(); enquiry(id, sub); toast(what); });
    const cl = $('#close'); if (cl) cl.onclick = ev => { e.status = 'closed'; e.needsReply = false; save('Closed', ev.currentTarget); };
    const ro = $('#reopen'); if (ro) ro.onclick = ev => { e.status = 'open'; e.needsReply = lastFromThem(e); save('Reopened', ev.currentTarget); };
    $('#note').onclick = ev => { const t = $('#noteTxt').value.trim(); if (!t) return toast('Write the note first', 'bad'); e.messages.push({ from: 'staff', internal: true, by: S.user.name, at: new Date().toISOString(), text: t }); save('Internal note added', ev.currentTarget); };
    const ro2 = $('#reopen2'); if (ro2) ro2.onclick = ev => { e.status = 'open'; e.needsReply = lastFromThem(e); save('Reopened', ev.currentTarget); };
    if (tab !== 'conversation' || st === 'closed') return;
    $('#preview').onclick = () => { const t = $('#msg').value.trim(); if (!t) return toast('Write a reply first', 'bad'); UI.viewEmail({ ...replyEmail(e, t, S.user.name), status: 'preview', at: new Date().toISOString(), by: S.user.name }, C.site, when); };
    $('#send').onclick = ev => { const t = $('#msg').value.trim(); if (!t) return toast('Write a reply first', 'bad'); const by = S.user.name;
      busy(ev.currentTarget, async () => { const m = replyEmail(e, t, by); e.messages.push({ from: 'staff', by, at: new Date().toISOString(), text: t }); e.needsReply = false; if ($('#closeToo').checked) e.status = 'closed';
        e.updated = new Date().toISOString(); (e.history = e.history || []).push({ at: e.updated, what: 'Replied' + (e.status === 'closed' ? ' and closed' : ''), by });
        await pub(e); await St.saveItems('enquiries', [e], `Enquiry ${e.id}: replied`); await St.email(m.to, m.subject, m.text, { kind: m.kind, ref: m.ref, heading: m.heading, image: m.image });
        St.audit(`Enquiry ${e.id}: replied`, e.id); await St.loadAll().catch(() => {}); shell(); markNav(); enquiry(id); toast('Reply sent'); }, 'Sending…'); };
  }

  // ---------- applications ----------
  let aq = { q: '', type: '' };
  const aType = a => String(a.category || '').split(':')[0];
  function applications(tab) {
    tab = ['new', 'review', 'accepted', 'declined', 'all'].includes(tab) ? tab : 'new';
    const all = S.data.applications.slice().sort((x, y) => (y.updated || y.created).localeCompare(x.updated || x.created)), n = k => all.filter(a => k === 'all' || a.status === k).length;
    const q = aq.q.toLowerCase(), rows = all.filter(a => (tab === 'all' || a.status === tab) && (!aq.type || aType(a) === aq.type) && (!q || [a.id, a.name, a.email, a.category, ...Object.values(a.fields || {})].join(' ').toLowerCase().includes(q)));
    view.innerHTML = `<div class="vh"><div><p class="eyebrow">Membership</p><h1>Applications</h1><p class="muted">Membership applications from the website, kept separate from enquiries.</p></div></div>
      <div class="tabs">${[['new', 'New'], ['review', 'In review'], ['accepted', 'Accepted'], ['declined', 'Declined'], ['all', 'All']].map(([k, t]) => `<a href="#/applications/${k}" class="${k === tab ? 'on' : ''}">${t}<span class="cnt ${k === 'new' && n(k) ? 'hot' : ''}">${n(k)}</span></a>`).join('')}</div>
      <div class="filters">${searchBox('q', 'Search by name, email, reference or answer', aq.q)}<select class="inp" id="ty"><option value="">All membership types</option>${['Full', 'Young adult', 'Junior'].map(t => `<option ${aq.type === t ? 'selected' : ''}>${t}</option>`).join('')}</select></div>
      <div class="list">${rows.length ? rows.map(a => `<a class="row" href="#/application/${a.id}">${avatar(a.name)}<span class="grow"><span class="row-t"><b>${esc(a.name)}</b><span class="tag">${esc(a.category || '')}</span></span><span class="snip">${esc(a.email)}${a.fields && a.fields.town ? ' · ' + esc(a.fields.town) : ''}</span></span><span class="meta"><span class="pill sm ${a.status}">${esc(APP_ST[a.status] || a.status)}</span><small>${esc(a.id)} · ${ago(a.created)}</small></span>${icon('chev', 16)}</a>`).join('') : `<div class="empty">${icon('applications', 30)}<p>${aq.q || aq.type ? 'Nothing matches your search.' : 'No applications here.'}</p></div>`}</div>`;
    const qi = $('#q'); qi.oninput = () => { aq.q = qi.value; const pos = qi.selectionStart; applications(tab); const n2 = $('#q'); n2.focus(); n2.setSelectionRange(pos, pos); };
    $('#ty').onchange = e => { aq.type = e.target.value; applications(tab); }; centreTab();
  }
  const appEmail = (a, t, by) => ({ to: a.email, subject: `Your membership application (${a.id})`, heading: 'Your membership application', image: 'course-8.jpg', kind: 'application-email', ref: a.id, text: `Dear ${(a.fields || {}).firstName || first(a.name)},\n\n${t}\n\nKind regards,\n${by}\nHaverhill Golf Club` });
  function application(id) {
    const a = S.data.applications.find(x => x.id === id); if (!a) { view.innerHTML = `<div class="empty">${icon('search', 30)}<p>That application wasn’t found. <a href="#/applications">Back to applications</a></p></div>`; return; }
    const f = a.fields || {}, row = (l, v) => v ? `<dt>${l}</dt><dd>${esc(Array.isArray(v) ? v.join(', ') : v)}</dd>` : '', mails = mailsFor(a.id), age = f.dob ? Math.floor((Date.now() - new Date(f.dob)) / 31557600000) : null;
    view.innerHTML = `<a class="back" href="#/applications">${icon('back', 16)} All applications</a>
      <div class="vh person"><div class="ph">${avatar(a.name, 56)}<div><p class="eyebrow">${esc(a.id)} · ${esc(a.category || 'Membership')}</p><h1>${esc(a.name)}</h1><p class="pills"><span class="pill ${a.status}">${APP_ST[a.status] || a.status}</span><span class="muted small">Received ${when(a.created)}</span></p></div></div>
      <div class="acts">${Object.entries(APP_ST).filter(([k]) => k !== a.status).map(([k, t]) => `<button class="btn ${k === 'accepted' ? 'pri' : ''}" data-st="${k}">${k === 'review' ? 'Mark in review' : k === 'accepted' ? 'Accept' : k === 'declined' ? 'Decline' : k === 'new' ? 'Mark as new' : t}</button>`).join('')}</div></div>
      <div class="cols"><div>
        <div class="card"><h3>Applicant</h3><dl>${row('Name', a.name)}${row('Date of birth', f.dob ? new Date(f.dob + 'T12:00').toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' }) + (age != null ? ` (age ${age})` : '') : '')}${row('Occupation', f.occupation)}${row('Email', a.email)}${row('Mobile', f.mobile)}${row('Home phone', f.homePhone)}${row('Work phone', f.workPhone)}
          ${row('Address', [f.house, f.street, f.address2, f.town, f.county, f.postcode].filter(Boolean).join(', '))}</dl></div>
        <div class="card"><h3>Golf and membership</h3><dl>${row('Membership', a.category)}${row('Preferred start', f.start)}${row('Current or recent club', f.lastClub)}${row('Handicap Index', f.handicap)}${row('CDH number', f.cdh)}${row('Notes from applicant', f.message)}
          ${row('Agreed to the rules', f.rules)}${row('Understands resignation terms', f.resign)}${row('Read the privacy information', f.privacy)}${row('Happy to hear about events', f.marketing || 'No')}</dl></div>
        <div class="card"><h3>Email the applicant</h3><div class="composer flat"><textarea class="inp" id="msg" rows="5" placeholder="For example, to confirm their subscription and next steps…"></textarea><p class="hint">${icon('mail', 14)} No need for a greeting or sign-off: the email adds “Dear ${esc((a.fields || {}).firstName || first(a.name))},” and “Kind regards, ${esc(S.user.name)}” for you.</p><div class="acts"><button class="btn pri" id="send">${icon('send', 16)} Send email</button><button class="btn" id="preview">${icon('eye', 16)} Preview email</button></div><p class="small muted">Emails go to ${esc(a.email)}.</p></div></div>
      </div><div>
        <div class="card"><div class="card-h"><h3>Emails</h3><span class="small muted">${mails.length}</span></div>${mailList(mails, 'No emails yet.')}</div>
        <div class="card notes"><div class="card-h"><h3>Internal notes</h3><span class="small muted">Only seen here</span></div>${(a.notes || []).map(m => `<div class="msg note">${avatar(m.by, 28)}<div class="bubble"><div class="who"><b>${esc(m.by)}</b><span>${when(m.at)}</span></div><div class="txt">${esc(m.text).replace(/\n/g, '<br>')}</div></div></div>`).join('') || '<p class="muted small">No notes yet.</p>'}
          <div class="note-new"><textarea class="inp" id="noteTxt" rows="3" placeholder="Add a note for the team…"></textarea><button class="btn" id="note">${icon('note', 16)} Add note</button></div></div>
        <div class="card"><h3>History</h3><ul class="hist">${(a.history || []).slice().reverse().map(h => `<li><span class="hist-dot"></span><span><b>${esc(h.what)}</b>${h.by ? ' · ' + esc(h.by) : ''}<small>${when(h.at)}</small></span></li>`).join('')}</ul></div></div></div>`;
    bindMails();
    const save = (what, btn) => busy(btn, async () => { a.updated = new Date().toISOString(); (a.history = a.history || []).push({ at: a.updated, what, by: S.user.name }); await St.saveItems('applications', [a], `Application ${a.id}: ${what}`); St.audit(`Application ${a.id}: ${what}`, a.id); shell(); markNav(); application(id); toast(what); });
    $$('[data-st]').forEach(b => b.onclick = ev => { a.status = b.dataset.st; save('Status: ' + APP_ST[a.status], ev.currentTarget); });
    $('#note').onclick = ev => { const t = $('#noteTxt').value.trim(); if (!t) return toast('Write the note first', 'bad'); (a.notes = a.notes || []).push({ internal: true, by: S.user.name, at: new Date().toISOString(), text: t }); save('Internal note added', ev.currentTarget); };
    $('#preview').onclick = () => { const t = $('#msg').value.trim(); if (!t) return toast('Write the email first', 'bad'); UI.viewEmail({ ...appEmail(a, t, S.user.name), status: 'preview', at: new Date().toISOString(), by: S.user.name }, C.site, when); };
    $('#send').onclick = ev => { const t = $('#msg').value.trim(); if (!t) return toast('Write the email first', 'bad');
      busy(ev.currentTarget, async () => { const m = appEmail(a, t, S.user.name);
        (a.messages = a.messages || []).push({ by: S.user.name, at: new Date().toISOString(), text: t }); a.updated = new Date().toISOString(); (a.history = a.history || []).push({ at: a.updated, what: 'Emailed the applicant', by: S.user.name });
        await St.saveItems('applications', [a], `Application ${a.id}: emailed`); await St.email(m.to, m.subject, m.text, { kind: m.kind, ref: m.ref, heading: m.heading, image: m.image });
        St.audit(`Application ${a.id}: emailed`, a.id); await St.loadAll().catch(() => {}); application(id); toast('Email sent'); }, 'Sending…'); };
  }

  // ---------- miscellaneous text: wording on every page (header and footer) and the announcement bar ----------
  async function text() {
    view.innerHTML = '<div class="empty"><span class="spin"></span><p>Loading…</p></div>';
    const d = await St.siteContent(), items = d.catalog.items.filter(i => i.page === '*'), n0 = d.notice || {};
    const edited = k => typeof d.text[k] === 'string' && d.text[k].trim();
    view.innerHTML = `<div class="vh"><div><p class="eyebrow">Website</p><h1>Miscellaneous text</h1><p class="muted">Wording that appears on every page, and an announcement bar for news such as course closures. Page wording and pictures are under <a href="#/pages">Pages</a>.</p></div></div>
      <div class="card"><div class="card-h"><h3>Announcement bar</h3><label class="chk"><input type="checkbox" id="nOn" ${n0.on ? 'checked' : ''}> <span>Show on the website</span></label></div>
        <div class="notice-prev" id="nPrev"></div>
        <div class="form"><label class="f">Message<input class="inp" id="nText" value="${esc(n0.text || '')}" maxlength="160" placeholder="For example, The course is closed today due to frost"></label>
          <div class="two"><label class="f"><span class="lt">Link <small>optional: a page such as visitors.html, or https://…</small></span><input class="inp" id="nLink" value="${esc(n0.link || '')}"></label><label class="f">Link wording<input class="inp" id="nLinkText" value="${esc(n0.linkText || '')}" placeholder="Find out more"></label></div>
          <div><button class="btn pri" id="nSave">Save announcement</button></div></div></div>
      <div class="card-h"><h3>On every page</h3><span class="small muted">Header and footer</span></div>
      <form id="txf" class="txlist">${items.map(i => `<div class="txi ${edited(i.key) ? 'edited' : ''}"><div class="txh"><span class="tag">${i.tag === 'h4' ? 'Footer heading' : 'Link'}</span>${edited(i.key) ? '<small class="ed">Edited</small>' : ''}</div>
          <input class="inp" name="${esc(i.key)}" value="${esc(edited(i.key) ? d.text[i.key] : i.text)}">${edited(i.key) ? `<p class="small muted">Original: ${esc(i.text)} <a href="#" data-reset="${esc(i.key)}">Restore the original</a></p>` : ''}</div>`).join('')}
        <div class="savebar"><button class="btn pri" type="submit">Save changes</button><span class="small muted">Changes go live within a minute.</span></div></form>`;
    const prev = () => { const t = $('#nText').value.trim(); $('#nPrev').innerHTML = t ? `<div class="nb ${$('#nOn').checked ? '' : 'off'}"><span>${esc(t)}</span>${$('#nLink').value.trim() ? `<u>${esc($('#nLinkText').value.trim() || 'Find out more')}</u>` : ''}<b>×</b></div><p class="small muted">${$('#nOn').checked ? 'How it looks at the top of every page.' : 'Hidden: tick “Show on the website” to switch it on.'}</p>` : '<p class="small muted">No announcement.</p>'; };
    ['nText', 'nLink', 'nLinkText'].forEach(id => $('#' + id).oninput = prev); $('#nOn').onchange = prev; prev();
    $('#nSave').onclick = ev => { const t = $('#nText').value.trim(), on = $('#nOn').checked, link = $('#nLink').value.trim();
      if (on && !t) return toast('Write the message first', 'bad'); if (link && !/^(https?:\/\/|[\w.-]+\.html)/.test(link)) return toast('The link should be a page such as visitors.html, or start with https://', 'bad');
      busy(ev.currentTarget, async () => { await St.saveContent(null, 'announcement bar ' + (on ? 'on' : 'off'), { notice: { on, text: t, link, linkText: $('#nLinkText').value.trim(), id: Date.now().toString(36) } }); toast(on ? 'Announcement is live within a minute' : 'Announcement saved (hidden)'); }); };
    $$('[data-reset]').forEach(x => x.onclick = async e => { e.preventDefault(); delete d.text[x.dataset.reset]; await St.saveContent(d.text, 'restored original wording'); toast('Original wording restored'); text(); });
    $('#txf').onsubmit = ev => { ev.preventDefault(); let n = 0;
      for (const ta of $$('input.inp', ev.target)) { const it = items.find(i => i.key === ta.name), v = ta.value.trim(), before = edited(ta.name) ? d.text[ta.name] : it.text;
        if (v === before) continue; if (!v || v === it.text) delete d.text[ta.name]; else d.text[ta.name] = v; n++; }
      if (!n) return toast('Nothing has changed', 'bad');
      busy($('button[type=submit]', ev.target), async () => { await St.saveContent(d.text, `${n} change${n > 1 ? 's' : ''} to shared wording`); toast('Saved. Live within a minute.'); text(); }); };
  }

  // ---------- users and roles ----------
  async function usersV() {
    const v = await St.users();
    view.innerHTML = `<div class="vh"><div><p class="eyebrow">Access</p><h1>Users & roles</h1><p class="muted">Everyone who can sign in, and what their role lets them do.</p></div></div>
      <div class="cols"><div><div class="card"><h3>Users</h3><div class="people">${v.users.map(u => `<div class="person-row">${avatar(u.name, 38)}<span class="grow"><b>${esc(u.name)}</b>${u.id === S.user.id ? ' <span class="tag">You</span>' : ''}${u.protected ? ' <span class="tag">Protected</span>' : ''}<small>Added ${when(u.added)}</small></span>
          <select class="inp sm" data-role="${u.id}" aria-label="Role" ${u.protected && u.id !== S.user.id ? 'disabled' : ''}>${Object.entries(ROLES).map(([k, [t]]) => `<option value="${k}" ${u.role === k ? 'selected' : ''}>${t}</option>`).join('')}</select>
          ${u.id !== S.user.id && !u.protected ? `<span class="row-acts"><button class="btn sm" data-reset="${u.id}" data-name="${esc(u.name)}">Reset password</button><button class="btn sm danger" data-rm="${u.id}" data-name="${esc(u.name)}">Remove</button></span>` : ''}</div>`).join('')}</div></div>
        <div class="card"><h3>Add a person</h3><form id="add" class="form"><div class="two"><label class="f">Name<input class="inp" name="name" required></label><label class="f">Email<input class="inp" name="email" type="email" required></label></div>
          <div class="two"><label class="f">Temporary password<input class="inp" name="pass" type="text" required autocomplete="off"></label><label class="f">Role<select class="inp" name="role">${Object.entries(ROLES).filter(([k]) => k !== 'owner').map(([k, [t]]) => `<option value="${k}">${t}</option>`).join('')}<option value="owner">Owner</option></select></label></div><div id="meter"></div>
          <div><button class="btn pri" type="submit">Add person</button></div><p class="small muted">Give them the temporary password in person or by phone; they can change it under My account.</p></form></div></div>
      <div><div class="card"><h3>Roles</h3><dl class="roles">${Object.values(ROLES).map(([t, d]) => `<dt>${t}</dt><dd>${d}</dd>`).join('')}</dl></div></div></div>`;
    Sec.meter($('#add').pass, () => ({ email: $('#add').email.value, name: $('#add').name.value }), $('#meter'));
    $$('[data-role]').forEach(s => s.onchange = async () => { try { await St.setRole(s.dataset.role, s.value); toast('Role changed'); } catch (e) { toast(e.message, 'bad'); usersV(); } });
    $$('[data-rm]').forEach(b => b.onclick = async () => { if (!await UI.confirmBox('Remove access?', `${b.dataset.name} will no longer be able to sign in to the admin.`, 'Remove', true)) return; try { await St.removeUser(b.dataset.rm); toast('Removed'); usersV(); } catch (e) { toast(e.message, 'bad'); } });
    $$('[data-reset]').forEach(b => b.onclick = async () => { const em = await UI.promptBox(`Reset ${b.dataset.name}’s password`, 'Their sign-in email address', 'email', 'Create reset code'); if (!em) return;
      try { const r = await St.resetCreate(em); UI.infoBox('Reset code', `<p>Give this code to <b>${esc(r.name)}</b> privately. They use “Forgotten your password?” on the sign-in page.</p><p class="code">${esc(r.code)}</p><p class="small muted">Valid until ${when(r.until)}.</p>`); } catch (e) { toast(e.message, 'bad'); } });
    $('#add').onsubmit = ev => { ev.preventDefault(); const f = ev.target; busy($('button', f), async () => { await St.addUser({ name: f.name.value.trim(), email: f.email.value, pass: f.pass.value, role: f.role.value }); toast('Person added'); usersV(); }); };
  }
  function activity() {
    const list = S.data.audit.slice().reverse().slice(0, 300);
    view.innerHTML = `<div class="vh"><div><p class="eyebrow">Access</p><h1>Activity</h1><p class="muted">The most recent actions in the admin.</p></div></div><div class="card"><ul class="feed big">${list.map(a => `<li>${avatar(a.by, 30)}<span><b>${esc(a.by)}</b> ${a.ref ? `<a href="#/${a.ref.startsWith('A-') ? 'application' : 'enquiry'}/${esc(a.ref)}">${esc(a.what)}</a>` : esc(a.what)}<small>${when(a.at)}</small></span></li>`).join('') || '<li class="muted">Nothing yet.</li>'}</ul></div>`;
  }
  function account() {
    view.innerHTML = `<div class="vh person"><div class="ph">${avatar(S.user.name, 56)}<div><p class="eyebrow">You</p><h1>${esc(S.user.name)}</h1><p class="muted">${esc(S.user.email || '')}${S.user.email ? ' · ' : ''}${esc((ROLES[S.user.role] || [''])[0])}</p></div></div></div>
      <div class="card photo-card"><div class="photo-row"><span id="myPhoto">${avatar(S.user.name, 84)}</span><div><h3>Profile picture</h3><p class="small muted">Shown next to your name, your replies and your activity. Use a clear photo of your face; the middle of the photo is used.</p>
        <div class="acts"><label class="btn sm"><input type="file" id="photoF" accept="image/jpeg,image/png,image/webp" hidden>${UI.photos[S.user.name] ? 'Change picture' : 'Upload a picture'}</label>${UI.photos[S.user.name] ? '<button class="btn sm ghost" id="photoX">Remove</button>' : ''}</div></div></div></div>
      <div class="cols"><div class="card"><h3>Change your password</h3><form id="pw" class="form"><label class="f">Current password<input class="inp" name="cur" type="password" required autocomplete="current-password"></label><label class="f">New password<input class="inp" name="next" type="password" required autocomplete="new-password"></label><div id="meter"></div><div><button class="btn pri" type="submit">Change password</button></div></form></div>
      <div class="card"><h3>Fingerprint or face sign-in</h3><p class="muted small">Sign in on this device with your fingerprint, face or device PIN instead of your password.</p>${Sec.bioAvailable ? '<button class="btn" id="bio">Set up on this device</button>' : '<p class="small muted">This device or browser doesn’t support it.</p>'}</div></div>`;
    Sec.meter($('#pw').next, () => ({ email: S.user.email, name: S.user.name }), $('#meter'));
    $('#pw').onsubmit = ev => { ev.preventDefault(); const f = ev.target; busy($('button', f), async () => { await St.changePassword(f.cur.value, f.next.value); f.reset(); toast('Password changed'); }); };
    const b = $('#bio'); if (b) b.onclick = () => busy(b, async () => { await St.bioSetup(); toast('Fingerprint sign-in is set up on this device'); });
    $('#photoF').onchange = async e => { const f = e.target.files[0]; if (!f) return; const lab = e.target.parentElement; lab.classList.add('disabled'); lab.lastChild.textContent = 'Uploading…';
      try { UI.photos[S.user.name] = await St.savePhoto(f); St.audit('Profile picture updated'); toast('Profile picture saved'); shell(); markNav(); account(); } catch (err) { toast(err.message, 'bad'); account(); } };
    const px = $('#photoX'); if (px) px.onclick = ev => busy(ev.currentTarget, async () => { await St.removePhoto(); delete UI.photos[S.user.name]; toast('Profile picture removed'); shell(); markNav(); account(); });
  }

  // ---------- start ----------
  $('#menu').onclick = () => navOpen(!document.body.classList.contains('nav-open'));
  $('#scrim').onclick = () => navOpen(false);
  addEventListener('keydown', e => { if (e.key === 'Escape') navOpen(false); });
  $('#refresh').onclick = async ev => { const b = ev.currentTarget; b.classList.add('spinning'); try { await St.loadAll(); shell(); markNav(); route(); toast('Up to date'); } catch (e) { toast(e.message, 'bad'); } b.classList.remove('spinning'); };
  (async () => { const t0 = Date.now(); loader(true, 'Loading…'); try { if (await St.resume()) { await settle(t0, S.user && S.user.name); boot2(); return; } } catch (e) {} await nap(Math.max(0, 1200 - (Date.now() - t0))); authScreen(); })();
})();
