/* Haverhill Golf Club admin: Pages (2026-11-29). Every page of the website: change its wording and pictures, or create new
   pages (banner, introduction and sections of headings, text, pictures, quotes and buttons) and add them to the menu.
   Built pages keep their design; changes are stored in content.json. New pages are written as real pages from page-template.html. */
window.HGCPagesView = function (view, St, ctx) {
  const UI = window.HGCUI, { icon, esc, toast } = UI, C = St.CONF, $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const { busy, when, can } = ctx;
  const RESERVED = ['index', 'enquiry', '404', 'page-template', 'admin', 'content', 'menu', 'pages', 'img', 'assets', 'conversations'];
  const TAGS = { h1: 'Page title', h2: 'Heading', h3: 'Sub-heading', p: 'Paragraph', li: 'List item', figcaption: 'Caption', cite: 'Quote credit' };
  const previews = {};   // pictures uploaded this session, shown straight away while the website catches up
  const pic = src => previews[src] || (C.site + 'img/' + src);
  const slugify = t => String(t || '').toLowerCase().replace(/&/g, ' and ').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 60);
  let D = null;
  const load = async (force) => { if (!D || force) D = await St.siteContent(); return D; };

  // ---------- choosing a picture: upload a new one or pick one already on the website ----------
  async function choosePicture(title = 'Choose a picture') {
    const d = await load(), lib = [...new Set(d.catalog.images.map(i => i.src).concat(await St.uploads().catch(() => [])))].filter(s => !/crest|logo|icon/i.test(s));
    let picked = null;
    return UI.modal({ title, wide: true, actions: [['Cancel', '', false], ['Use this picture', 'pri', () => picked || '__keep']],
      body: `<label class="drop" id="drop"><input type="file" accept="image/jpeg,image/png,image/webp" id="upf" hidden>${icon('applications', 22)}<b>Upload a new picture</b><span class="small muted">Click to choose, or drag a photo here. Large photos are resized for the web.</span></label>
        <p class="small muted lib-h">Or choose one already on the website</p><div class="lib">${lib.map(s => `<button type="button" class="lib-i" data-src="${esc(s)}"><img src="${esc(pic(s))}" alt="" loading="lazy"></button>`).join('')}</div>`,
      onOpen: m => {
        const pick = (src, btn) => { picked = src; $$('.lib-i', m).forEach(b => b.classList.toggle('on', b === btn)); };
        $$('.lib-i', m).forEach(b => b.onclick = () => pick(b.dataset.src, b));
        const up = async file => { if (!file) return; const dz = $('#drop', m); dz.classList.add('busy'); $('b', dz).textContent = 'Uploading…';
          try { const r = await St.uploadImage(file); previews[r.path] = r.preview; const b = document.createElement('button'); b.type = 'button'; b.className = 'lib-i'; b.dataset.src = r.path; b.innerHTML = `<img src="${r.preview}" alt="">`; b.onclick = () => pick(r.path, b); $('.lib', m).prepend(b); pick(r.path, b); $('b', dz).textContent = 'Uploaded. Upload another?'; toast('Picture uploaded'); }
          catch (e) { $('b', dz).textContent = 'Upload a new picture'; toast(e.message, 'bad'); } dz.classList.remove('busy'); };
        $('#upf', m).onchange = e => up(e.target.files[0]);
        const dz = $('#drop', m); dz.ondragover = e => { e.preventDefault(); dz.classList.add('over'); }; dz.ondragleave = () => dz.classList.remove('over'); dz.ondrop = e => { e.preventDefault(); dz.classList.remove('over'); up(e.dataTransfer.files[0]); };
      } });
  }

  // ---------- the list of pages ----------
  async function list() {
    view.innerHTML = '<div class="empty"><span class="spin"></span><p>Loading the pages…</p></div>';
    const d = await load(true), q = (list.q || '').toLowerCase();
    const edits = f => d.catalog.items.filter(i => i.page === f && typeof d.text[i.key] === 'string' && d.text[i.key].trim()).length + d.catalog.images.filter(i => i.page === f && d.img[i.key]).length;
    const built = d.catalog.pages.filter(p => !q || p.title.toLowerCase().includes(q) || p.file.includes(q)), custom = d.custom.filter(p => !q || p.title.toLowerCase().includes(q) || p.slug.includes(q));
    const row = (href, title, sub, tag, file) => `<a class="row" href="${href}"><span class="pg-ic">${icon(tag ? 'note' : 'text', 18)}</span><span class="grow"><span class="row-t"><b>${esc(title)}</b>${tag ? `<span class="tag">${tag}</span>` : ''}</span><span class="snip">${esc(sub)}</span></span><span class="meta"><small>${esc(file)}</small></span>${icon('chev', 16)}</a>`;
    view.innerHTML = `<div class="vh"><div><p class="eyebrow">Website</p><h1>Pages</h1><p class="muted">Change the wording and pictures on any page, or create a new page and add it to the menu. Changes go live within a minute of saving.</p></div>
      <div class="acts"><a class="btn pri" href="#/pages/new">${icon('note', 16)} New page</a></div></div>
      <div class="filters one">${'<label class="search">' + icon('search', 17) + `<input class="inp" id="pq" type="search" placeholder="Find a page" value="${esc(list.q || '')}"></label>`}</div>
      ${custom.length || !q ? `<div class="card-h"><h3>Your pages</h3><span class="small muted">${custom.length}</span></div><div class="list" style="margin-bottom:24px">${custom.length ? custom.map(p => row('#/pages/custom/' + encodeURIComponent(p.slug), p.title, p.desc || 'Created ' + when(p.created || p.updated), 'Your page', p.slug + '.html')).join('') : `<div class="empty sm">${icon('note', 26)}<p>Pages you create appear here. <a href="#/pages/new">Create a page</a></p></div>`}</div>` : ''}
      <div class="card-h"><h3>Website pages</h3><span class="small muted">${built.length}</span></div>
      <div class="list">${built.map(p => { const n = edits(p.file); return row('#/pages/edit/' + encodeURIComponent(p.file), p.title, n ? `${n} change${n > 1 ? 's' : ''} made` : 'Original wording and pictures', '', p.file); }).join('') || '<div class="empty sm"><p>No pages match.</p></div>'}</div>`;
    const pq = $('#pq'); pq.oninput = () => { list.q = pq.value; const pos = pq.selectionStart; list().then(() => { const n = $('#pq'); n.focus(); n.setSelectionRange(pos, pos); }); };
  }

  // ---------- a built page: its wording and pictures ----------
  async function edit(file, tab) {
    const d = await load(), p = d.catalog.pages.find(x => x.file === file); if (!p) { view.innerHTML = `<div class="empty"><p>That page wasn’t found. <a href="#/pages">Back to pages</a></p></div>`; return; }
    tab = tab === 'pictures' ? 'pictures' : 'wording';
    const items = d.catalog.items.filter(i => i.page === file), pics = d.catalog.images.filter(i => i.page === file);
    const edited = k => typeof d.text[k] === 'string' && d.text[k].trim();
    view.innerHTML = `<a class="back" href="#/pages">${icon('back', 16)} All pages</a>
      <div class="vh"><div><p class="eyebrow">Page · ${esc(file)}</p><h1>${esc(p.title)}</h1></div><div class="acts"><a class="btn" href="${C.site}${file}" target="_blank" rel="noopener">${icon('eye', 16)} View page</a></div></div>
      <div class="seg"><a href="#/pages/edit/${encodeURIComponent(file)}" class="${tab === 'wording' ? 'on' : ''}">${icon('text', 16)} Wording <span class="cnt">${items.length}</span></a><a href="#/pages/edit/${encodeURIComponent(file)}/pictures" class="${tab === 'pictures' ? 'on' : ''}">${icon('applications', 16)} Pictures <span class="cnt">${pics.length}</span></a></div>
      ${tab === 'wording' ? (items.length ? `<form id="txf" class="txlist">${items.map(i => `<div class="txi ${edited(i.key) ? 'edited' : ''}"><div class="txh"><span class="tag">${TAGS[i.tag] || i.tag}</span>${edited(i.key) ? '<small class="ed">Edited</small>' : ''}</div>
          <textarea class="inp" name="${esc(i.key)}" rows="${Math.min(8, Math.ceil(i.text.length / 90) + 1)}">${esc(edited(i.key) ? d.text[i.key] : i.text)}</textarea>${edited(i.key) ? `<p class="small muted">Original: ${esc(i.text)} <a href="#" data-reset="${esc(i.key)}">Restore the original</a></p>` : ''}</div>`).join('')}
          <div class="savebar"><button class="btn pri" type="submit">Save wording</button><span class="small muted">Only boxes you change are saved.</span></div></form>` : `<div class="empty">${icon('text', 30)}<p>This page has no editable wording.</p></div>`)
      : (pics.length ? `<div class="pics">${pics.map(i => { const o = d.img[i.key], src = o && o.src ? o.src.replace(/^img\//, '') : i.src; return `<div class="pic ${o ? 'edited' : ''}" data-k="${esc(i.key)}"><div class="pic-img"><img src="${esc(pic(src))}" alt="" loading="lazy">${o ? '<span class="tag">Replaced</span>' : ''}</div>
          <label class="f small"><span class="lt">Description <small>for people using screen readers</small></span><input class="inp sm alt" value="${esc(o && typeof o.alt === 'string' ? o.alt : i.alt)}"></label>
          <div class="pic-acts"><button class="btn sm" data-rep>${icon('refresh', 14)} Replace</button>${o ? '<button class="btn sm ghost" data-orig>Restore original</button>' : ''}</div></div>`; }).join('')}</div>
          <div class="savebar"><button class="btn pri" id="saveAlt">Save descriptions</button><span class="small muted">New pictures are saved as soon as you choose them.</span></div>` : `<div class="empty">${icon('applications', 30)}<p>This page has no pictures.</p></div>`)}`;
    const saveImg = async (what) => { await St.saveContent(null, what + ' on ' + file, { img: d.img }); };
    if (tab === 'wording') {
      $$('[data-reset]').forEach(x => x.onclick = async e => { e.preventDefault(); delete d.text[x.dataset.reset]; await St.saveContent(d.text, 'restored original wording on ' + file); toast('Original wording restored'); edit(file, tab); });
      const f = $('#txf'); if (f) f.onsubmit = ev => { ev.preventDefault(); let n = 0;
        for (const ta of $$('textarea', f)) { const it = items.find(i => i.key === ta.name), v = ta.value.trim(), before = edited(ta.name) ? d.text[ta.name] : it.text;
          if (v === before) continue; if (!v || v === it.text) delete d.text[ta.name]; else d.text[ta.name] = v; n++; }
        if (!n) return toast('Nothing has changed', 'bad');
        busy($('button[type=submit]', f), async () => { await St.saveContent(d.text, `${n} change${n > 1 ? 's' : ''} on ${file}`); toast(`Saved ${n} change${n > 1 ? 's' : ''}. Live within a minute.`); edit(file, tab); }); };
    } else {
      $$('.pic').forEach(card => { const k = card.dataset.k, orig = pics.find(i => i.key === k);
        $('[data-rep]', card).onclick = async ev => { const src = await choosePicture('Replace this picture'); if (!src) return; const alt = $('.alt', card).value.trim();
          busy(ev.currentTarget, async () => { d.img[k] = { src: 'img/' + src, alt }; await saveImg('picture replaced'); toast('Picture replaced. Live within a minute.'); edit(file, tab); }); };
        const o = $('[data-orig]', card); if (o) o.onclick = ev => busy(ev.currentTarget, async () => { delete d.img[k]; await saveImg('original picture restored'); toast('Original picture restored'); edit(file, tab); }); });
      const sa = $('#saveAlt'); if (sa) sa.onclick = ev => { let n = 0; $$('.pic').forEach(card => { const k = card.dataset.k, orig = pics.find(i => i.key === k), v = $('.alt', card).value.trim(), cur = d.img[k];
          const before = cur && typeof cur.alt === 'string' ? cur.alt : orig.alt; if (v === before) return; n++; if (cur) cur.alt = v; else d.img[k] = { alt: v }; });
        if (!n) return toast('Nothing has changed', 'bad'); busy(ev.currentTarget, async () => { await saveImg('picture descriptions'); toast('Descriptions saved'); edit(file, tab); }); };
    }
  }

  // ---------- a page created here ----------
  const inline = s => esc(s).replace(/\*\*(.+?)\*\*/g, '<b>$1</b>').replace(/\[([^\]]+)\]\(((?:https?:\/\/|mailto:|tel:)[^)\s]+|[\w.-]+\.html(?:#[\w-]+)?)\)/g, (m, t, u) => `<a href="${u}"${/^https?:/.test(u) ? ' target="_blank" rel="noopener"' : ''}>${t}</a>`);
  const para = t => String(t || '').trim().split(/\n{2,}/).map(b => { const L = b.split('\n'); return L.every(l => /^\s*[-•]\s+/.test(l)) ? `<ul>${L.map(l => `<li>${inline(l.replace(/^\s*[-•]\s+/, ''))}</li>`).join('')}</ul>` : `<p>${L.map(inline).join('<br>')}</p>`; }).join('');
  const safeHref = h => /^(https?:\/\/|mailto:|tel:|[\w.-]+\.html(#[\w-]+)?$|#)/.test(String(h || '').trim()) ? String(h).trim() : '#';
  function bodyHtml(pg) {
    const blocks = (pg.blocks || []).map(b => {
      if (b.type === 'heading') return b.text ? `<h2>${esc(b.text)}</h2>` : '';
      if (b.type === 'text') return para(b.text);
      if (b.type === 'image') return b.src ? `<figure><img src="img/${esc(b.src)}" alt="${esc(b.alt || '')}" loading="lazy">${b.caption ? `<figcaption>${esc(b.caption)}</figcaption>` : ''}</figure>` : '';
      if (b.type === 'imagetext') return `<div class="two-col">${b.src ? `<img src="img/${esc(b.src)}" alt="${esc(b.alt || '')}" loading="lazy">` : '<span></span>'}<div>${b.heading ? `<h2>${esc(b.heading)}</h2>` : ''}${para(b.text)}</div></div>`;
      if (b.type === 'quote') return b.text ? `<blockquote>${esc(b.text)}${b.by ? `<footer class="small muted" style="font:400 14px var(--sans);margin-top:8px">${esc(b.by)}</footer>` : ''}</blockquote>` : '';
      if (b.type === 'button') return b.label ? `<div class="btns"><a class="btn pri" href="${esc(safeHref(b.href))}"${/^https?:/.test(b.href || '') ? ' target="_blank" rel="noopener"' : ''}>${esc(b.label)}</a></div>` : '';
      return ''; }).join('\n');
    return `<section class="page-hero">${pg.hero ? `<img class="bg" src="img/${esc(pg.hero)}" alt="">` : ''}<div class="wrap">${pg.eyebrow ? `<p class="eyebrow">${esc(pg.eyebrow)}</p>` : ''}<h1>${esc(pg.title)}</h1>${pg.lead ? `<p class="lead">${esc(pg.lead)}</p>` : ''}</div></section>
<section class="sec"><div class="wrap"><div class="cp">${blocks}</div></div></section>`;
  }
  let TPL = null;
  async function pageHtml(pg) { if (!TPL) { const r = await fetch(C.site + 'page-template.html?' + Date.now(), { cache: 'no-store' }); if (!r.ok) throw new Error('The page template couldn’t be loaded. Please try again.'); TPL = await r.text(); }
    return TPL.split('__TITLE__').join(esc(pg.title)).split('__DESC__').join(esc(pg.desc || pg.lead || pg.title)).split('img/__OG__').join('img/' + esc(pg.hero || 'first-tee.jpg')).split('__FILE__').join(pg.slug + '.html').split('<!--HGC-BODY-->').join(bodyHtml(pg)); }
  const BLOCKS = { heading: 'Heading', text: 'Text', image: 'Picture', imagetext: 'Picture and text', quote: 'Quote', button: 'Button' };
  async function custom(slug) {
    const d = await load(), isNew = !slug, orig = isNew ? null : d.custom.find(p => p.slug === slug);
    if (!isNew && !orig) { view.innerHTML = `<div class="empty"><p>That page wasn’t found. <a href="#/pages">Back to pages</a></p></div>`; return; }
    const pg = JSON.parse(JSON.stringify(orig || { title: '', slug: '', desc: '', eyebrow: '', lead: '', hero: '', blocks: [{ type: 'text', text: '' }] }));
    let slugTouched = !isNew, dirty = false;
    const menuInfo = await St.menu().catch(() => null), groups = menuInfo ? menuInfo.menu.groups : [], inMenu = !isNew && groups.find(g => g.items.some(i => i.href === slug + '.html'));
    const draw = () => {
      view.innerHTML = `<a class="back" href="#/pages">${icon('back', 16)} All pages</a>
        <div class="vh"><div><p class="eyebrow">${isNew ? 'New page' : 'Your page · ' + esc(slug) + '.html'}</p><h1>${esc(pg.title || 'New page')}</h1></div>
          <div class="acts">${isNew ? '' : `<a class="btn" href="${C.site}${esc(slug)}.html" target="_blank" rel="noopener">${icon('eye', 16)} View page</a>`}<button class="btn" id="pv">${icon('eye', 16)} Preview</button><button class="btn pri" id="save">${isNew ? 'Create page' : 'Save and publish'}</button></div></div>
        <div class="cols"><div>
          <div class="card"><h3>Page details</h3><div class="form">
            <label class="f"><span class="lt">Page title <span class="req">*</span></span><input class="inp" id="pTitle" value="${esc(pg.title)}" maxlength="80" placeholder="For example, Winter league"></label>
            <label class="f">Web address<span class="slug"><span class="muted">${esc(C.site.replace(/^https?:\/\//, ''))}</span><input class="inp sm" id="pSlug" value="${esc(pg.slug)}" maxlength="60" spellcheck="false"><span class="muted">.html</span></span></label>
            <label class="f"><span class="lt">Small heading above the title <small>optional, for example “The club”</small></span><input class="inp" id="pEyebrow" value="${esc(pg.eyebrow)}" maxlength="40"></label>
            <label class="f"><span class="lt">Introduction <small>shown under the title</small></span><textarea class="inp" id="pLead" rows="2" maxlength="300">${esc(pg.lead)}</textarea></label>
            <label class="f"><span class="lt">Description for search engines <small>one sentence</small></span><input class="inp" id="pDesc" value="${esc(pg.desc)}" maxlength="160"></label>
            <div class="f"><span>Banner picture</span><div class="hero-pick">${pg.hero ? `<img src="${esc(pic(pg.hero))}" alt="">` : '<span class="muted small">No picture: the banner is plain green.</span>'}<span class="acts"><button class="btn sm" id="heroBtn">${pg.hero ? 'Change' : 'Choose a picture'}</button>${pg.hero ? '<button class="btn sm ghost" id="heroX">Remove</button>' : ''}</span></div></div>
          </div></div>
          <div class="card"><div class="card-h"><h3>Page content</h3><span class="small muted">${pg.blocks.length} section${pg.blocks.length === 1 ? '' : 's'}</span></div>
            <div class="blocks">${pg.blocks.map((b, i) => `<div class="blk" data-i="${i}"><div class="blk-h"><span class="tag">${BLOCKS[b.type]}</span><span class="acts"><button class="icon-btn sm" data-mv="-1" ${i ? '' : 'disabled'} aria-label="Move up">↑</button><button class="icon-btn sm" data-mv="1" ${i < pg.blocks.length - 1 ? '' : 'disabled'} aria-label="Move down">↓</button><button class="icon-btn sm" data-rm aria-label="Remove">${icon('x', 16)}</button></span></div>
              ${b.type === 'heading' ? `<input class="inp b-text" value="${esc(b.text || '')}" placeholder="Heading">` : ''}
              ${b.type === 'text' ? `<textarea class="inp b-text" rows="5" placeholder="Write here. Leave a blank line between paragraphs. Start lines with - for a bulleted list.">${esc(b.text || '')}</textarea>` : ''}
              ${b.type === 'image' || b.type === 'imagetext' ? `<div class="hero-pick">${b.src ? `<img src="${esc(pic(b.src))}" alt="">` : '<span class="muted small">No picture chosen yet.</span>'}<span class="acts"><button class="btn sm" data-pic>${b.src ? 'Change picture' : 'Choose a picture'}</button></span></div><input class="inp sm b-alt" value="${esc(b.alt || '')}" placeholder="Describe the picture (for screen readers)">` : ''}
              ${b.type === 'image' ? `<input class="inp sm b-cap" value="${esc(b.caption || '')}" placeholder="Caption (optional)">` : ''}
              ${b.type === 'imagetext' ? `<input class="inp b-head" value="${esc(b.heading || '')}" placeholder="Heading (optional)"><textarea class="inp b-text" rows="4" placeholder="Text beside the picture">${esc(b.text || '')}</textarea>` : ''}
              ${b.type === 'quote' ? `<textarea class="inp b-text" rows="2" placeholder="The quote">${esc(b.text || '')}</textarea><input class="inp sm b-by" value="${esc(b.by || '')}" placeholder="Who said it (optional)">` : ''}
              ${b.type === 'button' ? `<div class="two"><input class="inp b-label" value="${esc(b.label || '')}" placeholder="Button wording, for example Book now"><input class="inp b-href" value="${esc(b.href || '')}" placeholder="Link: a page such as contact.html, or https://…"></div>` : ''}</div>`).join('')}</div>
            <div class="add-blk"><span class="small muted">Add:</span>${Object.entries(BLOCKS).map(([k, t]) => `<button class="btn sm" data-add="${k}">+ ${t}</button>`).join('')}</div>
            <p class="small muted">In text, **double asterisks** make words bold and [words](contact.html) makes a link.</p></div>
        </div><div>
          <div class="card"><h3>In the menu</h3>${isNew ? '<p class="small muted">Create the page first, then you can add it to the menu.</p>' : inMenu ? `<p>This page is in the <b>${esc(inMenu.title)}</b> menu.</p><a class="btn sm" href="#/menu">Change the menu</a>` : `<p class="small muted">This page isn’t in the menu yet. Visitors can only reach it by its web address.</p>
            <div class="form"><label class="f">Menu section<select class="inp" id="mGroup">${groups.map(g => `<option>${esc(g.title)}</option>`).join('')}</select></label><label class="f">Wording in the menu<input class="inp" id="mLabel" value="${esc(pg.title)}"></label><label class="f"><span class="lt">Short description <small>shown under it on computers</small></span><input class="inp" id="mDesc" value="${esc(pg.desc || '')}" maxlength="70"></label><div><button class="btn pri" id="mAdd">Add to menu</button></div></div>`}</div>
          ${isNew ? '' : `<div class="card"><h3>Remove this page</h3><p class="small muted">Takes the page off the website and out of the menu.</p><button class="btn danger" id="del">Remove page</button></div>`}
        </div></div>`;
      bind();
    };
    const read = () => { pg.title = $('#pTitle').value.trim(); pg.slug = slugify($('#pSlug').value); pg.eyebrow = $('#pEyebrow').value.trim(); pg.lead = $('#pLead').value.trim(); pg.desc = $('#pDesc').value.trim();
      $$('.blk').forEach(el => { const b = pg.blocks[+el.dataset.i], v = s => { const x = $(s, el); return x ? x.value.trim() : undefined; };
        if ($('.b-text', el)) b.text = $('.b-text', el).value.replace(/\s+$/, ''); for (const [c, k] of [['.b-alt', 'alt'], ['.b-cap', 'caption'], ['.b-head', 'heading'], ['.b-by', 'by'], ['.b-label', 'label'], ['.b-href', 'href']]) if ($(c, el)) b[k] = v(c); }); };
    const act = fn => async ev => { read(); dirty = true; await fn(ev); draw(); };
    function bind() {
      const t = $('#pTitle'), s = $('#pSlug'); t.oninput = () => { dirty = true; if (!slugTouched) s.value = slugify(t.value); }; s.oninput = () => { slugTouched = true; dirty = true; };
      $('#heroBtn').onclick = act(async () => { const src = await choosePicture('Banner picture'); if (src) pg.hero = src; });
      const hx = $('#heroX'); if (hx) hx.onclick = act(() => { pg.hero = ''; });
      $$('[data-add]').forEach(b => b.onclick = act(() => { pg.blocks.push({ type: b.dataset.add }); }));
      $$('.blk').forEach(el => { const i = +el.dataset.i;
        $$('[data-mv]', el).forEach(b => b.onclick = act(() => { const [x] = pg.blocks.splice(i, 1); pg.blocks.splice(i + +b.dataset.mv, 0, x); }));
        $('[data-rm]', el).onclick = act(() => { pg.blocks.splice(i, 1); });
        const pb = $('[data-pic]', el); if (pb) pb.onclick = act(async () => { const src = await choosePicture(); if (src) pg.blocks[i].src = src; }); });
      $('#pv').onclick = async () => { read(); if (!pg.title) return toast('Give the page a title first', 'bad');
        try { const html = (await pageHtml({ ...pg, slug: pg.slug || 'preview' })).replace(/(href|src)="(?!https?:|#|mailto:|tel:|data:)([^"]*)"/g, (m, a, u) => `${a}="${C.site}${u}"`).replace(/<script[\s\S]*?<\/script>/g, '');
          const withPreviews = Object.entries(previews).reduce((h, [k, v]) => h.split(C.site + 'img/' + k).join(v), html);
          UI.modal({ title: 'Preview: ' + pg.title, wide: true, actions: [], body: `<iframe class="mail-frame page-frame" sandbox title="Page preview"></iframe>`, onOpen: m => { $('iframe', m).srcdoc = withPreviews; } }); } catch (e) { toast(e.message, 'bad'); } };
      $('#save').onclick = ev => { read(); if (!pg.title) return toast('Give the page a title', 'bad'); if (!pg.slug) pg.slug = slugify(pg.title);
        if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(pg.slug) || RESERVED.includes(pg.slug)) return toast('Choose a different web address', 'bad');
        if (d.catalog.pages.some(p => p.file === pg.slug + '.html') || d.custom.some(p => p.slug === pg.slug && p.slug !== slug)) return toast('A page already uses that web address', 'bad');
        for (const b of pg.blocks) if (b.type === 'button' && b.label && safeHref(b.href) === '#') return toast('A button needs a link such as contact.html or https://…', 'bad');
        busy(ev.currentTarget, async () => { if (isNew) pg.created = new Date().toISOString(); const html = await pageHtml(pg); await St.savePage(pg, html, isNew ? null : slug); dirty = false; await load(true);
          toast(isNew ? 'Page created. Live within a minute.' : 'Saved. Live within a minute.'); if (isNew || pg.slug !== slug) location.hash = '#/pages/custom/' + encodeURIComponent(pg.slug); else custom(slug); }, 'Publishing…'); };
      const ma = $('#mAdd'); if (ma) ma.onclick = ev => { const label = $('#mLabel').value.trim() || pg.title; if (dirty) return toast('Save the page first', 'bad');
        busy(ev.currentTarget, async () => { await St.addToMenu($('#mGroup').value, { href: slug + '.html', label, desc: $('#mDesc').value.trim(), hidden: false }); toast('Added to the menu. Live within a minute.'); custom(slug); }); };
      const dl = $('#del'); if (dl) dl.onclick = async ev => { const btn = ev.currentTarget; if (!await UI.confirmBox('Remove this page?', `“${pg.title}” will be taken off the website and out of the menu. This can’t be undone.`, 'Remove page', true)) return;
        busy(btn, async () => { await St.deletePage(slug); await load(true); toast('Page removed'); location.hash = '#/pages'; }); };
    }
    draw();
  }

  return { list, edit, custom, choosePicture };
};
