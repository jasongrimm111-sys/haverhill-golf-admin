/* The club's email design, the same file the email job uses (Haverhill Golf Club data/scripts/email-html.js): copied here so the admin shows emails exactly as they were sent. */
(function () { const module = { exports: {} };
// Haverhill Golf Club branded emails (2026-11-30), in the style of the website: ivory background, crest and name, a course
// photograph, the message in a white card, brass buttons for links, and the club's details in the footer.
// A line "Label: https://…" whose label is listed in BTN becomes a button. Internal alerts to the club have no photograph.
const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const BTN = /^(View your enquiry|View and reply|Reply in the admin|Open the application|Visit the website|Book a tee time)\s*:\s*(https?:\/\/\S+)\s*$/i;
const FONT = "Arial,Helvetica,sans-serif", SERIF = "Georgia,'Times New Roman',serif";
const button = (label, url) => `<table role="presentation" cellpadding="0" cellspacing="0" border="0" style="margin:10px 0 14px"><tr><td style="background:#a8865a"><a href="${esc(url)}" style="display:inline-block;padding:14px 26px;font:600 13px/1.2 ${FONT};letter-spacing:.16em;text-transform:uppercase;color:#ffffff;text-decoration:none">${esc(label)}</a></td></tr></table>`;
const linkify = s => esc(s).replace(/(https?:\/\/[^\s<]+[^\s<.,)])/g, '<a href="$1" style="color:#2b5a40;text-decoration:underline;word-break:break-all">$1</a>');
function bodyHtml(text) {
  return String(text || '').replace(/\r/g, '').trim().split(/\n{2,}/).map(p => {
    const lines = p.split('\n'), m = lines.length === 1 && lines[0].match(BTN);
    if (m) return button(m[1], m[2]);
    // "Label: value" lines (details of an enquiry) become a neat two-column list
    if (lines.length > 1 && lines.every(l => /^[^:]{1,40}:\s+\S/.test(l) && !/https?:/.test(l.split(':')[0]))) return `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:0 0 16px;border-top:1px solid #e6dfcf">${lines.map(l => { const i = l.indexOf(':'); return `<tr><td style="padding:8px 12px 8px 0;border-bottom:1px solid #e6dfcf;font:600 14px/1.5 ${FONT};color:#0e271e;width:40%">${esc(l.slice(0, i))}</td><td style="padding:8px 0;border-bottom:1px solid #e6dfcf;font:400 14px/1.5 ${FONT};color:#1a2420">${linkify(l.slice(i + 1).trim())}</td></tr>`; }).join('')}</table>`;
    return `<p style="margin:0 0 16px;font:400 16px/1.7 ${FONT};color:#1a2420">${lines.map(linkify).join('<br>')}</p>`;
  }).join('');
}
function emailHtml(text, o = {}) {
  const site = (o.site || 'https://haverhill.grimmittgames.com/').replace(/\/?$/, '/'), image = o.internal ? null : (o.image ? site + 'img/email/' + String(o.image).split('/').pop() : null);   // wide 3:1 banner crops (img/email/)
  return `<!doctype html><html lang="en-GB"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="color-scheme" content="light"><title>${esc(o.subject || 'Haverhill Golf Club')}</title></head>
<body style="margin:0;padding:0;background:#f5f1e8">
<div style="display:none;max-height:0;overflow:hidden;opacity:0">${esc(o.preheader || '')}</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background:#f5f1e8"><tr><td align="center" style="padding:30px 14px">
 <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="max-width:600px">
  <tr><td align="center" style="padding:0 0 22px"><a href="${esc(site)}" style="text-decoration:none"><img src="${esc(site)}img/crest.png" width="76" height="76" alt="" style="display:block;border:0;width:76px;height:76px"></a>
   <div style="font:400 24px/1.2 ${SERIF};color:#0e271e;margin-top:10px">Haverhill Golf Club</div><div style="font:600 10px/1.6 ${FONT};letter-spacing:.3em;text-transform:uppercase;color:#a8865a">Suffolk · Est. 1976</div></td></tr>
  <tr><td style="background:#ffffff;border:1px solid #ddd5c4;padding:${image ? '0 0 14px' : '30px 32px 14px'}">
   ${image ? `<img src="${esc(image)}" width="600" height="200" alt="" style="display:block;width:100%;max-width:600px;height:auto;border:0;margin:0 0 28px">` : ''}
   <div style="${image ? 'padding:0 32px' : ''}">${o.heading ? `<h1 style="margin:0 0 16px;font:400 30px/1.2 ${SERIF};color:#0e271e">${esc(o.heading)}</h1>` : ''}${bodyHtml(text)}</div></td></tr>
  <tr><td align="center" style="padding:22px 10px 6px;font:400 13px/1.7 ${FONT};color:#5f6a63">
   <div style="font:600 13px/1.4 ${FONT};color:#0e271e">Haverhill Golf Club</div>
   <div>Coupals Road, Haverhill, Suffolk CB9 7UW</div>
   <div><a href="tel:+441440761951" style="color:#5f6a63;text-decoration:none">01440 761951</a> · <a href="mailto:admin@haverhillgc.co.uk" style="color:#5f6a63;text-decoration:none">admin@haverhillgc.co.uk</a></div>
   <div style="margin-top:6px"><a href="${esc(site)}" style="color:#8f6f45;text-decoration:underline">${esc(site.replace(/^https?:\/\//, '').replace(/\/$/, ''))}</a></div>
   <div style="margin-top:10px;color:#94998f">${o.internal ? 'Sent to the club by the website.' : 'You are receiving this because you contacted Haverhill Golf Club.'}</div></td></tr>
 </table></td></tr></table></body></html>`;
}
module.exports = { emailHtml };
window.HGCEmailHtml = module.exports.emailHtml; })();
