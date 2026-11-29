/* Haverhill Golf Club admin (2026-11-30): enquiries, membership applications, website text, users and roles. */
(function () {
  const St = window.HGCStore, Sec = window.HGCSecurity, S = St.S, C = St.CONF;
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const when = at => at ? new Date(at).toLocaleString('en-GB', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' }) : '';
  const ago = at => { const m = Math.round((Date.now() - new Date(at)) / 60000); return m < 1 ? 'just now' : m < 60 ? m + ' min ago' : m < 1440 ? Math.round(m / 60) + ' h ago' : Math.round(m / 1440) + ' d ago'; };
  const ROLES = { owner: ['Owner', 'Everything, including users and roles', ['enquiries', 'applications', 'text', 'menu', 'users', 'activity']], manager: ['Manager', 'Enquiries, applications, website text and menu', ['enquiries', 'applications', 'text', 'menu', 'activity']],
    membership: ['Membership secretary', 'Applications and enquiries', ['applications', 'enquiries']], staff: ['Enquiries team', 'Enquiries only', ['enquiries']], editor: ['Website editor', 'Website text and menu', ['text', 'menu']] };
  const can = what => ((ROLES[S.user && S.user.role] || ROLES.staff)[2]).includes(what);
  const TOPICS = { general: 'General enquiry', golf: 'Tee times & green fees', membership: 'Membership', lessons: 'Lessons & Swing Studio', society: 'Society or golf day', meeting: 'Meeting or conference', function: 'Private function or wedding', wake: 'Wake or celebration of life', sponsor: 'Sponsorship', other: 'Something else' };
  const APP_ST = { new: 'New', review: 'In review', accepted: 'Accepted', declined: 'Declined', withdrawn: 'Withdrawn' };
  const DETAIL = { group: 'Group or company', players: 'Golfers', dates: 'Preferred dates', catering: 'Catering', date: 'Date', guests: 'Guests' };
  const view = $('#view'), app = $('#app');
  const toast = t => { const d = document.createElement('div'); d.className = 'toast'; d.textContent = t; document.body.appendChild(d); setTimeout(() => d.remove(), 3200); };
  const busy = async (btn, fn) => { const t = btn.textContent; btn.disabled = true; btn.textContent = 'Saving…'; try { await fn(); } catch (e) { toast(e.message); } finally { btn.disabled = false; btn.textContent = t; } };
  const loader = (on, text) => { $('#loading').hidden = !on; if (text) $('#loading p').textContent = text.replace(/…$/, ''); };

  // ---------- sign in / set up ----------
  async function authScreen() {
    const v = await St.getVault().catch(() => null), hints = (Sec.hints() || []).filter(h => h.rp === Sec.rpId());
    app.hidden = true; loader(false); const a = $('#auth'); a.hidden = false;
    const card = $('#authCard');
    const signIn = () => { card.innerHTML = `<h1>Sign in</h1><p class="muted">Haverhill Golf Club administration</p>
      <form id="si" class="form"><label class="f">Email<input class="inp" name="email" type="email" autocomplete="username" required></label><label class="f">Password<input class="inp" name="pass" type="password" autocomplete="current-password" required></label>
      <label class="chk"><input type="checkbox" name="keep"> <span>Keep me signed in on this device for 30 days</span></label><button class="btn pri" type="submit">Sign in</button><p class="err" id="siErr"></p></form>
      ${hints.length && Sec.bioAvailable ? '<button class="btn" id="bio" style="width:100%">Sign in with fingerprint or face</button>' : ''}
      <p class="small"><a href="#" id="toReset">Forgot your password?</a></p>`;
      $('#si').onsubmit = async e => { e.preventDefault(); const f = e.target; $('#siErr').textContent = ''; loader(true, 'Signing in…');
        try { await St.signIn(f.email.value, f.pass.value, f.keep.checked); a.hidden = true; boot2(); } catch (err) { loader(false); $('#siErr').textContent = err.message; } };
      const b = $('#bio'); if (b) b.onclick = async () => { loader(true, 'Signing in…'); try { await St.bioSignIn(false); a.hidden = true; boot2(); } catch (err) { loader(false); $('#siErr').textContent = err.message; } };
      $('#toReset').onclick = e => { e.preventDefault(); reset(); }; };
    const reset = () => { card.innerHTML = `<h1>Reset your password</h1><p class="muted">Ask an owner for a reset code, then choose a new password.</p>
      <form id="rs" class="form"><label class="f">Email<input class="inp" name="email" type="email" required></label><label class="f">Reset code<input class="inp" name="code" required placeholder="XXXX-XXXX-XXXX-XXXX" autocomplete="off"></label><label class="f">New password<input class="inp" name="pass" type="password" autocomplete="new-password" required></label><div id="meter"></div>
      <button class="btn pri" type="submit">Set password and sign in</button><p class="err" id="rsErr"></p></form><p class="small"><a href="#" id="back">Back to sign in</a></p>`;
      Sec.meter($('#rs').pass, () => ({ email: $('#rs').email.value }), $('#meter'));
      $('#rs').onsubmit = async e => { e.preventDefault(); const f = e.target; loader(true, 'Setting your password…'); try { await St.resetUse(f.email.value, f.code.value, f.pass.value, false); a.hidden = true; boot2(); } catch (err) { loader(false); $('#rsErr').textContent = err.message; } };
      $('#back').onclick = e => { e.preventDefault(); signIn(); }; };
    const setup = () => { card.innerHTML = `<h1>Set up the admin</h1><p class="muted">Create the first account. You will be the owner and can add other people afterwards.</p>
      <form id="su" class="form"><label class="f">Your name<input class="inp" name="name" required autocomplete="name"></label><label class="f">Email<input class="inp" name="email" type="email" required autocomplete="username"></label>
      <label class="f">Password<input class="inp" name="pass" type="password" required autocomplete="new-password"></label><div id="meter"></div>
      <label class="f">GitHub key <small>(fine-grained token with Contents read and write on ${C.adminRepo}, ${C.dataRepo} and ${C.siteRepo})</small><input class="inp" name="token" required autocomplete="off" spellcheck="false"></label>
      <p class="small muted">The key is encrypted with your password before it is saved, and is never stored in readable form.</p>
      <button class="btn pri" type="submit">Create my account</button><p class="err" id="suErr"></p></form>`;
      Sec.meter($('#su').pass, () => ({ email: $('#su').email.value, name: $('#su').name.value }), $('#meter'));
      $('#su').onsubmit = async e => { e.preventDefault(); const f = e.target; loader(true, 'Setting up…'); try { await St.setup({ name: f.name.value.trim(), email: f.email.value, pass: f.pass.value, token: f.token.value.trim() }); a.hidden = true; boot2(); } catch (err) { loader(false); $('#suErr').textContent = err.message; } }; };
    v ? signIn() : setup();
  }

  // ---------- shell ----------
  const NAV = [['enquiries', 'Enquiries'], ['applications', 'Applications'], ['text', 'Website text'], ['menu', 'Menu'], ['users', 'Users & roles'], ['activity', 'Activity'], ['account', 'My account']];
  function shell() {
    const nE = S.data.enquiries.filter(e => e.status !== 'closed' && e.needsReply).length, nA = S.data.applications.filter(a => a.status === 'new').length;
    $('#side').innerHTML = `<a class="brand" href="#/enquiries"><img src="crest.png" alt=""><span><b>Haverhill Golf Club</b><small>Admin</small></span></a><nav>${NAV.filter(([k]) => k === 'account' || can(k)).map(([k, t]) => `<a href="#/${k}" data-r="${k}">${t}${k === 'enquiries' && nE ? `<span class="cnt">${nE}</span>` : k === 'applications' && nA ? `<span class="cnt">${nA}</span>` : ''}</a>`).join('')}</nav>
      <div class="me"><b>${esc(S.user.name)}</b><small>${esc((ROLES[S.user.role] || [''])[0])}</small><button class="btn sm" id="out">Sign out</button></div>`;
    $('#out').onclick = () => St.signOut();
    $('#refresh').onclick = async () => { loader(true, 'Checking for new messages…'); try { await St.loadAll(); route(); toast('Up to date'); } catch (e) { toast(e.message); } loader(false); };
  }
  async function boot2() { loader(true, 'Loading…'); app.hidden = false; shell(); if (!location.hash || location.hash === '#/') location.hash = '#/' + (can('enquiries') ? 'enquiries' : can('applications') ? 'applications' : 'text'); route(); loader(false);
    setInterval(async () => { if (document.hidden) return; try { const before = S.data.enquiries.length + S.data.applications.length; await St.loadAll(); if (S.data.enquiries.length + S.data.applications.length !== before) { shell(); if (/^#\/(enquiries|applications)/.test(location.hash)) route(); } } catch (e) {} }, 120000); }
  async function route() {
    const [name, a, b] = location.hash.replace(/^#\/?/, '').split('/').map(decodeURIComponent);
    $$('#side nav a').forEach(x => x.classList.toggle('on', x.dataset.r === (name === 'enquiry' ? 'enquiries' : name === 'application' ? 'applications' : name)));
    const V = { enquiries: [enquiries, 'enquiries'], enquiry: [enquiry, 'enquiries'], applications: [applications, 'applications'], application: [application, 'applications'], text: [text, 'text'], menu: [() => window.HGCMenuView(view, St, toast, busy, esc), 'menu'], users: [usersV, 'users'], activity: [activity, 'activity'], account: [account, null] }[name];
    if (!V || (V[1] && !can(V[1]))) { view.innerHTML = '<div class="empty">You don’t have access to this page.</div>'; return; }
    try { await V[0](a, b); } catch (e) { console.error(e); view.innerHTML = `<div class="note bad">Something went wrong: ${esc(e.message)}</div>`; }
    scrollTo(0, 0); document.body.classList.remove('nav-open');
  }
  addEventListener('hashchange', () => { if (S.user) route(); });

  // ---------- enquiries ----------
  const eState = e => e.status === 'closed' ? 'closed' : e.needsReply ? 'reply' : 'waiting';
  const E_LABEL = { reply: 'Needs a reply', waiting: 'Awaiting their response', closed: 'Closed' };
  let eq = { q: '', type: '' };
  function enquiries(tab) {
    tab = ['reply', 'waiting', 'closed', 'all'].includes(tab) ? tab : 'reply';
    const all = S.data.enquiries.slice().sort((x, y) => (y.updated || y.created).localeCompare(x.updated || x.created)), n = k => all.filter(e => k === 'all' || eState(e) === k).length;
    const q = eq.q.toLowerCase(), rows = all.filter(e => (tab === 'all' || eState(e) === tab) && (!eq.type || e.topic === eq.type) && (!q || [e.id, e.name, e.email, e.phone, e.topicLabel, ...e.messages.map(m => m.text), ...Object.values(e.details || {})].join(' ').toLowerCase().includes(q)));
    view.innerHTML = `<div class="vh"><div><p class="eyebrow">Enquiries</p><h1>Enquiries</h1><p class="muted">Every message from the website’s contact form. Replies are emailed with a private link to the conversation.</p></div></div>
      <div class="tabs">${[['reply', 'Needs a reply'], ['waiting', 'Awaiting response'], ['closed', 'Closed'], ['all', 'All']].map(([k, t]) => `<a href="#/enquiries/${k}" class="${k === tab ? 'on' : ''}">${t}<span class="cnt ${k === 'reply' && n(k) ? 'hot' : ''}">${n(k)}</span></a>`).join('')}</div>
      <div class="filters"><input class="inp" id="q" placeholder="Search by name, email, reference or text" value="${esc(eq.q)}"><select class="inp" id="ty"><option value="">All types</option>${Object.entries(TOPICS).map(([k, t]) => `<option value="${k}" ${eq.type === k ? 'selected' : ''}>${t}</option>`).join('')}</select></div>
      <div class="list">${rows.length ? rows.map(e => { const last = e.messages[e.messages.length - 1] || {}, st = eState(e); return `<a class="row ${st}" href="#/enquiry/${e.id}"><span class="dot" title="${E_LABEL[st]}"></span><span class="grow"><b>${esc(e.name)}</b> <span class="tag">${esc(e.topicLabel || TOPICS[e.topic] || e.topic)}</span><span class="snip">${last.from === 'staff' ? 'You: ' : ''}${esc((last.text || '').slice(0, 150))}</span></span><span class="meta"><span>${ago(e.updated || e.created)}</span><small>${esc(e.id)}</small></span></a>`; }).join('') : `<div class="empty">${eq.q || eq.type ? 'Nothing matches your search.' : tab === 'reply' ? 'Nothing needs a reply.' : 'Nothing here yet.'}</div>`}</div>`;
    const qi = $('#q'); qi.oninput = () => { eq.q = qi.value; const pos = qi.selectionStart; enquiries(tab); const n2 = $('#q'); n2.focus(); n2.setSelectionRange(pos, pos); };
    $('#ty').onchange = e => { eq.type = e.target.value; enquiries(tab); };
  }
  function enquiry(id) {
    const e = S.data.enquiries.find(x => x.id === id); if (!e) { view.innerHTML = '<div class="empty">That enquiry wasn’t found. <a href="#/enquiries">Back to enquiries</a></div>'; return; }
    const st = eState(e), link = `${C.site}enquiry.html?t=${e.id}&k=${e.key}`;
    view.innerHTML = `<p class="back"><a href="#/enquiries">‹ All enquiries</a></p><div class="vh"><div><p class="eyebrow">${esc(e.id)} · ${esc(e.topicLabel || TOPICS[e.topic])}</p><h1>${esc(e.name)}</h1><p><span class="pill ${st}">${E_LABEL[st]}</span> · received ${when(e.created)}</p></div>
      <div class="acts">${st === 'closed' ? '<button class="btn" id="reopen">Reopen</button>' : `${st === 'reply' ? '<button class="btn" id="noreply">No reply needed</button>' : ''}<button class="btn" id="close">Close enquiry</button>`}</div></div>
      <div class="cols"><div><div class="card"><div class="thread">${e.messages.map(m => `<div class="msg ${m.internal ? 'note' : m.from === 'staff' ? 'staff' : 'guest'}"><div class="who">${m.internal ? 'Internal note · ' + esc(m.by) : m.from === 'staff' ? esc(m.by || 'Club') : esc(e.name.split(' ')[0])} · ${when(m.at)}</div><div class="txt">${esc(m.text).replace(/\n/g, '<br>')}</div></div>`).join('')}</div>
        <div class="reply"><label class="f">Reply to ${esc(e.name.split(' ')[0])}<textarea class="inp" id="msg" rows="6" placeholder="Write your reply…"></textarea></label>
          <div class="acts"><button class="btn pri" id="send">Send reply</button><button class="btn" id="note">Add internal note</button><label class="chk"><input type="checkbox" id="closeToo"> <span>Close the enquiry too</span></label></div>
          <p class="small muted">Emailed to ${esc(e.email)} with a private link so they can reply. Internal notes are only seen here.</p></div></div>
        ${e.chat ? `<details class="card"><summary><b>Their “Ask the club” chat</b></summary><pre class="chat">${esc(e.chat)}</pre></details>` : ''}</div>
      <div><div class="card"><h3>Contact</h3><dl><dt>Name</dt><dd>${esc(e.name)}</dd><dt>Email</dt><dd><a href="mailto:${esc(e.email)}">${esc(e.email)}</a></dd>${e.phone ? `<dt>Phone</dt><dd><a href="tel:${esc(e.phone)}">${esc(e.phone)}</a></dd>` : ''}
          <dt>Type</dt><dd><select class="inp" id="type">${Object.entries(TOPICS).map(([k, t]) => `<option value="${k}" ${e.topic === k ? 'selected' : ''}>${t}</option>`).join('')}</select></dd>
          ${Object.entries(e.details || {}).map(([k, v]) => `<dt>${esc(DETAIL[k] || k)}</dt><dd>${esc(v)}</dd>`).join('')}${e.page ? `<dt>Sent from</dt><dd>${esc(e.page)}</dd>` : ''}</dl>
          <p class="small"><a href="${esc(link)}" target="_blank" rel="noopener">View their conversation page</a></p></div>
        <div class="card"><h3>History</h3><ul class="hist">${(e.history || []).slice().reverse().map(h => `<li><b>${when(h.at)}</b> ${esc(h.what)}${h.by ? ' · ' + esc(h.by) : ''}</li>`).join('')}</ul></div></div></div>`;
    const save = (what, btn) => busy(btn, async () => { e.updated = new Date().toISOString(); (e.history = e.history || []).push({ at: e.updated, what, by: S.user.name }); await St.saveItems('enquiries', [e], `Enquiry ${e.id}: ${what}`); St.audit(`Enquiry ${e.id}: ${what}`, e.id); shell(); enquiry(id); toast(what); });
    $('#send').onclick = ev => { const t = $('#msg').value.trim(); if (!t) return toast('Write a reply first'); const by = S.user.name;
      busy(ev.target, async () => { e.messages.push({ from: 'staff', by, at: new Date().toISOString(), text: t }); e.needsReply = false; if ($('#closeToo').checked) e.status = 'closed';
        await St.email(e.email, `Re: your enquiry to Haverhill Golf Club (${e.id})`, `Dear ${e.name.split(' ')[0]},\n\n${t}\n\nKind regards,\n${by}\nHaverhill Golf Club\n\nTo reply, or to see the whole conversation, please use this private link (replies to this email are not read):\n${link}`, { kind: 'enquiry-reply', ref: e.id });
        e.updated = new Date().toISOString(); (e.history = e.history || []).push({ at: e.updated, what: 'Replied' + (e.status === 'closed' ? ' and closed' : ''), by }); await St.saveItems('enquiries', [e], `Enquiry ${e.id}: replied`); St.audit(`Enquiry ${e.id}: replied`, e.id); shell(); enquiry(id); toast('Reply sent'); }); };
    $('#note').onclick = ev => { const t = $('#msg').value.trim(); if (!t) return toast('Write the note first'); e.messages.push({ from: 'staff', internal: true, by: S.user.name, at: new Date().toISOString(), text: t }); save('Internal note added', ev.target); };
    const cl = $('#close'); if (cl) cl.onclick = ev => { e.status = 'closed'; e.needsReply = false; save('Closed', ev.target); };
    const ro = $('#reopen'); if (ro) ro.onclick = ev => { e.status = 'open'; save('Reopened', ev.target); };
    const nr = $('#noreply'); if (nr) nr.onclick = ev => { e.needsReply = false; save('Marked as no reply needed', ev.target); };
    $('#type').onchange = ev => { e.topic = ev.target.value; e.topicLabel = TOPICS[e.topic]; save('Type changed to ' + e.topicLabel, ev.target); };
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
      <div class="filters"><input class="inp" id="q" placeholder="Search by name, email, reference or answer" value="${esc(aq.q)}"><select class="inp" id="ty"><option value="">All membership types</option>${['Full', 'Young adult', 'Junior'].map(t => `<option ${aq.type === t ? 'selected' : ''}>${t}</option>`).join('')}</select></div>
      <div class="list">${rows.length ? rows.map(a => `<a class="row ${a.status === 'new' ? 'reply' : 'waiting'}" href="#/application/${a.id}"><span class="dot"></span><span class="grow"><b>${esc(a.name)}</b> <span class="tag">${esc(a.category || '')}</span><span class="snip">${esc(a.email)}${a.fields && a.fields.town ? ' · ' + esc(a.fields.town) : ''}</span></span><span class="meta"><span>${esc(APP_ST[a.status] || a.status)}</span><small>${esc(a.id)} · ${ago(a.created)}</small></span></a>`).join('') : `<div class="empty">${aq.q || aq.type ? 'Nothing matches your search.' : 'No applications here.'}</div>`}</div>`;
    const qi = $('#q'); qi.oninput = () => { aq.q = qi.value; const pos = qi.selectionStart; applications(tab); const n2 = $('#q'); n2.focus(); n2.setSelectionRange(pos, pos); };
    $('#ty').onchange = e => { aq.type = e.target.value; applications(tab); };
  }
  function application(id) {
    const a = S.data.applications.find(x => x.id === id); if (!a) { view.innerHTML = '<div class="empty">That application wasn’t found. <a href="#/applications">Back to applications</a></div>'; return; }
    const f = a.fields || {}, row = (l, v) => v ? `<dt>${l}</dt><dd>${esc(Array.isArray(v) ? v.join(', ') : v)}</dd>` : '';
    view.innerHTML = `<p class="back"><a href="#/applications">‹ All applications</a></p><div class="vh"><div><p class="eyebrow">${esc(a.id)} · ${esc(a.category || 'Membership')}</p><h1>${esc(a.name)}</h1><p><span class="pill ${a.status}">${APP_ST[a.status] || a.status}</span> · received ${when(a.created)}</p></div>
      <div class="acts">${Object.entries(APP_ST).filter(([k]) => k !== a.status).map(([k, t]) => `<button class="btn" data-st="${k}">${k === 'review' ? 'Mark in review' : k === 'accepted' ? 'Accept' : k === 'declined' ? 'Decline' : k === 'new' ? 'Mark as new' : t}</button>`).join('')}</div></div>
      <div class="cols"><div>
        <div class="card"><h3>Applicant</h3><dl>${row('Name', a.name)}${row('Date of birth', f.dob)}${row('Occupation', f.occupation)}${row('Email', a.email)}${row('Mobile', f.mobile)}${row('Home phone', f.homePhone)}${row('Work phone', f.workPhone)}
          ${row('Address', [f.house, f.street, f.address2, f.town, f.county, f.postcode].filter(Boolean).join(', '))}</dl></div>
        <div class="card"><h3>Golf and membership</h3><dl>${row('Membership', a.category)}${row('Preferred start', f.start)}${row('Current or recent club', f.lastClub)}${row('Handicap Index', f.handicap)}${row('CDH number', f.cdh)}${row('Notes from applicant', f.message)}
          ${row('Agreed to the rules', f.rules)}${row('Understands resignation terms', f.resign)}${row('Read the privacy information', f.privacy)}${row('Happy to hear about events', f.marketing || 'No')}</dl></div>
        <div class="card"><h3>Email the applicant</h3><textarea class="inp" id="msg" rows="5" placeholder="For example, to confirm their subscription and next steps…"></textarea><div class="acts" style="margin-top:10px"><button class="btn pri" id="send">Send email</button><button class="btn" id="note">Add internal note</button></div><p class="small muted">Emails go to ${esc(a.email)}.</p></div>
      </div><div>
        <div class="card"><h3>Notes and emails</h3>${(a.notes || []).concat(a.messages || []).sort((x, y) => x.at.localeCompare(y.at)).map(m => `<div class="msg ${m.internal ? 'note' : 'staff'}"><div class="who">${m.internal ? 'Internal note' : 'Emailed'} · ${esc(m.by)} · ${when(m.at)}</div><div class="txt">${esc(m.text).replace(/\n/g, '<br>')}</div></div>`).join('') || '<p class="muted small">Nothing yet.</p>'}</div>
        <div class="card"><h3>History</h3><ul class="hist">${(a.history || []).slice().reverse().map(h => `<li><b>${when(h.at)}</b> ${esc(h.what)}${h.by ? ' · ' + esc(h.by) : ''}</li>`).join('')}</ul></div></div></div>`;
    const save = (what, btn) => busy(btn, async () => { a.updated = new Date().toISOString(); (a.history = a.history || []).push({ at: a.updated, what, by: S.user.name }); await St.saveItems('applications', [a], `Application ${a.id}: ${what}`); St.audit(`Application ${a.id}: ${what}`, a.id); shell(); application(id); toast(what); });
    $$('[data-st]').forEach(b => b.onclick = ev => { a.status = b.dataset.st; save('Status: ' + APP_ST[a.status], ev.target); });
    $('#note').onclick = ev => { const t = $('#msg').value.trim(); if (!t) return toast('Write the note first'); (a.notes = a.notes || []).push({ internal: true, by: S.user.name, at: new Date().toISOString(), text: t }); save('Internal note added', ev.target); };
    $('#send').onclick = ev => { const t = $('#msg').value.trim(); if (!t) return toast('Write the email first');
      busy(ev.target, async () => { await St.email(a.email, `Your membership application (${a.id})`, `Dear ${f.firstName || 'applicant'},\n\n${t}\n\nKind regards,\n${S.user.name}\nHaverhill Golf Club`, { kind: 'application-email', ref: a.id, replyTo: undefined });
        (a.messages = a.messages || []).push({ by: S.user.name, at: new Date().toISOString(), text: t }); a.updated = new Date().toISOString(); (a.history = a.history || []).push({ at: a.updated, what: 'Emailed the applicant', by: S.user.name });
        await St.saveItems('applications', [a], `Application ${a.id}: emailed`); St.audit(`Application ${a.id}: emailed`, a.id); application(id); toast('Email sent'); }); };
  }

  // ---------- website text ----------
  let TX = null, txq = '';
  async function text(page) {
    if (!TX) { view.innerHTML = '<div class="empty">Loading the website text…</div>'; TX = await St.content(); }
    const pages = TX.catalog.pages, cur = page && pages.some(p => p.file === page) ? page : null, q = txq.toLowerCase();
    const items = TX.catalog.items.filter(i => (cur ? i.page === cur : !!q) && (!q || (i.text + ' ' + (TX.text[i.key] || '')).toLowerCase().includes(q)));
    const edited = k => typeof TX.text[k] === 'string' && TX.text[k].trim();
    view.innerHTML = `<div class="vh"><div><p class="eyebrow">Website</p><h1>Website text</h1><p class="muted">Change the wording of any heading or paragraph. Changes go live on the website within a minute of saving.</p></div></div>
      <div class="filters"><select class="inp" id="pg"><option value="">Choose a page…</option>${pages.map(p => `<option value="${p.file}" ${p.file === cur ? 'selected' : ''}>${esc(p.title)}${TX.catalog.items.some(i => i.page === p.file && edited(i.key)) ? ' ●' : ''}</option>`).join('')}</select><input class="inp" id="tq" placeholder="Or search all pages for wording…" value="${esc(txq)}"></div>
      ${cur ? `<p class="small"><a href="${C.site}${cur}" target="_blank" rel="noopener">Open this page on the website</a></p>` : ''}
      ${items.length ? `<form id="txf" class="txlist">${items.map(i => `<div class="txi ${edited(i.key) ? 'edited' : ''}"><div class="txh"><span class="tag">${{ h1: 'Page title', h2: 'Heading', h3: 'Sub-heading', p: 'Paragraph', li: 'List item', figcaption: 'Caption', cite: 'Quote credit' }[i.tag] || i.tag}</span>${!cur ? `<small>${esc((pages.find(p => p.file === i.page) || {}).title)}</small>` : ''}${edited(i.key) ? '<small class="ed">Edited</small>' : ''}</div>
          <textarea class="inp" name="${esc(i.key)}" rows="${Math.min(8, Math.ceil(i.text.length / 90) + 1)}">${esc(edited(i.key) ? TX.text[i.key] : i.text)}</textarea>${edited(i.key) ? `<p class="small muted">Original: ${esc(i.text)} <a href="#" data-reset="${esc(i.key)}">Restore the original</a></p>` : ''}</div>`).join('')}
        <div class="savebar"><button class="btn pri" type="submit">Save changes</button><span class="small muted">Only boxes you change are saved.</span></div></form>` : `<div class="empty">${cur || q ? 'No text found.' : 'Choose a page, or search for some wording.'}</div>`}`;
    $('#pg').onchange = e => { txq = ''; location.hash = '#/text/' + e.target.value; };
    const tq = $('#tq'); tq.onchange = () => { txq = tq.value.trim(); text(cur); };
    $$('[data-reset]').forEach(x => x.onclick = async e => { e.preventDefault(); delete TX.text[x.dataset.reset]; await St.saveContent(TX.text, 'restored original wording'); toast('Original wording restored'); text(cur); });
    const f = $('#txf'); if (f) f.onsubmit = ev => { ev.preventDefault(); let n = 0;
      for (const ta of $$('textarea', f)) { const it = TX.catalog.items.find(i => i.key === ta.name), v = ta.value.trim(); const before = edited(ta.name) ? TX.text[ta.name] : it.text;
        if (v === before) continue; if (!v || v === it.text) delete TX.text[ta.name]; else TX.text[ta.name] = v; n++; }
      if (!n) return toast('Nothing has changed');
      busy($('button[type=submit]', f), async () => { await St.saveContent(TX.text, `${n} change${n > 1 ? 's' : ''}${cur ? ' on ' + cur : ''}`); toast(`Saved ${n} change${n > 1 ? 's' : ''}. Live within a minute.`); text(cur); }); };
  }

  // ---------- users and roles ----------
  async function usersV() {
    const v = await St.users();
    view.innerHTML = `<div class="vh"><div><p class="eyebrow">Access</p><h1>Users & roles</h1><p class="muted">Everyone who can sign in, and what their role lets them do.</p></div></div>
      <div class="cols"><div><div class="card"><h3>Users</h3><table class="tbl"><thead><tr><th>Name</th><th>Role</th><th>Added</th><th></th></tr></thead><tbody>${v.users.map(u => `<tr><td><b>${esc(u.name)}</b>${u.id === S.user.id ? ' <span class="tag">You</span>' : ''}${u.protected ? ' <span class="tag">Protected</span>' : ''}</td>
          <td><select class="inp sm" data-role="${u.id}" ${u.protected && u.id !== S.user.id ? 'disabled' : ''}>${Object.entries(ROLES).map(([k, [t]]) => `<option value="${k}" ${u.role === k ? 'selected' : ''}>${t}</option>`).join('')}</select></td><td class="small">${when(u.added)}</td>
          <td class="r">${u.id !== S.user.id && !u.protected ? `<button class="btn sm" data-reset="${u.id}">Reset password</button> <button class="btn sm danger" data-rm="${u.id}">Remove</button>` : ''}</td></tr>`).join('')}</tbody></table></div>
        <div class="card"><h3>Add a person</h3><form id="add" class="form"><div class="two"><label class="f">Name<input class="inp" name="name" required></label><label class="f">Email<input class="inp" name="email" type="email" required></label></div>
          <div class="two"><label class="f">Temporary password<input class="inp" name="pass" type="text" required autocomplete="off"></label><label class="f">Role<select class="inp" name="role">${Object.entries(ROLES).filter(([k]) => k !== 'owner').map(([k, [t]]) => `<option value="${k}">${t}</option>`).join('')}<option value="owner">Owner</option></select></label></div><div id="meter"></div>
          <button class="btn pri" type="submit">Add person</button><p class="small muted">Give them the temporary password in person or by phone; they can change it under My account.</p></form></div></div>
      <div><div class="card"><h3>Roles</h3><dl>${Object.values(ROLES).map(([t, d]) => `<dt>${t}</dt><dd>${d}</dd>`).join('')}</dl></div></div></div>`;
    Sec.meter($('#add').pass, () => ({ email: $('#add').email.value, name: $('#add').name.value }), $('#meter'));
    $$('[data-role]').forEach(s => s.onchange = async () => { try { await St.setRole(s.dataset.role, s.value); toast('Role changed'); } catch (e) { toast(e.message); usersV(); } });
    $$('[data-rm]').forEach(b => b.onclick = async () => { if (!confirm('Remove this person’s access?')) return; try { await St.removeUser(b.dataset.rm); toast('Removed'); usersV(); } catch (e) { toast(e.message); } });
    $$('[data-reset]').forEach(b => b.onclick = async () => { const em = prompt('Their sign-in email address:'); if (!em) return; try { const r = await St.resetCreate(em); alert(`Reset code for ${r.name}:\n\n${r.code}\n\nValid until ${when(r.until)}. Give it to them privately; they use “Forgot your password?” on the sign-in page.`); } catch (e) { toast(e.message); } });
    $('#add').onsubmit = ev => { ev.preventDefault(); const f = ev.target; busy($('button', f), async () => { await St.addUser({ name: f.name.value.trim(), email: f.email.value, pass: f.pass.value, role: f.role.value }); toast('Person added'); usersV(); }); };
  }
  function activity() {
    const list = S.data.audit.slice().reverse().slice(0, 300);
    view.innerHTML = `<div class="vh"><div><p class="eyebrow">Access</p><h1>Activity</h1><p class="muted">The most recent actions in the admin.</p></div></div><div class="card"><table class="tbl"><thead><tr><th>When</th><th>Who</th><th>What</th></tr></thead><tbody>${list.map(a => `<tr><td class="small">${when(a.at)}</td><td>${esc(a.by)}</td><td>${a.ref ? `<a href="#/${a.ref.startsWith('A-') ? 'application' : 'enquiry'}/${esc(a.ref)}">${esc(a.what)}</a>` : esc(a.what)}</td></tr>`).join('') || '<tr><td colspan="3" class="muted">Nothing yet.</td></tr>'}</tbody></table></div>`;
  }
  function account() {
    view.innerHTML = `<div class="vh"><div><p class="eyebrow">You</p><h1>My account</h1><p class="muted">${esc(S.user.name)} · ${esc(S.user.email)} · ${esc((ROLES[S.user.role] || [''])[0])}</p></div></div>
      <div class="cols"><div class="card"><h3>Change your password</h3><form id="pw" class="form"><label class="f">Current password<input class="inp" name="cur" type="password" required autocomplete="current-password"></label><label class="f">New password<input class="inp" name="next" type="password" required autocomplete="new-password"></label><div id="meter"></div><button class="btn pri" type="submit">Change password</button></form></div>
      <div class="card"><h3>Fingerprint or face sign-in</h3><p class="muted small">Sign in on this device with your fingerprint, face or device PIN instead of your password.</p>${Sec.bioAvailable ? '<button class="btn" id="bio">Set up on this device</button>' : '<p class="small muted">This device or browser doesn’t support it.</p>'}</div></div>`;
    Sec.meter($('#pw').next, () => ({ email: S.user.email, name: S.user.name }), $('#meter'));
    $('#pw').onsubmit = ev => { ev.preventDefault(); const f = ev.target; busy($('button', f), async () => { await St.changePassword(f.cur.value, f.next.value); f.reset(); toast('Password changed'); }); };
    const b = $('#bio'); if (b) b.onclick = () => busy(b, async () => { await St.bioSetup(); toast('Fingerprint sign-in is set up on this device'); });
  }

  // ---------- start ----------
  $('#menu').onclick = () => document.body.classList.toggle('nav-open');
  (async () => { loader(true, 'Loading…'); try { if (await St.resume()) { boot2(); return; } } catch (e) {} authScreen(); })();
})();
