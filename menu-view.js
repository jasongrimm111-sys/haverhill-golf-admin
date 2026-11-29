/* Haverhill Golf Club admin: the website menu (2026-11-30). Sections (rename, reorder, hide), their pages (label, description,
   link, reorder, add, remove) and each section's desktop panel (picture, heading, text, button). Saved as menu.json. */
window.HGCMenuView = function (view, St, toast, busy, esc) {
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const PICS = ['holes/hole-11-1.jpg', 'course-1.jpg', 'course-3.jpg', 'course-5.jpg', 'course-8.jpg', 'course-9.jpg', 'course-12.jpg', 'swing-studio.jpg', 'clubhouse.jpg', 'meetings.jpg', 'first-tee.jpg', 'pro-shop.jpg'];
  let M = null, D = null, dirty = false;
  const pages = () => (St.allPages ? St.allPages() : fetch(St.CONF.site + 'content-catalog.json').then(r => r.json()).then(c => c.pages)).catch(() => []);
  async function draw() {
    if (!M) { view.innerHTML = '<div class="empty">Loading the menu…</div>'; const r = await St.menu(); M = JSON.parse(JSON.stringify(r.menu)); D = r.def; M.groups.forEach(g => g.items.forEach(i => i.hidden = !!i.hidden)); M._pages = await pages(); }
    const opts = sel => `<option value="">Choose a page…</option>${M._pages.map(p => `<option value="${p.file}" ${p.file === sel ? 'selected' : ''}>${esc(p.title)}</option>`).join('')}<option value="__url" ${sel && !M._pages.some(p => p.file === sel) ? 'selected' : ''}>Another address (link)…</option>`;
    view.innerHTML = `<div class="vh"><div><p class="eyebrow">Website</p><h1>Menu</h1><p class="muted">The website’s main menu. Home and Contact always appear first and last. Changes go live within a minute of saving.</p></div>
      <div class="acts"><button class="btn" id="mReset">Restore the original menu</button><button class="btn pri" id="mSave">Save menu</button></div></div>
      ${dirty ? '<div class="note">You have unsaved changes.</div>' : ''}
      <div class="menu-ed">${M.groups.map((g, gi) => `<section class="card mg ${g.hidden ? 'off' : ''}" data-g="${gi}">
        <div class="mg-h"><input class="inp mg-title" value="${esc(g.title)}" aria-label="Section name"><span class="acts"><button class="btn sm" data-up="${gi}" ${gi ? '' : 'disabled'}>↑</button><button class="btn sm" data-down="${gi}" ${gi < M.groups.length - 1 ? '' : 'disabled'}>↓</button>
          <label class="chk"><input type="checkbox" data-hide="${gi}" ${g.hidden ? '' : 'checked'}> <span>Show</span></label><button class="btn sm danger" data-del="${gi}">Remove section</button></span></div>
        <table class="tbl"><thead><tr><th>Page</th><th>Label</th><th>Description</th><th></th></tr></thead><tbody>${g.items.map((it, ii) => `<tr data-i="${ii}" class="${it.hidden ? 'off' : ''}">
          <td><select class="inp sm it-page">${opts(it.href)}</select>${it.href && !M._pages.some(p => p.file === it.href) ? `<input class="inp sm it-url" value="${esc(it.href)}" placeholder="https://…">` : ''}</td>
          <td><input class="inp sm it-label" value="${esc(it.label)}"></td><td><input class="inp sm it-desc" value="${esc(it.desc || '')}"></td>
          <td class="r nowrap"><button class="btn sm" data-iup="${gi}.${ii}" ${ii ? '' : 'disabled'}>↑</button><button class="btn sm" data-idown="${gi}.${ii}" ${ii < g.items.length - 1 ? '' : 'disabled'}>↓</button><label class="chk"><input type="checkbox" data-ihide="${gi}.${ii}" ${it.hidden ? '' : 'checked'}> <span>Show</span></label><button class="btn sm danger" data-idel="${gi}.${ii}">Remove</button></td></tr>`).join('')}</tbody></table>
        <button class="btn sm" data-iadd="${gi}">+ Add a page to ${esc(g.title)}</button>
        <details class="mg-intro"><summary>Desktop panel for this section</summary><div class="two"><label class="f">Heading<input class="inp in-h" value="${esc(g.intro.heading || '')}"></label><label class="f">Picture<select class="inp in-img">${PICS.map(p => `<option ${g.intro.img === p ? 'selected' : ''}>${p}</option>`).join('')}</select></label></div>
          <label class="f">Text<textarea class="inp in-t" rows="2">${esc(g.intro.text || '')}</textarea></label><div class="two"><label class="f">Button label<input class="inp in-cta" value="${esc(g.intro.cta || '')}"></label><label class="f">Button link<input class="inp in-href" value="${esc(g.intro.href || '')}"></label></div></details></section>`).join('')}
        <button class="btn" id="gAdd">+ Add a menu section</button></div>`;
    const read = () => { $$('.mg', view).forEach(sec => { const g = M.groups[+sec.dataset.g]; g.title = $('.mg-title', sec).value.trim() || g.title;
      $$('tbody tr', sec).forEach(tr => { const it = g.items[+tr.dataset.i], p = $('.it-page', tr).value, u = $('.it-url', tr); it.href = p === '__url' ? (u ? u.value.trim() : it.href) : p || it.href; it.label = $('.it-label', tr).value.trim(); it.desc = $('.it-desc', tr).value.trim(); });
      g.intro = { heading: $('.in-h', sec).value.trim(), img: $('.in-img', sec).value, text: $('.in-t', sec).value.trim(), cta: $('.in-cta', sec).value.trim(), href: $('.in-href', sec).value.trim() }; }); };
    const act = fn => () => { read(); fn(); dirty = true; draw(); };
    const mv = (a, i, d) => { const [x] = a.splice(i, 1); a.splice(i + d, 0, x); };
    $$('[data-up]', view).forEach(b => b.onclick = act(() => mv(M.groups, +b.dataset.up, -1)));
    $$('[data-down]', view).forEach(b => b.onclick = act(() => mv(M.groups, +b.dataset.down, 1)));
    $$('[data-hide]', view).forEach(b => b.onchange = act(() => { M.groups[+b.dataset.hide].hidden = !b.checked; }));
    $$('[data-del]', view).forEach(b => b.onclick = () => { HGCUI.confirmBox('Remove this section?', 'The whole section and its pages will be removed from the menu when you save.', 'Remove', true).then(y => { if (y) act(() => M.groups.splice(+b.dataset.del, 1))(); }); });
    const gi = s => s.split('.').map(Number);
    $$('[data-iup]', view).forEach(b => b.onclick = act(() => { const [g, i] = gi(b.dataset.iup); mv(M.groups[g].items, i, -1); }));
    $$('[data-idown]', view).forEach(b => b.onclick = act(() => { const [g, i] = gi(b.dataset.idown); mv(M.groups[g].items, i, 1); }));
    $$('[data-ihide]', view).forEach(b => b.onchange = act(() => { const [g, i] = gi(b.dataset.ihide); M.groups[g].items[i].hidden = !b.checked; }));
    $$('[data-idel]', view).forEach(b => b.onclick = act(() => { const [g, i] = gi(b.dataset.idel); M.groups[g].items.splice(i, 1); }));
    $$('[data-iadd]', view).forEach(b => b.onclick = act(() => M.groups[+b.dataset.iadd].items.push({ href: '', label: 'New page', desc: '' })));
    $$('.it-page', view).forEach(s => s.onchange = act(() => { const tr = s.closest('tr'), g = M.groups[+s.closest('.mg').dataset.g], it = g.items[+tr.dataset.i];
      if (s.value === '__url') it.href = 'https://'; else { it.href = s.value; const p = M._pages.find(x => x.file === s.value); if (p && (!it.label || it.label === 'New page')) it.label = p.title; } }));
    $('#gAdd', view).onclick = act(() => M.groups.push({ title: 'New section', hidden: false, intro: { heading: 'New section', img: 'course-1.jpg', text: '', cta: '', href: '' }, items: [] }));
    $('#mSave', view).onclick = e => { read(); for (const g of M.groups) for (const it of g.items) if (!it.href || !it.label) return toast(`Every page needs a link and a label (see “${g.title}”)`);
      busy(e.target, async () => { const { _pages, ...save } = M; await St.saveMenu(save, 'updated'); dirty = false; toast('Menu saved. Live within a minute.'); draw(); }); };
    $('#mReset', view).onclick = async e => { const btn = e.currentTarget; if (!await HGCUI.confirmBox('Restore the original menu?', 'Your changes to the menu will be lost.', 'Restore', true)) return; busy(btn, async () => { await St.resetMenu(D); M = null; dirty = false; toast('Original menu restored'); draw(); }); };
  }
  draw();
};
