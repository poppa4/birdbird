/* NORDAP – Flow trainer (flows.html). Draw a cockpit flow over your own cockpit photo or PDF, or over one of NORDAP's
   cockpit schematics (flowsac.js), in layers per role (PF/PM, CM1/CM2 or one pilot); watch it play; practise it from memory.
   Storage on this device only: flows in localStorage 'bb-flows', cockpit photos in IndexedDB 'bb-flows' (store 'img'),
   best results in 'bb-flows-best'. Nothing is sent anywhere, except the flow itself when the user shares a link or opens a
   room with a partner (flowsroom.js). */
(function () {
'use strict';
const F = window.BBFLOW, A = window.BBFLOWAC, L = o => LAB.L(o), $ = id => document.getElementById(id);
const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const KEY = 'bb-flows', BEST = 'bb-flows-best';
let FL = [], cur = null, ac = null, mode = 'view', role = null, sel = null, zoom = 1, imgURL = null, imgFor = null, hidden = {}, placing = null, noteMode = false;

/* ---------- storage ---------- */
/* deleted flows are remembered (id -> when) so a flow deleted here does not come back from another device through the account */
const DEL = 'bb-flows-del', gone = () => { try { return JSON.parse(localStorage.getItem(DEL) || '{}') || {}; } catch (e) { return {}; } };
/* pictures kept for a flow (its cockpit photo, the manual's pages) that no other flow uses: removed from the device */
function freePics(gone) { const used = new Set(); FL.forEach(f => { if (f.img && f.img.id) used.add(f.img.id); ((f.src && f.src.pages) || []).forEach(q => used.add(q.id)); });
  gone.forEach(f => { [f.img && f.img.id].concat(((f.src && f.src.pages) || []).map(q => q.id)).forEach(id => { if (id && !used.has(id)) imgDel(id).catch(() => {}); }); }); }
function forget(id) { try { const D = gone(); D[id] = Date.now(); const k = Object.keys(D).sort((a, b) => D[b] - D[a]).slice(0, 300), o = {}; k.forEach(x => o[x] = D[x]); localStorage.setItem(DEL, JSON.stringify(o)); } catch (e) {} }
function load() { try { const D = gone(); FL = (JSON.parse(localStorage.getItem(KEY) || '[]') || []).map(F.clean).filter(Boolean).filter(x => !D[x.id]); } catch (e) { FL = []; } }
let saveT = null; const UNDO = []; let lastSnap = null;
function snap() { lastSnap = cur && !cur.ex && !cur.tmp ? JSON.stringify(cur) : null; }
function undo() { if (!UNDO.length || !cur) { msg(L({ en: 'Nothing to undo.', no: 'Ingenting å angre.' })); return; } const o = F.clean(JSON.parse(UNDO.pop())); if (!o || o.id !== cur.id) return; Object.assign(cur, o); lastSnap = JSON.stringify(cur); sel = null;
  try { localStorage.setItem(KEY, JSON.stringify(FL)); } catch (e) {} bg().then(() => { draw(); panel(); }); msg(L({ en: 'Undone.', no: 'Angret.' })); }
function save() { if (!cur || cur.ex || cur.tmp) { return; } if (lastSnap && lastSnap !== JSON.stringify(Object.assign({}, cur, { upd: JSON.parse(lastSnap).upd }))) { if (Date.now() - (save.u || 0) > 1000) { UNDO.push(lastSnap); if (UNDO.length > 40) UNDO.shift(); } save.u = Date.now(); } cur.upd = Date.now(); lastSnap = JSON.stringify(cur); clearTimeout(saveT); saveT = setTimeout(() => { try { localStorage.setItem(KEY, JSON.stringify(FL)); } catch (e) { msg(L({ en: 'Could not save on this device (storage full?).', no: 'Kunne ikke lagre på denne enheten (lagringen full?).' }), 'err'); } }, 250); }
let DB = null;
function db() { return DB || (DB = new Promise((ok, ko) => { const r = indexedDB.open('bb-flows', 1); r.onupgradeneeded = () => r.result.createObjectStore('img', { keyPath: 'id' }); r.onsuccess = () => ok(r.result); r.onerror = () => ko(r.error); })); }
const tx = (m, f) => db().then(d => new Promise((ok, ko) => { const t = d.transaction('img', m), s = t.objectStore('img'), r = f(s); t.oncomplete = () => ok(r && r.result); t.onerror = () => ko(t.error); }));
const imgPut = o => tx('readwrite', s => s.put(o)), imgGet = id => tx('readonly', s => s.get(id)), imgDel = id => tx('readwrite', s => s.delete(id));

/* ---------- the cockpit picture ---------- */
/* an own picture (or a free-licence photo) with spots the user has named: a cockpit whose named controls are those spots */
const picKey = f => f.ac === 'img' ? (f.img && f.img.id ? 'i:' + f.img.id : '') : A.photo(f.ac) ? 'p:' + f.ac : '';
const own = () => F.ownAc(cur, H(), '');
function marksChanged() { if (ac && ac.own) ac = own(); const k = picKey(cur); if (k && !cur.ex && !cur.tmp) FL.forEach(f => { if (f !== cur && picKey(f) === k) { f.marks = JSON.parse(JSON.stringify(cur.marks || [])); f.steps.forEach(x => { if (x.tg && !F.markFind(f, x.tg)) delete x.tg; }); } }); marksDraw(); }
function marksBorrow() { if (!cur || (cur.marks && cur.marks.length)) return; const k = picKey(cur), o = k && FL.find(f => f !== cur && picKey(f) === k && f.marks && f.marks.length); if (o) cur.marks = JSON.parse(JSON.stringify(o.marks)); }
function marksDraw() { const g = $('mk'); if (!g) return; g.innerHTML = cur && ac && ac.own && mode === 'build' ? (cur.marks || []).map(m => `<circle cx="${m.x}" cy="${m.y}" r="4.5" class="omk"><title>${esc(m.n)}</title></circle>`).join('') : ''; }
const PH = () => cur && A.photo(cur.ac), freeBg = () => cur && (cur.ac === 'img' || !!PH());
const H = () => PH() ? Math.round(1000 * PH().h / PH().w) : cur && cur.ac === 'img' ? Math.round(1000 * ((cur.img && cur.img.h) || 750) / ((cur.img && cur.img.w) || 1000)) : (ac ? ac.h : 1000);
/* picture credit behind a small (i): hover on desktop, tap on touch */
function credit() { const ph = PH(), im = !ph && cur && cur.ac !== 'img' && ac && ac.img && !ac.img.own ? ac.img : null, w = $('fcr'); if (!w) return;
  const lk = c => `<a href="${esc(c.src)}" target="_blank" rel="noopener">${esc(c.by)}</a>, <a href="${esc(c.licUrl)}" target="_blank" rel="noopener">${esc(c.lic)}</a>`;
  const h = ph ? `${L({ en: 'Photo', no: 'Foto' })}: ${lk(ph)}` : im ? `${L({ en: '3D model', no: '3D-modell' })}: ${lk(im)}` : '';
  w.hidden = !h; w.classList.remove('on'); $('fcrb').setAttribute('aria-expanded', 'false'); $('fcrt').innerHTML = h; }
async function bg() { const svg = $('cv'); svg.setAttribute('viewBox', `0 0 1000 ${H()}`); const g = $('bg'); try { await bgIn(svg, g); } finally { credit(); } }
async function bgIn(svg, g) {
  if (!cur) { g.innerHTML = ''; return; }
  const ph = PH(); if (ph) { marksBorrow(); ac = own(); g.innerHTML = `<image href="${ph.file}" x="0" y="0" width="1000" height="${H()}" preserveAspectRatio="none"/><text x="10" y="${H() - 10}" class="phc">${esc(L({ en: 'Photo', no: 'Foto' }) + ': ' + ph.by + ' · ' + ph.lic)}</text>`; return; }
  if (cur.ac !== 'img') { ac = A.get(cur.ac); g.innerHTML = ac ? A.svg(ac) : ''; svg.setAttribute('viewBox', `0 0 1000 ${H()}`);
    // a rendered cockpit shows at once in the small file, then sharpens for zooming in
    if (ac && ac.img && ac.img.hi) { const a = ac, im = new Image(); im.onload = () => { const el = g.querySelector('image'); if (el && ac === a) el.setAttribute('href', a.img.hi); }; im.src = a.img.hi; }
    return; }
  marksBorrow(); ac = own(); const id = cur.img && cur.img.id;
  if (imgFor !== id) { if (imgURL) URL.revokeObjectURL(imgURL); imgURL = null; imgFor = id; if (id) { try { const o = await imgGet(id); if (o && o.blob) imgURL = URL.createObjectURL(o.blob); } catch (e) {} } }
  g.innerHTML = imgURL ? `<image href="${imgURL}" x="0" y="0" width="1000" height="${H()}" preserveAspectRatio="none"/>` :
    `<rect width="1000" height="${H()}" fill="#20262C"/><text x="500" y="${H() / 2 - 10}" text-anchor="middle" class="nophoto">${esc(L({ en: 'No cockpit picture on this device', no: 'Ikke noe cockpitbilde på denne enheten' }))}</text><text x="500" y="${H() / 2 + 22}" text-anchor="middle" class="nophoto s">${esc(L({ en: 'Add your photo or PDF under Cockpit', no: 'Legg til bilde eller PDF under Cockpit' }))}</text>`; }
/* a second (third …) picture goes under the one that is there: overhead, panel and pedestal photos become one sheet.
   Both are drawn at the same width, so the first picture keeps its place and every step and named control stays where it is. */
async function stackPicture(file) { const old = cur.img && await imgGet(cur.img.id); if (!old) return addPicture(file); msg(L({ en: 'Reading the picture…', no: 'Leser bildet …' }));
  try { const name = file.name || 'cockpit', nw = /pdf$/i.test(file.type) || /\.pdf$/i.test(name) ? await pdfPage(file) : await shrink(file);
    const a = await createImageBitmap(old.blob), b = await createImageBitmap(nw.blob), W = Math.min(2400, Math.max(a.width, b.width)), ha = Math.round(a.height * W / a.width), hb = Math.round(b.height * W / b.width);
    if (ha + hb > 9000) { msg(L({ en: 'The sheet would be too tall. Crop the pictures first, or use fewer.', no: 'Arket blir for høyt. Beskjær bildene først, eller bruk færre.' }), 'err'); return; }
    const c = document.createElement('canvas'); c.width = W; c.height = ha + hb; const g = c.getContext('2d'); g.fillStyle = '#111'; g.fillRect(0, 0, W, ha + hb); g.drawImage(a, 0, 0, W, ha); g.drawImage(b, 0, ha, W, hb);
    const blob = await new Promise(r => c.toBlob(r, 'image/jpeg', 0.86)), id = 'img-' + F.uid();
    if (cur.ex) adoptExample(true); await imgPut({ id, blob, w: W, h: ha + hb, name: old.name, at: Date.now() }); const was = cur.img.id;
    FL.forEach(f => { if (f.img && f.img.id === was) f.img = { id, w: W, h: ha + hb, name: old.name }; }); imgDel(was).catch(() => {});
    save(); imgFor = null; await bg(); fit(); draw(); panel(); msg(L({ en: 'Added under the first picture. Your steps have not moved.', no: 'Lagt til under det første bildet. Stegene dine er ikke flyttet.' }), 'ok'); }
  catch (e) { msg(L({ en: 'Could not read that file: ', no: 'Kunne ikke lese filen: ' }) + (e && e.message || e), 'err'); } }
/* turn the picture a quarter clockwise; steps, notes and named controls turn with it */
async function rotatePicture() { const old = cur.img && await imgGet(cur.img.id); if (!old) return; const a = await createImageBitmap(old.blob), c = document.createElement('canvas'); c.width = a.height; c.height = a.width;
  const g = c.getContext('2d'); g.translate(c.width, 0); g.rotate(Math.PI / 2); g.drawImage(a, 0, 0); const blob = await new Promise(r => c.toBlob(r, 'image/jpeg', 0.9)), id = 'img-' + F.uid(), H0 = 1000 * old.h / old.w, k = 1000 / H0;
  const turn = o => { if (o && o.x != null && o.y != null) { const x = (H0 - o.y) * k, y = o.x * k; o.x = Math.round(x * 10) / 10; o.y = Math.round(y * 10) / 10; } };
  if (cur.ex) adoptExample(true); await imgPut({ id, blob, w: c.width, h: c.height, name: old.name, at: Date.now() }); const was = cur.img.id;
  FL.forEach(f => { if (f.img && f.img.id === was) { f.img = { id, w: c.width, h: c.height, name: old.name }; f.steps.forEach(turn); (f.notes || []).forEach(turn); (f.marks || []).forEach(turn); } }); imgDel(was).catch(() => {});
  save(); imgFor = null; await bg(); fit(); draw(); panel(); }
async function addPicture(file) { if (!file) return; msg(L({ en: 'Reading the picture…', no: 'Leser bildet …' }));
  try { let blob, w, h; const name = file.name || 'cockpit';
    if (/pdf$/i.test(file.type) || /\.pdf$/i.test(name)) { ({ blob, w, h } = await pdfPage(file)); } else { ({ blob, w, h } = await shrink(file)); }
    const id = 'img-' + F.uid(); await imgPut({ id, blob, w, h, name, at: Date.now() });
    const old = cur.img && cur.img.id; cur.ac = 'img'; cur.img = { id, w, h, name }; cur.marks = []; cur.steps.forEach(x => { delete x.tg; }); if (old && !FL.some(f => f !== cur && f.img && f.img.id === old)) imgDel(old).catch(() => {});
    if (cur.ex) adoptExample(); save(); imgFor = null; await bg(); fit(); draw(); panel(); msg(L({ en: 'Cockpit picture added. It stays on this device.', no: 'Cockpitbildet er lagt til. Det blir på denne enheten.' }), 'ok'); }
  catch (e) { msg(L({ en: 'Could not read that file: ', no: 'Kunne ikke lese filen: ' }) + (e && e.message || e), 'err'); } }
async function shrink(file) { const bmp = await createImageBitmap(file); const k = Math.min(1, 2400 / Math.max(bmp.width, bmp.height)), w = Math.round(bmp.width * k), h = Math.round(bmp.height * k);
  const c = document.createElement('canvas'); c.width = w; c.height = h; c.getContext('2d').drawImage(bmp, 0, 0, w, h); const blob = await new Promise(r => c.toBlob(r, 'image/jpeg', 0.86)); return { blob, w, h }; }
async function pdfPage(file) { const lib = await import('./vendor/pdfjs/pdf.min.mjs?v=4.10.38'); lib.GlobalWorkerOptions.workerSrc = 'vendor/pdfjs/pdf.worker.min.mjs?v=4.10.38';
  const pdf = await lib.getDocument({ data: await file.arrayBuffer(), isEvalSupported: false }).promise; let n = 1;
  if (pdf.numPages > 1) { const a = prompt(L({ en: `The PDF has ${pdf.numPages} pages. Which page is the cockpit?`, no: `PDF-en har ${pdf.numPages} sider. Hvilken side er cockpiten?` }), '1'); n = Math.min(pdf.numPages, Math.max(1, parseInt(a, 10) || 1)); }
  const pg = await pdf.getPage(n), v0 = pg.getViewport({ scale: 1 }), sc = Math.min(4, 2400 / Math.max(v0.width, v0.height)), v = pg.getViewport({ scale: sc });
  const c = document.createElement('canvas'); c.width = Math.round(v.width); c.height = Math.round(v.height); const cx = c.getContext('2d'); cx.fillStyle = '#fff'; cx.fillRect(0, 0, c.width, c.height);
  await pg.render({ canvasContext: cx, viewport: v }).promise; const blob = await new Promise(r => c.toBlob(r, 'image/jpeg', 0.88)); pdf.destroy(); return { blob, w: c.width, h: c.height }; }

/* ---------- drawing the flow ---------- */
const col = r => (cur.style.col && cur.style.col[r]) || F.COLORS[cur.roles.indexOf(r)] || '#3CCB7F';
const NS = 'http://www.w3.org/2000/svg';
function pathD(a, b) { const mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2, dx = b.x - a.x, dy = b.y - a.y, L0 = Math.hypot(dx, dy) || 1, k = Math.min(40, L0 * 0.12) * (b.bend == null ? 1 : b.bend);
  const cx = mx - dy / L0 * k, cy = my + dx / L0 * k, r = 15 * cur.style.ls, ta = r / L0, tb = 1 - (r + 4) / L0;
  const q = t => [(1 - t) * (1 - t) * a.x + 2 * (1 - t) * t * cx + t * t * b.x, (1 - t) * (1 - t) * a.y + 2 * (1 - t) * t * cy + t * t * b.y];
  const p0 = q(Math.min(.45, ta)), p1 = q(Math.max(.55, tb)); return `M${p0[0].toFixed(1)} ${p0[1].toFixed(1)} Q${cx.toFixed(1)} ${cy.toFixed(1)} ${p1[0].toFixed(1)} ${p1[1].toFixed(1)}`; }
/* draw(o): o.upto = number of steps shown (watch), o.only = set of step ids shown (practise), o.hideAll, o.lines = draw the lines even in view mode */
/* the cockpit stays clean until you ask for the flow: no numbers or path in 'view' until Play, Practise, a tapped step or See the whole flow */
let SHOWALL = false;
function draw(o) { o = o || {}; marksDraw(); if (QD.on) setTimeout(qdBends, 0); const g = $('ov'); if (!cur) { g.innerHTML = ''; return; } if (mode === 'view' && !SHOWALL && !sel && !o.lines) { g.innerHTML = ''; return; } const ls = cur.style.ls, lw = cur.style.lw, out = [];
  const shown = cur.steps.filter((s, i) => (o.upto == null || i < o.upto) && (!o.only || o.only.has(s.id)) && !hidden[s.r] && F.placed(s) && (!o.role || s.r === o.role));
  out.push('<defs>' + cur.roles.map(r => `<marker id="ah-${r}" viewBox="0 0 10 10" refX="7" refY="5" markerWidth="${3.2}" markerHeight="${3.2}" orient="auto-start-reverse"><path d="M0 0L10 5L0 10z" fill="${col(r)}"/></marker>`).join('') + '</defs>');
  if (!o.hideAll) {
    /* no lines when you just look at a flow (view mode): they are drawn only when the flow is played */
    if (mode !== 'view' || o.lines) cur.roles.forEach(r => { const S = shown.filter(s => s.r === r); for (let i = 1; i < S.length; i++) { const last = o.anim && i === S.length - 1 && S[i].id === o.anim;
      out.push(`<path d="${pathD(S[i - 1], S[i])}" fill="none" stroke="#000" stroke-opacity=".45" stroke-width="${lw + 3}" stroke-linecap="round"${last ? ' class="grow"' : ''}/><path d="${pathD(S[i - 1], S[i])}" fill="none" stroke="${col(r)}" stroke-width="${lw}" stroke-linecap="round" marker-end="url(#ah-${r})"${last ? ' class="grow"' : ''}/>`); } });
    shown.forEach(s => { const c = col(s.r), R = 15 * ls, on = sel === s.id, nw = o.anim === s.id, b = F.badge(cur, s), call = s.k === 'call';
      out.push(`<g class="bdg${on ? ' on' : ''}${nw ? ' nw' : ''}" data-s="${s.id}" transform="translate(${s.x} ${s.y})">` + (on ? `<circle r="${R + 7}" fill="none" stroke="#fff" stroke-width="2.5" stroke-dasharray="4 3"/>` : '') +
        (call ? `<rect x="${-R}" y="${-R}" width="${2 * R}" height="${2 * R}" rx="4" fill="${c}" stroke="#0B0F12" stroke-width="2.5"/>` : `<circle r="${R}" fill="${c}" stroke="#0B0F12" stroke-width="2.5"/>`) +
        `<text y="${5.5 * ls}" text-anchor="middle" class="bn" style="font-size:${(b.length > 2 ? 11 : 15) * ls}px">${esc(call ? '☑' : b)}</text>` +
        (cur.style.lab && s.t ? `<text x="${R + 6}" y="${4 * ls}" class="bl" style="font-size:${13 * ls}px">${esc(s.t.slice(0, 40))}</text>` : '') + '</g>'); }); }
  if (mode === 'build' || o.notes || cur.notes.some(n => n.k === 'inop')) cur.notes.forEach(n => { const t = String(n.t || '').split('\n')[0].slice(0, 28) || '…';
    if (n.k === 'inop') { const tt = String(n.t || '').split('\n')[0].slice(0, 22), w = Math.max(54, tt.length * 6.6 + 52); out.push(`<g class="note inop" data-n="${n.id}" transform="translate(${n.x} ${n.y})"><rect x="0" y="0" width="${w}" height="26" rx="3" fill="#D63B3B" stroke="#fff" stroke-width="1.5"/><text x="8" y="17.5" class="ni">INOP</text>${tt ? `<text x="46" y="17.5" class="nt2">${esc(tt)}</text>` : ''}</g>`); return; }
    if (mode !== 'build' && !o.notes) return;
    out.push(`<g class="note" data-n="${n.id}" transform="translate(${n.x} ${n.y})"><rect x="0" y="0" width="${Math.max(70, t.length * 7.2 + 18)}" height="30" rx="3" fill="#FFE27A" stroke="#C9A400"/><text x="9" y="20" class="nt">${esc(t)}</text></g>`); });
  g.innerHTML = out.join(''); }
function ripple(x, y, ok, keep) { const g = $('fx'), c = document.createElementNS(NS, 'circle'); c.setAttribute('cx', x); c.setAttribute('cy', y); c.setAttribute('r', 10); c.setAttribute('class', 'rip ' + (ok === true ? 'ok' : ok === false ? 'bad' : 'hint')); g.appendChild(c); setTimeout(() => c.remove(), keep || 1100); }

/* ---------- zoom ---------- */
/* the smallest zoom shows the whole cockpit in the stage (all panels at once); 1 = the cockpit as wide as the stage */
function fitZ() { const st = $('stage'); if (!st || !st.clientWidth) return 1; const mh = parseFloat(getComputedStyle(st).maxHeight) || st.clientHeight || 800, k = H() / 1000; return Math.max(0.25, Math.min(1, mh / (st.clientWidth * k))); }
function setZoom(z, cx, cy) { const st = $('stage'); zoom = Math.max(fitZ(), Math.min(5, z)); const svg = $('cv'); const fx = cx == null ? st.clientWidth / 2 : cx, fy = cy == null ? st.clientHeight / 2 : cy;
  /* keep the point under the finger (or the centre) where it is: measured on the picture itself, which is centred when it is narrower than the stage */
  const sr = st.getBoundingClientRect(), r0 = svg.getBoundingClientRect(), ux = r0.width ? (sr.left + fx - r0.left) / r0.width : .5, uy = r0.height ? (sr.top + fy - r0.top) / r0.height : .5;
  svg.style.width = (zoom * 100) + '%'; const r1 = svg.getBoundingClientRect();
  st.scrollLeft += (r1.left + ux * r1.width) - (sr.left + fx); st.scrollTop += (r1.top + uy * r1.height) - (sr.top + fy); $('zl').textContent = Math.round(zoom * 100) + ' %'; }
function fit() { setZoom(fitZ()); const st = $('stage'); st.scrollTop = 0; st.scrollLeft = 0; }
/* phone: pinch with two fingers to zoom around the fingers, and pan with them; one finger still scrolls the stage and taps */
function pinch() { const st = $('stage'); let g = null; const two = e => { const [a, b] = e.touches, r = st.getBoundingClientRect(); return { d: Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY), x: (a.clientX + b.clientX) / 2 - r.left, y: (a.clientY + b.clientY) / 2 - r.top }; };
  st.addEventListener('touchstart', e => { if (e.touches.length === 2) { const t = two(e); g = { d: t.d, z: zoom, x: t.x, y: t.y }; SZ.told = true; } }, { passive: true });
  st.addEventListener('touchmove', e => { if (!g || e.touches.length !== 2) return; e.preventDefault(); const t = two(e); setZoom(g.z * t.d / g.d, t.x, t.y); st.scrollLeft -= t.x - g.x; st.scrollTop -= t.y - g.y; g.x = t.x; g.y = t.y; PZ.at = Date.now(); }, { passive: false });
  st.addEventListener('touchend', e => { if (e.touches.length < 2) g = null; }, { passive: true }); }
const PZ = { at: 0 };
/* phone: the cockpit stays on screen (sticky under the site's own sticky bar) while the steps scroll underneath */
function stickTop() { let top = 0; document.querySelectorAll('header,nav,.snav,[class*="sticky"],[class*="jump"]').forEach(e => { if (e.closest('#app')) return; const cs = getComputedStyle(e); if (cs.position === 'sticky' || cs.position === 'fixed') top = Math.max(top, (parseFloat(cs.top) || 0) + e.offsetHeight); }); document.documentElement.style.setProperty('--fstick', Math.min(top, 90) + 'px'); }
/* focus mode: the cockpit fills the screen (with the step bar on top in practice); back with ✕, Esc or the back gesture */
function focusMode(on) { const w = document.querySelector('.fwrap'); on = on == null ? !w.classList.contains('full') : on; if (on === w.classList.contains('full')) return;
  w.classList.toggle('full', on); document.documentElement.classList.toggle('fnoscroll', on); $('zfull').textContent = on ? '✕' : '⛶'; $('zfull').setAttribute('aria-label', on ? L({ en: 'Leave full screen', no: 'Lukk fullskjerm' }) : L({ en: 'Full screen', no: 'Fullskjerm' }));
  if (on) { try { history.pushState({ ffull: 1 }, ''); } catch (e) {} } else if (history.state && history.state.ffull) { try { history.back(); } catch (e) {} }
  requestAnimationFrame(() => setZoom(zoom)); }
addEventListener('keydown', e => { if (e.key === 'Escape' && document.querySelector('.fwrap.full')) focusMode(false); });
addEventListener('popstate', () => { const w = document.querySelector('.fwrap'); if (w && w.classList.contains('full')) { w.classList.remove('full'); document.documentElement.classList.remove('fnoscroll'); $('zfull').textContent = '⛶'; } });

/* ---------- taps on the cockpit ---------- */
const COARSE = matchMedia('(pointer: coarse)').matches;
const tol = () => { const k = $('cv').clientWidth / 1000 || 1; return Math.max(18, (COARSE ? 22 : 14) / k); };
function pt(e) { const svg = $('cv'), p = svg.createSVGPoint(); p.x = e.clientX; p.y = e.clientY; const q = p.matrixTransform(svg.getScreenCTM().inverse()); return { x: Math.round(q.x * 10) / 10, y: Math.round(q.y * 10) / 10 }; }
let drag = null; const SZ = { on: true, told: false }, addN = { v: '', t: 0 };
function onDown(e) { if (mode !== 'build' || !cur) return; const b = e.target.closest('.bdg,.note'); if (!b) return; e.preventDefault(); const p = pt(e);
  drag = { el: b, s: b.dataset.s ? cur.steps.find(s => s.id === b.dataset.s) : null, n: b.dataset.n ? cur.notes.find(n => n.id === b.dataset.n) : null, x0: p.x, y0: p.y, moved: false, id: e.pointerId };
  try { b.setPointerCapture(e.pointerId); } catch (x) {} }
function onMove(e) { if (!drag) return; const p = pt(e), o = drag.s || drag.n; if (!drag.moved && Math.hypot(p.x - drag.x0, p.y - drag.y0) < 4) return;
  if (!drag.moved) { drag.moved = true; drag.ox = o.x; drag.oy = o.y; } o.x = Math.round((drag.ox + p.x - drag.x0) * 10) / 10; o.y = Math.round((drag.oy + p.y - drag.y0) * 10) / 10; if (drag.s) sel = drag.s.id; draw(); }
function onUp(e) { if (!drag) return; const d = drag; drag = null;
  if (d.moved) { if (d.s && ac && ac.own) { const m = d.s.tg && F.markFind(cur, d.s.tg); if (m) { m.x = d.s.x; m.y = d.s.y; marksChanged(); snapAll(); } else { const t = A.hit(ac, d.s.x, d.s.y, 2); if (t) { d.s.tg = t.id; d.s.x = Math.round(t.x + t.w / 2); d.s.y = Math.round(t.y + t.h / 2); if (!d.s.t) d.s.t = t.name; } } } else if (d.s && ac) { const t = A.hit(ac, d.s.x, d.s.y, 4); if (t) { const auto = !d.s.t || d.s.t === (A.byId(ac, d.s.tg) || {}).name; d.s.tg = t.id; d.s.x = Math.round(t.x + t.w / 2); d.s.y = Math.round(t.y + t.h / 2); if (auto) d.s.t = t.name; else taught(d.s, { tg: t.id, x: d.s.x, y: d.s.y }); } else delete d.s.tg; } save(); draw(); panel(); return; }
  if (d.s && QD.on) { role = d.s.r; QD.pend = [d.s.id]; QD.pi = 0; qdPop(d.s.id); qdBar(); return; }
  if (d.s) { sel = sel === d.s.id ? null : d.s.id; role = d.s.r; draw(); panel(true); } else if (d.n) editNote(d.n); }
function onClick(e) { if (QD.on || !cur || drag || Date.now() - PZ.at < 350) return; if (mode === 'build' && e.target.closest('.bdg,.note')) return; const p = pt(e);   // while practising, a badge must not shield the control under it
  const k = $('cv').clientWidth / 1000, tapM = mode === 'practise' || (mode === 'together' && P.on); if (!tapM && mode !== 'build') return;
  if (SZ.on && k < 0.62 && zoom < 1.5 && (!tapM || P.on)) { const st = $('stage'), r = st.getBoundingClientRect(); setZoom(2.4, e.clientX - r.left, e.clientY - r.top); if (!SZ.told) { SZ.told = true; msg(tapM ? L({ en: 'Zoomed in so you can hit the right control: tap again to answer. Pinch or ⤢ to see it all.', no: 'Zoomet inn så du treffer riktig bryter: trykk igjen for å svare. Knip eller ⤢ for å se alt.' }) : L({ en: 'Zoomed in: tap again to place. ⤢ shows the whole cockpit.', no: 'Zoomet inn: trykk igjen for å plassere. ⤢ viser hele cockpiten.' })); } return; }
  if (tapM) return pTap(p);
  if (noteMode) { noteMode = false; const n = { id: F.uid(), x: p.x, y: p.y, t: '' }; cur.notes.push(n); save(); draw(); editNote(n); panel(); return; }
  const t = ac ? A.hit(ac, p.x, p.y, ac.own ? 2 : Math.min(10, tol() / 3)) : null, at = t ? { tg: t.id, x: Math.round(t.x + t.w / 2), y: Math.round(t.y + t.h / 2) } : { tg: undefined, x: p.x, y: p.y };
  if (cur.ex) adoptExample();
  const wait = (sel && cur.steps.find(s => s.id === sel && !F.placed(s) && s.k !== 'event')) || cur.steps.find(s => s.r === role && !F.placed(s) && s.k === 'act');
  if (wait) { Object.assign(wait, at); if (!wait.t && t) wait.t = t.name; sel = wait.id; taught(wait, { tg: at.tg, x: at.x, y: at.y }); flowSel(); }
  else { const s = F.addStep(cur, Object.assign({ r: role, t: t ? t.name : '' }, at)); sel = s.id; }
  if (navigator.vibrate) try { navigator.vibrate(8); } catch (x) {}
  save(); draw(); panel(true); }
function editNote(n) { const t = prompt(L({ en: 'Note on the panel (FCOM reference, limitation, SOP warning). Empty to delete.', no: 'Notat på panelet (FCOM-referanse, begrensning, SOP-advarsel). Tomt for å slette.' }), n.t || '');
  if (t === null) { if (!n.t) { cur.notes = cur.notes.filter(x => x !== n); draw(); } return; } if (!t.trim()) cur.notes = cur.notes.filter(x => x !== n); else n.t = t.trim().slice(0, 400); save(); draw(); }

/* ---------- make your own, the quick way: tap the controls of a NORDAP cockpit in order, or draw one line across them.
   Every control you touch becomes the next step, already named; one tap on ON / OFF / SET… writes the action. ---------- */
const QD = { on: false, stroke: null, ptrs: new Set(), pend: [], pi: 0 };
/* naming the controls yourself is how you learn them, so that is the default; NORDAP can name them for you if you switch it on */
const qdAuto = v => { try { if (v != null) localStorage.setItem('bb-flows-autoname', v ? '1' : '0'); return localStorage.getItem('bb-flows-autoname') === '1'; } catch (e) { return false; } };
const qdNorm = t => String(t || '').toUpperCase().replace(/\b(MODE|SELECTOR|SEL|SWITCH|SW|PB|P\/B|KNOB|BUTTON|LEVER|CONTROL)\b/g, ' ').replace(/[^A-Z0-9]/g, '');
function qdActs(n) { n = String(n || '').toUpperCase();
  if (/FLAP/.test(n)) return ['UP', '1', '2', '3', 'FULL'];
  if (/^IR ?\d|ADIRS|^IR$/.test(n)) return ['NAV', 'ATT', 'OFF'];
  if (/BAT|EXT PWR|GEN|PUMP|PACK|BLEED|X ?BLEED|APU|FUEL|HYD|PTU|CROSSFEED|X FEED/.test(n)) return ['ON', 'OFF', 'AUTO', 'OPEN', 'SHUT'];
  if (/PARK|BRAKE/.test(n) && !/SPEED/.test(n)) return ['SET', 'RELEASE', 'CHECK'];
  if (/GEAR/.test(n)) return ['DOWN', 'UP', 'CHECK'];
  if (/SPEED ?BRAKE|SPOILER|GND SPL/.test(n)) return ['ARM', 'RETRACT', 'CHECK'];
  if (/MODE SEL|IGN|START SEL/.test(n)) return ['IGN/START', 'NORM', 'CRANK'];
  if (/THR|THRUST LEVER|POWER LEVER|CONDITION/.test(n)) return ['IDLE', 'CL', 'FLX', 'TOGA'];
  if (/TCAS|XPDR|ATC|TRANSPONDER/.test(n)) return ['TA/RA', 'STBY', 'AUTO', 'ON'];
  if (/BARO|ALTIM|QNH|STD/.test(n)) return ['SET', 'CROSS-CHECK', 'STD'];
  if (/PROBE|ANTI|ICE|HEAT|WIPER/.test(n)) return ['ON', 'AUTO', 'OFF'];
  if (/LIGHT|BEACON|STROBE|NAV|LAND|LDG|TAXI|LOGO|WING|NOSE|RWY|SEAT ?BELT|SIGNS|NO SMOK|EMER EXIT/.test(n)) return ['ON', 'OFF', 'AUTO'];
  if (/FCU|ALT|HDG|SPD|CRS|V\/S|MCP/.test(n)) return ['SET', 'CHECK', 'PULL', 'PUSH'];
  if (/AP|A\/THR|FD/.test(n)) return ['ON', 'OFF', 'CHECK'];
  return ['ON', 'OFF', 'AUTO', 'SET', 'CHECK', 'ARM']; }
const qdBase = s => { const t = String(s.t || ''), m = t.match(/\s[–-]\s|\s?[–]\s?/); return m ? t.slice(0, m.index) : t; };
function qdNear(p, wide) { if (!ac) return null; const pad = tol() * (wide ? .7 : .25); let t = A.hit(ac, p.x, p.y, pad); if (t && t.whole && !wide) t = null; if (t) return t;
  if (!wide) return null; let best = null, bd = tol() * 1.8;
  A.targets(ac).forEach(o => { if (o.whole) return; const dx = Math.max(o.x - p.x, 0, p.x - o.x - o.w), dy = Math.max(o.y - p.y, 0, p.y - o.y - o.h), d = Math.hypot(dx, dy); if (d < bd) { bd = d; best = o; } }); return best; }
function qdBar() { let b = $('fqdbar'); const w = document.querySelector('.fwrap'); if (!QD.on) { if (b) b.remove(); qdPop(); return; }
  if (!b) { b = document.createElement('div'); b.id = 'fqdbar'; b.className = 'fqdbar'; w.appendChild(b);
    b.addEventListener('click', e => { const t = e.target.closest('button'); if (!t) return;
      if (t.dataset.r) { role = t.dataset.r; qdBar(); panel(); }
      else if (t.dataset.q === 'undo') { undo(); qdPop(); }
      else if (t.dataset.q === 'done') qdDone();
      else if (t.dataset.q === 'write') qdWrite();
      else if (t.dataset.q === 'set') qdSet();
      else if (t.dataset.q === 'auto') { qdAuto(!qdAuto()); qdBar(); msg(qdAuto() ? L({ en: 'NORDAP now names each control you tap. You only pick the action.', no: 'NORDAP navngir nå hver bryter du trykker på. Du velger bare handlingen.' }) : L({ en: 'You name the controls yourself: the best way to learn them. NORDAP tells you what it calls each one.', no: 'Du navngir bryterne selv: den beste måten å lære dem på. NORDAP forteller hva den kaller hver av dem.' })); } }); }
  const n = cur ? cur.steps.length : 0, un = qdUnnamed().length;
  b.innerHTML = `<div class="qr">${(cur ? cur.roles : []).map(r => `<button type="button" data-r="${esc(r)}" aria-pressed="${r === role}" style="--c:${col(r)}"><i></i>${esc(r)}</button>`).join('')}</div>
    <span class="qh">${n ? esc(L({ en: `${n} step${n === 1 ? '' : 's'}${un ? ` · ${un} without a name` : ''}`, no: `${n} steg${un ? ` · ${un} uten navn` : ''}` })) : esc(L({ en: 'Tap the controls in order, or draw across them.', no: 'Trykk på bryterne i rekkefølge, eller tegn over dem.' }))}</span>
    ${n ? `<button type="button" data-q="write" class="qb qwrite">✎ <span class="ql">${esc(un ? L({ en: `Write names (${un})`, no: `Skriv navn (${un})` }) : L({ en: 'Names', no: 'Navn' }))}</span>${un ? `<span class="qc">${un}</span>` : ''}</button>` : ''}<button type="button" data-q="auto" class="qb qauto" role="switch" aria-checked="${qdAuto()}" aria-pressed="${qdAuto()}" title="${esc(L({ en: 'Let NORDAP name the controls you tap', no: 'La NORDAP navngi bryterne du trykker på' }))}"><i></i><span class="ql">${esc(L({ en: 'Auto names', no: 'Autonavn' }))}</span></button><button type="button" data-q="set" class="qb" aria-label="${esc(L({ en: 'Flow settings', no: 'Innstillinger' }))}" title="${esc(L({ en: 'Flow settings', no: 'Innstillinger' }))}">⚙</button><button type="button" data-q="undo" class="qb" aria-label="${esc(L({ en: 'Undo', no: 'Angre' }))}">↶<span class="ql"> ${esc(L({ en: 'Undo', no: 'Angre' }))}</span></button><button type="button" data-q="done" class="qb qdone">✓ ${esc(L({ en: 'Done', no: 'Ferdig' }))}</button>`; }
async function qdStart() { if (!cur) return; stopAll();
  if (cur.ex || cur.tmp) { const acv = cur.ac, nm = cur.name ? L({ en: `My ${cur.name}`, no: `Min ${cur.name}` }) : L({ en: 'My flow', no: 'Min flow' });
    const f = F.newFlow(acv, { roles: cur.rs || 'pfpm', name: nm.slice(0, 80) }); if (cur.phase) f.phase = cur.phase; if (cur.img) f.img = cur.img;
    FL.unshift(f); save(); mode = 'build'; await open(f); }
  QD.on = true; if (!role || !cur.roles.includes(role)) role = cur.roles[0]; setMode('build'); QD.on = true; $('cv').classList.add('qd'); qdBar(); panel(); toStage(); qdTour();
  msg(L({ en: 'Tap the controls in the order you do them, or draw one line across them. Then write the names in the list.' + (matchMedia('(hover:hover)').matches ? ' Q switches PF/PM.' : ''), no: 'Trykk på bryterne i den rekkefølgen du gjør dem, eller tegn én linje over dem. Skriv så navnene i listen.' + (matchMedia('(hover:hover)').matches ? ' Q bytter PF/PM.' : '') })); }
document.addEventListener('keydown', e => { if (!QD.on) return; const typing = /INPUT|TEXTAREA|SELECT/.test((e.target.tagName || ''));
  if (!typing && (e.key === 'q' || e.key === 'Q') && cur && cur.roles.length > 1) { const i = cur.roles.indexOf(role); role = cur.roles[(i + 1) % cur.roles.length]; qdBar(); panel(); e.preventDefault(); }
  else if ((e.metaKey || e.ctrlKey) && (e.key === 'z' || e.key === 'Z') && !typing) { e.preventDefault(); undo(); qdBar(); qdPop(); }
  else if (e.key === 'Escape' && !typing) { qdPop(); QD.place = null; }
  else if (!typing && !e.metaKey && !e.ctrlKey && !e.altKey) { const k = e.key;
    if (k === '+' || k === '=') { e.preventDefault(); setZoom(zoom * 1.3); } else if (k === '-') { e.preventDefault(); setZoom(zoom / 1.3); } else if (k === '0') { e.preventDefault(); fit(); }
    else if (k === 'i' || k === 'I') { QD.place = 'inop'; panel(); msg(L({ en: 'Tap where the INOP sticker goes.', no: 'Trykk der INOP-merket skal stå.' })); }
    else if (k === 't' || k === 'T') { QD.place = 'note'; panel(); msg(L({ en: 'Tap where the note goes.', no: 'Trykk der notatet skal stå.' })); }
    else if ((k === 'Delete' || k === 'Backspace') && QD.hiId) { const s = cur.steps.find(x => x.id === QD.hiId); if (s) { e.preventDefault(); cur.steps = cur.steps.filter(x => x !== s); save(); qdHi(); qdPop(); draw(); panel(); qdBar(); } }
    else if (k === ' ') { e.preventDefault(); QD.space = true; $('cv').classList.add('qpan'); } } });
document.addEventListener('keyup', e => { if (e.key === ' ' && QD.space) { QD.space = false; const c = $('cv'); if (c) c.classList.remove('qpan'); } });
function qdSet() { qdPop(); let d = $('dqset'); if (!d) { d = document.createElement('dialog'); d.className = 'fd'; d.id = 'dqset'; document.body.appendChild(d); }
  const ph = F.PHASES.map(p => `<option value="${p[0]}"${cur.phase === p[0] ? ' selected' : ''}>${esc(LAB.lang === 'no' ? p[2] : p[1])}</option>`).join('');
  d.innerHTML = `<form method="dialog"><h3>${esc(L({ en: 'Flow settings', no: 'Innstillinger for flowen' }))}</h3>
    <label>${esc(L({ en: 'Name', no: 'Navn' }))}<input id="qsn" maxlength="80" value="${esc(cur.name)}"></label>
    <label>${esc(L({ en: 'Phase of flight', no: 'Flyfase' }))}<select id="qsp"><option value="">${esc(L({ en: 'Not set', no: 'Ikke satt' }))}</option>${ph}</select></label>
    <label>${esc(L({ en: 'Roles', no: 'Roller' }))}<select id="qsr"><option value="pfpm"${cur.rs === 'pfpm' ? ' selected' : ''}>PF / PM</option><option value="cm"${cur.rs === 'cm' ? ' selected' : ''}>CM1 / CM2</option><option value="one"${cur.rs === 'one' ? ' selected' : ''}>${esc(L({ en: 'One pilot', no: 'Én pilot' }))}</option></select></label>
    <p class="note" style="margin:0">${esc(L({ en: 'Cockpit, line style and more are in the panel beside the cockpit.', no: 'Cockpit, linjestil og mer finner du i panelet ved siden av cockpiten.' }))}</p>
    <div class="acts"><button class="btn" value="cancel">${esc(L({ en: 'Cancel', no: 'Avbryt' }))}</button><button class="btn pri" value="ok">${esc(L({ en: 'Save', no: 'Lagre' }))}</button></div></form>`;
  d.onclose = () => { if (d.returnValue !== 'ok') return; const set = (id, v, ev) => { const el = $(id); if (el && el.value !== v) { el.value = v; el.dispatchEvent(new Event(ev, { bubbles: true })); } };
    set('fname', $('qsn').value.trim() || cur.name, 'input'); set('fph', $('qsp').value, 'change'); set('frs', $('qsr').value, 'change'); setTimeout(() => { qdBar(); draw(); }, 50); };
  d.returnValue = ''; d.showModal(); }
/* the builder's own panel: one clean list, like FlowDeck's inspector. Type the name straight into the list; drag ⋮⋮ to reorder. */
function qdPanel(p) { const S = cur.steps, un = qdUnnamed().length, ph = cur.phase && F.PHASES.find(x => x[0] === cur.phase);
  const row = (s, i) => { const b = s.k === 'event' ? '⚑' : s.k === 'call' ? '📋' : esc(F.badge(cur, s));
    return `<li class="qli" data-qs="${s.id}" style="--c:${col(s.r)}"><span class="qh2" title="${esc(L({ en: 'Drag to move', no: 'Dra for å flytte' }))}">⋮⋮</span><span class="qbd">${b}</span>`
      + `<input class="qtx" value="${esc(s.t || '')}" maxlength="120" spellcheck="false" autocomplete="off" placeholder="${esc(s.k === 'act' ? L({ en: 'Control – action, e.g. BEACON – ON', no: 'Bryter – handling, f.eks. BEACON – ON' }) : L({ en: 'Text', no: 'Tekst' }))}" aria-label="${esc(L({ en: 'Step', no: 'Steg' }))} ${i + 1}">`
      + `<span class="qrl">${esc(s.r)}</span><button type="button" class="qdel" data-qa="del" aria-label="${esc(L({ en: 'Delete step', no: 'Slett steg' }))}">✕</button>`
      + `<div class="qsubs">${(s.sub || []).map((x, j) => `<div class="qsr"><input class="qsub" data-j="${j}" value="${esc(x)}" maxlength="80" spellcheck="false" placeholder="${esc(L({ en: 'Detail', no: 'Detalj' }))}"><button type="button" class="qdel" data-qa="subdel" data-j="${j}" aria-label="${esc(L({ en: 'Delete detail', no: 'Slett detalj' }))}">✕</button></div>`).join('')}`
      + `<button type="button" class="qadd" data-qa="sub">+ ${esc(L({ en: 'detail', no: 'detalj' }))}</button></div></li>`; };
  p.innerHTML = `<div class="qpn"><div class="qph"><button type="button" class="qnm" data-qa="set"><b>${esc(cur.name)}</b><span>${esc(ph ? (LAB.lang === 'no' ? ph[2] : ph[1]) : L({ en: 'No phase set', no: 'Ingen fase valgt' }))} · ${esc(cur.roles.join(' / '))}</span><i>⚙</i></button></div>
    ${S.length ? `<ol class="qlst">${S.map(row).join('')}</ol>` : `<div class="qempty"><b>${esc(L({ en: 'No steps yet', no: 'Ingen steg ennå' }))}</b><span>${esc(L({ en: 'Tap the first control on the cockpit.', no: 'Trykk på den første bryteren på cockpiten.' }))}</span></div>`}
    ${un ? `<p class="qun">${esc(L({ en: `${un} step${un === 1 ? '' : 's'} without a name: write them in the list, or press ✎ Write names.`, no: `${un} steg uten navn: skriv dem i listen, eller trykk ✎ Skriv navn.` }))}</p>` : ''}
    <div class="qput"><span>${esc(L({ en: 'On the panel:', no: 'På panelet:' }))}</span><button type="button" data-qa="inop" aria-pressed="${QD.place === 'inop'}"><b class="qi">INOP</b> ${esc(L({ en: 'sticker', no: 'merke' }))}</button><button type="button" data-qa="note" aria-pressed="${QD.place === 'note'}">📝 ${esc(L({ en: 'Note', no: 'Notat' }))}</button></div>
    <details class="qadv"><summary>${esc(L({ en: 'More: checklist calls, SOP text, manual, line style, shortcuts', no: 'Mer: sjekklisteoppkall, SOP-tekst, manual, linjestil, hurtigtaster' }))}</summary>
      <p class="qkeys">${esc(L({ en: 'Shortcuts: Q PF/PM · Ctrl/⌘Z undo · + − zoom · 0 whole cockpit · Space + drag to move · I INOP · T note · Delete removes the ringed step. Drag the dot in the middle of a line to curve it; double-tap the dot to straighten it.', no: 'Hurtigtaster: Q PF/PM · Ctrl/⌘Z angre · + − zoom · 0 hele cockpiten · Mellomrom + dra for å flytte · I INOP · T notat · Delete sletter steget med ring. Dra i prikken midt på en linje for å bøye den; dobbelttrykk på prikken for å rette den ut.' }))}</p>
      <p>${esc(L({ en: 'These are in the full editor. Your steps stay as they are.', no: 'Disse ligger i full redigering. Stegene dine blir som de er.' }))}</p><button type="button" class="btn sm" data-qa="full">${esc(L({ en: 'Open the full editor', no: 'Åpne full redigering' }))}</button></details>
    <button type="button" class="btn pri qfin" data-qa="done">✓ ${esc(L({ en: 'Done: save the flow', no: 'Ferdig: lagre flowen' }))}</button></div>`; }
function qdPanelWire() { const p = $('fpanel');
  p.addEventListener('click', e => { if (!QD.on) return; const b = e.target.closest('[data-qa]'), li = e.target.closest('li.qli'); if (!b && !li) return; e.stopPropagation();
    if (b) { const a = b.dataset.qa;
      if (a === 'set') return qdSet(); if (a === 'done') return qdDone(); if (a === 'full') { qdStop(); setMode('build'); msg(L({ en: 'Full editor: every setting for the flow and each step.', no: 'Full redigering: alle innstillinger for flowen og hvert steg.' })); return; }
      if (a === 'del' && li) { const s = cur.steps.find(x => x.id === li.dataset.qs); if (!s) return; cur.steps = cur.steps.filter(x => x !== s); save(); draw(); panel(); qdBar(); qdHi(); return; }
      if (a === 'inop' || a === 'note') { QD.place = QD.place === a ? null : a; panel(); msg(QD.place ? L(a === 'inop' ? { en: 'Tap where the INOP sticker goes.', no: 'Trykk der INOP-merket skal stå.' } : { en: 'Tap where the note goes.', no: 'Trykk der notatet skal stå.' }) : ''); return; }
      if ((a === 'sub' || a === 'subdel') && li) { const s = cur.steps.find(x => x.id === li.dataset.qs); if (!s) return;
        if (a === 'sub') { s.sub = (s.sub || []).concat(['']).slice(0, 8); panel(); const ins = $('fpanel').querySelectorAll(`li.qli[data-qs="${s.id}"] .qsub`); if (ins.length) ins[ins.length - 1].focus(); return; }
        s.sub.splice(+b.dataset.j, 1); if (!s.sub.length) delete s.sub; save(); draw(); panel(); return; } }
    if (li && !e.target.closest('input')) { const s = cur.steps.find(x => x.id === li.dataset.qs); if (s) { qdHi(s); role = s.r; qdBar(); } } }, true);
  p.addEventListener('focusin', e => { if (!QD.on) return; const li = e.target.closest('li.qli'); if (!li) return; const s = cur.steps.find(x => x.id === li.dataset.qs); if (s) qdHi(s); });
  p.addEventListener('input', e => { if (!QD.on || !e.target.classList.contains('qsub')) return; e.stopPropagation(); const li = e.target.closest('li.qli'), s = cur.steps.find(x => x.id === li.dataset.qs); if (!s || !s.sub) return; s.sub[+e.target.dataset.j] = e.target.value.slice(0, 80); save(); }, true);
  p.addEventListener('focusout', e => { if (!QD.on || !e.target.classList.contains('qsub') || e.target.value.trim()) return; const li = e.target.closest('li.qli'), s = li && cur.steps.find(x => x.id === li.dataset.qs); if (!s || !s.sub) return;
    const inp = e.target; setTimeout(() => { if (!inp.isConnected || inp.value.trim() || document.activeElement === inp) return; const j = [...li.querySelectorAll('.qsub')].indexOf(inp); if (j < 0 || !s.sub) return;
      s.sub.splice(j, 1); if (!s.sub.length) delete s.sub; save(); inp.closest('.qsr').remove(); li.querySelectorAll('.qsub').forEach((x, k) => { x.dataset.j = k; x.nextElementSibling.dataset.j = k; }); }, 250); });
  p.addEventListener('input', e => { if (!QD.on || !e.target.classList.contains('qtx')) return; e.stopPropagation(); const li = e.target.closest('li.qli'), s = cur.steps.find(x => x.id === li.dataset.qs); if (!s) return;
    s.t = e.target.value.slice(0, 120); save(); draw(); clearTimeout(qdPanelWire.t); qdPanelWire.t = setTimeout(() => { if (QD.on) qdBar(); }, 300); }, true);
  p.addEventListener('change', e => { if (QD.on && e.target.classList.contains('qtx')) { e.stopPropagation(); const li = e.target.closest('li.qli'), s = cur.steps.find(x => x.id === li.dataset.qs), tg = s && s.tg && ac && A.byId(ac, s.tg), v = e.target.value.trim();
    if (v && tg && !qdAuto()) { const a = qdNorm(qdBase(s)), b2 = qdNorm(tg.name); msg(a && (a === b2 || a.includes(b2)) ? L({ en: `✓ Right: NORDAP calls it ${tg.name}.`, no: `✓ Riktig: NORDAP kaller den ${tg.name}.` }) : L({ en: `Saved as you wrote it. Check: NORDAP calls this control ${tg.name}.`, no: `Lagret slik du skrev. Sjekk: NORDAP kaller denne bryteren ${tg.name}.` })); } } }, true);
  p.addEventListener('keydown', e => { if (QD.on && e.target.classList.contains('qsub') && e.key === 'Enter') { e.preventDefault(); const li = e.target.closest('li.qli'), a = li.querySelector('.qadd'); if (e.target.value.trim()) a.click(); else e.target.blur(); } }, true);
  p.addEventListener('keydown', e => { if (!QD.on || !e.target.classList.contains('qtx') || e.key !== 'Enter') return; e.preventDefault(); e.target.dispatchEvent(new Event('change', { bubbles: true }));
    const all = [...p.querySelectorAll('.qtx')], i = all.indexOf(e.target), n = all[i + (e.shiftKey ? -1 : 1)]; if (n) n.focus(); else e.target.blur(); }, true);
  /* drag ⋮⋮ to reorder */
  let dr = null;
  p.addEventListener('pointerdown', e => { if (!QD.on) return; const h = e.target.closest('.qh2'); if (!h) return; e.preventDefault(); const li = h.closest('li.qli'); dr = { li, id: li.dataset.qs, y0: e.clientY, pid: e.pointerId }; li.classList.add('drag'); try { h.setPointerCapture(e.pointerId); } catch (x) {} }, true);
  p.addEventListener('pointermove', e => { if (!dr || e.pointerId !== dr.pid) return; const ol = dr.li.parentNode, items = [...ol.children].filter(x => x !== dr.li); let before = null;
    for (const it of items) { const r = it.getBoundingClientRect(); if (e.clientY < r.top + r.height / 2) { before = it; break; } } if (before !== dr.li.nextSibling) ol.insertBefore(dr.li, before); }, true);
  const end = e => { if (!dr || e.pointerId !== dr.pid) return; const ids = [...p.querySelectorAll('li.qli')].map(x => x.dataset.qs); const d = dr; dr = null; d.li.classList.remove('drag');
    const map = new Map(cur.steps.map(s => [s.id, s])); const next = ids.map(id => map.get(id)).filter(Boolean); if (next.length === cur.steps.length && next.some((s, i) => s !== cur.steps[i])) { cur.steps = next; save(); draw(); } panel(); };
  p.addEventListener('pointerup', end, true); p.addEventListener('pointercancel', end, true); }
function qdZoomTip(e) { const w = document.querySelector('.fwrap'), r = w.getBoundingClientRect(); let t = $('fqdtip'); if (!t) { t = document.createElement('div'); t.id = 'fqdtip'; t.className = 'fqdtip'; w.appendChild(t); }
  t.hidden = false; t.textContent = L({ en: 'Zoomed in: tap again to place', no: 'Zoomet inn: trykk igjen for å plassere' }); t.style.transform = `translate(${Math.round(e.clientX - r.left)}px,${Math.round(e.clientY - r.top - 50)}px) translate(-50%,0)`; clearTimeout(qdZoomTip.t); qdZoomTip.t = setTimeout(() => { t.hidden = true; }, 2200); }
function qdTour() { try { if (localStorage.getItem('bb-flows-qdtour')) return; } catch (x) { return; } const w = document.querySelector('.fwrap'); if ($('fqdtour')) return;
  const d = document.createElement('div'); d.id = 'fqdtour'; d.className = 'fqdtour';
  d.innerHTML = `<div class="qtc"><h3>${esc(L({ en: 'Make your own flow in three steps', no: 'Lag din egen flow i tre steg' }))}</h3><ol>
    <li><b>${esc(L({ en: 'Tap the controls', no: 'Trykk på bryterne' }))}</b> ${esc(L({ en: 'in the order you do them. Or draw one line across several.', no: 'i den rekkefølgen du gjør dem. Eller tegn én linje over flere.' }))}</li>
    <li><b>${esc(L({ en: 'Write the names', no: 'Skriv navnene' }))}</b> ${esc(L({ en: 'in the list, e.g. BEACON – ON. NORDAP tells you if you got the control right.', no: 'i listen, f.eks. BEACON – ON. NORDAP sier om du traff riktig bryter.' }))}</li>
    <li><b>${esc(L({ en: 'Press Done', no: 'Trykk Ferdig' }))}</b> ${esc(L({ en: 'and play it, practise it, do it from memory.', no: 'og spill den av, øv på den, gjør den fra hukommelsen.' }))}</li></ol>
    <button type="button" class="btn pri">${esc(L({ en: 'Start', no: 'Start' }))}</button></div>`;
  d.querySelector('button').onclick = () => { try { localStorage.setItem('bb-flows-qdtour', '1'); } catch (x) {} d.remove(); }; w.appendChild(d); }
function qdStop() { QD.on = false; QD.stroke = null; QD.pend = []; const c = $('cv'); if (c) c.classList.remove('qd', 'qpan'); const g = $('qdfx'); if (g) g.remove(); const gb = $('qdbend'); if (gb) gb.remove(); QD.place = null; qdHi(); qdBar(); const t = $('fqdtour'); if (t) t.remove(); }
function qdDone() { const n = cur ? cur.steps.length : 0; if (cur) { cur.steps.forEach(x => { if (x.sub) { x.sub = x.sub.filter(t => String(t).trim()); if (!x.sub.length) delete x.sub; } }); save(); } qdStop(); setMode('view'); msg(n ? L({ en: `Saved: ${n} steps. Press Play flow to watch it, then Practise.`, no: `Lagret: ${n} steg. Trykk Play flow for å se den, og så Øv.` }) : ''); }
function qdHi(s) { QD.hiId = s ? s.id : null; let c = $('qdhi'); if (!s) { if (c) c.remove(); return; } if (!c) { c = document.createElementNS(NS, 'circle'); c.id = 'qdhi'; c.setAttribute('class', 'qdhi'); $('fx').appendChild(c); }
  const r = 24 * ((cur && cur.style && cur.style.ls) || 1); c.setAttribute('cx', s.x); c.setAttribute('cy', s.y); c.setAttribute('r', r); c.setAttribute('stroke', col(s.r)); }
function qdPrev(s) { const R = cur.steps.filter(x => x.r === s.r && x.k === 'act' && F.placed(x)), i = R.indexOf(s); return i > 0 ? R[i - 1] : null; }
function qdBends() { let g = $('qdbend'); if (!QD.on || !cur) { if (g) g.remove(); return; } if (!g) { g = document.createElementNS(NS, 'g'); g.id = 'qdbend'; $('fx').appendChild(g); }
  const r = 5.5 * ((cur.style && cur.style.ls) || 1); g.innerHTML = cur.steps.filter(s => s.k === 'act' && F.placed(s)).map(s => { const a = qdPrev(s); if (!a) return '';
    const mx = (a.x + s.x) / 2, my = (a.y + s.y) / 2, dx = s.x - a.x, dy = s.y - a.y, L0 = Math.hypot(dx, dy) || 1, k = Math.min(40, L0 * 0.12) * (s.bend == null ? 1 : s.bend);
    if (L0 < 40) return ''; const cx = mx - dy / L0 * k, cy = my + dx / L0 * k, x = .25 * a.x + .5 * cx + .25 * s.x, y = .25 * a.y + .5 * cy + .25 * s.y;
    return `<circle class="qbend" data-b="${s.id}" cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${r}" fill="#fff" stroke="${col(s.r)}" stroke-width="2"><title>${esc(L({ en: 'Drag to curve the line; double-tap to straighten', no: 'Dra for å bøye linjen; dobbelttrykk for å rette den ut' }))}</title></circle>`; }).join(''); }
function qdFx() { let g = $('qdfx'); if (!g) { g = document.createElementNS(NS, 'g'); g.id = 'qdfx'; $('fx').appendChild(g); } return g; }
function qdPaint() { const g = qdFx(), S = QD.stroke; if (!S) { g.innerHTML = ''; qdTip(); return; } const c = col(role), lw = 4 / Math.max(.3, ($('cv').clientWidth / 1000) || 1);
  g.innerHTML = S.hits.map(t => `<rect x="${t.x}" y="${t.y}" width="${t.w}" height="${t.h}" rx="3" fill="${c}" fill-opacity=".28" stroke="${c}" stroke-width="${lw * .5}"/>`).join('')
    + (S.pts.length > 1 ? `<polyline points="${S.pts.map(p => p.x + ',' + p.y).join(' ')}" fill="none" stroke="${c}" stroke-width="${lw}" stroke-linecap="round" stroke-linejoin="round" opacity=".85"/>` : '')
    + (S.hov ? `<rect x="${S.hov.x}" y="${S.hov.y}" width="${S.hov.w}" height="${S.hov.h}" rx="3" fill="none" stroke="#fff" stroke-width="${lw * .6}"/>` : ''); qdTip(S.hov, S.pts[S.pts.length - 1]); }
function qdTip(t, p) { let e = $('fqdtip'); if (!t || !p) { if (e) e.hidden = true; return; } if (!e) { e = document.createElement('div'); e.id = 'fqdtip'; e.className = 'fqdtip'; document.querySelector('.fwrap').appendChild(e); }
  if (!qdAuto()) { e.hidden = true; return; } const s = qdScr(p.x, p.y); e.hidden = false; e.textContent = t.name; e.style.transform = `translate(${Math.round(s.x)}px,${Math.round(s.y - 46)}px) translate(-50%,0)`; }
function qdScr(x, y) { const svg = $('cv'), m = svg.getScreenCTM(), w = document.querySelector('.fwrap').getBoundingClientRect(); return { x: m.a * x + m.c * y + m.e - w.left, y: m.b * x + m.d * y + m.f - w.top }; }
function qdAdd(t, p) { if (cur.ex) adoptExample(); let s;
  if (t) s = F.addStep(cur, { r: role, t: qdAuto() ? t.name : '', tg: t.id, x: Math.round(t.x + t.w / 2), y: Math.round(t.y + t.h / 2) });
  else s = F.addStep(cur, { r: role, t: '', x: p.x, y: p.y });
  return s; }
function qdDown(e) { if (!QD.on || mode !== 'build' || !cur) return; QD.ptrs.add(e.pointerId); if (QD.ptrs.size > 1) { QD.stroke = null; qdPaint(); return; }
  if (QD.space) { e.preventDefault(); e.stopPropagation(); const st = $('stage'); QD.pan = { id: e.pointerId, x: e.clientX, y: e.clientY, l: st.scrollLeft, t: st.scrollTop }; try { $('cv').setPointerCapture(e.pointerId); } catch (x) {} return; }
  const hb = e.target.closest('.qbend'); if (hb) { e.preventDefault(); e.stopPropagation(); const s = cur.steps.find(x => x.id === hb.dataset.b); if (!s) return;
    const now = Date.now(); if (QD.lastBend && QD.lastBend.id === s.id && now - QD.lastBend.t < 350) { s.bend = 0; save(); draw(); qdBends(); QD.lastBend = null; return; } QD.lastBend = { id: s.id, t: now };
    QD.bend = { id: e.pointerId, s }; try { $('cv').setPointerCapture(e.pointerId); } catch (x) {} return; }
  if (e.target.closest('.bdg,.note')) return; e.preventDefault(); e.stopPropagation(); qdPop();
  const p = pt(e); QD.stroke = { id: e.pointerId, pts: [p], hits: [], hov: qdNear(p, true), moved: 0 }; try { $('cv').setPointerCapture(e.pointerId); } catch (x) {} qdPaint(); }
function qdMove(e) { if (QD.pan && QD.pan.id === e.pointerId) { const st = $('stage'); st.scrollLeft = QD.pan.l - (e.clientX - QD.pan.x); st.scrollTop = QD.pan.t - (e.clientY - QD.pan.y); return; }
  if (QD.bend && QD.bend.id === e.pointerId) { e.preventDefault(); const s = QD.bend.s, i = cur.steps.indexOf(s), a = qdPrev(s); if (!a) return; const p = pt(e), dx = s.x - a.x, dy = s.y - a.y, L0 = Math.hypot(dx, dy) || 1, k0 = Math.min(40, L0 * 0.12) || 1;
    const off = ((p.x - (a.x + s.x) / 2) * (-dy / L0) + (p.y - (a.y + s.y) / 2) * (dx / L0)); s.bend = Math.max(-4, Math.min(4, Math.round(off * 2 / k0 * 100) / 100)); draw(); qdBends(); return; }
  const S = QD.stroke; if (!S || S.id !== e.pointerId) return; e.preventDefault(); const p = pt(e), q = S.pts[S.pts.length - 1];
  S.moved += Math.hypot(p.x - q.x, p.y - q.y); S.pts.push(p);
  if (S.moved > tol() * .6) { if (!S.started) { S.started = 1; const t0 = qdNear(S.pts[0], false); if (t0) S.hits.push(t0); } const t = qdNear(p, false); if (t && (!S.hits.length || S.hits[S.hits.length - 1].id !== t.id)) { S.hits.push(t); if (navigator.vibrate) try { navigator.vibrate(5); } catch (x) {} } S.hov = t; }
  else S.hov = qdNear(p, true); qdPaint(); }
function qdUp(e) { QD.ptrs.delete(e.pointerId); if (QD.pan && QD.pan.id === e.pointerId) { QD.pan = null; return; } if (QD.bend && QD.bend.id === e.pointerId) { QD.bend = null; save(); PZ.at = Date.now(); return; }
  const S = QD.stroke; if (!S || S.id !== e.pointerId) return; QD.stroke = null; e.preventDefault(); PZ.at = Date.now();
  let added = [];
  if (S.moved <= tol() * .6 || !S.hits.length) { const p = S.pts[0], k = $('cv').clientWidth / 1000;
    if (SZ.on && k < 0.62 && zoom < 1.5) { qdPaint(); const st = $('stage'), r = st.getBoundingClientRect(); setZoom(2.4, e.clientX - r.left, e.clientY - r.top); msg(L({ en: 'Zoomed in. Tap the control again to place it. ⤢ shows the whole cockpit.', no: 'Zoomet inn. Trykk på bryteren igjen for å plassere den. ⤢ viser hele cockpiten.' })); qdZoomTip(e); return; }
    if (QD.place) { const k = QD.place; QD.place = null; const n = Object.assign({ id: F.uid(), x: Math.round(p.x), y: Math.round(p.y), t: '' }, k === 'inop' ? { k: 'inop' } : {}); cur.notes.push(n); save(); draw(); panel(); qdPaint();
      if (k === 'note') editNote(n); else { const v = prompt(L({ en: 'What is inoperative? (optional, e.g. PACK 1)', no: 'Hva er ute av drift? (valgfritt, f.eks. PACK 1)' }), ''); if (v) { n.t = v.trim().slice(0, 60); save(); draw(); } } return; }
    const t = qdNear(p, true);
    if (t) added.push(qdAdd(t)); else if (cur.ac === 'img' || (ac && ac.own)) added.push(qdAdd(null, p));
    else { qdPaint(); msg(L({ en: 'No control there: tap on a switch, knob or button.', no: 'Ingen bryter der: trykk på en bryter, et ratt eller en knapp.' })); return; } }
  else S.hits.forEach(t => added.push(qdAdd(t)));
  if (navigator.vibrate) try { navigator.vibrate(10); } catch (x) {}
  sel = null; save(); qdPaint(); draw(); panel(); qdBar();
  if (qdAuto() && added.length === 1) { QD.pend = [added[0].id]; QD.pi = 0; qdPop(QD.pend[0]); }
  else if (added.length > 1) msg(L({ en: `${added.length} steps placed in the order you drew them.`, no: `${added.length} steg plassert i den rekkefølgen du tegnet.` })); }
function qdUnnamed() { return cur ? cur.steps.filter(s => s.k === 'act' && !String(s.t || '').trim()) : []; }
function qdWrite(from) { const S = cur ? cur.steps.filter(s => s.k === 'act') : []; if (!S.length) return; const un = qdUnnamed();
  QD.pend = (un.length ? un : S).map(s => s.id); QD.pi = from ? Math.max(0, QD.pend.indexOf(from)) : 0; qdPop(QD.pend[QD.pi]); }
function qdPop(id) { let e = $('fqdpop'); const s = id && cur && cur.steps.find(x => x.id === id); if (!s) { if (e) e.hidden = true; qdHi(); return; }
  if (!e) { e = document.createElement('div'); e.id = 'fqdpop'; e.className = 'fqdpop'; document.querySelector('.fwrap').appendChild(e);
    e.addEventListener('submit', ev => { ev.preventDefault(); const st = cur.steps.find(x => x.id === e.dataset.s), inp = e.querySelector('.qin'); if (!st || !inp) return; const v = inp.value.trim().slice(0, 120);
      if (v) st.t = v; const tg = st.tg && ac && A.byId(ac, st.tg);
      if (v && tg && !qdAuto()) { const a = qdNorm(qdBase(st)), b2 = qdNorm(tg.name); msg(a && (a === b2 || a.includes(b2)) ? L({ en: `✓ Right: NORDAP calls it ${tg.name}.`, no: `✓ Riktig: NORDAP kaller den ${tg.name}.` }) : L({ en: `Saved as you wrote it. Check: NORDAP calls this control ${tg.name}.`, no: `Lagret slik du skrev. Sjekk: NORDAP kaller denne bryteren ${tg.name}.` })); }
      save(); draw(); panel(); qdBar(); const i = QD.pend.indexOf(st.id); QD.pi = i + 1; qdPop(QD.pend[QD.pi] || null); if (QD.pi >= QD.pend.length && !qdUnnamed().length) msg(L({ en: 'All steps have a name. Press Done, or keep adding.', no: 'Alle stegene har navn. Trykk Ferdig, eller legg til flere.' })); });
    e.addEventListener('keydown', ev => { if (ev.key === 'Tab' && ev.target.classList.contains('qin')) { ev.preventDefault(); const st = cur.steps.find(x => x.id === e.dataset.s); const v = ev.target.value.trim(); if (st && v) { st.t = v.slice(0, 120); save(); draw(); panel(); qdBar(); }
        const i = QD.pend.indexOf(e.dataset.s), j = i + (ev.shiftKey ? -1 : 1); if (j >= 0 && j < QD.pend.length) { QD.pi = j; qdPop(QD.pend[j]); } }
      else if (ev.key === 'Escape') { ev.preventDefault(); qdPop(); } });
    e.addEventListener('click', ev => { const b = ev.target.closest('button'); if (!b || b.type === 'submit') return; const st = cur.steps.find(x => x.id === e.dataset.s); if (!st) return;
      if (b.dataset.add) { const inp = e.querySelector('.qin'); if (inp) { const v = inp.value, i = v.indexOf('–'); inp.value = (i < 0 ? v : v.slice(0, i)).trim() + ' – ' + b.dataset.add; inp.focus(); } return; }
      if (b.dataset.act) { st.t = (qdBase(st) || st.t || '').trim() + ' – ' + b.dataset.act; }
      else if (b.dataset.q === 'txt') { const v = prompt(L({ en: 'What you do here (e.g. BEACON – ON):', no: 'Hva du gjør her (f.eks. BEACON – ON):' }), st.t || ''); if (v === null) return; st.t = v.trim().slice(0, 120); }
      else if (b.dataset.q === 'del') { cur.steps = cur.steps.filter(x => x !== st); QD.pend = QD.pend.filter(x => x !== st.id); save(); draw(); panel(); qdBar(); qdPop(QD.pend[QD.pi] || null); return; }
      else if (b.dataset.q === 'more') { const inp = e.querySelector('.qin'); if (inp && inp.value.trim()) { st.t = inp.value.trim().slice(0, 120); save(); }
        qdPop(); sel = st.id; draw(); panel(true); const li = document.querySelector(`#fpanel li[data-s="${st.id}"]`) || $('fpanel'); li.scrollIntoView({ behavior: 'smooth', block: 'center' });
        msg(L({ en: 'Kind, layer (PF/PM), badge text, wait for and a note are in the list beside the cockpit.', no: 'Type, lag (PF/PM), merketekst, vent på og notat finner du i listen ved siden av cockpiten.' })); return; }
      else if (b.dataset.q === 'skip') {}
      save(); draw(); panel(); const i = QD.pend.indexOf(st.id); QD.pi = i + 1; qdPop(QD.pend[QD.pi] || null); }); }
  const auto = qdAuto(), nm = qdBase(s), more = QD.pend.length > 1 ? `<span class="qn">${QD.pend.indexOf(s.id) + 1}/${QD.pend.length}</span>` : '';
  e.dataset.s = s.id; e.hidden = false; e.style.setProperty('--c', col(s.r)); qdHi(s);
  const acts = auto && nm ? qdActs(nm) : ['ON', 'OFF', 'AUTO', 'SET', 'CHECK', 'ARM'];
  e.innerHTML = auto && nm
    ? `<div class="qt">${more}<b>${esc(nm)}</b><span>${esc(L({ en: 'What do you do?', no: 'Hva gjør du?' }))}</span></div><div class="qa">${acts.map(a => `<button type="button" data-act="${esc(a)}">${esc(a)}</button>`).join('')}<button type="button" data-q="txt">✎ ${esc(L({ en: 'Write', no: 'Skriv' }))}</button></div>`
    : `<div class="qt">${more}<b>${esc(L({ en: 'Which control, and what do you do?', no: 'Hvilken bryter, og hva gjør du?' }))}</b></div>
       <form class="qf"><input type="text" class="qin" maxlength="120" autocomplete="off" autocapitalize="characters" spellcheck="false" placeholder="${esc(L({ en: 'e.g. BEACON – ON', no: 'f.eks. BEACON – ON' }))}" value="${esc(s.t || '')}"><button type="submit" class="qok">${esc(L({ en: 'Save', no: 'Lagre' }))}</button></form>
       <div class="qa qa2"><span>${esc(L({ en: 'Add:', no: 'Legg til:' }))}</span>${acts.map(a => `<button type="button" data-add="${esc(a)}">– ${esc(a)}</button>`).join('')}</div>`;
  e.innerHTML += `<div class="qx"><button type="button" data-q="skip">${esc(QD.pend.length > 1 ? L({ en: 'Next ›', no: 'Neste ›' }) : (auto && nm ? L({ en: 'Name only', no: 'Bare navnet' }) : L({ en: 'Later', no: 'Senere' })))}</button><button type="button" data-q="more">⚙ ${esc(L({ en: 'More for this step', no: 'Mer for dette steget' }))}</button><button type="button" data-q="del">✕ ${esc(L({ en: 'Remove', no: 'Fjern' }))}</button></div>`;
  const inp = e.querySelector('.qin'); if (inp) setTimeout(() => { try { inp.focus({ preventScroll: true }); inp.setSelectionRange(inp.value.length, inp.value.length); } catch (x) {} }, 30);
  const w = document.querySelector('.fwrap').getBoundingClientRect(), sp = qdScr(s.x, s.y), pw = Math.min(330, w.width - 16);
  e.style.width = pw + 'px'; let x = Math.max(8, Math.min(w.width - pw - 8, sp.x - pw / 2)), y = sp.y + 26; const ph = e.offsetHeight || 120;
  if (y + ph > w.height - 50) y = Math.max(54, sp.y - ph - 26); e.style.transform = `translate(${Math.round(x)}px,${Math.round(y)}px)`; }

/* ---------- panels ---------- */
function msg(t, k) { const m = $('fmsg'); m.textContent = t || ''; m.className = 'fmsg' + (k ? ' ' + k : ''); if (t && k !== 'err') { clearTimeout(msg.t); msg.t = setTimeout(() => { if (m.textContent === t) m.textContent = ''; }, 5000); } }
/* An example is never changed. Working on it starts your own flow: building on the cockpit (tap, add, paste the SOP, new picture)
   starts an empty one on the same cockpit, so you never inherit our order; changing an example step copies the example. */
function adoptExample(copy) { const c = F.clean(JSON.parse(JSON.stringify(cur))); c.id = F.uid(); delete c.ex;
  if (copy) c.name = L({ en: 'My copy', no: 'Min kopi' }) + ' · ' + cur.name.replace(/^Example: /, '');
  else { c.steps = []; c.notes = []; c.name = L({ en: 'My flow', no: 'Min flow' }) + ' · ' + ((A.get(c.ac) || A.photo(c.ac) || {}).name || ''); }
  FL.unshift(c); cur = c; UNDO.length = 0; snap(); flowSel(); try { localStorage.setItem('bb-flows-last', c.id); } catch (e) {}
  msg(copy ? L({ en: 'Copied to My flows. Change it as you like; the example stays as it was.', no: 'Kopiert til Mine flows. Endre den som du vil; eksempelet er uendret.' }) : L({ en: 'Your own flow is started on this cockpit, empty. The example is still in the list.', no: 'Din egen flow er startet på denne cockpiten, tom. Eksempelet ligger fortsatt i listen.' }), 'ok'); }
function myAc() { let v = ''; try { v = localStorage.getItem('bb-flows-ac') || ''; } catch (e) {} return A.get(v) ? v : 'a320'; }
const acKey = f => !f ? myAc() : f.ac === 'img' ? 'img' : A.get(f.ac) ? f.ac : (A.photo(f.ac) || {}).ac || myAc();
function flowSel() { const s = $('fsel'), S = acKey(cur), mineS = FL.filter(f => acKey(f) === S), exO = a => `<option value="ex:${a.id}">${esc(a.name)} · ${L({ en: 'example', no: 'eksempel' })}</option>`;
  // quick start: aircraft, flow, Practise. The flow list holds NORDAP's flows phase by phase, then yours, then the example
  const lab = L({ en: 'Aircraft', no: 'Fly' }), sac = $('sac'), no = document.documentElement.lang === 'nb'; $('fstart').hidden = false;
  sac.setAttribute('aria-label', lab); sac.innerHTML = acOpts(S) + (FL.some(f => f.ac === 'img') ? `<optgroup label="${esc(L({ en: 'Your own', no: 'Dine egne' }))}"><option value="img"${S === 'img' ? ' selected' : ''}>${esc(L({ en: 'Own pictures', no: 'Egne bilder' }))}</option></optgroup>` : ''); sac.value = S;
  const stdS = S === 'img' ? [] : F.stdList().filter(x => x.ac === S);
  const exA = (S === 'img' ? [] : [A.get(S)]).concat(cur && cur.ex && cur.ac !== S ? [A.get(cur.ac) || A.photo(cur.ac)] : []).filter(Boolean);
  const exH = exA.length ? `<optgroup label="${esc(L({ en: 'Example (not an SOP)', no: 'Eksempel (ikke SOP)' }))}">` + exA.map(exO).join('') + '</optgroup>' : '';
  const waits = f => f.steps.filter(x => x.k === 'act' && !F.placed(x)).length, opt = f => `<option value="${f.id}">${isDue(f) ? '● ' : ''}${waits(f) ? '◌ ' : ''}${esc(f.name)}${waits(f) ? ' (' + waits(f) + ' ' + esc(L({ en: 'to place', no: 'å plassere' })) + ')' : ''}${f.ac !== 'img' && (A.get(f.ac) || A.photo(f.ac)) && !f.name.includes((A.get(f.ac) || A.photo(f.ac)).name) ? ' · ' + esc((A.get(f.ac) || A.photo(f.ac)).name) : ''}</option>`, mine = L({ en: 'My flows', no: 'Mine flows' });
  // flows with a flight phase are listed phase by phase, in the order of a flight; the rest under "My flows"
  const grp = (label, list) => list.length ? `<optgroup label="${esc(label)}">` + list.map(opt).join('') + '</optgroup>' : '';
  const stdO = F.PHASES.map(p => { const l = stdS.filter(x => x.phase === p[0]); return l.length ? `<optgroup label="NORDAP · ${esc(L({ en: p[1], no: p[2] }))}">` + l.map(x => `<option value="std:${x.id}">${esc(x.name[no ? 'no' : 'en'])}</option>`).join('') + '</optgroup>' : ''; }).join('');
  s.innerHTML = stdO + grp(mine, mineS.filter(f => !f.phase)) + F.PHASES.map(p => grp(mine + ' · ' + L({ en: p[1], no: p[2] }), mineS.filter(f => f.phase === p[0]))).join('') +
    exH;
  /* the flight phase as a dropdown, the flows of that phase in the Flow dropdown (NORDAP's first, then yours) */
  const G = F.PHASES.map(p => ({ k: p[0], label: L({ en: p[1], no: p[2] }), items: stdS.filter(x => x.phase === p[0]).map(x => `<option value="std:${x.id}">${esc(short(x.name[no ? 'no' : 'en'], L({ en: p[1], no: p[2] })))}</option>`).concat(mineS.filter(f => f.phase === p[0]).map(opt)), vals: stdS.filter(x => x.phase === p[0]).map(x => 'std:' + x.id).concat(mineS.filter(f => f.phase === p[0]).map(f => f.id)) }))
    .concat([{ k: 'mine', label: mine, items: mineS.filter(f => !f.phase).map(opt), vals: mineS.filter(f => !f.phase).map(f => f.id) }, { k: 'ex', label: L({ en: 'Example (not an SOP)', no: 'Eksempel (ikke SOP)' }), items: exA.map(exO), vals: exA.map(a => 'ex:' + a.id) }]).filter(g => g.vals.length);
  const curV = cur ? (cur.std ? 'std:' + cur.std : cur.ex ? 'ex:' + cur.ac : cur.id) : '', g0 = G.find(g => g.vals.includes(curV)) || G[0];
  const ps = $('fphs'); ps.innerHTML = G.map(g => `<option value="${g.k}">${esc(g.label)}</option>`).join(''); if (g0) ps.value = g0.k; ps._G = G;
  s.innerHTML = g0 ? g0.items.join('') : ''; s.value = curV; const bar = $('fphase'); if (bar) bar.remove(); }
/* the flight as a timeline: every flow of this aircraft under its phase, in the order of a flight, with its step count and
   the open one marked; abnormal and memory items last. One tap opens a flow. The short starter is marked "Start here". */
const short = (n, ph) => { const t = n.split(' · '); return t.length > 1 && ph.toLowerCase().startsWith(t[0].toLowerCase().slice(0, 12)) ? t.slice(1).join(' · ').replace(/^./, c => c.toUpperCase()) : n; };
function phaseBar(stdS, mineS, no) { let bar = $('fphase'); if (!bar) { bar = document.createElement('nav'); bar.id = 'fphase'; bar.className = 'fph'; document.querySelector('.ftop').after(bar);
    bar.addEventListener('click', async e => { const b = e.target.closest('button[data-v]'); if (!b) return; const v = b.dataset.v;
      /* a flow picked on the timeline only opens (ready at its first step); it plays when you press Play */
      await open(v.startsWith('std:') ? stdGet(v.slice(4)) : v.startsWith('ex:') ? F.example(v.slice(3), A) : FL.find(f => f.id === v)); }); }
  bar.setAttribute('aria-label', L({ en: 'Flows through the flight', no: 'Flows gjennom flygingen' }));
  const st = stdS.length ? starter(stdS[0].ac) : null, curV = cur ? (cur.std ? 'std:' + cur.std : cur.ex ? 'ex:' + cur.ac : cur.id) : '';
  const chip = (v, name, n, extra) => `<button type="button" data-v="${esc(v)}"${v === curV ? ' aria-current="true"' : ''}>${extra || ''}<span>${esc(name)}</span><i>${n}</i></button>`;
  const cols = F.PHASES.map(p => { const S = stdS.filter(x => x.phase === p[0]), M = mineS.filter(f => f.phase === p[0]); if (!S.length && !M.length) return '';
    return `<li class="${p[0] === 'abn' ? 'abn' : ''}"><b>${esc(L({ en: p[1], no: p[2] }))}</b>` + S.map(x => chip('std:' + x.id, short(x.name[no ? 'no' : 'en'], L({ en: p[1], no: p[2] })), x.n, st && x.id === st.id ? `<em>${esc(L({ en: 'Start here', no: 'Start her' }))}</em>` : '')).join('') + M.map(f => chip(f.id, f.name, f.steps.length, `<em class="me">${esc(L({ en: 'Mine', no: 'Min' }))}</em>`)).join('') + '</li>'; }).join('');
  bar.hidden = !cols; bar.innerHTML = cols ? `<ol>${cols}</ol>` : ''; $('fstart').classList.toggle('tl', !!cols && !mineS.some(f => !f.phase));
  const on = bar.querySelector('[aria-current]'); if (on) { const li = on.closest('li'), ol = bar.querySelector('ol'); if (li && ol && (li.offsetLeft < ol.scrollLeft || li.offsetLeft + li.offsetWidth > ol.scrollLeft + ol.clientWidth)) ol.scrollLeft = li.offsetLeft - 12; } }
const phIx = p => { const i = F.PHASES.findIndex(x => x[0] === p); return i < 0 ? 99 : i; }, phN = p => { const x = F.PHASES.find(y => y[0] === p); return x ? L({ en: x[1], no: x[2] }) : ''; };
/* a NORDAP flow opens as read-only, like an example: practise it at once; Build offers a copy to change */
/* the flow a first visit opens: a short one everybody knows (before take-off, 6-8 steps), not the long cockpit preparation
   at the top of the list; the long ones are a tap away in the flow list */
function starter(acId) { const L_ = F.stdList().filter(y => y.ac === acId); return ['bto', 'bps', 'start', 'ast'].map(k => L_.find(y => y.id.endsWith(':' + k) && y.n <= 12)).find(Boolean) || L_.slice().sort((a, b) => a.n - b.n)[0]; }
function stdGet(id) { const S = F.stdList().find(x => x.id === id), f = S && F.stdFlow(id, A, document.documentElement.lang === 'nb'); if (!f) return null; f.ex = true; f.std = id; f.stdSrc = S.src; return f; }
async function quick(f) { if (!f) return; if (f !== cur) await open(f); if (mode !== 'practise') setMode('practise'); let k = 'flow'; try { k = localStorage.getItem('bb-flows-lvl') || 'flow'; } catch (e) {} pStart(['flow', 'draw', 'exam'].includes(k) ? k : 'flow'); toStage(); }
async function open(f) { SHOWALL = false; if (QD.on && f !== cur) qdStop(); stopAll(); W.i = 0; W.done = false; W.cur = null; cur = f; try { if (f && A.get(f.ac)) localStorage.setItem('bb-flows-ac', f.ac); } catch (e) {} UNDO.length = 0; snap(); sel = null; placing = null; hidden = {}; role = f ? f.roles[0] : null; imgFor = null; await bg(); if (f && ac) { const B = JSON.stringify(f.steps.map(s => [s.x, s.y])); snapAll(); if (B !== JSON.stringify(f.steps.map(s => [s.x, s.y]))) save(); } fit(); draw(); flowSel(); panel(); setMode(mode);
  try { localStorage.setItem('bb-flows-last', f ? (f.std ? 'std:' + f.std : f.ex ? 'ex:' + f.ac : f.id) : ''); if (f && A.get(f.ac)) localStorage.setItem('bb-flows-ac', f.ac); } catch (e) {} startHint(); }
function stepRow(s) { const other = cur.steps.filter(x => x.r !== s.r && x.k !== 'event'), i = cur.steps.indexOf(s);
  return `<li class="fs${sel === s.id ? ' on' : ''}${F.placed(s) || s.k !== 'act' ? '' : ' unp'}" data-s="${s.id}" style="--c:${col(s.r)}">` +
    `<span class="fbdg${s.k === 'call' ? ' call' : s.k === 'event' ? ' ev' : ''}">${s.k === 'event' ? '⚑' : esc(F.badge(cur, s))}</span>` +
    `<input class="ft" value="${esc(s.t)}" placeholder="${esc(F.placed(s) || s.k === 'event' ? L({ en: 'What to do, e.g. BAT 1+2 – ON', no: 'Hva du gjør, f.eks. BAT 1+2 – ON' }) : L({ en: 'Tap the cockpit to place it', no: 'Trykk i cockpiten for å plassere' }))}" aria-label="${esc(L({ en: 'Step text', no: 'Stegtekst' }))}">` +
    `<button class="fi" data-a="up" title="${esc(L({ en: 'Earlier', no: 'Tidligere' }))}">↑</button><button class="fi" data-a="dn" title="${esc(L({ en: 'Later', no: 'Senere' }))}">↓</button><button class="fi" data-a="more" title="${esc(L({ en: 'More', no: 'Mer' }))}" aria-expanded="${sel === s.id}">⋯</button>` +
    (sel === s.id ? `<div class="fmore"><label>${L({ en: 'Kind', no: 'Type' })} <select data-f="k"><option value="act"${s.k === 'act' ? ' selected' : ''}>${L({ en: 'Action on a control', no: 'Handling på en bryter' })}</option><option value="call"${s.k === 'call' ? ' selected' : ''}>${L({ en: 'Call: checklist or callout', no: 'Kall: sjekkliste eller callout' })}</option><option value="event"${s.k === 'event' ? ' selected' : ''}>${L({ en: 'Check or event, no control (doors, passengers, ATC clearance)', no: 'Sjekk eller hendelse, ingen bryter (dører, passasjerer, ATC-klarering)' })}</option></select></label>` +
      `<label>${L({ en: 'Badge text', no: 'Merketekst' })} <input data-f="b" maxlength="6" value="${esc(s.b || '')}" placeholder="${esc(F.badge(cur, Object.assign({}, s, { b: '' })))}" style="width:70px"></label>` +
      (ac && ac.own && s.k === 'act' && F.placed(s) ? `<label class="fwide">${L({ en: 'Name of this control (optional)', no: 'Navn på denne bryteren (valgfritt)' })} <input data-f="mk" maxlength="60" list="ftlist" value="${esc(s.tg || '')}" placeholder="${esc(L({ en: 'e.g. BAT 1', no: 'f.eks. BAT 1' }))}" autocomplete="off"><small>${L({ en: 'Name it once. After that you can add it by name, a tap on it snaps to it, and you can drill it under Practise.', no: 'Gi den navn én gang. Da kan du legge den til etter navn, et trykk på den fester seg, og du kan drille den under Øv.' })}</small></label>` : '') +
      (cur.roles.length > 1 ? `<label>${L({ en: 'Wait for', no: 'Vent på' })} <select data-f="after"><option value="">${L({ en: 'nothing', no: 'ingenting' })}</option>${other.map(x => `<option value="${x.id}"${s.after === x.id ? ' selected' : ''}>${esc(x.r + ' ' + F.badge(cur, x) + ' ' + (x.t || '').slice(0, 30))}</option>`).join('')}</select></label>` : '') +
      (cur.roles.length > 1 ? `<label>${L({ en: 'Layer', no: 'Lag' })} <select data-f="r">${cur.roles.map(r => `<option${r === s.r ? ' selected' : ''}>${r}</option>`).join('')}</select></label>` : '') +
      `<label class="fwide">${L({ en: 'Note (reference, limitation)', no: 'Notat (referanse, begrensning)' })} <input data-f="n" value="${esc(s.n || '')}" maxlength="400"></label>` +
      `<div class="fmb">${F.placed(s) ? `<button class="btn sm" data-a="unplace">${L({ en: 'Place again', no: 'Plasser på nytt' })}</button>` : ''}<button class="btn sm warn" data-a="del">${L({ en: 'Delete step', no: 'Slett steg' })}</button></div></div>` : '') + '</li>'; }
function stepSync() { const k = mode === 'practise' ? (P.kind === 'draw' ? 3 : 2) : mode === 'watch' ? 1 : 0;
  document.querySelectorAll('.fsteps3 button[data-step]').forEach(b => b.setAttribute('aria-pressed', String(+b.dataset.step === k))); }
function panel(scroll) { modeHint(); stepSync(); const p = $('fpanel'); $('app').classList.toggle('pon', !!P.on || W.on); $('fextag').hidden = !cur || !cur.ex; if (cur) $('fextag').textContent = cur.std ? L({ en: 'NORDAP · not an SOP', no: 'NORDAP · ikke en SOP' }) : L({ en: 'Example · not an SOP', no: 'Eksempel · ikke en SOP' }); if (!cur) { p.innerHTML = ''; return; } const ex = cur.ex; 
  const cockpitOpts = `<option value="img"${cur.ac === 'img' ? ' selected' : ''}>${esc(L({ en: 'My own photo or PDF', no: 'Mitt eget bilde eller PDF' }))}${cur.img && cur.img.name ? ' (' + esc(cur.img.name.slice(0, 24)) + ')' : ''}</option>` + `<optgroup label="${esc(L({ en: 'Real photos (free licence)', no: 'Ekte foto (fri lisens)' }))}">` + A.photos.map(a => `<option value="${a.id}"${cur.ac === a.id ? ' selected' : ''}>${esc(a.name)} · ${esc(L({ en: 'photo', no: 'foto' }))}</option>`).join('') + '</optgroup>' + acOpts(cur.ac);
  if (mode === 'build' && QD.on) { qdPanel(p); return; }
  if (mode === 'build') {
    const R = cur.roles, unp = cur.steps.filter(s => s.r === role && !F.placed(s) && s.k === 'act').length;
    const names = ac ? A.targets(ac).map(t => t.whole ? t.name : t.name + ' · ' + t.panel) : [];
    const acN = ac ? ac.name.replace(/^(Airbus|Beechcraft|Piper|Diamond|Cessna|Boeing) /, '') : PH() ? PH().name : 'NORDAP', phs = A.photos.filter(x => x.ac === (ac ? ac.id : (PH() || {}).ac));
    const cardsH = ex ? `<div class="fsg">` +
      `<button class="fsb pri" id="sbird"><i>✈</i><span><b>${L({ en: `On the ${acN} cockpit`, no: `På ${acN}-cockpiten` })}</b><small>${L({ en: 'Empty flow. Tap the controls in your order.', no: 'Tom flow. Trykk bryterne i din rekkefølge.' })}</small></span></button>` +
      `<button class="fsb" id="spdf"><i>📘</i><span><b>${L({ en: 'From your manual (PDF)', no: 'Fra manualen din (PDF)' })}</b><small>${L({ en: 'Upload the whole FCTM or SOP, or drop it on the page. NORDAP finds the flows and places them.', no: 'Last opp hele FCTM-en eller SOP-en, eller slipp den på siden. NORDAP finner flowene og plasserer dem.' })}</small></span></button>` +
      `<button class="fsb" id="sown"><i>📷</i><span><b>${L({ en: 'On your own photo or PDF', no: 'På ditt eget bilde eller PDF' })}</b><small>${L({ en: 'From your airline’s manual. Stays on this device.', no: 'Fra flyselskapets manual. Blir på denne enheten.' })}</small></span></button>` +
      (phs.length ? `<button class="fsb" id="sphoto"><i>🖼</i><span><b>${L({ en: 'On a real photo of the flight deck', no: 'På et ekte foto av cockpiten' })}</b><small>${L({ en: 'Empty flow on a free-licence photo', no: 'Tom flow på et fritt lisensiert foto' })}</small></span></button>` : '') +
      `<button class="fsb" id="slib"><i>👥</i><span><b>${L({ en: 'Flow library', no: 'Flow-bibliotek' })}</b><small>${L({ en: 'Ready-made flows from the handbook checklist, and flows from other pilots. Not an SOP.', no: 'Ferdige flows fra håndbok-sjekklisten, og flows fra andre piloter. Ikke en SOP.' })}</small></span></button>` +
      `</div>` : '';
    p.innerHTML = (ex && cur.std ? `<div class="fexnote"><b>${L({ en: 'NORDAP flow, not an SOP.', no: 'NORDAP-flow, ikke en SOP.' })}</b> ${L({ en: 'From: ', no: 'Fra: ' })}${esc(cur.stdSrc || '')}. ${L({ en: 'Your operator’s flow may differ. To change it, make a copy:', no: 'Operatørens flow kan være annerledes. For å endre den, lag en kopi:' })}<div class="frow"><button class="btn sm pri" id="fcopy">${L({ en: 'Copy and change it', no: 'Kopier og endre den' })}</button></div>${cardsH}</div>` : ex ? `<div class="fexnote"><b>${L({ en: 'Example, not an SOP.', no: 'Eksempel, ikke en SOP.' })}</b> ${L({ en: 'It shows how the trainer works. Your airline’s flow will differ, so make your own:', no: 'Det viser hvordan treneren virker. Flyselskapets flow vil være annerledes, så lag din egen:' })}${cardsH}<div class="frow"><button class="btn sm" id="fcopy">${L({ en: 'Copy the example and change it', no: 'Kopier eksempelet og endre det' })}</button></div></div>` : '') +
      `<div class="frow"><label class="grow">${L({ en: 'Name', no: 'Navn' })}<input id="fname" value="${esc(cur.name)}" maxlength="80"></label><label class="grow">${L({ en: 'Cockpit', no: 'Cockpit' })}<select id="fac">${cockpitOpts}</select></label></div>` +
      `<div class="frow"><label class="grow">${L({ en: 'Flight phase (optional)', no: 'Flyfase (valgfritt)' })}<select id="fph"><option value="">${L({ en: 'Not set', no: 'Ikke satt' })}</option>${F.PHASES.map(p => `<option value="${p[0]}"${cur.phase === p[0] ? ' selected' : ''}>${esc(L({ en: p[1], no: p[2] }))}</option>`).join('')}</select></label></div>` +
      '' +
      `<div class="frow"><label class="btn sm ffile${cur.ac === 'img' ? ' pri' : ''}">${cur.ac === 'img' ? L({ en: cur.img ? 'Change photo or PDF…' : 'Upload cockpit photo or PDF…', no: cur.img ? 'Bytt bilde eller PDF …' : 'Last opp cockpitbilde eller PDF …' }) : L({ en: 'Use my own photo or PDF instead…', no: 'Bruk mitt eget bilde eller PDF i stedet …' })}<input type="file" id="fimg" accept="image/*,application/pdf,.pdf" hidden></label>` +
      (cur.ac === 'img' && cur.img ? `<label class="btn sm ffile">${L({ en: 'Add a picture below…', no: 'Legg til et bilde under …' })}<input type="file" id="fimg2" accept="image/*,application/pdf,.pdf" hidden></label><button class="btn sm" id="frot" title="${esc(L({ en: 'Turn the picture a quarter clockwise', no: 'Snu bildet en kvart omdreining med klokka' }))}">↻ ${L({ en: 'Turn', no: 'Snu' })}</button>` : '') +
      (cur.ac === 'img' ? `<p class="fex fdrop">${L({ en: 'You can also drop a picture or PDF on the cockpit, or paste one (Ctrl+V). Overhead, panel and pedestal can be separate pictures: add them one under the other.', no: 'Du kan også slippe et bilde eller en PDF på cockpiten, eller lime inn (Ctrl+V). Overhead, panel og pidestall kan være egne bilder: legg dem under hverandre.' })}</p>` : '') +
      `<label>${L({ en: 'Roles', no: 'Roller' })} <select id="frs"><option value="pfpm"${cur.rs === 'pfpm' ? ' selected' : ''}>PF / PM</option><option value="cm"${cur.rs === 'cm' ? ' selected' : ''}>CM1 / CM2</option><option value="one"${cur.rs === 'one' ? ' selected' : ''}>${L({ en: 'One pilot', no: 'Én pilot' })}</option></select></label></div>` +
      `<div class="flay">${R.map(r => `<button class="fly${r === role ? ' on' : ''}" data-r="${r}" style="--c:${col(r)}"><i></i>${r} <small>${F.roleSteps(cur, r).length}</small></button><button class="feye${hidden[r] ? ' off' : ''}" data-eye="${r}" title="${esc(L({ en: 'Show or hide this layer', no: 'Vis eller skjul dette laget' }))}">${hidden[r] ? '◌' : '◉'}</button>`).join('')}</div>` +
      (unp ? (() => { const nx = cur.steps.find(s => s.r === role && !F.placed(s) && s.k === 'act'); return `<div class="fnext" style="--c:${col(role)}"><small>${L({ en: `Tap where this is (${unp} left)`, no: `Trykk der dette er (${unp} igjen)` })}</small><b>${esc(nx.t || '…')}</b><div class="frow"><button class="btn sm" id="fnochk" data-s="${nx.id}">${L({ en: 'Not a control: a check', no: 'Ikke en bryter: en sjekk' })}</button><button class="btn sm" id="fnoskip" data-s="${nx.id}">${L({ en: 'Delete step', no: 'Slett steget' })}</button></div></div>`; })() : (() => { if (ex || !cur.steps.some(s => s.k === 'act' && F.placed(s))) return ''; const oth = cur.roles.find(r => cur.steps.some(s => s.r === r && s.k === 'act' && !F.placed(s)));
        if (oth) return `<div class="fnext" style="--c:${col(oth)}"><small>${L({ en: `${role} is done.`, no: `${role} er ferdig.` })}</small><div class="frow"><button class="btn sm pri" data-r="${oth}">${L({ en: `Place the ${oth} steps`, no: `Plasser ${oth}-stegene` })}</button></div></div>`;
        const nxf = FL.find(f => f !== cur && acKey(f) === acKey(cur) && f.steps.some(s => s.k === 'act' && !F.placed(s))), w = nxf && nxf.steps.filter(s => s.k === 'act' && !F.placed(s)).length;
        return `<div class="fnext" style="--c:#3CCB7F"><small>✓ ${L({ en: 'Every step is in place.', no: 'Alle steg er på plass.' })}</small><div class="frow"><button class="btn sm pri" id="fgo">▶ ${L({ en: 'Practise this flow', no: 'Øv på denne flowen' })}</button>${nxf ? `<button class="btn sm" id="fnxt" data-id="${nxf.id}">${L({ en: 'Next', no: 'Neste' })}: ${esc(nxf.name.slice(0, 28))} (${w})</button>` : ''}</div></div>`; })()) +
      (unp ? '' : `<p class="fhint">${ ac && !ac.own ? L({ en: `Tap a control to add the next ${role} step. Drag a badge to move it.`, no: `Trykk på en bryter for å legge til neste ${role}-steg. Dra et merke for å flytte det.` }) : L({ en: `Tap the cockpit to add the next ${role} step. Drag a badge to move it.`, no: `Trykk i cockpiten for å legge til neste ${role}-steg. Dra et merke for å flytte det.` })}</p>`) +
      (ac && (!ac.own || names.length) ? `<div class="frow fadd"><label class="grow">${L({ en: 'Add a control by name', no: 'Legg til en bryter etter navn' })}<input id="fname2" list="ftlist" placeholder="${esc(L({ en: 'e.g. BAT 1, BEACON, FLAPS', no: 'f.eks. BAT 1, BEACON, FLAPS' }))}" autocomplete="off"></label><datalist id="ftlist">${names.map(n => `<option value="${esc(n)}">`).join('')}</datalist></div>` : '') +
      `<ol class="fsteps">${cur.steps.filter(s => s.r === role).map(stepRow).join('') || `<li class="fempty">${L({ en: 'No steps yet.', no: 'Ingen steg ennå.' })}</li>`}</ol>` +
      `<div class="frow"><button class="btn sm" id="fundo"${UNDO.length ? '' : ' disabled'} title="Ctrl/⌘ Z">↶ ${L({ en: 'Undo', no: 'Angre' })}</button><button class="btn sm" id="fcall">+ ${L({ en: 'Checklist call', no: 'Sjekklistekall' })}</button><button class="btn sm" id="fev">+ ${L({ en: 'Outside event', no: 'Hendelse utenfra' })}</button><button class="btn sm" id="fsop">${L({ en: 'Paste SOP text…', no: 'Lim inn SOP-tekst …' })}</button><button class="btn sm" id="fpdfb">${L({ en: 'Flows from a manual (PDF)…', no: 'Flows fra en manual (PDF) …' })}</button><button class="btn sm" id="fnote">+ ${L({ en: 'Note on the panel', no: 'Notat på panelet' })}</button></div>` +
      `<details class="fsty"><summary>${L({ en: 'Lines and badges', no: 'Linjer og merker' })}</summary><div class="frow">${R.map(r => `<label>${r} <input type="color" data-col="${r}" value="${col(r)}"></label>`).join('')}<label>${L({ en: 'Line', no: 'Linje' })} <input type="range" id="flw" min="1" max="8" step="0.5" value="${cur.style.lw}"></label><label>${L({ en: 'Badge size', no: 'Merkestørrelse' })} <input type="range" id="fls" min="0.6" max="2" step="0.1" value="${cur.style.ls}"></label><label><input type="checkbox" id="flab"${cur.style.lab ? ' checked' : ''}> ${L({ en: 'Text next to badges', no: 'Tekst ved merkene' })}</label></div></details>`;
    if (!ex && cur.src && (cur.src.pages || []).length) p.insertAdjacentHTML('afterbegin', `<div class="fsrc${(cur.src.miss || []).length ? ' warn' : ''}"><button class="btn sm" id="fman">📖 ${L({ en: 'Compare with the manual', no: 'Sammenlign med manualen' })} (${L({ en: 'p.', no: 's.' })} ${cur.src.pages.map(q => q.p).join(', ')})</button>${(cur.src.miss || []).length ? `<span>⚠ ${L({ en: `The manual numbers ${cur.src.miss.length} item${cur.src.miss.length > 1 ? 's' : ''} that ${cur.src.miss.length > 1 ? 'were' : 'was'} not read: check before you learn the flow.`, no: `Manualen nummererer ${cur.src.miss.length} punkt${cur.src.miss.length > 1 ? 'er' : ''} som ikke ble lest: sjekk før du lærer flowen.` })}</span>` : ''}</div>`);
    { const nx = unp && cur.steps.find(x => x.r === role && !F.placed(x) && x.k === 'act'); now(nx ? Object.assign({}, nx, { b: F.badge(cur, nx), n: L({ en: `Tap where this is · ${unp} left`, no: `Trykk der dette er · ${unp} igjen` }) }) : null); } // the step that waits is named on the cockpit itself
    if (!ex) p.insertAdjacentHTML('beforeend', `<p class="fsaved">✓ ${window.BBACCOUNT && window.BBACCOUNT.user ? L({ en: 'Saved automatically, here and in your account.', no: 'Lagres automatisk, her og i kontoen din.' }) : L({ en: 'Saved automatically on this device. Sign in to have your flows on all your devices.', no: 'Lagres automatisk på denne enheten. Logg inn for å ha flowene på alle enhetene dine.' })}${cur.ac === 'img' ? ' ' + L({ en: 'The picture itself stays on this device.', no: 'Selve bildet blir på denne enheten.' }) : ''}</p>`);
    { const sim = ac && ({ da42: 'da42-3d.html', b200s: 'b200.html', b200: 'b200.html' })[ac.id]; if (sim) p.insertAdjacentHTML('beforeend', `<p class="fsaved"><a href="${sim}">${L({ en: 'Fly this cockpit in the simulator', no: 'Fly denne cockpiten i simulatoren' })} →</a></p>`); }
    if (ac && !ac.own) p.insertAdjacentHTML('beforeend', `<details class="ffix"><summary>${L({ en: 'Wrong name or missing control?', no: 'Feil navn eller mangler en bryter?' })}</summary><textarea id="ffixt" rows="3" maxlength="1500" placeholder="${L({ en: 'e.g. “HDG SEL should be HDG”, or “the APU bleed switch is missing”', no: 'f.eks. «HDG SEL skal hete HDG», eller «APU bleed-bryteren mangler»' })}"></textarea><button class="btn sm" id="ffixs">${L({ en: 'Send correction', no: 'Send rettelse' })}</button></details>`);
    if (scroll) inPanel(p.querySelector('.fs.on'));
  } else if (mode === 'view') {
    const fo = [...$('fsel').options].filter(o => o.value && !o.disabled), vi = fo.findIndex(o => o.value === $('fsel').value), R = cur.roles, one = R.filter(r => !hidden[r]), all = one.length === R.length;
    const S = cur.steps.filter(s => !hidden[s.r]), ph = cur.phase && F.PHASES.find(x => x[0] === cur.phase);
    p.innerHTML = `<div class="fvh"><button class="btn sm" id="vprev"${vi > 0 ? '' : ' disabled'} aria-label="${esc(L({ en: 'Previous flow', no: 'Forrige flow' }))}">‹</button><div><b>${esc(cur.name)}</b><small>${ph ? esc(L({ en: ph[1], no: ph[2] })) + ' · ' : ''}${cur.steps.length} ${L({ en: 'steps', no: 'steg' })}${fo.length > 1 && vi >= 0 ? ` · ${vi + 1} / ${fo.length}` : ''}</small></div><button class="btn sm" id="vnext"${vi >= 0 && vi < fo.length - 1 ? '' : ' disabled'} aria-label="${esc(L({ en: 'Next flow', no: 'Neste flow' }))}">›</button></div>` +
      (R.length > 1 ? `<div class="fvr" role="group" aria-label="${esc(L({ en: 'Show', no: 'Vis' }))}"><button data-vr=""${all ? ' class="on"' : ''}>${L({ en: 'Both pilots', no: 'Begge pilotene' })}</button>${R.map(r => `<button data-vr="${r}" style="--c:${col(r)}"${!all && one[0] === r ? ' class="on"' : ''}><i></i>${r}</button>`).join('')}</div>` : '') +
      `<div class="frow"><button class="btn sm" id="vwatch">▶ ${L({ en: 'Play flow', no: 'Spill av flow' })}</button><button class="btn sm" id="vpart">👥 ${L({ en: 'With a partner', no: 'Med partner' })}</button><button class="btn sm" id="vshare">🔗 ${L({ en: 'Share', no: 'Del' })}</button><button class="btn sm fqdv" id="vqd">✏ ${cur.ex || cur.tmp ? L({ en: 'Make your own', no: 'Lag din egen' }) : L({ en: 'Add steps', no: 'Legg til steg' })}</button></div>` +
      (cur.std ? `<details class="fvsrc"><summary>NORDAP · ${L({ en: 'not your operator’s SOP', no: 'ikke operatørens SOP' })}</summary>${L({ en: 'From: ', no: 'Fra: ' })}${esc(cur.stdSrc || '')}.</details>` : '') +
      `<ol class="fsteps ro fvl">${S.map(s => `<li class="fs${sel === s.id ? ' on' : ''}" data-s="${s.id}" style="--c:${col(s.r)}"><span class="fbdg${s.k === 'call' ? ' call' : s.k === 'event' ? ' ev' : ''}">${s.k === 'event' ? '⚑' : esc(F.badge(cur, s))}</span><span class="fx">${R.length > 1 ? `<b>${s.r}</b> ` : ''}${esc(s.t || '…')}${s.sub ? `<span class="fsub">${s.sub.map(x => `<i>${esc(x)}</i>`).join('')}</span>` : ''}</span></li>`).join('')}</ol>`;
    const go = d => { const o = fo[vi + d]; if (!o) return; $('fsel').value = o.value; $('fsel').dispatchEvent(new Event('change')); };
    $('vprev').onclick = () => go(-1); $('vnext').onclick = () => go(1);
    p.querySelectorAll('[data-vr]').forEach(b => b.onclick = () => { const r = b.dataset.vr; hidden = {}; if (r) R.forEach(x => { if (x !== r) hidden[x] = true; }); sel = null; draw(); panel(); });
    $('vqd').onclick = () => qdStart(); $('vwatch').onclick = () => { setMode('watch'); wPlay(); }; $('vpart').onclick = () => { setMode('together'); toStage(); }; $('vshare').onclick = () => share();
    p.querySelectorAll('.fvl .fs').forEach(li => li.onclick = () => { sel = sel === li.dataset.s ? null : li.dataset.s; draw(); p.querySelectorAll('.fvl .fs').forEach(x => x.classList.toggle('on', x.dataset.s === sel)); });
  } else if (mode === 'watch') {
    p.innerHTML = (W.done && !W.on ? `<div class="fnext"><b>${esc(L({ en: 'Your turn', no: 'Din tur' }))}</b><span>${esc(L({ en: 'Tap each step on the cockpit, in order. Hints come if you need them.', no: 'Trykk hvert steg i cockpiten, i rekkefølge. Du får hint om du trenger det.' }))}</span><button class="btn pri" id="wnext">▶ ${esc(L({ en: 'Practise this flow', no: 'Øv på denne flowen' }))}</button></div>` : '') + `<div class="frow"><button class="btn pri" id="wplay">${W.on ? '❚❚ ' + L({ en: 'Pause', no: 'Pause' }) : '▶ ' + L({ en: 'Play flow', no: 'Spill av flow' })}</button><button class="btn" id="wrst">↺ ${L({ en: 'From the start', no: 'Fra start' })}</button>` +
      `<label>${L({ en: 'Show', no: 'Vis' })} <select id="wrole"><option value="">${L({ en: 'All roles', no: 'Alle roller' })}</option>${cur.roles.map(r => `<option${W.role === r ? ' selected' : ''}>${r}</option>`).join('')}</select></label>` +
      `<label>${L({ en: 'Speed', no: 'Fart' })} <select id="wsp">${[[2.6, L({ en: 'Slow', no: 'Sakte' })], [1.6, L({ en: 'Normal', no: 'Normal' })], [0.9, L({ en: 'Fast', no: 'Rask' })]].map(([v, n]) => `<option value="${v}"${W.dt == v ? ' selected' : ''}>${n}</option>`).join('')}</select></label>` +
      `<label><input type="checkbox" id="wspk"${W.speak ? ' checked' : ''}> ${L({ en: 'Read aloud', no: 'Les høyt' })}</label></div>` +
      `<ol class="fsteps ro">${cur.steps.filter(s => !W.role || s.r === W.role).map((s, i) => `<li class="fs${W.cur === s.id ? ' on' : ''}" data-s="${s.id}" style="--c:${col(s.r)}"><span class="fbdg${s.k === 'call' ? ' call' : s.k === 'event' ? ' ev' : ''}">${s.k === 'event' ? '⚑' : esc(F.badge(cur, s))}</span><span class="fx"><b>${s.r}</b> ${esc(s.t || '…')}${s.sub ? `<span class="fsub">${s.sub.map(x => `<i>${esc(x)}</i>`).join('')}</span>` : ''}${s.after ? ` <small>⏸ ${L({ en: 'waits for', no: 'venter på' })} ${esc(stepName(s.after))}</small>` : ''}</span></li>`).join('')}</ol>`;
  } else if (mode === 'together') {
    pq(); p.innerHTML = RM.code ? roomCard() + (P.live && P.i >= P.q.length ? pResult() : '') : roomForm();
  } else if (mode === 'practise') {
    pq(); p.innerHTML = (cur.std ? `<p class="fsaved" style="margin:0 0 8px">NORDAP · ${L({ en: 'from: ', no: 'fra: ' })}${esc(cur.stdSrc || '')}. ${L({ en: 'Not your operator’s SOP.', no: 'Ikke operatørens SOP.' })}</p>` : '') + (P.on ? (P.i >= P.q.length ? pResult() : `<p class="fhint">${(P.kind === 'order' ? L({ en: 'Practising: pick the step that comes next, at the top of the cockpit.', no: 'Øver: velg steget som kommer nå, øverst på cockpiten.' }) : L({ en: 'Practising: the question is at the top of the cockpit. Tap where the step belongs.', no: 'Øver: spørsmålet står øverst på cockpiten. Trykk der steget hører hjemme.' }))}</p><div class="frow"><button class="btn sm" id="pstop">${L({ en: 'Stop', no: 'Stopp' })}</button></div>`) : 
      `<div class="frow"><label>${L({ en: 'Practise', no: 'Øv' })} <select id="prole">${cur.roles.map(r => `<option value="${r}"${P.role === r ? ' selected' : ''}>${r}</option>`).join('')}${cur.roles.length > 1 ? `<option value="*"${P.role === '*' ? ' selected' : ''}>${L({ en: 'Both, in flow order', no: 'Begge, i flow-rekkefølge' })}</option>` : ''}</select></label>` +
      `<label><input type="checkbox" id="ptxt"${P.txt ? ' checked' : ''}> ${L({ en: 'Show the step text', no: 'Vis stegteksten' })}</label>` +
      (cur.roles.length > 1 ? `<label><input type="checkbox" id="pauto"${P.auto ? ' checked' : ''}> ${L({ en: 'NORDAP does the other pilot’s steps', no: 'NORDAP gjør den andre pilotens steg' })}</label>` : '') +
      `<label><input type="checkbox" id="pspk"${P.speak ? ' checked' : ''}> ${L({ en: 'Read calls aloud', no: 'Les kall høyt' })}</label>` +
      (cur.steps.some(x => x.k === 'act' && F.stateOf(x.t).st) ? `<label><input type="checkbox" id="ppos"${P.pos ? ' checked' : ''}> ${L({ en: 'Ask for the position too (ON, AUTO …)', no: 'Spør om posisjonen også (ON, AUTO …)' })}</label>` : '') + '</div>' + revTxt() + logTxt() +
      ((n => n ? `<p class="fwarn">⚠ ${L({ en: `${n} step${n > 1 ? 's are' : ' is'} not placed on the cockpit yet. ${n > 1 ? 'They come' : 'It comes'} as text in the flow, so nothing is left out. Place ${n > 1 ? 'them' : 'it'} under Build to drill where ${n > 1 ? 'they are' : 'it is'}.`, no: `${n} steg er ikke plassert på cockpiten ennå. De kommer som tekst i flowen, så ingenting blir utelatt. Plasser dem under Bygg for å øve på hvor de er.` })}</p>` : '')(cur.steps.filter(x => x.k === 'act' && !F.placed(x) && (P.role === '*' || x.r === (cur.roles.includes(P.role) ? P.role : cur.roles[0]))).length)) +
      `<p class="fex">${L({ en: 'Choose how hard', no: 'Velg hvor vanskelig' })}</p><div class="fpc">` +
      `<button class="fsb pri" id="pgo"><i>1</i><span><b>${L({ en: 'Learn it', no: 'Lær den' })}</b><small>${L({ en: 'Tap each step in order. Hints when you need them.', no: 'Trykk hvert steg i rekkefølge. Hint når du trenger dem.' })}</small></span></button>` +
      `<button class="fsb" id="pmem"><i>2</i><span><b>${L({ en: 'From memory', no: 'Etter hukommelsen' })}</b><small>${L({ en: 'Tap the whole flow with nothing shown, then see it next to the real one.', no: 'Trykk hele flowen uten at noe vises, og se den ved siden av den riktige.' })}</small></span></button>` +
      `<button class="fsb" id="pex"><i>3</i><span><b>${L({ en: 'Check ride', no: 'Sjekkflyging' })}</b><small>${L({ en: 'One go, no hints, scored.', no: 'Ett forsøk, ingen hint, med poeng.' })}</small></span></button></div>` +
      `<p class="fex">${L({ en: 'Quick drills', no: 'Raske øvelser' })}</p><div class="fpq2">` + `<button class="fsb fsm" id="pord"><i>↕</i><span><b>${L({ en: 'Order', no: 'Rekkefølge' })}</b><small>${L({ en: 'Pick the next step', no: 'Velg neste steg' })}</small></span></button>` + `<button class="fsb fsm" id="pfc"><i>▢</i><span><b>${L({ en: 'Flashcards', no: 'Flashcards' })}</b><small>${L({ en: 'Where is the control?', no: 'Hvor er bryteren?' })}</small></span></button>` + (weak().length ? `<button class="fsb fsm" id="pwk"><i>⚠</i><span><b>${L({ en: 'Weak steps', no: 'Svake steg' })} (${weak().length})</b><small>${L({ en: 'What you miss most', no: 'Det du bommer mest på' })}</small></span></button>` : '') + (ac && !ac.own ? `<button class="fsb fsm" id="pfa"><i>◎</i><span><b>${L({ en: 'The cockpit', no: 'Cockpiten' })}</b><small>${L({ en: `Find any ${ac.name} control`, no: `Finn hvilken som helst ${ac.name}-bryter` })}</small></span></button>` : ac && (cur.marks || []).length >= 3 ? `<button class="fsb fsm" id="pfa"><i>◎</i><span><b>${L({ en: 'Your controls', no: 'Dine brytere' })}</b><small>${L({ en: `Find the ${cur.marks.length} you named`, no: `Finn de ${cur.marks.length} du har navngitt` })}</small></span></button>` : '') + '</div>' + bestTxt());
  }
}
function inPanel(li) { const p = $('fpanel'); if (!li || p.scrollHeight <= p.clientHeight + 2) return; const a = li.offsetTop - p.offsetTop, b = a + li.offsetHeight; if (a < p.scrollTop) p.scrollTop = a - 8; else if (b > p.scrollTop + p.clientHeight) p.scrollTop = b - p.clientHeight + 8; }
const stepName = id => { const s = cur.steps.find(x => x.id === id); return s ? s.r + ' ' + F.badge(cur, s) + (s.t ? ' ' + s.t.slice(0, 26) : '') : '?'; };

/* panel events */
function wirePanel() { const p = $('fpanel');
  p.addEventListener('input', e => { const t = e.target; if (!cur) return;
    if (t.id === 'fph') { if (cur.ex) adoptExample(true); if (t.value) cur.phase = t.value; else delete cur.phase; save(); flowSel(); return; }
    if (t.id === 'fname') { if (cur.ex) { adoptExample(true); } cur.name = t.value.slice(0, 80) || 'Flow'; save(); flowSel(); return; }
    if (t.classList.contains('ft')) { const s = cur.steps.find(x => x.id === t.closest('.fs').dataset.s); if (s) { if (cur.ex) { adoptExample(true); } const s2 = cur.steps.find(x => x.id === s.id) || s; s2.t = t.value.slice(0, 160); save(); if (cur.style.lab) draw(); } return; }
    if (t.dataset.f === 'b' || t.dataset.f === 'n') { const s = cur.steps.find(x => x.id === t.closest('.fs').dataset.s); if (s) { s[t.dataset.f] = t.value.trim() || undefined; save(); draw(); } return; }
    if (t.dataset.col) { cur.style.col[t.dataset.col] = t.value; save(); draw(); return; }
    if (t.id === 'flw') { cur.style.lw = +t.value; save(); draw(); return; } if (t.id === 'fls') { cur.style.ls = +t.value; save(); draw(); return; } });
  p.addEventListener('change', async e => { const t = e.target; if (!cur) return;
    if (t.id === 'rname') { rName(t.value); return; }
    if (t.id === 'fname2' && ac) { if (!t.value.trim() || (addN.v === t.value && Date.now() - addN.t < 1500)) return; addN.v = t.value; addN.t = Date.now(); const v = t.value.trim().toLowerCase(), T = A.targets(ac).find(x => (x.whole ? x.name : x.name + ' · ' + x.panel).toLowerCase() === v) || A.targets(ac).find(x => x.name.toLowerCase() === v); if (!T) return;
      if (cur.ex) adoptExample(); const at = { tg: T.id, x: Math.round(T.x + T.w / 2), y: Math.round(T.y + T.h / 2) }, wait = cur.steps.find(s => s.r === role && !F.placed(s) && s.k === 'act');
      if (wait) { Object.assign(wait, at); if (!wait.t) wait.t = T.name; sel = wait.id; } else sel = F.addStep(cur, Object.assign({ r: role, t: T.name }, at)).id;
      save(); draw(); panel(true); ripple(at.x, at.y, null, 900); const n = $('fname2'); if (n) n.focus(); return; }
    if (t.id === 'fimg') { await addPicture(t.files && t.files[0]); t.value = ''; return; }
    if (t.id === 'fimg2') { const fl = t.files && t.files[0]; t.value = ''; if (fl) await stackPicture(fl); return; }
    if (t.id === 'fac') { if (cur.ex) { const e = F.example(t.value, A); if (e) { open(e); return; } adoptExample(); } const was = cur.ac; if (A.photo(t.value) && was !== t.value && cur.steps.some(F.placed)) { { cur.steps.forEach(x => { x.x = null; x.y = null; }); msg(L({ en: 'New picture: tap it to place the steps again, in order.', no: 'Nytt bilde: trykk på det for å plassere stegene på nytt, i rekkefølge.' })); } } if (was !== t.value && (was === 'img' || A.photo(was))) { delete cur.marks; cur.steps.forEach(x => { if (!A.get(t.value) || !A.byId(A.get(t.value), x.tg)) delete x.tg; }); } if (t.value === 'img') { cur.ac = 'img'; if (!cur.img) { $('fpanel').querySelector('#fimg').click(); } } else { cur.ac = t.value; } snapAll(); save(); imgFor = null; await bg(); fit(); draw(); panel(); flowSel(); return; }
    if (t.id === 'frs') { if (cur.ex) adoptExample(true); const nr = F.ROLESETS[t.value]; const map = {}; cur.roles.forEach((r, i) => map[r] = nr[Math.min(i, nr.length - 1)]); cur.steps.forEach(s => s.r = map[s.r] || nr[0]); const c = {}; nr.forEach((r, i) => c[r] = cur.style.col[cur.roles[i]] || F.COLORS[i]); cur.style.col = c; cur.roles = nr.slice(); cur.rs = t.value; role = nr[0]; save(); draw(); panel(); return; }
    if (t.id === 'flab') { cur.style.lab = t.checked; save(); draw(); return; }
    if (t.dataset.f === 'mk') { const s = cur.steps.find(x => x.id === t.closest('.fs').dataset.s); if (!s || !ac || !ac.own) return; if (cur.ex) adoptExample(true); const s2 = cur.steps.find(x => x.id === s.id) || s; if (F.markName(t.value) === (s2.tg || '')) return; F.nameSpot(cur, s2, t.value); marksChanged(); save(); draw(); panel(); return; }
    if (t.dataset.f === 'k' || t.dataset.f === 'after' || t.dataset.f === 'r') { const s = cur.steps.find(x => x.id === t.closest('.fs').dataset.s); if (!s) return; if (t.dataset.f === 'after') s.after = t.value || undefined; else s[t.dataset.f] = t.value; if (s.k === 'event') { s.x = null; s.y = null; delete s.tg; } if (t.dataset.f === 'r') role = s.r; save(); draw(); panel(); return; }
    if (t.id === 'wrole') { W.role = t.value; wReset(); panel(); return; } if (t.id === 'wsp') { W.dt = +t.value; return; } if (t.id === 'wspk') { W.speak = t.checked; return; }
    if (t.id === 'prole') { P.role = t.value; panel(); return; } if (t.id === 'ptxt') { P.txt = t.checked; return; } if (t.id === 'pauto') { P.auto = t.checked; return; } if (t.id === 'pspk') { P.speak = t.checked; return; } if (t.id === 'ppos') { P.pos = t.checked; return; } });
  p.addEventListener('click', e => { const b = e.target.closest('button'); if (!b || !cur) return;
    if (b.dataset.r) { role = b.dataset.r; sel = null; panel(); draw(); return; }
    if (b.dataset.eye) { hidden[b.dataset.eye] = !hidden[b.dataset.eye]; panel(); draw(); return; }
    const li = b.closest('.fs'), s = li && cur.steps.find(x => x.id === li.dataset.s);
    if (s && b.dataset.a) { if (cur.ex) { adoptExample(true); } const s2 = cur.steps.find(x => x.id === s.id) || s;
      if (b.dataset.a === 'up') F.moveStep(cur, s2.id, -1); else if (b.dataset.a === 'dn') F.moveStep(cur, s2.id, 1); else if (b.dataset.a === 'more') sel = sel === s2.id ? null : s2.id;
      else if (b.dataset.a === 'del') { F.delStep(cur, s2.id); sel = null; } else if (b.dataset.a === 'unplace') { s2.x = null; s2.y = null; delete s2.tg; sel = s2.id; }
      save(); draw(); panel(true); return; }
    if (b.id === 'fcall' || b.id === 'fev') { if (cur.ex) adoptExample(); const call = b.id === 'fcall'; const t = prompt(call ? L({ en: 'Which checklist or callout? (e.g. BEFORE START CHECKLIST)', no: 'Hvilken sjekkliste eller callout? (f.eks. BEFORE START CHECKLIST)' }) : L({ en: 'Which outside event starts the next steps? (e.g. ATC clearance received)', no: 'Hvilken hendelse utenfra starter de neste stegene? (f.eks. ATC-klarering mottatt)' }), call ? 'BEFORE START CHECKLIST' : '');
      if (!t) return; const st = F.addStep(cur, { r: role, k: call ? 'call' : 'event', t: t.trim().slice(0, 160), x: null, y: null }); sel = call ? st.id : null; save(); draw(); panel(true); msg(call ? L({ en: 'Tap the cockpit to put the call where it is read from, or leave it unplaced.', no: 'Trykk i cockpiten for å legge kallet der det leses fra, eller la det være uplassert.' }) : ''); return; }
    if (b.id === 'fman') { const st = (sel && cur.steps.find(x => x.id === sel)) || cur.steps.find(x => x.r === role && x.k === 'act' && !F.placed(x)), m = (cur.src.miss || [])[0]; return manualView(cur, st && st.pg ? st.pg : m ? m.pg : 0, st && st.id); } // open at the step being worked on if (b.id === 'fgo') return setMode('practise'); if (b.id === 'fnxt') { const f = FL.find(x => x.id === b.dataset.id); if (f) open(f); return; }
    if (b.id === 'fnochk' || b.id === 'fnoskip') { const st = cur.steps.find(x => x.id === b.dataset.s); if (!st) return; snap(); if (b.id === 'fnochk') { st.k = 'event'; taught(st, { chk: 1 }); } else F.delStep(cur, st.id); save(); draw(); panel(); return; }
    if (b.id === 'fsop') return sopDialog(); if (b.id === 'fpdfb') return $('fpdf').click(); if (b.id === 'fundo') return undo();

    if (b.id === 'fnote') { noteMode = true; msg(L({ en: 'Tap the panel where the note goes.', no: 'Trykk på panelet der notatet skal stå.' })); return; }
    if (b.id === 'wnext') { W.done = false; return quick(cur); } if (b.id === 'wplay') { W.on ? wPause() : wPlay(); return; } if (b.id === 'wrst') { wReset(); wPlay(); return; }
    if (b.id === 'ropen') return rOpen(); if (b.id === 'rjoin') { const c = ($('rjc').value || '').toLowerCase().replace(/^.*[#?&](room|c)=/, '').replace(/[^a-z0-9-]/g, ''); if (c) rJoin(c); return; }
    if (b.id === 'ragain') return rStart(true); if (b.id === 'rleave') return rLeave(); if (b.id === 'rstart') return rStart(true); if (b.id === 'rreset') { rSend({ t: 'reset' }); P.on = false; P.live = false; RM.live = false; pq(); draw(); panel(); return; }
    if (b.id === 'rcopy') { const l = location.origin + location.pathname + '#room=' + RM.code; navigator.clipboard.writeText(l).then(() => msg(L({ en: 'Link copied.', no: 'Lenken er kopiert.' }), 'ok'), () => prompt('', l)); return; }
    if (b.id === 'rshare') { navigator.share({ title: 'NORDAP flow room', text: cur.name, url: location.origin + location.pathname + '#room=' + RM.code }).catch(() => {}); return; }
    if (b.id === 'rsave') { const c = F.clean(JSON.parse(JSON.stringify(cur))); c.id = F.uid(); FL.unshift(c); try { localStorage.setItem(KEY, JSON.stringify(FL)); } catch (x) {} flowSel(); msg(L({ en: 'Saved in My flows.', no: 'Lagret i Mine flows.' }), 'ok'); return; }
    if (b.id === 'frot') { b.disabled = true; rotatePicture(); return; }
    if (b.id === 'fmine' || b.id === 'fcopy') { adoptExample(b.id === 'fcopy'); save(); draw(); panel(); return; } if (b.id === 'pmem') return pStart('draw'); if (b.id === 'pord') return pStart('order'); if (b.id === 'pmshow') { P.memShow = !P.memShow; memDraw(); panel(); return; } if (b.id === 'pgo') return pStart('flow'); if (b.id === 'pex') return pStart('exam'); if (b.id === 'pwk') return pStart('weak'); if (b.id === 'pfc') return pStart('cards'); if (b.id === 'pfa') return pStart('all');
    if (b.id === 'phint') return pHint(); if (b.id === 'pskip') return pNext(true, true); if (b.id === 'pdone') return pNext(true); if (b.id === 'pstop') { pEnd(); return; } if (b.id === 'pcheck') { draw({ notes: true }); $('ov').classList.add('chk'); return; } if (b.id === 'pagain') return pStart(P.exam ? 'exam' : P.kind); });
  $('sac').addEventListener('change', e => { const v = e.target.value, own = FL.find(f => acKey(f) === v), st = F.stdList().find(x => x.ac === v); if (own) open(own); else if (st) open(stdGet(st.id)); else if (A.get(v)) open(F.example(v, A)); });
  $('fgo2').addEventListener('click', () => quick(cur));
  $('fpanel').addEventListener('click', e => { if (!e.target.closest('#ffixs')) return; const t = $('ffixt'), v = t.value.trim(); if (v.length < 4) { t.focus(); return; }
    fetch('/api/request', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ kind: 'fix', aircraft: ac ? ac.name : '', want: v, rights: true }) }).then(r => { if (!r.ok) throw 0; t.value = ''; t.closest('details').open = false; msg(L({ en: 'Thank you. The correction is sent.', no: 'Takk. Rettelsen er sendt.' }), 'ok'); }).catch(() => msg(L({ en: 'Could not send it now. Try again later.', no: 'Fikk ikke sendt nå. Prøv igjen senere.' }), 'err')); });
  $('fpanel').addEventListener('click', e => { const b = e.target.closest('.fsb'); if (!b || !cur || !/^s(lib|own|photo|bird)$/.test(b.id)) return;
    if (b.id === 'slib') return window.BBFLOWLIB.browse();
    if (b.id === 'spdf') return $('fpdf').click();
    if (b.id === 'sown') { const f = F.newFlow('img', { roles: cur.rs, name: L({ en: 'My flow', no: 'Min flow' }) }); FL.unshift(f); save(); open(f).then(() => { const i = $('fpanel').querySelector('#fimg'); if (i) i.click(); }); return; }
    if (b.id === 'sphoto') { const ph = A.photos.find(x => x.ac === (A.get(cur.ac) ? cur.ac : (A.photo(cur.ac) || {}).ac)); const f = F.newFlow(ph.id, { roles: cur.rs, name: L({ en: 'My flow', no: 'Min flow' }) + ' · ' + ph.name }); FL.unshift(f); open(f).then(save); return; }
    if (b.id === 'sbird') { const f = F.newFlow(cur.ac, { roles: cur.rs, name: L({ en: 'My flow', no: 'Min flow' }) + ' · ' + ((A.get(cur.ac) || A.photo(cur.ac) || {}).name || 'Flow') }); FL.unshift(f); open(f).then(save); return; }
    if (b.id === 'swatch') { setMode('watch'); wPlay(); } });
  $('fpq').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; if (b.dataset.pos != null) return pPick(+b.dataset.pos, false); if (b.dataset.ord != null) return pPick(+b.dataset.ord, true); if (b.id === 'pmundo') { P.taps.pop(); memDraw(); pq(); return; } if (b.id === 'pmchk') return memCheck(); if (b.id === 'phint') return pHint(); if (b.id === 'pskip') return pNext(true, true); if (b.id === 'pdone') return pNext(true); if (b.id === 'pstop') return pEnd(); });
  p.addEventListener('focusin', e => { const li = e.target.closest('.fs'); if (li && mode === 'build' && e.target.classList.contains('ft')) { const id = li.dataset.s; if (sel !== id) { sel = id; draw(); } } }); }
const phEx = () => { const a = cur && (A.get(cur.ac) ? cur.ac : (A.photo(cur.ac) || {}).ac); return A.photos.find(p => p.ac === a && p.id !== cur.ac && F.example(p.id, A)) || null; };
function snapAll() { if (freeBg()) { if (ac && ac.own) cur.steps.forEach(s => { if (!s.tg) return; const m = F.markFind(cur, s.tg); if (m && F.placed(s)) { s.x = m.x; s.y = m.y; } else delete s.tg; }); return; } const a = A.get(cur.ac); cur.steps.forEach(s => { if (s.tg) { const t = A.byId(a, s.tg); if (t) { s.x = Math.round(t.x + t.w / 2); s.y = Math.round(t.y + t.h / 2); } else { s.x = null; s.y = null; delete s.tg; } } }); }
function sopDialog() { const d = $('dsop'); $('soptxt').value = ''; d.showModal(); }

/* ---------- watch ---------- */
const W = { on: false, i: 0, dt: 1.6, role: '', speak: false, t: null, cur: null };
function wList() { return cur.steps.filter(s => !W.role || s.r === W.role); }
function wReset() { wPause(); W.i = 0; W.cur = null; banner(); draw({ upto: 0 }); }
function wPlay() { if (!cur || !cur.steps.length) return; W.done = false; if (W.i >= wList().length) W.i = 0; W.on = true; if ($('stage').clientWidth < 600 && zoom < 1.5) setZoom(2.2); panel(); toStage(); wStep(); }
function wPause() { W.on = false; clearTimeout(W.t); if (window.speechSynthesis) speechSynthesis.cancel(); if (mode === 'watch') panel(); }
function wStep() { if (!W.on) return; const S = wList(); if (W.i >= S.length) { W.on = false; W.done = true; banner(); W.cur = null; draw({ role: W.role || undefined }); panel(); return; }
  const s = S[W.i]; W.cur = s.id; W.i++; const ids = new Set(S.slice(0, W.i).map(x => x.id)); draw({ only: ids, anim: s.id });
  if (s.k === 'call') banner(L({ en: 'Checklist commanded', no: 'Sjekkliste kommandert' }), `${s.r}: ${s.t}`, col(s.r)); else if (s.k === 'event') banner(L({ en: 'Check', no: 'Sjekk' }), s.t, '#9AA5B1'); else if (!F.placed(s)) banner(L({ en: 'Not placed yet', no: 'Ikke plassert ennå' }), s.r + ': ' + s.t, '#D98E12'); else banner();
  now(s); const li = $('fpanel').querySelector(`.fs[data-s="${s.id}"]`); $('fpanel').querySelectorAll('.fs.on').forEach(x => x.classList.remove('on')); if (li) { li.classList.add('on'); inPanel(li); }
  if (F.placed(s)) follow(s);
  if (W.speak && window.speechSynthesis && s.t) { try { speechSynthesis.cancel(); const u = new SpeechSynthesisUtterance(s.t.replace(/–/g, ',')); u.lang = 'en-GB'; u.rate = 1.05; speechSynthesis.speak(u); } catch (e) {} }
  W.t = setTimeout(wStep, W.dt * 1000 * (s.k === 'call' ? 1.6 : 1)); }
function now(s) { const n = $('fnow'); if (!s) { n.hidden = true; return; } n.hidden = false; n.style.setProperty('--c', col(s.r)); n.innerHTML = `<span class="fbdg${s.k === 'call' ? ' call' : ''}">${s.k === 'event' ? '⚑' : esc(F.badge(cur, s))}</span><b>${esc(s.r)}</b> ${esc(s.t || '')}${s.sub ? `<span class="fsub">${s.sub.map(x => `<i>${esc(x)}</i>`).join('')}</span>` : ''}${s.n ? `<small>${esc(s.n)}</small>` : whyOf(s) ? `<small class="why">${esc(whyOf(s))}</small>` : ''}`; }
function banner(h, t, c) { const b = $('fban'); if (!h) { b.hidden = true; return; } b.hidden = false; b.style.setProperty('--c', c || '#3CCB7F'); b.innerHTML = `<i>⇆</i><b>${esc(h)}</b><span>${esc(t || '')}</span>`; }
function follow(s) { const st0 = $('stage'); if (zoom <= 1.05 && st0.scrollHeight <= st0.clientHeight + 4 && st0.scrollWidth <= st0.clientWidth + 4) return; const st = $('stage'), svg = $('cv'), k = svg.clientWidth / 1000; const x = s.x * k - st.clientWidth / 2, y = s.y * k - st.clientHeight / 2; st.scrollTo({ left: x, top: y, behavior: 'smooth' }); }

/* ---------- practise ---------- */
const REV = 'bb-flows-rev', rev = () => { try { return JSON.parse(localStorage.getItem(REV) || '{}') || {}; } catch (e) { return {}; } }, isDue = f => { const o = rev()[f.id]; return !!o && o.due <= Date.now(); };
const P = { on: false, kind: 'flow', role: null, txt: false, auto: true, speak: false, pos: true, q: [], i: 0, tries: 0, hint: 0, log: [], t0: 0, done: new Set(), exam: false };
const STATS = 'bb-flows-stats';
function stats() { try { return JSON.parse(localStorage.getItem(STATS) || '{}') || {}; } catch (e) { return {}; } }
function statAdd(s, miss, hint) { if (!cur || cur.ex || !s || String(s.id).startsWith('T:')) return; try { const S = stats(), f = S[cur.id] || (S[cur.id] = {}), o = f[s.id] || (f[s.id] = { n: 0, m: 0, h: 0 }); o.n++; if (miss) o.m++; if (hint) o.h++; o.t = Date.now(); localStorage.setItem(STATS, JSON.stringify(S)); } catch (e) {} }
/* practice log: the last 30 runs of each flow (when, how, score); with the per-step misses it shows what to drill */
const HIST = 'bb-flows-hist', hist = () => { try { return JSON.parse(localStorage.getItem(HIST) || '{}') || {}; } catch (e) { return {}; } };
function logRun(k, p) { if (!cur || cur.ex || cur.tmp) return; try { const H = hist(); H[cur.id] = (H[cur.id] || []).concat([{ t: Date.now(), k, p }]).slice(-30); localStorage.setItem(HIST, JSON.stringify(H)); } catch (e) {} }
function logTxt() { if (!cur || cur.ex) return ''; const R = hist()[cur.id] || []; if (!R.length) return ''; const last = R[R.length - 1], prev = R.slice(-4, -1), avg = prev.length ? prev.reduce((a, r) => a + r.p, 0) / prev.length : null, f = stats()[cur.id] || {}, wk = weak().slice(0, 5);
  const col = p => p >= 90 ? '#2E9E62' : p >= 70 ? '#D98E12' : '#D64545', bars = R.slice(-14), kn = { flow: L({ en: 'Learn it', no: 'Lær den' }), exam: L({ en: 'Check ride', no: 'Sjekkflyging' }), mem: L({ en: 'From memory', no: 'Etter hukommelsen' }) };
  const day = t => new Date(t).toLocaleDateString(L({ en: 'en-GB', no: 'nb-NO' }), { day: 'numeric', month: 'short' });
  return `<details class="flog"><summary><b>${L({ en: 'Log', no: 'Logg' })}</b> · ${R.length} ${L({ en: R.length === 1 ? 'run' : 'runs', no: R.length === 1 ? 'runde' : 'runder' })} · ${L({ en: 'last', no: 'sist' })} ${last.p}%${avg === null ? '' : last.p > avg + 4 ? ' ↑' : last.p < avg - 4 ? ' ↓' : ' →'}` +
    `<svg viewBox="0 0 ${bars.length * 9} 24" width="${bars.length * 9}" height="24" aria-hidden="true">${bars.map((r, i) => `<rect x="${i * 9}" y="${24 - Math.max(2, r.p * 0.24)}" width="6" height="${Math.max(2, r.p * 0.24)}" rx="1" fill="${col(r.p)}"/>`).join('')}</svg></summary>` +
    (wk.length ? `<p><b>${L({ en: 'You miss these most', no: 'Disse bommer du mest på' })}</b></p><ol>${wk.map(x => `<li>${esc(x.t || '')} <small>${f[x.id].m + f[x.id].h} ${L({ en: 'of', no: 'av' })} ${f[x.id].n}</small></li>`).join('')}</ol><button class="btn sm pri" id="pwk">${L({ en: 'Drill these', no: 'Øv på disse' })}</button>` : `<p>${L({ en: 'No weak steps right now.', no: 'Ingen svake steg akkurat nå.' })}</p>`) +
    `<p><b>${L({ en: 'Latest runs', no: 'Siste runder' })}</b></p><ul>${R.slice(-6).reverse().map(r => `<li>${day(r.t)} · ${kn[r.k] || r.k} · <b style="color:${col(r.p)}">${r.p}%</b></li>`).join('')}</ul></details>`; }
function weak() { if (!cur || cur.ex) return []; const f = stats()[cur.id] || {}; return cur.steps.filter(s => s.k === 'act' && F.placed(s) && f[s.id] && (f[s.id].m + f[s.id].h) / f[s.id].n > 0.15).sort((a, b) => { const A1 = f[a.id], B1 = f[b.id]; return (B1.m + B1.h) / B1.n - (A1.m + A1.h) / A1.n; }).slice(0, 10); }
/* a control step not yet placed is never left out of a run: it comes as a step to do and confirm, so the flow is learnt whole */
/* why a step is there: NORDAP's A320 flows carry a one-line reason (flowwhy.js) */
const whyOf = s => cur && cur.std && cur.ac === 'a320' && window.BBFLOWWHY && s && s.t ? window.BBFLOWWHY.why(s.t, document.documentElement.lang === 'nb') : '';
const asText = s => s.k === 'act' && !F.placed(s) ? Object.assign({}, s, { k: 'event', unp: true }) : s;
function pStart(kind) { if (!cur) return; if (['flow', 'draw', 'exam'].includes(kind)) { try { localStorage.setItem('bb-flows-lvl', kind); } catch (e) {} } stopAll(); P.exam = kind === 'exam'; if (P.exam) kind = 'flow'; P.kind = kind; if (!P.role || (P.role !== '*' && !cur.roles.includes(P.role))) P.role = cur.roles[0]; P.log = []; P.i = 0; P.tries = 0; P.hint = 0; P.done = new Set(); P.t0 = Date.now(); P.ask = null; P.cand = null; P.lastWhy = null; $('ov').classList.remove('chk');
  if (kind === 'flow') { const two = cur.roles.length > 1 && P.role !== '*', withP = two && P.auto;
    P.q = cur.steps.filter(s => P.role === '*' || s.r === P.role || withP).map(asText).map(s => withP && s.r !== P.role ? Object.assign({}, s, { auto: true }) : s); }
  else if (kind === 'draw') { P.q = cur.steps.filter(s => s.k === 'act' && F.placed(s) && (P.role === '*' || s.r === P.role)); P.taps = []; P.mem = null; }
  else if (kind === 'order') { P.q = cur.steps.filter(s => (P.role === '*' || s.r === P.role) && s.t.trim()); if (P.q.length < 3) { msg(L({ en: 'This needs at least three steps with a text.', no: 'Dette krever minst tre steg med tekst.' }), 'err'); return; } }
  else if (kind === 'weak') { P.q = shuffle(weak()); P.kind = 'cards'; }
  else if (kind === 'cards') { const seen = new Set(); P.q = shuffle(cur.steps.filter(s => s.k === 'act' && F.placed(s) && s.t && !seen.has(s.tg || s.t) && seen.add(s.tg || s.t))).slice(0, 20); }
  else P.q = shuffle(A.targets(ac).filter(t => !t.whole || t.k === 's')).slice(0, 20).map(t => ({ id: 'T:' + t.id, r: '', k: 'act', t: t.name + (t.whole ? '' : ' · ' + t.panel), tg: t.id, x: t.x + t.w / 2, y: t.y + t.h / 2 }));
  if (!P.q.length) { msg(L({ en: 'Nothing to practise: place some steps first.', no: 'Ingenting å øve på: plasser noen steg først.' }), 'err'); return; }
  P.on = true; if (kind === 'draw') { memDraw(); panel(); toStage(); return; } draw(kind === 'flow' || kind === 'order' ? { only: P.done } : { hideAll: true }); panel(); toStage(); pAuto(); }
const shuffle = a => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
function pq() { const b = $('fpq'); if (!P.on || P.i >= P.q.length) { b.hidden = true; b.innerHTML = ''; return; } b.hidden = false; b.innerHTML = (P.lastWhy && P.kind === 'flow' ? `<div class="pwhy" style="--c:${P.lastWhy.c}"><b>✓ ${esc(P.lastWhy.t)}</b><span>${esc(P.lastWhy.w)}</span></div>` : '') + pBox(); }
function pBox() { if (!P.on) return ''; if (P.kind === 'draw') return `<div class="pq"><div class="pc">${P.role === '*' ? L({ en: 'Both roles', no: 'Begge roller' }) : `<b style="color:${col(P.role)}">${P.role}</b>`} · ${P.taps.length} / ${P.q.length}</div><div class="pt">${L({ en: 'Tap the whole flow from memory, in order. No help until you check.', no: 'Trykk hele flowen etter hukommelsen, i rekkefølge. Ingen hjelp før du sjekker.' })}</div><div class="frow"><button class="btn sm" id="pmundo"${P.taps.length ? '' : ' disabled'}>↶ ${L({ en: 'Undo', no: 'Angre' })}</button><button class="btn sm pri" id="pmchk"${P.taps.length ? '' : ' disabled'}>✓ ${L({ en: 'Check', no: 'Sjekk' })}</button><button class="btn sm" id="pstop">${L({ en: 'Stop', no: 'Stopp' })}</button></div></div>`;
  const s = P.q[P.i]; if (!s) return ''; const n = P.kind === 'flow', role = s.r ? `<b style="color:${col(s.r)}">${s.r}</b> · ` : '';
  if (P.kind === 'order') { if (!P.cand || P.cand.i !== P.i) { const rest = P.q.slice(P.i + 1).map(x => x.t.trim()).filter((t, i, a) => t !== s.t.trim() && a.indexOf(t) === i); P.cand = { i: P.i, wrong: new Set(), o: shuffle(shuffle(rest).slice(0, 4).concat([s.t.trim()])) }; }
    return `<div class="pq"><div class="pc">${role}${P.i + 1} / ${P.q.length}</div><div class="pt">${L({ en: 'Which step comes next?', no: 'Hvilket steg kommer nå?' })}</div><div class="pm">${P.tries ? `<span class="bad">✗ ${P.tries}</span>` : ''}</div><div class="frow fpo">${P.cand.o.map((t, i) => `<button class="btn sm" data-ord="${i}"${P.cand.wrong.has(i) ? ' disabled' : ''}>${esc(t)}</button>`).join('')}</div><div class="frow"><button class="btn sm" id="pskip">${L({ en: 'Show and go on', no: 'Vis og gå videre' })}</button><button class="btn sm" id="pstop">${L({ en: 'Stop', no: 'Stopp' })}</button></div></div>`; }
  if (P.ask) return `<div class="pq"><div class="pc">${role}${esc(F.stateOf(s.t).n)}</div><div class="pt">${L({ en: 'Right control. Which position?', no: 'Riktig bryter. Hvilken posisjon?' })}</div><div class="pm">${P.tries ? `<span class="bad">✗ ${P.tries}</span>` : ''}</div><div class="frow fpo">${P.ask.o.map((t, i) => `<button class="btn sm" data-pos="${i}"${P.ask.wrong.has(i) ? ' disabled' : ''}>${esc(t)}</button>`).join('')}</div><div class="frow">${P.exam ? '' : `<button class="btn sm" id="pskip">${L({ en: 'Show and go on', no: 'Vis og gå videre' })}</button>`}<button class="btn sm" id="pstop">${L({ en: 'Stop', no: 'Stopp' })}</button></div></div>`;
  const shown = x => n && P.pos && !P.live && F.stateOf(x.t).st ? F.stateOf(x.t).n + ' – ?' : (x.t || '…');
  if (s.remote) return `<div class="pq"><div class="pc">${role}${L({ en: 'your partner', no: 'partneren din' })}</div><div class="pt"><span class="hid">${L({ en: `Waiting for ${s.r}…`, no: `Venter på ${s.r} …` })}</span></div></div>`;
  if (s.auto) return `<div class="pq"><div class="pc">${role}${L({ en: 'the other pilot', no: 'den andre piloten' })}</div><div class="pt"><b>${esc(s.t || '…')}</b></div><div class="frow"><button class="btn sm" id="pstop">${L({ en: 'Stop', no: 'Stopp' })}</button></div></div>`;
  const own = q => !q.auto && !q.remote;
  const cnt = n ? (P.role === '*' ? `${P.i + 1} / ${P.q.length}` : `${L({ en: 'step', no: 'steg' })} ${P.q.slice(0, P.i + 1).filter(x => x.r === s.r && own(x)).length} / ${P.q.filter(x => x.r === s.r && own(x)).length}`) : `${P.i + 1} / ${P.q.length}`;
  const showT = !n || (P.txt && !P.exam) || P.hint >= 1 || s.k !== 'act';
  return `<div class="pq"><div class="pc">${role}${cnt}</div>` +
    (s.k === 'act' ? `<div class="pt">${n ? '' : L({ en: 'Find: ', no: 'Finn: ' })}${showT ? `<b>${esc(shown(s))}</b>` : `<span class="hid">${L({ en: 'Where is the next step?', no: 'Hvor er neste steg?' })}</span>`}</div>` :
      `<div class="pt">${s.k === 'call' ? L({ en: 'Next is a call. Say it, then tap Done.', no: 'Neste er et kall. Si det, og trykk Ferdig.' }) : (s.unp ? L({ en: 'Next step (not placed on the cockpit yet). Do it, then tap Done.', no: 'Neste steg (ikke plassert på cockpiten ennå). Gjør det, og trykk Ferdig.' }) : L({ en: 'Next is a check or event. Do it, then tap Done.', no: 'Neste er en sjekk eller hendelse. Gjør den, og trykk Ferdig.' }))}${P.hint >= 1 || s.k === 'event' || P.txt ? `<br><b>${esc(s.t)}</b>` : ''}</div>`) +
    `<div class="pm">${P.tries ? `<span class="bad">✗ ${P.tries}</span>` : ''}${s.after && P.role === '*' ? `<small>⏸ ${L({ en: 'after', no: 'etter' })} ${esc(stepName(s.after))}</small>` : ''}</div>` +
    `<div class="frow">${s.k === 'act' && P.exam ? `<button class="btn sm" id="pskip">${L({ en: 'I don’t know', no: 'Vet ikke' })}</button>` : s.k === 'act' ? `<button class="btn sm" id="phint">${P.hint === 0 ? L({ en: 'Hint: show text', no: 'Hint: vis teksten' }) : L({ en: 'Hint: show where', no: 'Hint: vis hvor' })}</button><button class="btn sm" id="pskip">${L({ en: 'Show and go on', no: 'Vis og gå videre' })}</button>` : `<button class="btn sm pri" id="pdone">${L({ en: 'Done', no: 'Ferdig' })}</button><button class="btn sm" id="phint">${L({ en: 'Show it', no: 'Vis det' })}</button>`}<button class="btn sm" id="pstop">${L({ en: 'Stop', no: 'Stopp' })}</button></div></div>`; }
// bring the cockpit to the top of the screen, below whatever sticks to the top of the page (the section menu)
function toStage() { const w = document.querySelector('.fwrap'), r = w.getBoundingClientRect(); let top = 8;
  document.querySelectorAll('header,nav,.snav,[class*="sticky"]').forEach(e => { const cs = getComputedStyle(e); if (cs.position === 'fixed' && e.getBoundingClientRect().top <= 1) top = Math.max(top, e.getBoundingClientRect().bottom + 6); else if (cs.position === 'sticky') top = Math.max(top, (parseFloat(cs.top) || 0) + e.offsetHeight + 6); });
  if (r.top < top - 2 || r.top > innerHeight * 0.35) window.scrollTo({ top: scrollY + r.top - top, behavior: 'smooth' }); }
function pAuto() { const s = P.q[P.i]; if (!P.on || !s || !s.auto || P.live) return; const at = P.i;
  if (s.k === 'call') banner(L({ en: 'Checklist commanded', no: 'Sjekkliste kommandert' }), `${s.r}: ${s.t}`, col(s.r)); else if (s.k === 'event') banner(L({ en: 'Check', no: 'Sjekk' }), s.t, '#9AA5B1');
  if (F.placed(s)) ripple(s.x, s.y, null, 900); say(s.t);
  setTimeout(() => { if (!P.on || P.i !== at) return; banner(); P.done.add(s.id); P.i++; P.tries = 0; P.hint = 0; draw({ only: P.done, anim: s.id }); if (P.i >= P.q.length) pFinish(); panel(); pAuto(); }, s.k === 'act' ? 1300 : 2200); }
function say(t) { if (!P.speak || !t || !window.speechSynthesis) return; try { speechSynthesis.cancel(); const u = new SpeechSynthesisUtterance(String(t).replace(/–/g, ',')); u.lang = 'en-GB'; u.rate = 1.05; speechSynthesis.speak(u); } catch (e) {} }
function pHint() { const s = P.q[P.i]; if (!s) return; P.hint++; if (P.hint >= 2 && F.placed(s)) { ripple(s.x, s.y, null, 1600); setTimeout(() => ripple(s.x, s.y, null, 1600), 350); } panel(); }
function pTap(p) { if (!P.on) return; if (P.kind === 'draw') { if (P.mem) return; P.taps.push({ x: Math.round(p.x), y: Math.round(p.y) }); if (navigator.vibrate) try { navigator.vibrate(10); } catch (x) {} if (P.taps.length >= P.q.length) return memCheck(); memDraw(); pq(); return; } if (P.kind === 'flow' && P.role === '*' && cur.roles.length > 1 && !P.live && !P.ask) bothRoles(p); const s = P.q[P.i]; if (!s) return; if (s.auto) return; if (P.kind === 'order' || P.ask) { msg(L({ en: 'Choose from the list at the top of the cockpit.', no: 'Velg fra listen øverst på cockpiten.' })); return; } if (s.remote) { msg(L({ en: `Wait for ${s.r}.`, no: `Vent på ${s.r}.` })); return; } if (s.k !== 'act') { msg(L({ en: 'This one is a call: tap Done when you have said it.', no: 'Dette er et kall: trykk Ferdig når du har sagt det.' })); return; }
  const r = F.check(s, p.x, p.y, ac, A, tol()); ripple(p.x, p.y, r.ok); if (P.live) rSend({ t: 'tap', x: Math.round(p.x), y: Math.round(p.y), ok: r.ok });
  if (r.ok) { if (navigator.vibrate) try { navigator.vibrate(15); } catch (x) {} if (P.kind === 'flow' && P.pos && !P.live && F.stateOf(s.t).st) { P.ask = { o: F.stateChoices(cur, s), wrong: new Set() }; panel(); return; } pNext(false); } else { P.tries++; if (navigator.vibrate) try { navigator.vibrate([30, 40, 30]); } catch (x) {} if (P.tries >= 3 && P.hint < 2 && !P.exam) { P.hint = 2; ripple(s.x, s.y, null, 1800); } panel(); } }
/* both roles at once: the two pilots work in parallel, so the stored order between them is no rule. A tap that is not the
   step in line but is the next step of the other pilot (and that step is not waiting for one not yet done) takes that step
   first; each pilot's own order still has to be right. */
function bothRoles(p) { const c0 = P.q[P.i]; if (!c0 || (c0.k === 'act' && F.placed(c0) && F.check(c0, p.x, p.y, ac, A, tol()).ok)) return;
  for (const r of cur.roles) { if (r === c0.r) continue; const j = P.q.findIndex((q, k) => k > P.i && q.r === r && !P.done.has(q.id)); if (j < 0) continue; const q = P.q[j];
    if (q.k === 'act' && F.placed(q) && (!q.after || P.done.has(q.after)) && F.check(q, p.x, p.y, ac, A, tol()).ok) { P.q.splice(j, 1); P.q.splice(P.i, 0, q); P.tries = 0; P.hint = 0; return; } } }
function pPick(i, ord) { const s = P.q[P.i], c = ord ? P.cand : P.ask; if (!s || !c) return; const right = ord ? c.o[i] === s.t.trim() : c.o[i] === F.stateOf(s.t).st;
  if (right) { if (!ord && !P.exam) msg(s.t, 'ok'); return pNext(false); } c.wrong.add(i); P.tries++; if (navigator.vibrate) try { navigator.vibrate([30, 40, 30]); } catch (x) {} if (P.exam && !ord) { return pNext(false); } panel(); }
function pNext(manual, reveal) { const s = P.q[P.i]; if (!s || s.auto || s.remote) return; if (reveal && (P.ask || P.kind === 'order')) msg(s.t, 'ok'); P.ask = null; if (P.live) rSend({ t: 'step', id: s.id, tries: P.tries, hint: P.hint }); if (reveal && F.placed(s)) ripple(s.x, s.y, null, 1400); if (s.k === 'act') statAdd(s, P.tries > 0 || reveal, P.hint > 0);
  P.lastWhy = P.kind === 'flow' && !P.exam && whyOf(s) ? { t: s.t, w: whyOf(s), c: col(s.r) } : null;
  P.log.push({ r: s.r || '·', ok: !reveal, tries: P.tries, hint: P.hint > 0 }); if (reveal) P.log[P.log.length - 1].ok = false;
  if (P.kind === 'flow' || P.kind === 'order') P.done.add(s.id); P.i++; P.tries = 0; P.hint = 0; draw(P.kind === 'flow' || P.kind === 'order' ? { only: P.done, anim: s.id } : { hideAll: true }); if (s.k === 'call' && P.kind === 'flow') say(s.t); if (P.i >= P.q.length) pFinish(); panel(); pAuto(); }
function pFinish() { const sc = F.score(P.log), tot = P.log.length, first = P.log.filter(x => x.ok && !x.tries && !x.hint).length, pct = Math.round(first / Math.max(1, tot) * 100), sec = Math.round((Date.now() - P.t0) / 1000);
  P.res = { sc, pct, sec, tot, first }; if (P.kind === 'flow' && !cur.ex && !cur.tmp && (P.role === '*' || cur.steps.some(x => x.r === P.role))) { try { const B = JSON.parse(localStorage.getItem(BEST) || '{}'), k = cur.id + ':' + P.role + (P.exam ? ':exam' : ''), o = B[k]; if (!o || pct > o.pct || (pct === o.pct && sec < o.sec)) { B[k] = { pct, sec, at: Date.now() }; localStorage.setItem(BEST, JSON.stringify(B)); P.res.best = true; } } catch (e) {} }
  if (P.kind === 'flow') logRun(P.exam ? 'exam' : 'flow', pct);
  if (P.kind === 'flow' && !cur.ex && !cur.tmp) { try { const R = rev(); R[cur.id] = F.reviewNext(R[cur.id], pct, Date.now()); localStorage.setItem(REV, JSON.stringify(R)); } catch (e) {} flowSel(); }
  if (P.live) { RM.res[RM.role] = { pct, sec, tot, first }; rSend({ t: 'end', res: { pct, sec, tot, first } }); }
  draw({ notes: true }); }
function pResult() { if (P.kind === 'draw') return memResult(); const r = P.res || {}; return `<div class="pq res"><div class="pt"><b>${r.pct}%</b> ${L({ en: 'right first time', no: 'riktig på første forsøk' })}${r.best ? ` · <span class="okc">${L({ en: 'new best', no: 'ny rekord' })}</span>` : ''}</div>` +
  `<p>${r.first} / ${r.tot} ${L({ en: 'steps without a miss or hint', no: 'steg uten bom eller hint' })} · ${Math.floor(r.sec / 60)}:${String(r.sec % 60).padStart(2, '0')}</p>` +
  `<ul class="fpres">${Object.entries(r.sc || {}).filter(([k]) => k !== '·').map(([k, v]) => `<li style="--c:${col(k)}"><b>${k}</b> ${v.first}/${v.n} ${L({ en: 'first try', no: 'første forsøk' })} · ${v.miss} ${L({ en: 'misses', no: 'bom' })} · ${v.hints} ${L({ en: 'hints', no: 'hint' })}</li>`).join('')}</ul>` +
  `<div class="frow">${P.live ? `<button class="btn pri" id="ragain">↺ ${L({ en: 'Again together', no: 'Igjen sammen' })}</button>` : `<button class="btn pri" id="pagain">↺ ${L({ en: 'Again', no: 'Igjen' })}</button>`}<button class="btn" id="pcheck">${L({ en: 'Check against the flow', no: 'Sammenlign med flowen' })}</button><button class="btn" id="pstop">${L({ en: 'Close', no: 'Lukk' })}</button></div></div>`; }
/* from memory: the learner taps the whole flow with nothing shown, then checks. Each tap is marked: right control in the right
   place in the order (green), right control but out of order (amber, with the number it should have had), or no step there (red);
   steps never tapped get a red ring. Their own path is drawn over the real flow so the difference is plain to see. */
function memCheck() { if (!P.taps.length) return; const Q = P.q, used = new Set();
  const res = P.taps.map((t, i) => { if (Q[i] && F.check(Q[i], t.x, t.y, ac, A, tol()).ok) { used.add(i); return { t, st: 'ok', j: i }; } return { t, st: null, j: -1 }; });
  res.forEach(r => { if (r.st) return; const j = Q.findIndex((q, k) => !used.has(k) && F.check(q, r.t.x, r.t.y, ac, A, tol()).ok); if (j >= 0) { used.add(j); r.st = 'order'; r.j = j; } else r.st = 'miss'; });
  /* both roles from memory: each pilot's steps are their own sequence, so order is judged per role (the n-th tap on a PM step
     must be PM's n-th step), not against the stored order between the two pilots */
  if (P.role === '*' && cur.roles.length > 1) { const seen = {}; res.forEach(r => { if (r.st === 'miss') return; const q = Q[r.j], R = Q.filter(x => x.r === q.r), n = seen[q.r] = (seen[q.r] || 0) + 1; r.st = R.indexOf(q) === n - 1 ? 'ok' : 'order'; r.rn = n; r.rj = R.indexOf(q) + 1; }); }
  const missing = Q.map((q, k) => k).filter(k => !used.has(k)); Q.forEach((q, k) => statAdd(q, !res.some(r => r.j === k && r.st === 'ok')));
  P.mem = { res, missing, ok: res.filter(r => r.st === 'ok').length, order: res.filter(r => r.st === 'order').length, miss: res.filter(r => r.st === 'miss').length };
  logRun('mem', Math.round(P.mem.ok / Math.max(1, Q.length) * 100));
  P.memShow = true; P.i = Q.length; P.log = Q.map((q, k) => ({ r: q.r, ok: res.some(r => r.j === k && r.st === 'ok'), tries: 0, hint: false }));
  if (navigator.vibrate) try { navigator.vibrate(P.mem.ok === Q.length ? [20, 60, 20] : 40); } catch (x) {} memDraw(); pq(); panel(); }
function memDraw() { const m = P.mem; if (m && P.memShow) draw({ notes: true, role: P.role === '*' ? undefined : P.role }); else draw({ hideAll: true });
  const T = P.taps || [], out = [], c = P.role && P.role !== '*' ? col(P.role) : '#FFFFFF', k = Math.max(1, cur.style.ls);
  const both = P.role === '*' && cur.roles.length > 1, pl = (T2, cc, dash) => T2.length > 1 ? `<polyline points="${T2.map(t => t.x + ',' + t.y).join(' ')}" fill="none" stroke="#000" stroke-opacity=".5" stroke-width="${cur.style.lw + 3}" stroke-linejoin="round"/><polyline points="${T2.map(t => t.x + ',' + t.y).join(' ')}" fill="none" stroke="${cc}" stroke-width="${Math.max(2, cur.style.lw - 1)}" stroke-dasharray="${dash ? '7 6' : '0'}" stroke-linejoin="round"/>` : '';
  /* both roles: no line before the check (a tap has no pilot yet), afterwards one line per pilot through that pilot's taps */
  if (both) { if (m) cur.roles.forEach(r => out.push(pl(m.res.filter(x => x.st !== 'miss' && P.q[x.j].r === r).map(x => x.t), col(r), true))); }
  else if (T.length > 1) out.push(`<polyline points="${T.map(t => t.x + ',' + t.y).join(' ')}" fill="none" stroke="#000" stroke-opacity=".5" stroke-width="${cur.style.lw + 3}" stroke-linejoin="round"/><polyline points="${T.map(t => t.x + ',' + t.y).join(' ')}" fill="none" stroke="${m ? '#FFFFFF' : c}" stroke-width="${Math.max(2, cur.style.lw - 1)}" stroke-dasharray="${m ? '7 6' : '0'}" stroke-linejoin="round"/>`);
  if (m) m.missing.forEach(j => { const q = P.q[j]; out.push(`<circle cx="${q.x}" cy="${q.y}" r="${24 * k}" fill="none" stroke="#FF4D4D" stroke-width="3" stroke-dasharray="6 4"/><text x="${q.x}" y="${q.y - 28 * k}" text-anchor="middle" class="memx">${L({ en: 'missed', no: 'glemt' })}</text>`); });
  T.forEach((t, i) => { const r = m && m.res[i], fc = !r ? c : r.st === 'ok' ? '#3CCB7F' : r.st === 'order' ? '#F2A623' : '#FF4D4D', lab = !r ? i + 1 : r.st === 'ok' ? '✓' : r.st === 'order' ? (r.rn ? `${r.rn}→${r.rj}` : `${i + 1}→${r.j + 1}`) : '✗';
    out.push(`<g transform="translate(${t.x} ${t.y})"><circle r="${11 * k}" fill="${fc}" stroke="#0B0F12" stroke-width="2.5"/><text y="${4 * k}" text-anchor="middle" class="memn" style="font-size:${(String(lab).length > 2 ? 8 : 12) * k}px">${lab}</text></g>`); });
  $('ov').insertAdjacentHTML('beforeend', `<g class="mem">${out.join('')}</g>`); }
function memResult() { const m = P.mem || { ok: 0, order: 0, miss: 0, missing: [] }, n = P.q.length, pct = Math.round(m.ok / Math.max(1, n) * 100);
  const sw = m.res ? m.res.filter(r => r.st === 'order').map((r, i) => `<li><b>${m.res.indexOf(r) + 1}</b> → ${esc(P.q[r.j].t || '')} <small>(${L({ en: 'step', no: 'steg' })} ${r.j + 1})</small></li>`) : [];
  return `<div class="pq res"><div class="pt"><b>${pct}%</b> ${L({ en: 'in the right place and order', no: 'på rett sted og i rett rekkefølge' })}</div>` +
    `<ul class="fpres mem"><li style="--c:#3CCB7F">✓ ${m.ok} ${L({ en: 'right', no: 'riktige' })}</li><li style="--c:#F2A623">⇄ ${m.order} ${L({ en: 'right control, wrong order', no: 'riktig bryter, feil rekkefølge' })}</li><li style="--c:#FF4D4D">✗ ${m.miss} ${L({ en: 'no step there', no: 'ikke et steg der' })} · ${m.missing.length} ${L({ en: 'missed', no: 'glemt' })}</li></ul>` +
    (sw.length ? `<p class="fex">${L({ en: 'Out of order', no: 'Feil rekkefølge' })}:</p><ol class="memsw">${sw.join('')}</ol>` : '') +
    (m.missing.length ? `<p class="fex">${L({ en: 'Missed', no: 'Glemt' })}: ${m.missing.map(j => esc(P.q[j].t || L({ en: 'step', no: 'steg' }) + ' ' + (j + 1))).join(', ')}</p>` : '') +
    `<div class="frow"><button class="btn pri" id="pagain">↺ ${L({ en: 'Again', no: 'Igjen' })}</button><button class="btn" id="pmshow">${P.memShow ? L({ en: 'Hide the real flow', no: 'Skjul den riktige flowen' }) : L({ en: 'Show the real flow', no: 'Vis den riktige flowen' })}</button><button class="btn" id="pstop">${L({ en: 'Close', no: 'Lukk' })}</button></div></div>`; }
function pEnd() { P.on = false; P.res = null; pq(); $('ov').classList.remove('chk'); draw(mode === 'practise' ? { hideAll: true } : {}); panel(); }
function revTxt() { if (!cur || cur.ex) return ''; const o = rev()[cur.id]; if (!o) return ''; const d = Math.ceil((o.due - Date.now()) / 864e5);
  return `<p class="fex">${d <= 0 ? '● ' + L({ en: 'Due for review today.', no: 'Klar for repetisjon i dag.' }) : L({ en: `Next review in ${d} ${d === 1 ? 'day' : 'days'}.`, no: `Neste repetisjon om ${d} ${d === 1 ? 'dag' : 'dager'}.` })}</p>`; }
function bestTxt() { if (!cur || cur.ex) return ''; let B = {}; try { B = JSON.parse(localStorage.getItem(BEST) || '{}'); } catch (e) {} const rows = cur.roles.concat(cur.roles.length > 1 ? ['*'] : []).map(r => [r, B[cur.id + ':' + r]]).filter(x => x[1]);
  const ex = cur.roles.map(r => [r, B[cur.id + ':' + r + ':exam']]).filter(x => x[1]); rows.push(...ex.map(([r, o]) => [r + ' ' + L({ en: 'check ride', no: 'sjekkflyging' }), o]));
  return rows.length ? `<p class="fbest">${L({ en: 'Best', no: 'Beste' })}: ${rows.map(([r, o]) => `${r === '*' ? L({ en: 'both', no: 'begge' }) : r} ${o.pct}% (${Math.floor(o.sec / 60)}:${String(o.sec % 60).padStart(2, '0')})`).join(' · ')}</p>` : ''; }

/* ---------- together: a live room for two pilots (functions/api/room.js) ----------
   The host shares the flow (never a photo); the partner gets it as a temporary flow. Practice runs in flow order across both
   roles: your steps you find, your partner's steps you watch happen (their taps show as rings in their colour). */
const RM = { code: null, me: null, host: false, name: '', role: null, members: [], seq: 0, t: null, busy: false, live: false, res: {}, err: '', mine: null, lastSeen: 0 };
try { RM.name = localStorage.getItem('bb-flows-name') || ''; } catch (e) {}
async function api(o) { const r = await fetch('/api/room', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(o) }); const j = await r.json().catch(() => ({ ok: false, message: 'No answer from the server.' })); if (!j.ok) throw new Error(j.message || j.error || 'Error'); return j; }
async function rOpen() { const name = ($('rname') || {}).value || RM.name || 'Pilot', role = ($('rrole') || {}).value || cur.roles[0]; rName(name);
  const o = JSON.parse(JSON.stringify(cur)); delete o.ex; if (o.img) o.img = { w: o.img.w, h: o.img.h, name: o.img.name, id: '' };
  try { RM.busy = true; panel(); const j = await api({ op: 'create', flow: o, name, role }); Object.assign(RM, { code: j.code, me: j.me, host: true, role, seq: 0, members: [{ id: j.me.slice(0, 8), name, role, on: true }], live: false, res: {}, err: '' }); RM.mine = cur; rStore(); rPoll(); }
  catch (e) { RM.err = e.message; } RM.busy = false; panel(); }
async function rJoin(code, me) { const name = ($('rname') || {}).value || RM.name || 'Pilot'; let role = ($('rrole') || {}).value || null; rName(name);
  try { RM.busy = true; RM.err = ''; panel(); const j = await api({ op: 'join', code, name, role: role || 'PM', me }); const f = F.clean(j.flow); f.tmp = true; f.id = 'room-' + j.code;
    Object.assign(RM, { code: j.code, me: j.me, host: false, seq: j.seq, members: j.members, live: false, res: {}, err: '' });
    // take the role you picked if it is free, otherwise the free one (two pilots, two roles)
    const taken = j.members.filter(m => m.id !== j.me.slice(0, 8) && m.on).map(m => m.role), want = role;
    if (!role || !f.roles.includes(role) || taken.includes(role)) role = f.roles.find(r => !taken.includes(r)) || f.roles[0];
    if (role !== want || !want) { await api({ op: 'send', code: j.code, me: j.me, ev: { t: 'role', role } }); j.members.forEach(m => { if (m.id === j.me.slice(0, 8)) m.role = role; }); RM.members = j.members; }
    RM.role = role; rStore(); RM.mine = null; await open(f); setMode('together'); rPoll(); await rSend({ t: 'hello', name, role }); }
  catch (e) { RM.err = e.message; } RM.busy = false; panel(); }
function rName(n) { RM.name = String(n || '').trim().slice(0, 24); try { localStorage.setItem('bb-flows-name', RM.name); } catch (e) {} }
function rStore() { try { sessionStorage.setItem('bb-flows-room', JSON.stringify({ code: RM.code, me: RM.me, host: RM.host, role: RM.role })); } catch (e) {} }
async function rLeave() { const c = RM.code, me = RM.me; clearTimeout(RM.t); Object.assign(RM, { code: null, me: null, live: false, members: [], res: {} }); try { sessionStorage.removeItem('bb-flows-room'); } catch (e) {} P.on = false; P.live = false; pq();
  if (c) api({ op: 'leave', code: c, me }).catch(() => {}); if (cur && cur.tmp) await open(FL[0] || F.example('a320', A)); panel(); }
async function rSend(ev) { if (!RM.code) return; try { await api({ op: 'send', code: RM.code, me: RM.me, ev }); } catch (e) { if (/not in this room|no room/i.test(e.message)) { RM.err = e.message; rLeave(); } } }
async function rPoll() { clearTimeout(RM.t); if (!RM.code) return;
  if (document.hidden) { RM.t = setTimeout(rPoll, 3000); return; }
  try { const r = await fetch(`/api/room?c=${encodeURIComponent(RM.code)}&me=${encodeURIComponent(RM.me)}&since=${RM.seq}`); const j = await r.json();
    if (!j.ok) { if (r.status === 403 || r.status === 404) { RM.err = j.message; rLeave(); return; } throw new Error(j.message); }
    const before = JSON.stringify(RM.members); RM.members = j.members; RM.seq = Math.max(RM.seq, j.seq); j.ev.forEach(rOn);
    if (JSON.stringify(RM.members) !== before && mode === 'together') panel(); }
  catch (e) {}
  const partner = RM.members.some(m => m.id !== RM.me.slice(0, 8) && m.on);
  RM.t = setTimeout(rPoll, RM.live ? 900 : partner ? 2500 : 2000); }
function rOn(e) { const who = RM.members.find(m => m.id === e.from), rl = (who && who.role) || e.role;
  if (e.t === 'hello' || e.t === 'role') { if (mode === 'together') panel(); return; }
  if (e.t === 'start') { rStart(false); return; }
  if (e.t === 'reset') { P.on = false; P.live = false; RM.live = false; pq(); draw(); panel(); return; }
  if (e.t === 'tap' && P.live) { ringFor(e.x, e.y, rl, e.ok); return; }
  if (e.t === 'step' && P.live) { const i = P.q.findIndex((x, k) => k >= P.i && x.id === e.id); if (i < 0) return;
    for (let k = P.i; k <= i; k++) P.done.add(P.q[k].id); const s = P.q[i]; P.i = i + 1; P.tries = 0; P.hint = 0;
    if (s.k === 'call') { banner(L({ en: 'Checklist commanded', no: 'Sjekkliste kommandert' }), `${s.r}: ${s.t}`, col(s.r)); say(s.t); setTimeout(() => banner(), 2600); }
    draw({ only: P.done, anim: s.id }); if (P.i >= P.q.length) pFinish(); panel(); return; }
  if (e.t === 'end') { RM.res[rl || '?'] = e.res; if (mode === 'together') panel(); } }
function ringFor(x, y, r, ok) { const g = $('fx'), c = document.createElementNS(NS, 'circle'); c.setAttribute('cx', x); c.setAttribute('cy', y); c.setAttribute('r', 10); c.setAttribute('class', 'rip'); c.style.stroke = ok === false ? '#FF5A5A' : col(r); c.style.strokeDasharray = '6 4'; g.appendChild(c); setTimeout(() => c.remove(), 1100); }
function rStart(mine) { if (mode !== 'together') setMode('together'); if (mine) rSend({ t: 'start', at: Date.now() }); RM.live = true; RM.res = {}; stopAll(); P.exam = false; P.kind = 'flow'; P.role = RM.role; P.log = []; P.i = 0; P.tries = 0; P.hint = 0; P.done = new Set(); P.t0 = Date.now(); P.live = true;
  P.q = cur.steps.map(asText).map(s => s.r !== RM.role ? Object.assign({}, s, { remote: true }) : s);
  P.on = true; mode = 'together'; draw({ only: P.done }); panel(); toStage(); clearTimeout(RM.t); rPoll(); }
function roomCard() { const meId = RM.me.slice(0, 8), mine = RM.members.find(m => m.id === meId) || { name: RM.name, role: RM.role, on: true }, other = RM.members.filter(m => m.id !== meId);
  const av = (m, you) => `<div class="rav${m.on ? ' on' : ''}" style="--c:${col(m.role)}"><i>${esc((m.name || '?').slice(0, 1).toUpperCase())}</i><b>${esc(m.name)}${you ? ` <small>(${L({ en: 'you', no: 'deg' })})</small>` : ''}</b><span>${esc(m.role)}</span></div>`;
  const ready = other.some(m => m.on), link = location.origin + location.pathname + '#room=' + RM.code;
  const res = Object.keys(RM.res).length ? `<ul class="fpres">${Object.entries(RM.res).map(([r, v]) => `<li style="--c:${col(r)}"><b>${esc(r)}</b> ${v.pct}% ${L({ en: 'first try', no: 'første forsøk' })} · ${v.first}/${v.tot} · ${Math.floor(v.sec / 60)}:${String(v.sec % 60).padStart(2, '0')}</li>`).join('')}</ul>` : '';
  return `<div class="room"><h3>${L({ en: RM.host ? 'Your room' : 'Room', no: RM.host ? 'Rommet ditt' : 'Rom' })}</h3><div class="ravs">${av(mine, true)}<span class="rline${ready ? ' on' : ''}"></span>${other.length ? other.map(m => av(m)).join('') : `<div class="rav wait"><i>?</i><b>${L({ en: 'Waiting…', no: 'Venter …' })}</b><span>${esc(cur.roles.find(r => r !== RM.role) || '')}</span></div>`}</div>` +
    `<p class="rst${ready ? ' ok' : ''}">${ready ? (RM.live ? L({ en: 'Live: both pilots connected', no: 'Direkte: begge pilotene er koblet til' }) : L({ en: 'Both pilots connected: ready', no: 'Begge pilotene er koblet til: klare' })) : L({ en: 'Waiting for your partner…', no: 'Venter på partneren din …' })}</p>` +
    `<label class="rcode">${L({ en: 'Room code', no: 'Romkode' })}<span><code>${esc(RM.code)}</code><button class="btn sm" id="rcopy">${L({ en: 'Copy link', no: 'Kopier lenke' })}</button>${navigator.share ? `<button class="btn sm" id="rshare">${L({ en: 'Share', no: 'Del' })}</button>` : ''}</span></label>` +
    `<p class="note">${L({ en: 'Your partner opens the link, or NORDAP → Flow trainer → Together and types the code. No account needed.', no: 'Partneren åpner lenken, eller NORDAP → Flow-trener → Sammen og skriver koden. Ingen konto trengs.' })}</p>` +
    (cur.ac === 'img' ? `<p class="fex">${L({ en: 'This flow is drawn on a photo, and photos are never shared: your partner adds their own picture of the same cockpit, or you both use a NORDAP cockpit.', no: 'Flowen er tegnet på et bilde, og bilder deles aldri: partneren legger til sitt eget bilde av samme cockpit, eller dere bruker begge en NORDAP-cockpit.' })}</p>` : '') + res +
    `<div class="frow">${RM.live ? `<button class="btn" id="rreset">↺ ${L({ en: 'Restart', no: 'Start på nytt' })}</button>` : `<button class="btn pri" id="rstart"${ready ? '' : ' disabled'}>▶ ${L({ en: 'Start the flow together', no: 'Start flowen sammen' })}</button>`}<button class="btn warn" id="rleave">${L({ en: 'Leave', no: 'Forlat' })}</button>${cur.tmp ? `<button class="btn" id="rsave">${L({ en: 'Save a copy', no: 'Lagre en kopi' })}</button>` : ''}</div>` +
    `<p class="note">${L({ en: 'In flow order: you find your own steps; your partner’s taps show as dashed rings in their colour, and their checklist calls appear on your screen.', no: 'I flow-rekkefølge: du finner dine egne steg; partnerens trykk vises som stiplede ringer i deres farge, og sjekklistekallene deres kommer opp på skjermen din.' })}</p></div>`; }
function roomForm() { const h = (location.hash.match(/room=([\w-]+)/) || [])[1] || '';
  return `<p>${L({ en: 'Practise with a partner on another phone, tablet or computer: one PF and one PM, in real time. No account needed.', no: 'Øv sammen med en partner på en annen telefon, nettbrett eller PC: én PF og én PM, i sanntid. Ingen konto trengs.' })}</p>` +
    `<div class="frow"><label class="grow">${L({ en: 'Your name', no: 'Navnet ditt' })}<input id="rname" maxlength="24" value="${esc(RM.name)}" placeholder="${esc(L({ en: 'e.g. Goose', no: 'f.eks. Goose' }))}"></label><label>${L({ en: 'Your role', no: 'Rollen din' })}<select id="rrole">${cur.roles.map(r => `<option>${r}</option>`).join('')}</select></label></div>` +
    (cur.roles.length < 2 ? `<p class="fex">${L({ en: 'This flow has one pilot. A room is for flows with two roles: change Roles to PF / PM under Build.', no: 'Denne flowen har én pilot. Et rom er for flows med to roller: endre Roller til PF / PM under Bygg.' })}</p>` : `<div class="frow"><button class="btn pri" id="ropen"${RM.busy || cur.tmp ? ' disabled' : ''}>${L({ en: 'Open a room with this flow', no: 'Åpne et rom med denne flowen' })}</button></div>`) +
    `<h3 style="margin:16px 0 6px">${L({ en: 'Join a room', no: 'Bli med i et rom' })}</h3><div class="frow"><label class="grow">${L({ en: 'Room code or link', no: 'Romkode eller lenke' })}<input id="rjc" value="${esc(h)}" placeholder="oscar-beacon-6209" autocapitalize="none" autocomplete="off"></label><button class="btn pri" id="rjoin"${RM.busy ? ' disabled' : ''}>${L({ en: 'Join', no: 'Bli med' })}</button></div>` +
    (RM.err ? `<p class="fmsg err">${esc(RM.err)}</p>` : ''); }

/* ---------- modes ---------- */
function stopAll() { wPause(); P.on = false; P.res = null; pq(); banner(); now(); $('ov').classList.remove('chk'); }
function modeHint() { const h = $('fmh'), T = { view: [{ en: 'See', no: 'Se' }, { en: 'the whole flow at once. Tap a step to find it. ‹ › goes to the next flow.', no: 'hele flowen på én gang. Trykk på et steg for å finne det. ‹ › går til neste flow.' }], watch: [{ en: 'Play', no: 'Spill av' }, { en: 'the flow step by step, in order.', no: 'flowen steg for steg, i rekkefølge.' }], practise: [{ en: 'Practise', no: 'Øv' }, { en: 'tap where each step is until you know the flow by heart.', no: 'trykk der hvert steg er til du kan flowen utenat.' }], together: [{ en: 'With a partner', no: 'Med partner' }, { en: 'one of you is PF, the other PM, each on your own phone.', no: 'én er PF, den andre PM, hver på sin telefon.' }], build: [{ en: 'Build', no: 'Bygg' }, { en: 'make your own flow or change a copy.', no: 'lag din egen flow eller endre en kopi.' }] }[mode]; if (h && T) h.innerHTML = `<b>${L(T[0])}:</b> ${L(T[1])}`; }
function setMode(m) { if (QD.on && m !== 'build') qdStop(); if (P.live && m !== 'together') { P.live = false; RM.live = false; } stopAll(); if (mode === 'view' && m !== 'view') { hidden = {}; sel = null; } mode = m; document.querySelectorAll('#fguide li[data-m]').forEach(li => li.classList.toggle('on', li.dataset.m === m)); document.querySelectorAll('.fmode button').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.m === m))); $('app').dataset.mode = m; modeHint();
  if (m === 'watch') { W.i = 0; draw({ upto: 0 }); } else if (m === 'practise') draw({ hideAll: true }); else draw(); panel(); }
const RMX = { RM, rJoin };

/* ---------- files, links, picture export ---------- */
function download(name, blob) { const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1500); }
const fileName = (ext) => (cur.name || 'flow').replace(/[^\w\- ]+/g, '').trim().replace(/\s+/g, '-').slice(0, 40) + ext;
async function exportFile() { const o = JSON.parse(JSON.stringify(cur)); delete o.ex; if (cur.ac === 'img' && cur.img && cur.img.id) { try { const r = await imgGet(cur.img.id); if (r && r.blob) o.imgData = await new Promise(ok => { const fr = new FileReader(); fr.onload = () => ok(fr.result); fr.readAsDataURL(r.blob); }); } catch (e) {} }
  download(fileName('.bbflow.json'), new Blob([JSON.stringify({ birdbird: 'flow', v: 1, flow: o })], { type: 'application/json' })); }
async function importFile(file) { try { const j = JSON.parse(await file.text()), o = j && (j.flow || j); const f = F.clean(o); if (!f) throw new Error('not a flow');
  if (o.imgData && /^data:image\/(jpeg|png|webp);base64,/.test(o.imgData)) { const blob = await (await fetch(o.imgData)).blob(); const id = 'img-' + F.uid(); await imgPut({ id, blob, w: f.img ? f.img.w : 1000, h: f.img ? f.img.h : 750, name: f.img ? f.img.name : 'cockpit', at: Date.now() }); f.img = Object.assign({}, f.img || {}, { id }); }
  if (FL.some(x => x.id === f.id)) f.id = F.uid(); FL.unshift(f); save(); await open(f); msg(L({ en: 'Flow imported.', no: 'Flowen er importert.' }), 'ok'); }
  catch (e) { msg(L({ en: 'That is not a NORDAP flow file.', no: 'Det er ikke en NORDAP-flowfil.' }), 'err'); } }
async function share() { const url = location.origin + location.pathname + '#f=' + F.encode(cur), txt = cur.name + ' · NORDAP';
  if (url.length > 60000) { msg(L({ en: 'This flow is too large for a link: use Save as file.', no: 'Flowen er for stor for en lenke: bruk Lagre som fil.' }), 'err'); return; }
  try { if (navigator.share && /Mobi|Android|iPhone|iPad/.test(navigator.userAgent)) { await navigator.share({ title: txt, url }); return; } await navigator.clipboard.writeText(url); msg(L({ en: 'Link copied. Photos are not in the link: the other pilot adds their own.', no: 'Lenken er kopiert. Bilder er ikke med i lenken: den andre piloten legger til sitt eget.' }), 'ok'); }
  catch (e) { prompt(L({ en: 'Copy the link', no: 'Kopier lenken' }), url); } }
const bgFile = () => PH() ? PH().file : ac && ac.img ? ac.img.hi : '';
async function phData(x) { try { const b = await (await fetch(bgFile())).blob(); const d = await new Promise(ok => { const fr = new FileReader(); fr.onload = () => ok(fr.result); fr.readAsDataURL(b); }); return x.replace(/href="[^"]+"/, () => `href="${d}"`); } catch (e) { return x; } }
async function png() { const svg = $('cv'), Hh = H(), sc = 2; draw(mode === 'practise' ? { lines: true } : { notes: true, lines: true });
  let bgx = $('bg').innerHTML; if (bgFile()) bgx = await phData(bgx); else if (cur.ac === 'img' && imgURL) { const r = await imgGet(cur.img.id); const d = await new Promise(ok => { const fr = new FileReader(); fr.onload = () => ok(fr.result); fr.readAsDataURL(r.blob); }); bgx = `<image href="${d}" x="0" y="0" width="1000" height="${Hh}" preserveAspectRatio="none"/>`; }
  const legend = cur.roles.map((r, i) => `<circle cx="${30 + i * 120}" cy="${Hh + 30}" r="9" fill="${col(r)}"/><text x="${46 + i * 120}" y="${Hh + 35}" font-family="sans-serif" font-size="15" fill="#fff">${r}</text>`).join('') + `<text x="980" y="${Hh + 35}" text-anchor="end" font-family="sans-serif" font-size="14" fill="#9AA5B1">${esc(cur.name)} · nordap.eu</text>`;
  const css = '.fz{font:700 11px sans-serif;fill:#9AA5B1;letter-spacing:.08em}.pbl{font-family:monospace;font-weight:800}.phc{font:600 12px sans-serif;fill:#fff;paint-order:stroke;stroke:#000;stroke-width:3px;opacity:.85}.fpn{font:700 11px sans-serif;fill:#D7DCE1}.fpn.scr{fill:#7FD1A0}.ftn{font-family:sans-serif;fill:#E9ECEF}.bn{font:800 15px sans-serif;fill:#0B0F12}.bl{font:700 13px sans-serif;fill:#fff;paint-order:stroke;stroke:#000;stroke-width:3px}.nt{font:600 12px sans-serif;fill:#3B3000}';
  const s = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1000 ${Hh + 60}" width="${1000 * sc}" height="${(Hh + 60) * sc}"><style>${css}</style><rect width="1000" height="${Hh + 60}" fill="#14181C"/>${bgx}${$('ov').innerHTML}${legend}</svg>`;
  const img = new Image(); img.onload = () => { const c = document.createElement('canvas'); c.width = 1000 * sc; c.height = (Hh + 60) * sc; c.getContext('2d').drawImage(img, 0, 0); c.toBlob(b => download(fileName('.png'), b), 'image/png'); };
  img.onerror = () => msg(L({ en: 'Could not make the picture.', no: 'Kunne ikke lage bildet.' }), 'err'); img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(s); if (mode === 'watch') draw({ upto: W.i }); else if (mode === 'view') draw(); }

/* ---------- video: the flow drawn step by step, recorded from a canvas (MP4 where the browser can, else WebM) ---------- */
async function video() { if (!window.MediaRecorder || !HTMLCanvasElement.prototype.captureStream) { msg(L({ en: 'This browser cannot record video. Try Chrome, Edge or Safari.', no: 'Denne nettleseren kan ikke ta opp video. Prøv Chrome, Edge eller Safari.' }), 'err'); return; }
  const S = cur.steps.filter(x => !hidden[x.r]); if (!S.length) return; const Hh = H(), k = 1.08, top = 120, bot = 150, Wd = Math.round(1000 * k), Ht = Math.round(Hh * k) + top + bot;
  let bgs = $('bg').innerHTML; if (bgFile()) bgs = await phData(bgs); else if (cur.ac === 'img' && cur.img && cur.img.id) { const r = await imgGet(cur.img.id); if (r && r.blob) { const d = await new Promise(ok => { const fr = new FileReader(); fr.onload = () => ok(fr.result); fr.readAsDataURL(r.blob); }); bgs = `<image href="${d}" x="0" y="0" width="1000" height="${Hh}" preserveAspectRatio="none"/>`; } }
  const css = '.fz{font:700 11px sans-serif;fill:#9AA5B1;letter-spacing:.08em}.phc{font:600 12px sans-serif;fill:#fff;paint-order:stroke;stroke:#000;stroke-width:3px;opacity:.85}.fpn{font:700 11px sans-serif;fill:#D7DCE1}.fpn.scr{fill:#7FD1A0}.ftn{font-family:sans-serif;fill:#E9ECEF}.nophoto{font:600 26px sans-serif;fill:#9AA5B1}';
  const bgImg = await new Promise((ok, ko) => { const im = new Image(); im.onload = () => ok(im); im.onerror = ko; im.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1000 ${Hh}" width="${Wd}" height="${Math.round(Hh * k)}"><style>${css}</style>${bgs}</svg>`); });
  const c = document.createElement('canvas'); c.width = Wd; c.height = Ht; const x = c.getContext('2d'), X = v => v * k, Y = v => top + v * k;
  const quad = (a, b) => { const mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2, dx = b.x - a.x, dy = b.y - a.y, L0 = Math.hypot(dx, dy) || 1, kk = Math.min(40, L0 * 0.12) * (b.bend == null ? 1 : b.bend); return { cx: mx - dy / L0 * kk, cy: my + dx / L0 * kk, L0 }; };
  const qp = (a, b, q, t) => [(1 - t) * (1 - t) * a.x + 2 * (1 - t) * t * q.cx + t * t * b.x, (1 - t) * (1 - t) * a.y + 2 * (1 - t) * t * q.cy + t * t * b.y];
  function line(a, b, col, prog) { const q = quad(a, b), r = 15 * cur.style.ls, t0 = Math.min(.45, r / q.L0), t1 = t0 + (Math.max(.55, 1 - (r + 4) / q.L0) - t0) * prog, n = 24;
    x.lineCap = 'round'; [[ 'rgba(0,0,0,.45)', cur.style.lw + 3 ], [col, cur.style.lw]].forEach(([cc, w]) => { x.strokeStyle = cc; x.lineWidth = w * k; x.beginPath(); for (let i = 0; i <= n; i++) { const p = qp(a, b, q, t0 + (t1 - t0) * i / n); i ? x.lineTo(X(p[0]), Y(p[1])) : x.moveTo(X(p[0]), Y(p[1])); } x.stroke(); });
    if (prog > .98) { const p1 = qp(a, b, q, t1), p0 = qp(a, b, q, t1 - .03), ang = Math.atan2(p1[1] - p0[1], p1[0] - p0[0]), s = 9 * k * Math.max(1, cur.style.lw / 3); x.fillStyle = col; x.beginPath(); x.moveTo(X(p1[0]) + Math.cos(ang) * s, Y(p1[1]) + Math.sin(ang) * s); x.lineTo(X(p1[0]) + Math.cos(ang + 2.5) * s, Y(p1[1]) + Math.sin(ang + 2.5) * s); x.lineTo(X(p1[0]) + Math.cos(ang - 2.5) * s, Y(p1[1]) + Math.sin(ang - 2.5) * s); x.fill(); } }
  function badge(s, sc) { const R = 15 * cur.style.ls * k * sc, cx = X(s.x), cy = Y(s.y); x.fillStyle = col(s.r); x.strokeStyle = '#0B0F12'; x.lineWidth = 2.5 * k; x.beginPath(); if (s.k === 'call') x.rect(cx - R, cy - R, 2 * R, 2 * R); else x.arc(cx, cy, R, 0, 7); x.fill(); x.stroke();
    const b = s.k === 'call' ? '✓' : F.badge(cur, s); x.fillStyle = '#0B0F12'; x.font = `800 ${Math.round((b.length > 2 ? 11 : 15) * cur.style.ls * k * sc)}px sans-serif`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(b, cx, cy + 1); }
  function text(t, px, y0, colr, w, bold) { x.fillStyle = colr; x.font = `${bold ? 800 : 600} ${px}px sans-serif`; x.textAlign = 'left'; x.textBaseline = 'alphabetic'; const words = String(t).split(' '); let line0 = '', y = y0; for (const wd of words) { if (x.measureText(line0 + wd).width > w && line0) { x.fillText(line0, 40, y); line0 = ''; y += px * 1.25; } line0 += wd + ' '; } x.fillText(line0, 40, y); }
  function frame(i, t) { x.fillStyle = '#0E1114'; x.fillRect(0, 0, Wd, Ht); x.drawImage(bgImg, 0, top);
    text(cur.name, 38, 58, '#fff', Wd - 80, true); text(cur.roles.map(r => r).join(' · ') + ' · nordap.eu', 22, 94, '#9AA5B1', Wd - 80);
    const shown = S.slice(0, i + 1).filter(F.placed); cur.roles.forEach(r => { const R = shown.filter(s => s.r === r); for (let j = 1; j < R.length; j++) line(R[j - 1], R[j], col(r), R[j] === S[i] && F.placed(S[i]) ? Math.min(1, t / .6) : 1); });
    shown.forEach(s => badge(s, s === S[i] ? Math.min(1, Math.max(0, (t - .45) / .25)) : 1));
    const s = S[i]; if (s) { x.fillStyle = col(s.r); x.fillRect(0, Ht - bot, 10, bot); text((s.k === 'call' ? '☑ ' : s.k === 'event' ? '⚑ ' : F.badge(cur, s) + '  ') + s.r, 26, Ht - bot + 48, col(s.r), Wd - 80, true); text(s.t || '', 34, Ht - bot + 96, '#fff', Wd - 80, true); } }
  const type = ['video/mp4;codecs=avc1', 'video/mp4', 'video/webm;codecs=vp9', 'video/webm'].find(t => MediaRecorder.isTypeSupported(t)); if (!type) { msg(L({ en: 'This browser cannot record video.', no: 'Denne nettleseren kan ikke ta opp video.' }), 'err'); return; }
  const st = c.captureStream(30), rec = new MediaRecorder(st, { mimeType: type, videoBitsPerSecond: 6e6 }), parts = []; rec.ondataavailable = e => { if (e.data.size) parts.push(e.data); };
  const done = new Promise(ok => rec.onstop = ok); rec.start(500); const per = s => s.k === 'act' ? 1.1 : 2.2, total = S.reduce((a, s) => a + per(s), 0) + 1.5; let t0 = performance.now();
  await new Promise(ok => { const tick = () => { const el = (performance.now() - t0) / 1000; let acc = 0, i = 0; for (; i < S.length; i++) { if (el < acc + per(S[i])) break; acc += per(S[i]); }
    frame(Math.min(i, S.length - 1), i < S.length ? (el - acc) / per(S[i]) * (S[i].k === 'act' ? 1 : 2) : 1); msg(L({ en: `Recording the video… ${Math.max(0, Math.ceil(total - el))} s`, no: `Tar opp videoen … ${Math.max(0, Math.ceil(total - el))} s` }));
    if (el >= total) ok(); else requestAnimationFrame(tick); }; tick(); });
  rec.stop(); await done; download(fileName(type.includes('mp4') ? '.mp4' : '.webm'), new Blob(parts, { type: type.split(';')[0] })); msg(L({ en: 'Video saved.', no: 'Videoen er lagret.' }), 'ok'); }

/* ---------- new flow ---------- */
/* the NORDAP cockpits as <optgroup>s: airliners, turboprops, training aircraft; the same list and order everywhere */
function acOpts(sel) { return A.groups.map(g => g.list.length ? `<optgroup label="${esc(L(g))}">` + g.list.map(a => `<option value="${a.id}"${sel === a.id ? ' selected' : ''}>${esc(a.name)}${a.img ? '' : ' · ' + esc(L({ en: 'drawing', no: 'tegning' }))}</option>`).join('') + '</optgroup>' : '').join(''); }
function newDialog() { const d = $('dnew'); $('nname').value = ''; $('nac').innerHTML = `<option value="img">${esc(L({ en: 'My own cockpit photo or PDF', no: 'Mitt eget cockpitbilde eller PDF' }))}</option>` + acOpts('') + `<optgroup label="${esc(L({ en: 'Real photos (free licence)', no: 'Ekte foto (fri lisens)' }))}">` + A.photos.map(a => `<option value="${a.id}">${esc(a.name)} · ${esc(L({ en: 'real photo', no: 'ekte foto' }))}</option>`).join('') + '</optgroup>';
  $('nrs').value = 'pfpm'; d.showModal(); }
async function createFlow() { const acv = $('nac').value, a = A.get(acv), f = F.newFlow(acv, { roles: $('nrs').value, name: $('nname').value.trim() || (a ? a.name : L({ en: 'My flow', no: 'Min flow' })) });
  FL.unshift(f); save(); mode = 'build'; await open(f); if (acv === 'img') { const i = $('fpanel').querySelector('#fimg'); if (i) i.click(); } }

/* ---------- the manual next to the flow: its pages, and the steps with what was left out or may be missing ---------- */
let PGURL = [];
function pgDlg() { let d = $('dpg'); if (d) return d; document.body.insertAdjacentHTML('beforeend', '<dialog class="fd wide fdpg" id="dpg"><div id="dpgb"></div></dialog>'); d = $('dpg');
  d.addEventListener('close', () => { PGURL.forEach(u => URL.revokeObjectURL(u)); PGURL = []; }); d.addEventListener('click', e => { if (e.target.closest('#dpgx')) d.close(); const a = e.target.closest('a[data-pg]'); if (a) { e.preventDefault(); const el = $('dpg-' + a.dataset.pg); if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' }); } }); return d; }
const pgLink = p => p ? ` <a href="#" data-pg="${p}">${L({ en: 'p.', no: 's.' })} ${p}</a>` : '';
/* the steps with their kind, what was left out on purpose, and items the manual numbers that were not read */
function pgSide(steps, src, roles) { const mark = s => s.k === 'call' ? '📋' : s.k === 'event' ? '⚑' : (s.x != null && s.y != null) ? '✓' : '◌', c = r => F.COLORS[Math.max(0, roles.indexOf(r))] || '#888';
  return `${(src.miss || []).length ? `<div class="fwarn">⚠ ${L({ en: 'The manual numbers these, but they were not read as steps. Check them on the page, and add them in the flow if they belong:', no: 'Manualen nummererer disse, men de ble ikke lest som steg. Sjekk dem på siden, og legg dem til i flowen hvis de hører med:' })}<ul>${src.miss.map(m => `<li>${L({ en: 'Item', no: 'Punkt' })} ${m.num}${pgLink(m.pg)}${m.after ? ` · ${L({ en: 'after', no: 'etter' })} «${esc(m.after.slice(0, 40))}»` : ''}</li>`).join('')}</ul></div>` : `<p class="fok">✓ ${L({ en: 'Every numbered item in the manual is in the flow.', no: 'Alle nummererte punkter i manualen er med i flowen.' })}</p>`}` +
    `<ol class="dpgl">${steps.map(s => `<li class="${s.k === 'act' && s.x == null ? 'unp' : ''}${s.id && s.id === pgSide.sid ? ' on' : ''}" ${s.id ? `data-sid="${s.id}"` : ''}><i>${mark(s)}</i>${roles.length > 1 ? `<b style="color:${c(s.r)}">${esc(s.r)}</b> ` : ''}${esc(s.t)}${pgLink(s.pg)}</li>`).join('')}</ol>` +
    `${(src.cut || []).length ? `<p class="fex"><b>${L({ en: 'Left out on purpose', no: 'Utelatt med vilje' })}</b></p><ul class="dpgcut">${src.cut.map(x => `<li><s>${esc(x.t)}</s> · ${x.why === 'na' ? L({ en: 'marked N/A in the manual', no: 'merket N/A i manualen' }) : L({ en: 'struck through in the manual', no: 'overstrøket i manualen' })}${pgLink(x.pg)}</li>`).join('')}</ul>` : ''}` +
    `<p class="fex dpgkey">✓ ${L({ en: 'on the cockpit', no: 'på cockpiten' })} · ◌ ${L({ en: 'not placed yet', no: 'ikke plassert ennå' })} · ⚑ ${L({ en: 'check, nothing to touch', no: 'sjekk, ingenting å trykke på' })} · 📋 ${L({ en: 'checklist call', no: 'sjekklistekall' })}</p>`; }
async function manualView(f, at, sid) { f = f || cur; if (!f || !f.src) return; const d = pgDlg(), S = f.src;
  const pages = await Promise.all((S.pages || []).map(async q => { try { const r = await imgGet(q.id); if (!r || !r.blob) return ''; const u = URL.createObjectURL(r.blob); PGURL.push(u); return `<figure id="dpg-${q.p}"><img src="${u}" alt=""><figcaption>${esc(S.file)} · ${L({ en: 'page', no: 'side' })} ${q.p}</figcaption></figure>`; } catch (e) { return ''; } }));
  $('dpgb').innerHTML = `<div class="dpgh"><h3>${esc(f.name)}</h3><button class="btn sm" id="dpgx">${L({ en: 'Close', no: 'Lukk' })}</button></div>` +
    `<p class="fex">${L({ en: 'The flow next to the manual it was read from. Go through it once: every item in the manual should be in the flow, in the same order.', no: 'Flowen ved siden av manualen den er lest fra. Gå gjennom den én gang: hvert punkt i manualen skal være i flowen, i samme rekkefølge.' })}</p>` +
    `<div class="dpgc"><div class="dpgp">${pages.join('') || `<p>${L({ en: 'The manual pages are not on this device (they stay on the device the manual was read on).', no: 'Manualsidene finnes ikke på denne enheten (de blir på enheten manualen ble lest på).' })}</p>`}</div><div class="dpgs">${(pgSide.sid = sid, pgSide(f.steps, S, f.roles))}</div></div>`; pgSide.sid = null;
  if (!d.open) d.showModal(); if (at) { const el = $('dpg-' + at); if (el) el.scrollIntoView(); } if (sid) { const li = $('dpgb').querySelector(`[data-sid="${sid}"]`); if (li) li.scrollIntoView({ block: 'center' }); } }

/* ---------- what the user has taught: where a named step is on a cockpit, or that it is a check with nothing to touch.
   Kept per cockpit in localStorage 'bb-flows-learn' and used for every later flow, paste and manual import on that cockpit. ---------- */
const LEARN = 'bb-flows-learn', learned = () => { try { return JSON.parse(localStorage.getItem(LEARN) || '{}') || {}; } catch (e) { return {}; } };
const lAc = f => f && f.ac !== 'img' && !f.ex && !f.tmp ? f.ac : '';
function learn(f, s, v) { const a = lAc(f), k = s && s.t && MP.keyOf(s.t); if (!a || !k) return; try { const D = learned(); (D[a] = D[a] || {})[k] = v; const K = Object.keys(D[a]); if (K.length > 600) delete D[a][K[0]]; localStorage.setItem(LEARN, JSON.stringify(D)); } catch (e) {} }
/* use it on a flow's steps not yet placed; returns how many were settled */
function useLearned(f, steps) { const a = lAc(f) || (f && f.ac !== 'img' ? f.ac : ''), D = a && learned()[a]; if (!D) return 0; const acx = A.get(a); let n = 0;
  (steps || f.steps).forEach(s => { if (s.k !== 'act' || F.placed(s) || !s.t) return; const v = D[MP.keyOf(s.t)]; if (!v) return;
    if (v.chk) { s.k = 'event'; n++; return; } if (v.tg && acx && !A.byId(acx, v.tg)) return; if (v.tg) s.tg = v.tg; s.x = v.x; s.y = v.y; n++; }); return n; }
/* everything the trainer can do by itself for steps that wait: what the user taught, then the names of the cockpit's controls, then checks */
function autoPlace(f, steps, checks) { const S = steps || f.steps, before = S.filter(s => s.k === 'act' && !F.placed(s)).length; useLearned(f, S);
  const acx = A.get(f.ac); if (acx) MP.place(S, A.targets(acx), true);
  if (checks) S.forEach(x => { if (x.k === 'act' && !F.placed(x) && MP.isCheck(x.t)) x.k = 'event'; });
  return before - S.filter(s => s.k === 'act' && !F.placed(s)).length; }
/* a step just placed or made a check by the user: remember it, and settle the same step in the other flows on this cockpit */
function taught(s, v) { if (!lAc(cur) || !s.t) return 0; learn(cur, s, v); let n = 0; FL.forEach(f => { if (f === cur || f.ac === cur.ac) { const k = useLearned(f, f.steps.filter(x => x !== s && MP.keyOf(x.t) === MP.keyOf(s.t))); if (k) { n += k; f.upd = Date.now(); } } });
  if (n) msg(L({ en: `Remembered. The same step is settled in ${n} more place${n > 1 ? 's' : ''}.`, no: `Husket. Samme steg er ordnet ${n} sted${n > 1 ? 'er' : ''} til.` }), 'ok'); return n; }

/* ---------- a whole manual (FCTM, FCOM SOP, company SOP) → flows (flowpdf.js; the PDF is read on this device) ---------- */
const MP = window.BBFLOWPDF; let MAN = null, LASTIMP = [];
function unimpBtn() { const b = document.querySelector('#fmenu [data-a="unimp"]'); if (!b) return; LASTIMP = LASTIMP.filter(id => FL.some(f => f.id === id)); b.hidden = !LASTIMP.length; b.textContent = L({ en: `Remove the last import (${LASTIMP.length} flows)`, no: `Fjern siste import (${LASTIMP.length} flows)` }); }
const manMsg = t => `<h3>${L({ en: 'Flows from a manual', no: 'Flows fra en manual' })}</h3><p>${esc(t)}</p><div class="acts"><button class="btn" value="cancel">${L({ en: 'Close', no: 'Lukk' })}</button></div>`;
function manClose() { if (MAN && MAN.doc && MAN.doc.pdf) { try { MAN.doc.pdf.destroy(); } catch (e) {} } MAN = null; }
async function manRead(file) { const d = $('dman'), b = $('dmanb'); manClose(); d.classList.remove('wide'); let stop = false;
  const prog = (t1, n, N) => { const p = $('fmprog'), q = $('fmbar'), h = $('fmstep'); if (h) h.textContent = t1; if (p) p.textContent = L({ en: `${n} of ${N}`, no: `${n} av ${N}` }); if (q) q.style.width = Math.round(100 * n / N) + '%'; };
  b.innerHTML = `<h3>${L({ en: 'Reading the manual', no: 'Leser manualen' })}</h3><p class="fmprog"><b>${esc(file.name || 'PDF')}</b><br><span id="fmstep">${L({ en: 'Opening…', no: 'Åpner …' })}</span> <span id="fmprog"></span></p><div class="fmbar"><i id="fmbar"></i></div><p class="fex">${L({ en: 'The manual is read here in your browser, pictures included. It is not sent anywhere.', no: 'Manualen leses her i nettleseren din, bilder også. Den sendes ingen steder.' })}</p><div class="acts"><button type="button" class="btn" id="fmskip" hidden>${L({ en: 'Skip the pictures', no: 'Hopp over bildene' })}</button><button class="btn" value="cancel">${L({ en: 'Cancel', no: 'Avbryt' })}</button></div>`;
  if (!d.open) d.showModal(); $('fmskip').onclick = () => { stop = true; }; let doc;
  try { doc = await MP.read(file, (n, N) => prog(L({ en: 'Reading pages:', no: 'Leser sider:' }), n, N)); }
  catch (e) { if (d.open) b.innerHTML = manMsg(L({ en: 'Could not open the PDF. If it is password protected, save a copy without the password and try again.', no: 'Fikk ikke åpnet PDF-en. Er den passordbeskyttet, lagre en kopi uten passord og prøv igjen.' })); return; }
  if (!d.open) { try { doc.pdf.destroy(); } catch (e) {} return; } // cancelled while reading
  const g = MP.guessAc(doc), crew = g && A.get(g) ? A.get(g).crew : 2, found = MP.find(doc, { crew }); let figs = MP.figures(doc);
  // pictures with the numbers drawn into them: read the digits here on the device
  if (MP.ocrPages(doc, figs).length) { const sk = $('fmskip'); if (sk) sk.hidden = false;
    try { await MP.ocr(doc, figs, (n, N, st) => prog(st === 2 ? L({ en: 'Reading the numbers in the pictures:', no: 'Leser tallene i bildene:' }) : L({ en: 'Looking for numbered flows in the pictures:', no: 'Ser etter nummererte flows i bildene:' }), n, N), () => stop || !d.open); figs = MP.figures(doc); } catch (e) {} }
  if (!d.open) { try { doc.pdf.destroy(); } catch (e) {} return; }
  const all = MP.link(found, figs, doc, { crew });
  if (!all.length) { try { doc.pdf.destroy(); } catch (e) {} b.innerHTML = manMsg(L({ en: `No flows found in ${doc.pages.length} pages: no items with a position (“BATTERY ..... ON”) and no numbered figures. You can still paste a flow under “Paste SOP text”.`, no: `Fant ingen flows på ${doc.pages.length} sider: ingen punkter med posisjon («BATTERY ..... ON») og ingen nummererte figurer. Du kan fortsatt lime inn en flow under «Lim inn SOP-tekst».` })); return; }
  if (doc.chars < 200 && !figs.length) { try { doc.pdf.destroy(); } catch (e) {} b.innerHTML = manMsg(L({ en: 'This PDF has no text to read and no numbered figures were found in its pictures. Use a PDF where you can select the text, or paste the flow under “Paste SOP text”.', no: 'Denne PDF-en har ingen tekst å lese, og det ble ikke funnet nummererte figurer i bildene. Bruk en PDF der du kan markere teksten, eller lim inn flowen under «Lim inn SOP-tekst».' })); return; }
  MAN = { doc, name: doc.name, pages: doc.pages.length, ac: g && A.get(g) ? g : (cur && A.get(cur.ac) ? cur.ac : 'img'), open: -1, flows: all.map(f => Object.assign(f, { on: !f.maybe, useFig: !!f.fig, usePic: false })) }; MAN.flows.forEach(f => { f.usePic = !!f.pic && MAN.ac === 'img'; f.dup = FL.some(x => x.name === f.name.slice(0, 80) && x.steps.length === f.steps.length && x.steps.every((st, i) => st.t === f.steps[i].t)); if (f.dup) f.on = false; }); // a flow already imported is not ticked again // a numbered picture with no names may be a parts diagram, not a flow: offered, not ticked
  d.classList.add('wide'); manDraw(); }
/* a small picture of the figure with its numbered spots, for the review */
/* the manual's pages of a flow, drawn small for the review */
async function manPages(i) { const f = MAN && MAN.flows[i]; if (!f || f.pageThumbs || !(f.pages || []).length) return; const T = [];
  for (const p of f.pages.slice(0, 8)) { try { const pg = MAN.doc.pages[p - 1], { canvas } = await MP.render(MAN.doc, p, { x: 0, y: 0, w: pg.w, h: pg.h }, 900); T.push({ p, u: canvas.toDataURL('image/jpeg', 0.75) }); } catch (e) {} }
  f.pageThumbs = T; if (MAN && MAN.open === i) manDraw(); }
async function manThumb(i) { const f = MAN && MAN.flows[i], g = f && (f.fig || f.pic); if (!g || f.thumb) return; try { const { canvas, s } = await MP.render(MAN.doc, g.page, g.box, 700); if (f.fig) MP.hide(canvas, s, g.box, g.pts); f.thumb = canvas.toDataURL('image/jpeg', 0.8); if (MAN && MAN.open === i) manDraw(); } catch (e) {} }
function manDraw() { const b = $('dmanb'), a = A.get(MAN.ac), T = a ? A.targets(a) : null;
  MAN.flows.forEach(f => { const S = f.steps.map(s => Object.assign({}, s)); if (!f.fig && f.pic && f.usePic) f.placed = 0; else if (f.fig && f.useFig) { f.placed = 0; S.forEach(x => { if (x.k === 'act' && x.n && MP.figSpot(f.fig, x.n)) { x.tg = 1; f.placed++; } }); } else { autoPlace({ ac: MAN.ac, steps: S }, S, true); f.placed = S.filter(x => x.k === 'act' && F.placed(x)).length; } f.S = S; f.acts = S.filter(s => s.k === 'act').length; });
  const on = MAN.flows.filter(f => f.on), nA = on.reduce((x, f) => x + f.acts, 0), nP = on.reduce((x, f) => x + f.placed, 0), nF = MAN.flows.filter(f => f.fig).length;
  const roleTxt = f => f.roles.map(r => `${r} ${f.steps.filter(s => s.r === r).length}`).filter(x => !/ 0$/.test(x)).join(' · ');
  b.innerHTML = `<h3>${L({ en: 'Flows found in the manual', no: 'Flows funnet i manualen' })}</h3>` +
    `<p class="fex">${esc(MAN.name)} · ${L({ en: `${MAN.pages} pages, ${MAN.flows.length} flows`, no: `${MAN.pages} sider, ${MAN.flows.length} flows` })}. ${L({ en: 'Tick the ones you want and check the names. You can change everything afterwards.', no: 'Kryss av de du vil ha og sjekk navnene. Du kan endre alt etterpå.' })}</p>` +
    `<div class="frow"><label class="grow">${L({ en: 'Cockpit', no: 'Cockpit' })}<select id="fmac"><option value="img"${MAN.ac === 'img' ? ' selected' : ''}>${esc(L({ en: 'My own photo or PDF (place the steps yourself)', no: 'Mitt eget bilde eller PDF (plasser stegene selv)' }))}</option>${acOpts(MAN.ac)}</select></label></div>` +
    `<div class="fmtool"><button type="button" class="btn sm" data-all="1">${L({ en: 'All', no: 'Alle' })}</button><button type="button" class="btn sm" data-all="0">${L({ en: 'None', no: 'Ingen' })}</button><span>${T || nF ? L({ en: `${nP} of ${nA} steps go onto the cockpit by themselves. You place the rest with a tap.`, no: `${nP} av ${nA} steg legger seg på cockpiten av seg selv. Resten plasserer du med et trykk.` }) : L({ en: 'Add your cockpit picture after the import, then tap to place the steps in order.', no: 'Legg til cockpitbildet ditt etter importen, og trykk så for å plassere stegene i rekkefølge.' })}${nF ? ' ' + L({ en: `Flows with a figure in the manual use that figure as their cockpit (${nF}).`, no: `Flows med en figur i manualen bruker figuren som cockpit (${nF}).` }) : ''}</span></div>` +
    `<ul class="fml">${MAN.flows.map((f, i) => `<li class="${f.on ? 'on' : ''}"><div class="fmr"><input type="checkbox" data-ck="${i}"${f.on ? ' checked' : ''} aria-label="${esc(f.name)}"><input class="fmn" data-nm="${i}" value="${esc(f.name)}" maxlength="80"><select data-ph="${i}"><option value="">${L({ en: 'Phase', no: 'Fase' })}</option>${F.PHASES.map(p => `<option value="${p[0]}"${f.phase === p[0] ? ' selected' : ''}>${esc(L({ en: p[1], no: p[2] }))}</option>`).join('')}</select></div>` +
      `<div class="fmi"><span>${esc(roleTxt(f))}</span><span>${L({ en: 'p.', no: 's.' })} ${f.page}</span>${f.fig ? `<label class="fmfig"><input type="checkbox" data-fig="${i}"${f.useFig ? ' checked' : ''}> 📷 ${L({ en: `On the manual's figure (p. ${f.fig.page})`, no: `På manualens figur (s. ${f.fig.page})` })}${f.fig.src === 'ocr' ? ' · ' + L({ en: 'numbers read from the picture: check them', no: 'tall lest fra bildet: sjekk dem' }) : ''}</label>` : ''}${!f.fig && f.pic ? `<label class="fmfig"><input type="checkbox" data-pic="${i}"${f.usePic ? ' checked' : ''}> 📷 ${L({ en: `On the manual's picture (p. ${f.pic.page})`, no: `På manualens bilde (s. ${f.pic.page})` })}${f.usePic ? ' · ' + L({ en: 'tap the steps in order', no: 'trykk stegene i rekkefølge' }) : ''}</label>` : ''}${(T && !(f.pic && f.usePic && !f.fig)) || (f.fig && f.useFig) ? `<span class="${f.placed === f.acts ? 'ok' : ''}">${f.placed}/${f.acts} ${L({ en: 'placed', no: 'plassert' })}</span>` : ''}${f.dup ? `<span>${L({ en: 'Already in My flows', no: 'Finnes allerede i Mine flows' })}</span>` : ''}${(f.miss || []).length ? `<span class="fmw">⚠ ${L({ en: `${f.miss.length} numbered item${f.miss.length > 1 ? 's' : ''} not read: open and check`, no: `${f.miss.length} nummerert${f.miss.length > 1 ? 'e' : ''} punkt${f.miss.length > 1 ? 'er' : ''} ikke lest: åpne og sjekk` })}</span>` : ''}${f.unnamed ? `<span>${f.maybe ? L({ en: 'Numbered picture without names: may be a parts diagram, not a flow', no: 'Nummerert bilde uten navn: kan være en deltegning, ikke en flow' }) : L({ en: `${f.unnamed} steps without a name in the manual`, no: `${f.unnamed} steg uten navn i manualen` })}</span>` : ''}<button type="button" data-show="${i}">${MAN.open === i ? L({ en: 'Hide steps', no: 'Skjul steg' }) : L({ en: 'Show steps', no: 'Vis steg' })}</button></div>` +
      (MAN.open === i && !f.fig && f.pic && f.usePic ? `<div class="fmthumb">${f.thumb ? `<img src="${f.thumb}" alt="">` : `<span>${L({ en: 'Drawing the picture…', no: 'Tegner bildet …' })}</span>`}</div>` : '') + (MAN.open === i && f.fig && f.useFig ? `<div class="fmthumb">${f.thumb ? `<img src="${f.thumb}" alt=""><svg viewBox="0 0 1000 ${Math.round(1000 * f.fig.box.h / f.fig.box.w)}">${f.fig.pts.filter(q => q.x != null).map(q => { const sp = MP.figSpot(f.fig, q.n); return `<g><circle cx="${sp.x}" cy="${sp.y}" r="20"/><text x="${sp.x}" y="${sp.y + 8}">${q.n}</text></g>`; }).join('')}</svg>` : `<span>${L({ en: 'Drawing the figure…', no: 'Tegner figuren …' })}</span>`}</div>` : '') + (MAN.open === i && (f.pages || []).length ? `<div class="dpgc rv"><div class="dpgp">${(f.pageThumbs || []).map(q => `<figure id="dpg-${q.p}"><img src="${q.u}" alt=""><figcaption>${L({ en: 'page', no: 'side' })} ${q.p}</figcaption></figure>`).join('') || `<p>${L({ en: 'Drawing the pages…', no: 'Tegner sidene …' })}</p>`}</div><div class="dpgs">${pgSide(f.S, f, f.roles)}</div></div>` : '') + (MAN.open === i && !(f.pages || []).length ? `<ol class="fms">${f.S.map(s => `<li><b style="color:${F.COLORS[f.roles.indexOf(s.r)] || '#888'}">${s.r}</b> ${s.k === 'call' ? '📋 ' : ''}${esc(s.t)}${s.tg ? ' <i title="' + esc(L({ en: 'Placed on the control', no: 'Plassert på bryteren' })) + '">✓</i>' : ''}</li>`).join('')}</ol>` : '') + `</li>`).join('')}</ul>` +
    `<div class="acts"><button class="btn" value="cancel">${L({ en: 'Cancel', no: 'Avbryt' })}</button><button type="button" class="btn pri" id="fmgo"${on.length ? '' : ' disabled'}>${on.length === 1 ? L({ en: 'Import 1 flow', no: 'Importer 1 flow' }) : L({ en: `Import ${on.length} flows`, no: `Importer ${on.length} flows` })}</button></div>`; }
async function manImport() { const acv = MAN.ac, a = A.get(acv), T = a ? A.targets(a) : null, made = [], go = $('fmgo'); let nP = 0, nA = 0, nFig = 0;
  if (go) { go.disabled = true; go.textContent = L({ en: 'Importing…', no: 'Importerer …' }); }
  // the manual's pages behind each flow are kept on this device, to compare the flow with the manual at any time
  const pgId = new Map(), chosen = MAN.flows.filter(x => x.on), allP = [...new Set([].concat(...chosen.map(f => (f.pages || []).slice(0, 8))))]; let pd = 0;
  for (const p of allP) { try { const pg = MAN.doc.pages[p - 1], { canvas } = await MP.render(MAN.doc, p, { x: 0, y: 0, w: pg.w, h: pg.h }, 1300), blob = await new Promise(r => canvas.toBlob(r, 'image/jpeg', 0.8)), id = 'pg-' + F.uid();
      await imgPut({ id, blob, w: canvas.width, h: canvas.height, name: (MAN.name || 'manual') + ' p. ' + p, at: Date.now() }); pgId.set(p, id); } catch (e) {}
    pd++; if (go) go.textContent = L({ en: `Keeping the manual's pages… ${pd}/${allP.length}`, no: `Tar vare på manualens sider … ${pd}/${allP.length}` }); }
  for (const f of chosen) { const fig = f.fig && f.useFig, pic = !f.fig && f.pic && f.usePic, nf = F.newFlow(fig || pic ? 'img' : acv, { roles: f.rs, name: (f.name || 'Flow').slice(0, 80) }); if (f.phase) nf.phase = f.phase;
    nf.src = { file: (MAN.name || '').slice(0, 80), pages: (f.pages || []).slice(0, 8).filter(p => pgId.has(p)).map(p => ({ p, id: pgId.get(p) })), miss: (f.miss || []).slice(0, 20), cut: (f.cut || []).slice(0, 20) };
    if (fig) { try { const { canvas, s: sc } = await MP.render(MAN.doc, f.fig.page, f.fig.box, 2000); MP.hide(canvas, sc, f.fig.box, f.fig.pts); const blob = await new Promise(r => canvas.toBlob(r, 'image/jpeg', 0.88)), id = 'img-' + F.uid(), nm = (MAN.name || 'manual').replace(/\.pdf$/i, '').slice(0, 40) + ' p. ' + f.fig.page;
        await imgPut({ id, blob, w: canvas.width, h: canvas.height, name: nm, at: Date.now() }); nf.img = { id, w: canvas.width, h: canvas.height, name: nm }; nFig++; } catch (e) { nf.ac = acv; } }
    if (pic) { try { const { canvas } = await MP.render(MAN.doc, f.pic.page, f.pic.box, 2000), blob = await new Promise(r => canvas.toBlob(r, 'image/jpeg', 0.88)), id = 'img-' + F.uid(), nm = (MAN.name || 'manual').replace(/\.pdf$/i, '').slice(0, 40) + ' p. ' + f.pic.page;
        await imgPut({ id, blob, w: canvas.width, h: canvas.height, name: nm, at: Date.now() }); nf.img = { id, w: canvas.width, h: canvas.height, name: nm }; nFig++; } catch (e) { nf.ac = acv; } }
    f.steps.forEach(s => { const sp = fig && nf.img && s.k === 'act' && s.n ? MP.figSpot(f.fig, s.n) : null; F.addStep(nf, { r: nf.roles.includes(s.r) ? s.r : nf.roles[0], t: s.t, k: s.k, x: sp ? sp.x : null, y: sp ? sp.y : null, pg: s.pg || undefined }); if (sp) nP++; });
    if (!fig) { autoPlace(nf, nf.steps, true); if (!nf.img) nP += nf.steps.filter(x => x.k === 'act' && F.placed(x)).length; } /* what was taught, the cockpit's names, and checks for steps with nothing to touch */ nA += nf.steps.filter(s => s.k === 'act').length; made.push(nf); }
  if (!made.length) return; $('dman').close(); made.slice().reverse().forEach(f => FL.unshift(f)); LASTIMP = made.map(f => f.id); unimpBtn();
  try { localStorage.setItem(KEY, JSON.stringify(FL)); } catch (e) { msg(L({ en: 'Could not save on this device (storage full?).', no: 'Kunne ikke lagre på denne enheten (lagringen full?).' }), 'err'); }
  mode = 'build'; open(made[0]).then(() => { const r0 = cur.roles.find(r => cur.steps.some(x => x.r === r)); if (r0 && r0 !== role) { role = r0; draw(); panel(); } if (cur.ac === 'img' && !cur.img) { const i = $('fpanel').querySelector('#fimg'); if (i) i.click(); } });
  const nR = made.filter(f => !f.steps.some(x => x.k === 'act' && !F.placed(x))).length;
  msg(T || nFig ? L({ en: `${made.length} flows imported, ${nR} ready to practise now. ${nA - nP ? `${nA - nP} controls left to place: flows marked ◌ in the list.` : 'Every control is in place.'}`, no: `${made.length} flows importert, ${nR} klare til øving nå. ${nA - nP ? `${nA - nP} brytere gjenstår å plassere: flows merket ◌ i listen.` : 'Alle brytere er på plass.'}` }) : L({ en: `${made.length} flows imported. Add your cockpit picture, then tap to place the steps.`, no: `${made.length} flows importert. Legg til cockpitbildet, og trykk så for å plassere stegene.` }), 'ok'); }
function manWire() { const b = $('dmanb');
  b.addEventListener('change', e => { const t = e.target; if (!MAN) return;
    if (t.id === 'fmac') { MAN.ac = t.value; MAN.flows.forEach(f => { if (f.pic) f.usePic = MAN.ac === 'img'; }); manDraw(); return; }
    if (t.dataset.ck) { MAN.flows[+t.dataset.ck].on = t.checked; manDraw(); return; }
    if (t.dataset.ph) { MAN.flows[+t.dataset.ph].phase = t.value; return; }
    if (t.dataset.fig) { MAN.flows[+t.dataset.fig].useFig = t.checked; manDraw(); if (t.checked && MAN.open === +t.dataset.fig) manThumb(MAN.open); return; }
    if (t.dataset.pic) { const f = MAN.flows[+t.dataset.pic]; f.usePic = t.checked; manDraw(); if (t.checked && MAN.open === +t.dataset.pic) manThumb(MAN.open); return; } });
  b.addEventListener('input', e => { const t = e.target; if (MAN && t.dataset.nm) MAN.flows[+t.dataset.nm].name = t.value; });
  b.addEventListener('click', e => { const a = e.target.closest('a[data-pg]'); if (a) { e.preventDefault(); const el = b.querySelector('#dpg-' + a.dataset.pg); if (el) el.scrollIntoView({ behavior: 'smooth', block: 'nearest' }); return; } const t = e.target.closest('button'); if (!t || !MAN) return;
    if (t.dataset.all) { MAN.flows.forEach(f => { f.on = t.dataset.all === '1'; }); manDraw(); return; }
    if (t.dataset.show) { const i = +t.dataset.show; MAN.open = MAN.open === i ? -1 : i; manDraw(); if (MAN.open === i) { manThumb(i); manPages(i); } return; }
    if (t.id === 'fmgo') manImport(); });
  $('dman').addEventListener('close', () => setTimeout(() => { if (!$('dman').open) manClose(); }, 0));
  $('fpdf').onchange = e => { const f = e.target.files && e.target.files[0]; if (f) manRead(f); e.target.value = ''; }; }

/* ---------- your own cockpit in one step: a photo or PDF page, a name, the phase of flight, the roles and (if you like) the
   items pasted from your checklist. The flow opens in Build: tap the cockpit to place each step, in order. ---------- */
function ownDialog() { const d = $('down'); $('oname').value = ''; $('ofile').value = ''; $('otxt').value = ''; $('ofn').textContent = L({ en: 'No picture chosen', no: 'Ikke valgt bilde' }); $('ook').disabled = true;
  $('ophase').innerHTML = `<option value="">${esc(L({ en: 'Choose the phase…', no: 'Velg fase …' }))}</option>` + F.PHASES.map(p => `<option value="${p[0]}">${esc(L({ en: p[1], no: p[2] }))}</option>`).join('');
  $('orole').value = 'pfpm'; d.showModal(); }
async function ownCreate() { const fl = $('ofile').files && $('ofile').files[0]; if (!fl) return; const ph = $('ophase').value, txt = $('otxt').value.trim();
  const name = $('oname').value.trim() || (ph ? phN(ph) : L({ en: 'My flow', no: 'Min flow' }));
  const f = F.newFlow('img', { roles: $('orole').value, name: name.slice(0, 80) }); if (ph) f.phase = ph; FL.unshift(f); save(); mode = 'build'; await open(f); await addPicture(fl);
  if (txt) { $('soptxt').value = txt; $('dsop').returnValue = 'ok'; $('dsop').dispatchEvent(new Event('close')); }
  else msg(L({ en: 'Your cockpit is in. Tap the controls in the order of your flow; each tap is a step.', no: 'Cockpiten din er lagt inn. Trykk bryterne i rekkefølgen i flowen din; hvert trykk er et steg.' }), 'ok');
  toStage(); }
/* ---------- the start hint: a few seconds after you arrive, a small card on the cockpit offers to play the flow or to be guided ---------- */
function startHint() { const old = $('fhint0'); if (old) old.remove(); clearTimeout(startHint.t);
  startHint.t = setTimeout(() => { if (!cur || !cur.steps.length || W.on || P.on || mode === 'build' || mode === 'together' || $('fhint0')) return;
    const d = document.createElement('div'); d.id = 'fhint0'; d.className = 'fhint0'; d.setAttribute('role', 'status');
    d.innerHTML = `<span>${esc(cur.name)}</span><button type="button" class="go" data-h="play">▶ ${esc(L({ en: 'Start flow', no: 'Start flow' }))}</button><button type="button" data-h="guide">${esc(L({ en: 'Guide me', no: 'Guide meg' }))}</button><button type="button" data-h="own">📷 ${esc(L({ en: 'Own photo', no: 'Eget bilde' }))}</button><button type="button" class="x" data-h="x" aria-label="${esc(L({ en: 'Close', no: 'Lukk' }))}">×</button>`;
    d.addEventListener('click', e => { const b = e.target.closest('button[data-h]'); if (!b) return; d.remove(); if (b.dataset.h === 'play') { setMode('watch'); wPlay(); } else if (b.dataset.h === 'own') ownDialog(); else if (b.dataset.h === 'guide') { if (mode !== 'practise') setMode('practise'); pStart('flow'); toStage(); } });
    document.querySelector('.fwrap').appendChild(d); requestAnimationFrame(() => d.classList.add('on')); }, 700); }
/* ---------- start ---------- */
function init() { load(); qdPanelWire(); wirePanel(); manWire();
  { const tb = $('fqdtop'); if (tb) { const tt = () => { tb.innerHTML = '✏ ' + esc(L({ en: 'Make your own', no: 'Lag din egen' })); }; tt(); if (LAB.onLang) LAB.onLang(tt); tb.addEventListener('click', () => qdStart()); } }
  { const qb = $('fqdb'), qt = () => { qb.textContent = '✏ ' + L({ en: 'Make your own flow (tap or draw)', no: 'Lag din egen flow (trykk eller tegn)' }); if (QD.on) qdBar(); }; qt(); if (LAB.onLang) LAB.onLang(qt); qb.addEventListener('click', () => { $('fmenu').closest('details').open = false; qdStart(); }); }
  const svg = $('cv'); svg.addEventListener('pointerdown', qdDown, true); svg.addEventListener('pointermove', qdMove, true); svg.addEventListener('pointerup', qdUp, true); svg.addEventListener('pointercancel', e => { QD.ptrs.delete(e.pointerId); QD.stroke = null; qdPaint(); }, true);
  svg.addEventListener('pointerdown', onDown); svg.addEventListener('pointermove', onMove); svg.addEventListener('pointerup', onUp); svg.addEventListener('pointercancel', () => { drag = null; }); svg.addEventListener('click', onClick);
  $('stage').addEventListener('wheel', e => { if (!e.ctrlKey && !e.metaKey) return; e.preventDefault(); const r = $('stage').getBoundingClientRect(); setZoom(zoom * (e.deltaY < 0 ? 1.15 : 1 / 1.15), e.clientX - r.left, e.clientY - r.top); }, { passive: false });
  { const G = $('fguide'); if (G) { let seen = 0; try { seen = +localStorage.getItem('bb-flows-guide'); } catch (e) {} G.hidden = !!seen;
    G.addEventListener('click', e => { if (e.target.closest('#fgok')) { G.hidden = true; try { localStorage.setItem('bb-flows-guide', '1'); } catch (x) {} return; } const li = e.target.closest('li[data-m]'); if (li) setMode(li.dataset.m); }); } }
  $('fcrb').onclick = e => { e.stopPropagation(); const w = $('fcr'), on = w.classList.toggle('on'); e.currentTarget.setAttribute('aria-expanded', on); }; document.addEventListener('click', e => { if (!e.target.closest('#fcr')) { const w = $('fcr'); if (w) w.classList.remove('on'); } });
  $('zin').onclick = () => setZoom(zoom * 1.4); $('zout').onclick = () => setZoom(zoom / 1.4); $('zfit').onclick = fit; $('zfull').onclick = () => focusMode();
  pinch(); stickTop(); addEventListener('resize', stickTop, { passive: true }); addEventListener('orientationchange', () => setTimeout(stickTop, 300));
  document.addEventListener('click', e => { if (e.target.closest('.fmode button,#fsel,#fphs,#sac') && $('fhint0')) $('fhint0').remove(); }, true);
  document.querySelectorAll('.fmode button').forEach(b => b.onclick = () => { if (b.dataset.k) { if (mode !== 'practise') setMode('practise'); pStart(b.dataset.k); toStage(); return; } setMode(b.dataset.m); if (b.dataset.m === 'watch' && cur && cur.steps.length) wPlay(); });
  $('fmenu').addEventListener('click', e => { const b = e.target.closest('button[data-mm]'); if (!b) return; $('fmenu').closest('details').open = false; if (b.dataset.mm === 'new') return newDialog(); if (b.dataset.mm === 'own') return ownDialog(); if (b.dataset.mm === 'view') SHOWALL = true; setMode(b.dataset.mm); });
  const openV = v => { if (mode === 'build' || mode === 'together') setMode('view'); if (v.startsWith('std:')) return open(stdGet(v.slice(4))); if (v.startsWith('ex:')) return open(F.example(v.slice(3), A)); return open(FL.find(f => f.id === v)); };
  $('fphs').onchange = e => { const g = (e.target._G || []).find(x => x.k === e.target.value); if (g && g.vals[0]) openV(g.vals[0]); };
  $('fsel').onchange = e => { const v = e.target.value; if (mode === 'build' || mode === 'together') setMode('practise'); if (v.startsWith('std:')) return open(stdGet(v.slice(4))); if (v.startsWith('ex:')) open(F.example(v.slice(3), A)); else open(FL.find(f => f.id === v)); };
  $('fnew').onclick = newDialog;
  $('ofile').onchange = () => { const fl = $('ofile').files && $('ofile').files[0]; $('ofn').textContent = fl ? fl.name : L({ en: 'No picture chosen', no: 'Ikke valgt bilde' }); $('ook').disabled = !fl; };
  $('down').addEventListener('close', () => { if ($('down').returnValue === 'ok') ownCreate(); }); $('dnew').addEventListener('close', () => { if ($('dnew').returnValue === 'ok') createFlow(); });
  $('dsop').addEventListener('close', () => { if ($('dsop').returnValue !== 'ok' || !cur) return; const S = F.parseSop($('soptxt').value); if (!S.length) return; if (cur.ex) adoptExample();
    // a first line without a position, above lines that have one, is the title of what was pasted: it names an empty flow instead of becoming a step
    if (S.length > 2 && S[0].k === 'act' && !S[0].t.includes(' – ') && S.slice(1).filter(x => x.t.includes(' – ')).length >= 2) { const t = S.shift().t; if (!cur.steps.length && t.length <= 60) { cur.name = (t.charAt(0) + t.slice(1).toLowerCase()).slice(0, 80); const ph = MP.phaseOf(t); if (ph && !cur.phase) cur.phase = ph; flowSel(); } }
    const N = S.map(x => F.addStep(cur, { r: role, t: x.t, k: x.k, x: null, y: null })), act = N.filter(x => x.k === 'act').length; autoPlace(cur, N, cur.ac !== 'img'); const left = N.filter(x => x.k === 'act' && !F.placed(x)).length; save(); draw(); panel();
    msg(left ? L({ en: `${S.length} steps added. ${left} to place: tap the cockpit where each one is.`, no: `${S.length} steg lagt til. ${left} må plasseres: trykk i cockpiten der hvert av dem er.` }) : L({ en: `${S.length} steps added and placed. Ready to practise.`, no: `${S.length} steg lagt til og plassert. Klar til øving.` }), 'ok'); });
  $('fmenu').addEventListener('click', async e => { const b = e.target.closest('button'); if (!b || !cur) return; $('fmenu').closest('details').open = false; const a = b.dataset.a;
    if (a === 'lib') return window.BBFLOWLIB.browse(); if (a === 'pub') return window.BBFLOWLIB.publish();
    if (a === 'share') return share(); if (a === 'file') return exportFile(); if (a === 'png') return png(); if (a === 'video') return video(); if (a === 'print') { if (mode === 'view') draw({ lines: true }); window.print(); if (mode === 'view') draw(); return; }
    if (a === 'import') return $('fimp').click();
    if (a === 'pdf') return $('fpdf').click();
    if (a === 'unimp') { if (!LASTIMP.length || !confirm(L({ en: `Remove the ${LASTIMP.length} flows from the last import? This cannot be undone.`, no: `Fjerne de ${LASTIMP.length} flowene fra siste import? Dette kan ikke angres.` }))) return; const ids = new Set(LASTIMP), gone2 = FL.filter(f => ids.has(f.id)); FL = FL.filter(f => !ids.has(f.id));
      gone2.forEach(f => forget(f.id)); freePics(gone2); LASTIMP = []; unimpBtn(); try { localStorage.setItem(KEY, JSON.stringify(FL)); } catch (x) {} return open(FL.find(x => acKey(x) === myAc()) || F.example(myAc(), A)); }
    if (a === 'clear') { if (cur.ex) { adoptExample(); save(); draw(); panel(); return; } if (!cur.steps.length || !confirm(L({ en: `Remove all ${cur.steps.length} steps from “${cur.name}”?`, no: `Fjerne alle ${cur.steps.length} stegene fra «${cur.name}»?` }))) return; snap(); cur.steps = []; save(); draw(); panel(); msg(L({ en: 'All steps removed. Undo brings them back.', no: 'Alle steg er fjernet. Angre henter dem tilbake.' })); return; }
    if (a === 'dup') { const c = F.clean(JSON.parse(JSON.stringify(cur))); c.id = F.uid(); c.name = (cur.name + ' (2)').slice(0, 80); FL.unshift(c); save(); return open(c); }
    if (a === 'del') { if (cur.ex) return; if (!confirm(L({ en: `Delete “${cur.name}”? This cannot be undone.`, no: `Slette «${cur.name}»? Dette kan ikke angres.` }))) return; const was = cur; forget(cur.id); FL = FL.filter(f => f !== cur); freePics([was]); try { localStorage.setItem(KEY, JSON.stringify(FL)); } catch (x) {} return open(FL.find(x => acKey(x) === myAc()) || F.example(myAc(), A)); } });
  // a picture or PDF dropped on the page or pasted: the cockpit picture of a flow on your own picture (the first one, or one more below)
  const pdfPages = async fl => { try { const lib = await import('./vendor/pdfjs/pdf.min.mjs?v=4.10.38'); lib.GlobalWorkerOptions.workerSrc = 'vendor/pdfjs/pdf.worker.min.mjs?v=4.10.38'; const d = await lib.getDocument({ data: await fl.arrayBuffer(), isEvalSupported: false }).promise, n = d.numPages; d.destroy(); return n; } catch (e) { return 0; } };
  const takeFile = async fl => { if (!fl || !cur) return; const isPdf = /pdf$/i.test(fl.type) || /\.pdf$/i.test(fl.name || '');
    // a PDF dropped on the page is a manual or checklist to read flows from, unless a flow on your own picture is waiting for its cockpit page
    if (isPdf && !(mode === 'build' && cur.ac === 'img' && await pdfPages(fl) < 4)) return manRead(fl);
    if (mode !== 'build') return; if (!/^image\/|pdf$/i.test(fl.type) && !/\.(pdf|png|jpe?g|webp|heic)$/i.test(fl.name || '')) return;
    if (cur.ac !== 'img') { msg(L({ en: 'To use your own picture, choose "My own photo or PDF" under Cockpit first.', no: 'For å bruke eget bilde, velg «Mitt eget bilde eller PDF» under Cockpit først.' })); return; } return cur.img ? stackPicture(fl) : addPicture(fl); };
  document.addEventListener('dragover', e => { if (e.dataTransfer && [...e.dataTransfer.types].includes('Files')) e.preventDefault(); });
  document.addEventListener('drop', e => { const fl = e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files[0]; if (!fl) return; e.preventDefault(); takeFile(fl); });
  document.addEventListener('paste', e => { if (/INPUT|TEXTAREA/.test(document.activeElement.tagName)) return; const it = [...(e.clipboardData ? e.clipboardData.items : [])].find(i => i.kind === 'file'); if (it) takeFile(it.getAsFile()); });
  document.addEventListener('keydown', e => { if (mode !== 'build' || !cur) return; const typing = /INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName);
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z' && !typing) { e.preventDefault(); undo(); }
    else if ((e.key === 'Delete' || e.key === 'Backspace') && !typing && sel) { e.preventDefault(); F.delStep(cur, sel); sel = null; save(); draw(); panel(); } });
  $('fimp').onchange = e => { const f = e.target.files && e.target.files[0]; if (f) importFile(f); e.target.value = ''; };
  new MutationObserver(() => { flowSel(); panel(); if (cur && cur.ac === 'img' && !imgURL) bg(); }).observe(document.documentElement, { attributes: true, attributeFilter: ['lang'] });
  // a shared link (#f=…) opens as a copy in My flows
  const h = location.hash.match(/#f=([\w-]+)/); let first = null;
  if (h) { const f = F.decode(h[1]); if (f) { if (!FL.some(x => x.id === f.id)) { FL.unshift(f); save(); } first = FL.find(x => x.id === f.id); history.replaceState(null, '', location.pathname); setTimeout(() => msg(f.ac === 'img' ? L({ en: 'Flow opened from a link. It was drawn on a photo: add your own cockpit picture under Cockpit.', no: 'Flowen er åpnet fra en lenke. Den er tegnet på et bilde: legg til ditt eget cockpitbilde under Cockpit.' }) : L({ en: 'Flow opened from a link and saved in My flows.', no: 'Flowen er åpnet fra en lenke og lagret i Mine flows.' }), 'ok'), 300); } }
  /* a first visit (no flow opened before, none of your own, no link): the short starter flow plays itself step by step,
     one highlighted control at a time, as the flow apps' study modes do; Practise is the next step. Static tours or a
     wall of steps teach less than watching the flow once and then doing it. */
  let fresh = false; try { fresh = !localStorage.getItem('bb-flows-last') && !FL.length && !location.hash; } catch (e) {}
  // from a cockpit page (#ac=b200): your newest flow on that cockpit, else its example
  const ha = location.hash.match(/#ac=([\w-]+)/); if (!first && ha && (A.get(ha[1]) || A.photo(ha[1]))) { first = FL.find(f => f.ac === ha[1]) || F.example(ha[1], A); history.replaceState(null, '', location.pathname); }
  const hf = location.hash.match(/#flow=([\w-]+)/); if (!first && hf) { first = FL.find(x => x.id === hf[1]) || null; history.replaceState(null, '', location.pathname); }   // from Workspace
  if (!first) { let last = ''; try { last = localStorage.getItem('bb-flows-last') || ''; } catch (e) {} first = last.startsWith('std:') ? stdGet(last.slice(4)) || F.example(myAc(), A) : last.startsWith('ex:') ? F.example(last.slice(3), A) : FL.find(f => f.id === last) || (x => x && stdGet(x.id))(starter(myAc())) || FL.find(f => acKey(f) === myAc()) || F.example(myAc(), A); }
  open(first).then(() => { startHint(); const rm = location.hash.match(/room=([\w-]+)/); let back = null; try { back = JSON.parse(sessionStorage.getItem('bb-flows-room') || 'null'); } catch (e) {}
    if (rm) { setMode('together'); if (back && back.code === rm[1]) rJoin(back.code, back.me); }
    else if (back && back.code) { if (back.host) { RM.code = back.code; RM.me = back.me; RM.host = true; RM.role = back.role; rPoll(); } else rJoin(back.code, back.me); } });
  // newer flows from the account (another device): take them in without a reload; an edit made in the last second is saved first
  document.addEventListener('bb-account-sync', e => { if (!e.detail || !(e.detail.applied || []).includes('progress')) return; const id = cur && !cur.ex ? cur.id : null, before = JSON.stringify(FL); clearTimeout(saveT); load(); if (JSON.stringify(FL) === before) return; e.preventDefault();
    try { localStorage.setItem(KEY, JSON.stringify(FL)); } catch (x) {} const same = id && FL.find(x => x.id === id); if (id) open(same || FL[0] || F.example(myAc(), A)); else flowSel(); msg(L({ en: 'Your flows were updated from your account.', no: 'Flowene dine ble oppdatert fra kontoen din.' }), 'ok'); });
  if (/#lib\b/.test(location.hash)) { history.replaceState(null, '', location.pathname); setTimeout(() => window.BBFLOWLIB && window.BBFLOWLIB.browse(), 600); }   // from the footer
  window.BBFLOWS = { ownDialog, startHint, openAc: id => open((x => x && stdGet(x.id))(starter(id)) || FL.find(f => f.ac === id) || F.example(id, A)).then(startHint), guide: () => { if (mode !== 'practise') setMode('practise'); pStart('flow'); toStage(); }, play: () => { setMode('watch'); if (cur && cur.steps.length) wPlay(); toStage(); }, RM, SZ, pStart, pTap, get P() { return P; }, get cur() { return cur; }, get role() { return role; }, draw, ripple, banner, now, col, open, save, panel, H, get ac() { return ac; }, setMode, get mode() { return mode; }, msg, acOpts, addFlow: async f => { FL.unshift(f); await open(f); save(); } };
}
if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
