/* Haverhill Golf Club admin: shared interface pieces (2026-11-30): icons, avatars, dialogs (instead of the browser's own
   confirm/prompt/alert boxes), toasts and the email viewer. */
(function () {
  const P = {
    overview: '<rect x="3" y="3" width="7" height="9" rx="1"/><rect x="14" y="3" width="7" height="5" rx="1"/><rect x="14" y="12" width="7" height="9" rx="1"/><rect x="3" y="16" width="7" height="5" rx="1"/>',
    enquiries: '<path d="M22 12h-6l-2 3h-4l-2-3H2"/><path d="M5.45 5.11 2 12v6a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-6l-3.45-6.89A2 2 0 0 0 16.76 4H7.24a2 2 0 0 0-1.79 1.11z"/>',
    applications: '<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><path d="M14 2v6h6"/><path d="M9 15l2 2 4-4"/>',
    pages: '<path d="M15 2H7a2 2 0 0 0-2 2v13a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V6z"/><path d="M15 2v4h4"/><path d="M9 11h6M9 15h4"/>',
    text: '<path d="M4 7V4h16v3"/><path d="M9 20h6"/><path d="M12 4v16"/>',
    menu: '<path d="M3 6h18M3 12h18M3 18h12"/>',
    users: '<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75"/>',
    activity: '<path d="M22 12h-4l-3 9L9 3l-3 9H2"/>',
    account: '<circle cx="12" cy="8" r="4"/><path d="M4 21v-1a7 7 0 0 1 14 0v1"/>',
    refresh: '<path d="M21 12a9 9 0 1 1-2.64-6.36L21 8"/><path d="M21 3v5h-5"/>',
    search: '<circle cx="11" cy="11" r="7"/><path d="m21 21-4.3-4.3"/>',
    mail: '<rect x="2" y="4" width="20" height="16" rx="2"/><path d="m22 7-10 6L2 7"/>',
    send: '<path d="m22 2-7 20-4-9-9-4z"/><path d="M22 2 11 13"/>',
    note: '<path d="M12 20h9"/><path d="M16.5 3.5a2.12 2.12 0 0 1 3 3L7 19l-4 1 1-4z"/>',
    check: '<path d="M20 6 9 17l-5-5"/>',
    x: '<path d="M18 6 6 18M6 6l12 12"/>',
    chev: '<path d="m9 18 6-6-6-6"/>',
    back: '<path d="m15 18-6-6 6-6"/>',
    out: '<path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><path d="m16 17 5-5-5-5"/><path d="M21 12H9"/>',
    clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
    eye: '<path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>',
    chat: '<path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/>',
    phone: '<path d="M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.1 4.2 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.1.9.4 1.8.7 2.7a2 2 0 0 1-.5 2.1L8 9.8a16 16 0 0 0 6 6l1.3-1.3a2 2 0 0 1 2.1-.4c.9.3 1.8.6 2.7.7a2 2 0 0 1 1.7 2z"/>',
    link: '<path d="M10 13a5 5 0 0 0 7.5.5l3-3a5 5 0 0 0-7-7l-1.7 1.7"/><path d="M14 11a5 5 0 0 0-7.5-.5l-3 3a5 5 0 0 0 7 7l1.7-1.7"/>',
    flag: '<path d="M4 22V4a1 1 0 0 1 1-1h12l-2 4 2 4H5"/>',
    lock: '<rect x="4" y="11" width="16" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/>',
    trend: '<path d="m3 17 6-6 4 4 8-8"/><path d="M14 7h7v7"/>',
    inboxDone: '<path d="M22 12h-6l-2 3h-4l-2-3H2"/><path d="M5.45 5.11 2 12v6a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-6l-3.45-6.89A2 2 0 0 0 16.76 4H7.24a2 2 0 0 0-1.79 1.11z"/><path d="m9 9 2 2 4-4"/>'
  };
  const icon = (n, s = 18) => `<svg class="ic" viewBox="0 0 24 24" width="${s}" height="${s}" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${P[n] || ''}</svg>`;
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  // initials in a colour that stays the same for the same person
  const HUES = ['#2b5a40', '#8f6f45', '#3d5a73', '#6b4f6e', '#7a5a3a', '#40675f', '#5d6b2f', '#7b4a46'];
  const photos = {};   // name -> picture (profile pictures of admin users)
  const avatar = (name, size = 36) => { if (photos[name]) return `<img class="av" src="${photos[name]}" alt="" style="width:${size}px;height:${size}px">`; const n = String(name || '?').trim(), i = n.split(/\s+/).filter(w => /^[A-Za-z]/.test(w) && !/^(mr|mrs|ms|miss|dr)\.?$/i.test(w)), t = ((i[0] || '?')[0] + ((i[1] || '')[0] || '')).toUpperCase();
    let h = 0; for (const c of n) h = (h * 31 + c.charCodeAt(0)) >>> 0; return `<span class="av" style="width:${size}px;height:${size}px;font-size:${Math.round(size * .38)}px;background:${HUES[h % HUES.length]}" aria-hidden="true">${esc(t)}</span>`; };

  // dialogs
  function modal({ title, body = '', actions = [['OK', 'pri', true]], wide = false, onOpen }) {
    return new Promise(done => {
      const last = document.activeElement, m = document.createElement('div'); m.className = 'modal-bg';
      m.innerHTML = `<div class="modal ${wide ? 'wide' : ''}" role="dialog" aria-modal="true" aria-label="${esc(title)}"><div class="modal-h"><h2>${esc(title)}</h2><button class="icon-btn" data-x aria-label="Close">${icon('x')}</button></div><div class="modal-b">${body}</div>
        ${actions.length ? `<div class="modal-f">${actions.map(([t, cls, val], i) => `<button class="btn ${cls || ''}" data-a="${i}">${esc(t)}</button>`).join('')}</div>` : ''}</div>`;
      document.body.appendChild(m); document.documentElement.classList.add('modal-open');
      const close = v => { m.classList.add('out'); document.documentElement.classList.remove('modal-open'); setTimeout(() => m.remove(), 160); if (last && last.focus) last.focus(); done(v); };
      m.querySelectorAll('[data-a]').forEach(b => b.onclick = () => { const a = actions[+b.dataset.a]; const v = typeof a[2] === 'function' ? a[2](m) : a[2]; if (v !== undefined && v !== null && v !== '__keep') close(v); });
      m.querySelector('[data-x]').onclick = () => close(false);
      m.addEventListener('mousedown', e => { if (e.target === m) close(false); });
      m.addEventListener('keydown', e => { if (e.key === 'Escape') close(false); if (e.key === 'Enter' && e.target.tagName === 'INPUT') { const p = m.querySelector('.btn.pri, .btn.danger'); if (p) p.click(); } });
      if (onOpen) onOpen(m);
      const f = m.querySelector('input, textarea, .modal-f .btn.pri, .modal-f .btn.danger, .modal-f .btn'); if (f) setTimeout(() => f.focus(), 30);
    });
  }
  const confirmBox = (title, text, yes = 'Confirm', danger = false) => modal({ title, body: `<p>${esc(text)}</p>`, actions: [['Cancel', '', false], [yes, danger ? 'danger solid' : 'pri', true]] });
  const promptBox = (title, label, type = 'text', yes = 'Continue') => modal({ title, body: `<label class="f">${esc(label)}<input class="inp" type="${type}" id="pbx" autocomplete="off"></label>`, actions: [['Cancel', '', false], [yes, 'pri', m => m.querySelector('#pbx').value.trim() || '__keep']] });
  const infoBox = (title, html) => modal({ title, body: html, actions: [['Done', 'pri', true]] });

  // the email exactly as it was sent: the same design the email job uses
  const KIND = { 'enquiry-received': 'Confirmation', 'enquiry-reply': 'Reply', 'application-received': 'Confirmation', 'application-email': 'Email', alert: 'Alert to the club' };
  const ST = { sent: ['Sent', 'ok'], queued: ['Sending', 'wait'], failed: ['Not sent', 'bad'], skipped: ['Sample: not emailed', 'muted'] };
  const status = m => { const s = ST[m.status] || [m.status, '']; return `<span class="st ${s[1]}">${s[0]}</span>`; };
  function renderEmail(m, site) { const html = window.HGCEmailHtml ? window.HGCEmailHtml(m.text, { subject: m.subject, heading: m.heading, image: m.image, internal: !!m.internal, site }) : `<pre style="white-space:pre-wrap;font:15px/1.6 Arial,sans-serif;padding:24px">${esc(m.text)}</pre>`;
    return html.replace(/<a /g, '<a target="_blank" rel="noopener noreferrer" '); }
  function viewEmail(m, site, when) {
    return modal({ title: m.subject, wide: true, actions: [],
      body: `<dl class="mail-meta"><dt>From</dt><dd>Haverhill Golf Club</dd><dt>To</dt><dd>${esc(m.to)}</dd><dt>${m.sent ? 'Sent' : 'Written'}</dt><dd>${when(m.sent || m.at)}${m.by ? ' · by ' + esc(m.by) : ''}</dd><dt>Status</dt><dd>${status(m)}${m.note && m.status !== 'skipped' ? ` <span class="small muted">${esc(m.note)}</span>` : ''}</dd></dl><iframe class="mail-frame" sandbox="allow-popups allow-popups-to-escape-sandbox" title="The email"></iframe>`,
      onOpen: el => { const f = el.querySelector('iframe'); f.srcdoc = renderEmail(m, site); f.onload = () => { try { f.style.height = Math.min(1400, f.contentDocument.documentElement.scrollHeight + 4) + 'px'; } catch (e) {} }; } });
  }
  function toast(t, kind = 'ok') { document.querySelectorAll('.toast').forEach(x => x.remove()); const d = document.createElement('div'); d.className = 'toast ' + kind; d.setAttribute('role', 'status'); d.innerHTML = icon(kind === 'bad' ? 'x' : 'check', 16) + `<span>${esc(t)}</span>`; document.body.appendChild(d); setTimeout(() => d.classList.add('out'), 3000); setTimeout(() => d.remove(), 3300); }
  window.HGCUI = { photos, icon, avatar, modal, confirmBox, promptBox, infoBox, viewEmail, renderEmail, status, KIND, toast, esc };
})();
