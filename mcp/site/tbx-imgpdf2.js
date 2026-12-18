/* PromptCraft Toolbox: more image & PDF tools (our own code). Adds to the existing 'image' and 'pdf' categories.
   Libraries (lazy, already vendored in vendor/tbx): pdf-lib (MIT), PDF.js (Apache-2.0), JSZip (MIT), marked (MIT),
   ONNX Runtime Web (MIT) + U2-Net "silueta" model (Apache-2.0, via rembg MIT). See vendor/tbx/LICENSES.txt.
   Reuses window.TBX.IX from tbx-image.js. Georgian text in PDFs: drawn on canvas (as tbx-pdf.js does) or via the browser's
   print dialog ("Save as PDF"), which keeps text selectable. Nothing is sent anywhere. */
(() => {
  const { add, U } = window.TBX;
  const IX = new Proxy({}, { get: (_, k) => (window.TBX.IX || {})[k] });
  const N = (k, l, v, min, max, step) => ({ k, t: 'n', l, v, min, max, step });
  const S = (k, l, o, v) => ({ k, t: 'sel', l, o, v: v ?? (Array.isArray(o[0]) ? o[0][0] : o[0]) });
  const C = (k, l, v = false) => ({ k, t: 'chk', l, v });
  const I = (k, l, v = '', ph) => ({ k, t: 's', l, v, ph });
  const A = (k, l, v = '', h) => ({ k, t: 'a', l, v, h });
  const K = (k, l, v) => ({ k, t: 'color', l, v });
  const RG = (k, l, v, min, max, step) => ({ k, t: 'range', l, v, min, max, step });
  const R = (...f) => ({ t: 'row', f });
  const F = (k = 'file', multi = false, l = multi ? ['სურათები (შეგიძლია რამდენიმე)', 'Images (several allowed)'] : ['სურათი', 'Image']) => ({ k, t: 'file', l, accept: 'image/*', multi });
  const P = (k = 'file', multi = false, l = multi ? ['PDF ფაილები', 'PDF files'] : ['PDF ფაილი', 'PDF file']) => ({ k, t: 'file', l, accept: 'application/pdf,.pdf', multi });
  const DF = (k, l, accept) => ({ k, t: 'file', l, accept });
  const tr = U.tr;
  const E = (ka, en) => ({ err: tr(ka, en) });
  const FONT = `'Noto Sans Georgian', 'FiraGO', Inter, Arial, sans-serif`;
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  const num = (v, d) => (Number.isFinite(+v) ? +v : d);
  const hexRGB = h => { h = String(h || '#000').replace('#', ''); if (h.length === 3 || h.length === 4) h = h.split('').map(c => c + c).join(''); const n = parseInt(h.slice(0, 6), 16) || 0; return [(n >> 16) & 255, (n >> 8) & 255, n & 255, h.length >= 8 ? parseInt(h.slice(6, 8), 16) : 255]; };
  const noFile = f => !f || (Array.isArray(f) && !f.length);
  const list = f => (Array.isArray(f) ? f : f ? [f] : []);
  const gd = c => c.getContext('2d').getImageData(0, 0, c.width, c.height);
  const copyCv = (src, w = src.width, h = src.height) => { const c = IX.cv(w, h); c.getContext('2d').drawImage(src, 0, 0, w, h); return c; };
  const limit = (im, max = 4000) => { const s = Math.min(1, max / Math.max(im.width, im.height)); return IX.draw(im, im.width * s, im.height * s); };
  const slug = s => (U.kaToLat ? U.kaToLat(String(s)) : String(s)).toLowerCase().replace(/\.[^.]+$/, '').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '') || 'img';
  const results = (items, zip) => IX.results(items, zip);
  const toItem = async (c, name, fmt = 'png', q = 0.92) => ({ name: `${IX.base(name)}.${fmt}`, blob: await IX.blob(fmt === 'jpg' ? IX.flat(c) : c, fmt, q), w: c.width, h: c.height });
  const FMT = S('fmt', ['ფორმატი', 'Format'], [['png', 'PNG'], ['jpg', 'JPG'], ['webp', 'WebP']]);
  /* cover-fit draw of src into w×h, focus fx/fy 0..1 */
  const cover = (src, w, h, fx = 0.5, fy = 0.5, bg) => { const s = Math.max(w / src.width, h / src.height), dw = src.width * s, dh = src.height * s, c = IX.cv(w, h), x = c.getContext('2d'); if (bg) { x.fillStyle = bg; x.fillRect(0, 0, w, h); } x.imageSmoothingQuality = 'high'; x.drawImage(src, (w - dw) * fx, (h - dh) * fy, dw, dh); return c; };
  const contain = (src, w, h, bg) => { const s = Math.min(w / src.width, h / src.height), dw = src.width * s, dh = src.height * s, c = IX.cv(w, h), x = c.getContext('2d'); if (bg === 'blur') { x.filter = 'blur(' + Math.round(Math.max(w, h) / 40) + 'px) brightness(0.85)'; x.drawImage(cover(src, w, h), -w * 0.05, -h * 0.05, w * 1.1, h * 1.1); x.filter = 'none'; } else if (bg) { x.fillStyle = bg; x.fillRect(0, 0, w, h); } x.imageSmoothingQuality = 'high'; x.drawImage(src, (w - dw) / 2, (h - dh) / 2, dw, dh); return c; };
  const rrect = (x, X, Y, W, H, r) => { r = Math.max(0, Math.min(r, W / 2, H / 2)); x.beginPath(); x.moveTo(X + r, Y); x.arcTo(X + W, Y, X + W, Y + H, r); x.arcTo(X + W, Y + H, X, Y + H, r); x.arcTo(X, Y + H, X, Y, r); x.arcTo(X, Y, X + W, Y, r); x.closePath(); };

  /* one stylesheet for this file */
  try {
    if (document.getElementById && !document.getElementById('tbx-imgpdf2-css') && document.head) {
      const st = document.createElement('style'); st.id = 'tbx-imgpdf2-css';
      st.textContent = `.tbx2-guide{position:absolute;inset:0;pointer-events:none}.tbx2-guide svg{width:100%;height:100%}
.tbx2-diff{font:12.5px/1.55 var(--mono);background:var(--bg-2);border:1px solid var(--line);border-radius:10px;padding:8px 10px;max-height:60vh;overflow:auto;white-space:pre-wrap;word-break:break-word}
.tbx2-diff div{padding:0 4px;border-radius:4px}.tbx2-diff .d{background:rgba(229,72,77,.14)}.tbx2-diff .a{background:rgba(48,164,108,.16)}.tbx2-diff .s{color:var(--muted);font-style:italic}.tbx2-diff .p{color:var(--accent);font-weight:600;margin-top:6px}
.tbx2-diff del{background:rgba(229,72,77,.32);text-decoration:line-through}.tbx2-diff ins{background:rgba(48,164,108,.34);text-decoration:none}
.tbx2-frame{width:100%;height:min(70vh,640px);border:1px solid var(--line);border-radius:10px;background:#fff}
.tbx2-ascii{font:var(--asz,8px)/1 var(--mono);letter-spacing:0;background:var(--bg-2);border:1px solid var(--line);border-radius:10px;padding:8px;overflow:auto;max-height:70vh;white-space:pre;color:var(--text)}
.tbx2-cv{max-width:100%;height:auto;border:1px solid var(--line);border-radius:10px;background:var(--card);display:block}
.tbx2-form{display:grid;gap:8px;margin-top:8px}.tbx2-form .tb-f{margin:0}.tbx2-form small{color:var(--muted)}`;
      document.head.append(st);
    }
  } catch { }

  /* ---------------- PDF helpers (same approach as tbx-pdf.js) ---------------- */
  const lib = async () => { await U.lib('pdflib'); return window.PDFLib; };
  let pdfjs = null;
  async function PJ() {
    if (pdfjs) return pdfjs; const m = await U.mod('vendor/tbx/pdfjs/pdf.min.mjs');
    if (!m.GlobalWorkerOptions.workerPort) m.GlobalWorkerOptions.workerPort = new Worker(await U.modURL('vendor/tbx/pdfjs/pdf.worker.min.mjs'), { type: 'module' });
    return (pdfjs = m);
  }
  const openJS = async f => (await PJ()).getDocument({ data: new Uint8Array(await U.readBuf(f)), isEvalSupported: false }).promise;
  const openLib = async (f, opt = {}) => (await lib()).PDFDocument.load(await U.readBuf(f), { ignoreEncryption: true, ...opt });
  const needP = f => (noFile(f) ? { note: ['ატვირთე PDF — ფაილი შენს ბრაუზერში მუშავდება და არსად იგზავნება.', 'Upload a PDF — it is processed in your browser and sent nowhere.'] } : null);
  const needD = (f, ka, en) => (noFile(f) ? { note: [ka + ' — ფაილი შენს ბრაუზერში მუშავდება და არსად იგზავნება.', en + ' — it is processed in your browser and sent nowhere.'] } : null);
  const save = async (doc, name, o) => { const b = new Blob([await doc.save(o)], { type: 'application/pdf' }); return { name, blob: b, pages: doc.getPageCount() }; };
  const pdfName = (f, suf) => IX.base(f && f.name ? f.name : 'document') + suf + '.pdf';
  const outPdf = (items, zipName = 'pdf.zip') => {
    const w = U.el('div', { class: 'tb-list' });
    for (const it of items) { const d = U.el('div'); d.innerHTML = `<span>📄 ${U.esc(it.name)}${it.pages ? ` · ${it.pages} ${tr('გვ.', 'pp')}` : ''}</span><span style="flex:0 0 auto;color:var(--muted)">${U.size(it.blob.size)}${it.before ? ` (${it.blob.size < it.before ? '−' : '+'}${Math.abs(Math.round((1 - it.blob.size / it.before) * 100))}%)` : ''}</span><button class="tb-btn pri">⬇</button>`; d.querySelector('button').onclick = () => U.dl(it.name, it.blob); w.append(d); }
    if (items.length > 1) { const b = U.el('div', { class: 'tb-btns' }, `<button class="tb-btn pri">⬇ ZIP (${items.length})</button>`); b.firstChild.onclick = () => U.zip(items, zipName); const o = U.el('div'); o.append(w, b); return o; }
    return w;
  };
  const fileBtn = (name, blob, label) => { const b = U.el('div', { class: 'tb-btns' }, `<button class="tb-btn pri">⬇ ${U.esc(label || name)}</button><span class="tb-hint" style="margin:0;align-self:center">${U.size(blob.size)}</span>`); b.firstChild.onclick = () => U.dl(name, blob); return b; };
  const ranges = (s, n) => { const out = []; for (const part of String(s || '').split(/[,;\s]+/).filter(Boolean)) { const m = /^(\d*)\s*[-–]\s*(\d*)$/.exec(part); if (m) { const a = m[1] ? +m[1] : 1, b = m[2] ? +m[2] : n; for (let i = a; i <= b; i++) if (i >= 1 && i <= n) out.push(i - 1); } else if (/^\d+$/.test(part) && +part >= 1 && +part <= n) out.push(+part - 1); } return out; };
  async function render(page, scale, annot) { const vp = page.getViewport({ scale }), c = IX.cv(vp.width, vp.height), x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); const o = { canvasContext: x, viewport: vp }; if (annot !== undefined) o.annotationMode = annot; await page.render(o).promise; return c; }
  function textPNG(text, px, color, weight = 700) { const m = IX.cv(10, 10).getContext('2d'); const font = `${weight} ${px}px ${FONT}`; m.font = font; const lines = String(text).split('\n'), w = Math.max(...lines.map(l => m.measureText(l).width)) + px * 0.4, h = lines.length * px * 1.25 + px * 0.3, c = IX.cv(w, h), x = c.getContext('2d'); x.font = font; x.fillStyle = color; x.textBaseline = 'top'; lines.forEach((l, i) => x.fillText(l, px * 0.2, px * 0.15 + i * px * 1.25)); return c; }
  const pngBytes = async c => new Uint8Array(await (await IX.blob(c, 'png')).arrayBuffer());
  const jpgBytes = async (c, q = 0.85) => new Uint8Array(await (await IX.blob(c, 'jpg', q)).arrayBuffer());
  const SIZES = { a4: [595.28, 841.89], letter: [612, 792], a5: [419.53, 595.28], a3: [841.89, 1190.55] };
  const MM = 72 / 25.4;
  const SZ_OPT = [['a4', 'A4'], ['letter', 'Letter'], ['a5', 'A5'], ['a3', 'A3']];
  /* page lines from pdf.js text content (grouped by baseline) */
  async function pageLines(page) {
    const tc = await page.getTextContent(), rows = [];
    for (const it of tc.items) { if (!('str' in it)) continue; const y = it.transform[5], x = it.transform[4], h = Math.abs(it.transform[3]) || it.height || 10; let r = rows.find(r => Math.abs(r.y - y) < Math.max(2, h * 0.4)); if (!r) rows.push(r = { y, h, it: [] }); r.it.push({ x, s: it.str, w: it.width, h }); if (it.hasEOL) r.eol = true; }
    rows.sort((a, b) => b.y - a.y);
    return rows.map(r => { r.it.sort((a, b) => a.x - b.x); let s = '', end = null; for (const t of r.it) { if (end !== null && t.x - end > t.h * 0.25 && !/\s$/.test(s) && !/^\s/.test(t.s)) s += ' '; s += t.s; end = t.x + (t.w || 0); } return { y: r.y, h: r.h, x: r.it[0] ? r.it[0].x : 0, t: s.replace(/\s+/g, ' ').trim() }; }).filter(l => l.t);
  }

  /* ---------------- ZIP / XML helpers (DOCX, PPTX, XLSX, EPUB) ---------------- */
  const zipOpen = async f => { await U.lib('jszip'); return window.JSZip.loadAsync(await U.readBuf(f)); };
  const zText = async (z, p) => { const e = z.file(p); return e ? e.async('string') : null; };
  const xml = s => new DOMParser().parseFromString(s, 'application/xml');
  const kids = (n, ln) => [...(n ? n.children : [])].filter(e => !ln || e.localName === ln);
  const kid = (n, ln) => kids(n, ln)[0] || null;
  const deep = (n, ln) => (n ? [...n.getElementsByTagNameNS('*', ln)] : []);
  const attr = (n, ln) => { if (!n) return null; for (const a of n.attributes) if (a.localName === ln) return a.value; return null; };
  /* r:id (relationship id) — <p:sldId id="256" r:id="rId2"> has two attributes named "id" */
  const rid = n => { if (!n) return null; for (const a of n.attributes) if (a.localName === 'id' && /relationships/.test(a.namespaceURI || '')) return a.value; return attr(n, 'id'); };
  const relPath = (base, t) => { if (!t) return ''; if (t.startsWith('/')) return t.slice(1); const p = base.split('/'); p.pop(); for (const s of t.split('/')) { if (s === '..') p.pop(); else if (s !== '.') p.push(s); } return p.join('/'); };
  async function rels(z, path) { const dir = path.split('/'); const fn = dir.pop(); const rp = (dir.length ? dir.join('/') + '/' : '') + '_rels/' + fn + '.rels', s = await zText(z, rp), m = {}; if (!s) return m; for (const r of deep(xml(s), 'Relationship')) m[attr(r, 'Id')] = { t: attr(r, 'Target'), type: attr(r, 'Type') || '', ext: attr(r, 'TargetMode') === 'External', p: attr(r, 'TargetMode') === 'External' ? attr(r, 'Target') : relPath(path, attr(r, 'Target')) }; return m; }
  const MIMEX = { png: 'image/png', jpg: 'image/jpeg', jpeg: 'image/jpeg', gif: 'image/gif', bmp: 'image/bmp', svg: 'image/svg+xml', webp: 'image/webp', tif: 'image/tiff', tiff: 'image/tiff', emf: 'image/emf', wmf: 'image/wmf' };
  async function zDataURL(z, p) { const e = z.file(p); if (!e) return ''; const ext = (p.split('.').pop() || '').toLowerCase(); if (ext === 'emf' || ext === 'wmf') return ''; return `data:${MIMEX[ext] || 'application/octet-stream'};base64,` + await e.async('base64'); }
  const escA = s => U.esc(String(s ?? ''));
  /* strip scripts / handlers from foreign HTML */
  function sanitize(root) { root.querySelectorAll('script,iframe,object,embed,form,link,meta,base').forEach(e => e.remove()); root.querySelectorAll('*').forEach(e => { for (const a of [...e.attributes]) { if (/^on/i.test(a.name) || (/^(href|src|xlink:href)$/i.test(a.name) && /^\s*javascript:/i.test(a.value))) e.removeAttribute(a.name); } }); return root; }

  /* print route: sandboxed preview + "Print / Save as PDF" (text stays selectable, Georgian uses system fonts) */
  const PRINT_F = [R(S('psize', ['ქაღალდი', 'Paper'], [['A4', 'A4'], ['Letter', 'Letter'], ['A5', 'A5'], ['A3', 'A3']]), S('orient', ['ორიენტაცია', 'Orientation'], [['portrait', ['წიგნისებრი', 'Portrait']], ['landscape', ['ალბომური', 'Landscape']]])), R(N('margin', ['დაშორება (მმ)', 'Margin (mm)'], 15, 0, 50), N('fsz', ['შრიფტი (pt)', 'Font (pt)'], 11, 6, 24))];
  const pageCSS = o => `@page{size:${o.psize || 'A4'} ${o.orient || 'portrait'};margin:${num(o.margin, 15)}mm}html{-webkit-print-color-adjust:exact;print-color-adjust:exact}body{font-family:${FONT.replace(/"/g, "'")};font-size:${num(o.fsz, 11)}pt;line-height:1.45;color:#111;background:#fff;margin:0;padding:0;word-wrap:break-word}@media screen{body{padding:${num(o.margin, 15)}mm;max-width:${o.orient === 'landscape' ? 1100 : 800}px;margin:0 auto}}img,svg{max-width:100%;height:auto}table{border-collapse:collapse;max-width:100%}td,th{border:1px solid #bbb;padding:3px 6px;vertical-align:top}th{background:#f1f1f1}h1,h2,h3,h4{line-height:1.2;page-break-after:avoid;break-after:avoid}tr,img{page-break-inside:avoid;break-inside:avoid}pre,code{font-family:Consolas,Menlo,monospace;font-size:.92em}pre{background:#f6f6f6;padding:8px;white-space:pre-wrap;border-radius:4px}blockquote{border-left:3px solid #ccc;margin:0 0 0 0;padding-left:12px;color:#444}.pb{page-break-after:always;break-after:page;height:0}`;
  function printDoc(body, title, o, extraCSS = '') { return `<!DOCTYPE html><html><head><meta charset="utf-8"><title>${escA(title)}</title><style>${pageCSS(o)}${extraCSS}</style></head><body>${body}</body></html>`; }
  function printView(html, title) {
    const w = U.el('div'), fr = U.el('iframe', { class: 'tbx2-frame', sandbox: 'allow-same-origin allow-modals', title: tr('გადახედვა', 'Preview') });
    fr.srcdoc = html;
    const b = U.el('div', { class: 'tb-btns' }, `<button class="tb-btn pri" data-p>🖨 ${tr('ბეჭდვა / PDF-ად შენახვა', 'Print / Save as PDF')}</button><button class="tb-btn" data-h>⬇ HTML</button>`);
    b.querySelector('[data-p]').onclick = () => { try { fr.contentWindow.focus(); fr.contentWindow.print(); } catch { const u = URL.createObjectURL(new Blob([html], { type: 'text/html' })); const wn = window.open(u); if (wn) setTimeout(() => wn.print(), 600); } };
    b.querySelector('[data-h]').onclick = () => U.dl((title || 'document').replace(/[\\/:*?"<>|]+/g, '') + '.html', new Blob([html], { type: 'text/html' }));
    const h = U.el('p', { class: 'tb-hint' }, U.esc(tr('ბეჭდვის ფანჯარაში აირჩიე „Save as PDF / PDF-ად შენახვა“ და გამორთე „Headers and footers“. ტექსტი მოსანიშნი დარჩება, ქართული სწორად ჩანს.', 'In the print dialog choose "Save as PDF" and turn off "Headers and footers". Text stays selectable and Georgian displays correctly.')));
    w.append(b, h, fr); return w;
  }

  /* ---------------- subject mask (same model & preprocessing as bg-remove in tbx-image.js) ---------------- */
  const SEG = { url: 'vendor/tbx/models/silueta.onnx', size: 320, sess: null, cache: new Map() };
  async function segment(src, out) {
    await U.lib('ort'); const ort = window.ort;
    ort.env.wasm.wasmPaths = { wasm: U.abs('vendor/tbx/ort/ort-wasm-simd-threaded.wasm'), mjs: await U.modURL('vendor/tbx/ort/ort-wasm-simd-threaded.mjs') };
    ort.env.wasm.numThreads = 1;
    if (!SEG.sess) {
      const r = await fetch(U.abs(SEG.url)); if (!r.ok) throw new Error(tr('AI მოდელი ვერ მოიძებნა (vendor/tbx/models/silueta.onnx).', 'AI model not found (vendor/tbx/models/silueta.onnx).'));
      const total = +r.headers.get('content-length') || 44e6, rd = r.body.getReader(), parts = []; let got = 0;
      for (; ;) { const { done, value } = await rd.read(); if (done) break; parts.push(value); got += value.length; U.prog(out, tr(`AI მოდელის ჩატვირთვა… ${U.size(got)} (მხოლოდ პირველად)`, `Loading AI model… ${U.size(got)} (first time only)`), got / total); }
      const buf = new Uint8Array(got); let o = 0; for (const p of parts) { buf.set(p, o); o += p.length; }
      U.prog(out, tr('მოდელის მომზადება…', 'Preparing model…'), 1);
      SEG.sess = await ort.InferenceSession.create(buf, { executionProviders: ['wasm'] });
    }
    U.prog(out, tr('ობიექტის ამოცნობა…', 'Detecting the subject…'), 1);
    const S2 = SEG.size, c = IX.draw(src, S2, S2), d = c.getContext('2d').getImageData(0, 0, S2, S2).data, inp = new Float32Array(3 * S2 * S2);
    let mx = 0; for (let i = 0; i < d.length; i += 4) mx = Math.max(mx, d[i], d[i + 1], d[i + 2]); mx = mx || 255;
    const mean = [0.485, 0.456, 0.406], sd = [0.229, 0.224, 0.225];
    for (let i = 0, p = 0; i < d.length; i += 4, p++) for (let ch = 0; ch < 3; ch++) inp[ch * S2 * S2 + p] = (d[i + ch] / mx - mean[ch]) / sd[ch];
    const res = await SEG.sess.run({ [SEG.sess.inputNames[0]]: new ort.Tensor('float32', inp, [1, 3, S2, S2]) }), m = res[SEG.sess.outputNames[0]].data;
    let lo = Infinity, hi = -Infinity; for (let i = 0; i < S2 * S2; i++) { lo = Math.min(lo, m[i]); hi = Math.max(hi, m[i]); }
    const mc = IX.cv(S2, S2), mx2 = mc.getContext('2d'), md = mx2.createImageData(S2, S2);
    for (let i = 0; i < S2 * S2; i++) { md.data[i * 4] = md.data[i * 4 + 1] = md.data[i * 4 + 2] = 255; md.data[i * 4 + 3] = (m[i] - lo) / (hi - lo || 1) * 255; }
    mx2.putImageData(md, 0, 0); return mc;
  }
  const fkey = f => `${f.name}|${f.size}|${f.lastModified}`;
  async function maskFor(f, src, out) { const k = fkey(f); if (!SEG.cache.has(k)) { if (SEG.cache.size > 4) SEG.cache.clear(); const p = segment(src, out); SEG.cache.set(k, p); p.catch(() => SEG.cache.delete(k)); } return SEG.cache.get(k); }
  /* subject cut-out at src size: mask scaled, softness = blur px, cut = threshold shift */
  function cutout(src, mask, soft = 1, shift = 0) {
    const w = src.width, h = src.height, m = IX.cv(w, h), mx = m.getContext('2d'); mx.imageSmoothingQuality = 'high'; if (soft > 0) mx.filter = `blur(${soft}px)`; mx.drawImage(mask, 0, 0, w, h); mx.filter = 'none';
    if (shift) { const id = mx.getImageData(0, 0, w, h), d = id.data, k = 1 + Math.abs(shift) / 50; for (let i = 3; i < d.length; i += 4) { let a = d[i] / 255; a = shift > 0 ? Math.pow(a, k) : 1 - Math.pow(1 - a, k); d[i] = a * 255; } mx.putImageData(id, 0, 0); }
    const c = copyCv(src), x = c.getContext('2d'); x.globalCompositeOperation = 'destination-in'; x.drawImage(m, 0, 0); return c;
  }

  /* ======================= IMAGE ======================= */
  const decoded = new Map(); /* decoded image cache for live tools */
  async function loadC(f, max = 4000) { const k = fkey(f) + '|' + max; if (!decoded.has(k)) { if (decoded.size > 6) decoded.clear(); decoded.set(k, limit(await IX.load(f), max)); } return decoded.get(k); }
  const rng = seed => () => ((seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296);
  function superellipse(x, X, Y, W, H, n = 5) { x.beginPath(); const cx = X + W / 2, cy = Y + H / 2, a = W / 2, b = H / 2; for (let i = 0; i <= 360; i++) { const t = i * Math.PI / 180, c = Math.cos(t), s = Math.sin(t); const px = cx + a * Math.sign(c) * Math.pow(Math.abs(c), 2 / n), py = cy + b * Math.sign(s) * Math.pow(Math.abs(s), 2 / n); i ? x.lineTo(px, py) : x.moveTo(px, py); } x.closePath(); }
  /* content bounding box: mode 'alpha' (non-transparent) or 'color' (differs from the top-left pixel) */
  function bbox(c, mode, tol = 0) {
    const W = c.width, H = c.height, d = gd(c).data, k = [d[0], d[1], d[2], d[3]];
    const on = i => mode === 'alpha' ? d[i + 3] > tol : (Math.abs(d[i + 3] - k[3]) > tol || Math.max(Math.abs(d[i] - k[0]), Math.abs(d[i + 1] - k[1]), Math.abs(d[i + 2] - k[2])) > tol);
    let x0 = W, y0 = H, x1 = -1, y1 = -1;
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (on((y * W + x) * 4)) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
    return x1 < 0 ? null : { x: x0, y: y0, w: x1 - x0 + 1, h: y1 - y0 + 1 };
  }
  /* k-means colour palette from RGBA data */
  function kmeans(d, k) {
    const px = [], step = Math.max(1, Math.floor(d.length / 4 / 20000)); for (let i = 0; i < d.length; i += 4 * step) if (d[i + 3] > 127) px.push([d[i], d[i + 1], d[i + 2]]);
    if (!px.length) return [[0, 0, 0]]; px.sort((a, b) => (a[0] * 3 + a[1] * 6 + a[2]) - (b[0] * 3 + b[1] * 6 + b[2]));
    let cs = Array.from({ length: Math.min(k, px.length) }, (_, i) => px[Math.floor((i + 0.5) * px.length / Math.min(k, px.length))].slice());
    for (let it = 0; it < 10; it++) { const s = cs.map(() => [0, 0, 0, 0]); for (const p of px) { let b = 0, bd = Infinity; for (let j = 0; j < cs.length; j++) { const c = cs[j], dd = (p[0] - c[0]) ** 2 + (p[1] - c[1]) ** 2 + (p[2] - c[2]) ** 2; if (dd < bd) { bd = dd; b = j; } } s[b][0] += p[0]; s[b][1] += p[1]; s[b][2] += p[2]; s[b][3]++; } cs = cs.map((c, j) => s[j][3] ? [s[j][0] / s[j][3], s[j][1] / s[j][3], s[j][2] / s[j][3]] : c); }
    return cs.map(c => c.map(Math.round));
  }
  const RATIO_O = [['1', '1:1'], ['0.8', '4:5'], ['0.5625', '9:16'], ['1.7778', '16:9'], ['1.5', '3:2'], ['0.6667', '2:3'], ['1.3333', '4:3'], ['0.75', '3:4']];

  add('image', [
    { id: 'img-flip-mirror', i: '🪞', n: ['სარკისებრი სიმეტრია და ანარეკლი', 'Mirror symmetry & reflection'], k: 'mirror symmetry reflection kaleidoscope water reflection flip half sarke simetria anarekli', d: ['სურათის ნახევარი აირეკლება მეორე მხარეს: სრულყოფილად სიმეტრიული სახე ან შენობა, კალეიდოსკოპი, ან წყლის ანარეკლი ქვემოთ.', 'One half of the image is mirrored onto the other: a perfectly symmetric face or building, a kaleidoscope, or a water reflection below.'], wide: true,
      f: [F(), R(S('mode', ['რეჟიმი', 'Mode'], [['lr', ['მარცხენა → მარჯვნივ', 'Left → right']], ['rl', ['მარჯვენა → მარცხნივ', 'Right → left']], ['tb', ['ზედა → ქვემოთ', 'Top → bottom']], ['bt', ['ქვედა → ზემოთ', 'Bottom → top']], ['quad', ['კალეიდოსკოპი (4 ნაწილი)', 'Kaleidoscope (4 parts)']], ['water', ['წყლის ანარეკლი', 'Water reflection']]]), RG('axis', ['ღერძის ადგილი %', 'Axis position %'], 50, 10, 90)), R(RG('fade', ['ანარეკლის გამქრალობა %', 'Reflection fade %'], 60, 0, 100), FMT)],
      run: async ({ file, mode, axis, fade, fmt }) => {
        const n = IX.need(file); if (n) return n; const src = await loadC(file), W = src.width, H = src.height, a = clamp(num(axis, 50), 10, 90) / 100; let c;
        if (mode === 'lr' || mode === 'rl') { const aw = Math.round(W * (mode === 'lr' ? a : 1 - a)), sx = mode === 'lr' ? 0 : W - aw; c = IX.cv(aw * 2, H); const x = c.getContext('2d'); x.drawImage(src, sx, 0, aw, H, mode === 'lr' ? 0 : aw, 0, aw, H); x.save(); x.translate(mode === 'lr' ? aw * 2 : aw, 0); x.scale(-1, 1); x.drawImage(src, sx, 0, aw, H, 0, 0, aw, H); x.restore(); }
        else if (mode === 'tb' || mode === 'bt') { const ah = Math.round(H * (mode === 'tb' ? a : 1 - a)), sy = mode === 'tb' ? 0 : H - ah; c = IX.cv(W, ah * 2); const x = c.getContext('2d'); x.drawImage(src, 0, sy, W, ah, 0, mode === 'tb' ? 0 : ah, W, ah); x.save(); x.translate(0, mode === 'tb' ? ah * 2 : ah); x.scale(1, -1); x.drawImage(src, 0, sy, W, ah, 0, 0, W, ah); x.restore(); }
        else if (mode === 'quad') { const aw = Math.round(W * a), ah = Math.round(H * a); c = IX.cv(aw * 2, ah * 2); const x = c.getContext('2d'); for (const [fx, fy] of [[1, 1], [-1, 1], [1, -1], [-1, -1]]) { x.save(); x.translate(fx < 0 ? aw * 2 : 0, fy < 0 ? ah * 2 : 0); x.scale(fx, fy); x.drawImage(src, 0, 0, aw, ah, 0, 0, aw, ah); x.restore(); } }
        else { const rh = Math.round(H * a); c = IX.cv(W, H + rh); const x = c.getContext('2d'); x.drawImage(src, 0, 0); const r = IX.cv(W, rh), rx = r.getContext('2d'); rx.translate(0, rh); rx.scale(1, -1); rx.drawImage(src, 0, H - rh, W, rh, 0, 0, W, rh); rx.setTransform(1, 0, 0, 1, 0, 0); rx.globalCompositeOperation = 'destination-out'; const g = rx.createLinearGradient(0, 0, 0, rh); g.addColorStop(0, `rgba(0,0,0,${0.15 * num(fade, 60) / 100})`); g.addColorStop(1, `rgba(0,0,0,${Math.min(1, 0.35 + num(fade, 60) / 100)})`); rx.fillStyle = g; rx.fillRect(0, 0, W, rh); x.drawImage(r, 0, H); }
        return IX.one(fmt === 'jpg' ? IX.flat(c) : c, IX.base(file.name) + '-mirror', fmt);
      } },
    { id: 'img-round', i: '◯', n: ['მომრგვალებული კუთხეები და წრე', 'Rounded corners & circle'], k: 'round corners rounded circle crop avatar ellipse squircle pill transparent png mrgvali kutxeebi', d: ['კუთხეების მომრგვალება, წრე, ოვალი, iOS-ის სტილის „სკვირკლი“ ან კაფსულა — გამჭვირვალე ფონით PNG-ში. შეიძლება ჩარჩოც. რამდენიმე სურათი ერთად.', 'Round the corners, or cut a circle, ellipse, iOS-style squircle or pill — transparent PNG. Optional border. Several images at once.'],
      f: [F('file', true), R(S('shape', ['ფორმა', 'Shape'], [['round', ['მომრგვალებული კუთხეები', 'Rounded corners']], ['circle', ['წრე (კვადრატად მოჭრა)', 'Circle (square crop)']], ['ellipse', ['ოვალი', 'Ellipse']], ['squircle', ['სკვირკლი (iOS)', 'Squircle (iOS)']], ['pill', ['კაფსულა', 'Pill']]]), RG('r', ['რადიუსი % (კუთხეებისთვის)', 'Radius % (corners)'], 8, 0, 50)), R(N('bw', ['ჩარჩო (px)', 'Border (px)'], 0, 0, 200), K('bc', ['ჩარჩოს ფერი', 'Border colour'], '#ffffff'))],
      run: async ({ file, shape, r, bw, bc }) => {
        const n = IX.need(file); if (n) return n; const out = [];
        for (const f of list(file)) {
          let src = limit(await IX.load(f), 4000);
          if (shape === 'circle') { const s = Math.min(src.width, src.height); src = cover(src, s, s); }
          const W = src.width, H = src.height, c = IX.cv(W, H), x = c.getContext('2d'), b = Math.max(0, num(bw, 0));
          const path = () => { if (shape === 'circle' || shape === 'ellipse') { x.beginPath(); x.ellipse(W / 2, H / 2, W / 2 - b / 2, H / 2 - b / 2, 0, 0, Math.PI * 2); } else if (shape === 'squircle') superellipse(x, b / 2, b / 2, W - b, H - b, 5); else rrect(x, b / 2, b / 2, W - b, H - b, shape === 'pill' ? Math.min(W, H) / 2 : Math.min(W, H) * num(r, 8) / 100); };
          path(); x.save(); x.clip(); x.drawImage(src, 0, 0); x.restore(); if (b) { path(); x.lineWidth = b; x.strokeStyle = bc; x.stroke(); }
          out.push(await toItem(c, IX.base(f.name) + '-' + shape, 'png'));
        }
        return results(out, 'rounded.zip');
      } },
    { id: 'img-border-pad', i: '🔲', n: ['ჩარჩო, არე და თანაფარდობამდე გაფართოება', 'Border, padding & extend to ratio'], k: 'border padding add margin extend canvas ratio square instagram no crop blur background white frame charcho', d: ['დაამატე თეთრი/ფერადი არე ან ჩარჩო, ან გააფართოვე სურათი 1:1, 4:5, 9:16-მდე მოჭრის გარეშე — ფონი ფერით, გაბუნდოვნებული ასლით ან გამჭვირვალე.', 'Add white/coloured padding or a border, or extend to 1:1, 4:5, 9:16 without cropping — fill with a colour, a blurred copy or transparency.'], wide: true,
      f: [F('file', true), R(S('mode', ['რეჟიმი', 'Mode'], [['pad', ['თანაბარი არე', 'Even padding']], ['ratio', ['თანაფარდობამდე გაფართოება', 'Extend to ratio']]]), S('ratio', ['თანაფარდობა', 'Ratio'], RATIO_O)), R(N('pad', ['არე', 'Padding'], 5, 0, 2000), S('unit', ['ერთეული', 'Unit'], [['pct', ['% (მოკლე მხრის)', '% (of short side)']], ['px', 'px']])), R(S('fill', ['ფონი', 'Fill'], [['color', ['ფერი', 'Colour']], ['blur', ['გაბუნდოვნებული ასლი', 'Blurred copy']], ['none', ['გამჭვირვალე', 'Transparent']]]), K('bg', ['ფონის ფერი', 'Fill colour'], '#ffffff')), R(N('bw', ['შიდა ხაზი (px)', 'Inner line (px)'], 0, 0, 100), K('bc', ['ხაზის ფერი', 'Line colour'], '#111111')), R(N('rad', ['კუთხის რადიუსი (px)', 'Corner radius (px)'], 0, 0, 500), FMT)],
      run: async ({ file, mode, ratio, pad, unit, fill, bg, bw, bc, rad, fmt }) => {
        const n = IX.need(file); if (n) return n; const out = [];
        for (const f of list(file)) {
          const src = limit(await IX.load(f), 5000), W = src.width, H = src.height, p = Math.round(unit === 'px' ? num(pad, 0) : Math.min(W, H) * num(pad, 0) / 100);
          let OW = W + 2 * p, OH = H + 2 * p; if (mode === 'ratio') { const rt = +ratio || 1; if (OW / OH > rt) OH = Math.round(OW / rt); else OW = Math.round(OH * rt); }
          const c = fill === 'blur' ? contain(src, OW, OH, 'blur') : IX.cv(OW, OH), x = c.getContext('2d');
          if (fill === 'blur') { x.clearRect((OW - W) / 2, (OH - H) / 2, W, H); } else if (fill === 'color') { x.fillStyle = bg; x.fillRect(0, 0, OW, OH); }
          const X = Math.round((OW - W) / 2), Y = Math.round((OH - H) / 2), rr = num(rad, 0);
          if (rr) { x.save(); rrect(x, X, Y, W, H, rr); x.clip(); x.drawImage(src, X, Y); x.restore(); } else x.drawImage(src, X, Y);
          if (num(bw, 0) > 0) { x.lineWidth = bw; x.strokeStyle = bc; rrect(x, X - bw / 2, Y - bw / 2, W + +bw, H + +bw, rr ? rr + bw / 2 : 0); x.stroke(); }
          out.push(await toItem(c, IX.base(f.name) + '-padded', fill === 'none' && fmt === 'jpg' ? 'png' : fmt));
        }
        return results(out, 'padded.zip');
      } },
    { id: 'img-adjust', i: '🌡', n: ['ექსპოზიცია, ტემპერატურა, ჩრდილები (Lightroom-ის სტილში)', 'Exposure, temperature, shadows (Lightroom-style)'], k: 'exposure temperature white balance tint vibrance highlights shadows levels gamma auto levels lightroom color correction ganateba temperatura', d: ['დამატებითი კორექცია, რაც „ფოტო ფილტრებში“ არ არის: ექსპოზიცია (EV), თეთრის ბალანსი (ტემპერატურა/ელფერი), ვიბრანსი, ნათელი და ბნელი ადგილები, შავი/თეთრი წერტილი, გამა და ავტო-დონეები.', 'Extra corrections not in "Photo filters": exposure (EV), white balance (temperature/tint), vibrance, highlights & shadows, black/white point, gamma and auto levels.'], wide: true,
      f: [F(), C('auto', ['ავტო-დონეები (კონტრასტის გასწორება)', 'Auto levels (fix contrast)']), R(RG('ev', ['ექსპოზიცია (EV)', 'Exposure (EV)'], 0, -3, 3, 0.1), RG('gam', ['გამა', 'Gamma'], 1, 0.3, 3, 0.05)), R(RG('temp', ['ტემპერატურა (ცივი ↔ თბილი)', 'Temperature (cool ↔ warm)'], 0, -100, 100), RG('tint', ['ელფერი (მწვანე ↔ იასამნისფერი)', 'Tint (green ↔ magenta)'], 0, -100, 100)), R(RG('hi', ['ნათელი ადგილები', 'Highlights'], 0, -100, 100), RG('sh', ['ჩრდილები', 'Shadows'], 0, -100, 100)), R(RG('bp', ['შავი წერტილი', 'Black point'], 0, 0, 100), RG('wp', ['თეთრი წერტილი', 'White point'], 255, 155, 255)), R(RG('vib', ['ვიბრანსი', 'Vibrance'], 0, -100, 100), S('fmt', ['ფორმატი', 'Format'], [['jpg', 'JPG'], ['png', 'PNG'], ['webp', 'WebP']]))],
      run: async ({ file, auto, ev, gam, temp, tint, hi, sh, bp, wp, vib, fmt }) => {
        const n = IX.need(file); if (n) return n; const src = await loadC(file, 3000), c = copyCv(src), x = c.getContext('2d'), id = gd(c), d = id.data;
        let lo = [0, 0, 0], up = [255, 255, 255];
        if (auto) { for (let ch = 0; ch < 3; ch++) { const h = new Uint32Array(256); for (let i = ch; i < d.length; i += 4) h[d[i]]++; const tot = d.length / 4, cut = tot * 0.005; let s = 0, a = 0; while (a < 255 && (s += h[a]) < cut) a++; s = 0; let b = 255; while (b > 0 && (s += h[b]) < cut) b--; if (b - a > 10) { lo[ch] = a; up[ch] = b; } } }
        const BP = num(bp, 0), WP = Math.max(BP + 10, num(wp, 255)), E2 = Math.pow(2, num(ev, 0)), G = 1 / clamp(num(gam, 1), 0.1, 5);
        const lut = [0, 1, 2].map(ch => { const L = new Float32Array(256); for (let v = 0; v < 256; v++) { let t = (v - lo[ch]) / Math.max(1, up[ch] - lo[ch]) * 255; t = (t - BP) / (WP - BP) * 255; t = clamp(t, 0, 255) * E2; t = 255 * Math.pow(clamp(t / 255, 0, 1), G); L[v] = t; } return L; });
        const T = num(temp, 0) * 0.5, TI = num(tint, 0) * 0.4, H2 = num(hi, 0) / 100, S2 = num(sh, 0) / 100, V = num(vib, 0) / 100;
        for (let i = 0; i < d.length; i += 4) {
          let r = lut[0][d[i]] + T + TI * 0.5, g = lut[1][d[i + 1]] - TI, b = lut[2][d[i + 2]] - T + TI * 0.5;
          if (H2 || S2) { const L = clamp((0.299 * r + 0.587 * g + 0.114 * b) / 255, 0, 1), dl = (S2 * (1 - L) * (1 - L) + H2 * L * L) * 90; r += dl; g += dl; b += dl; }
          if (V) { const mx = Math.max(r, g, b), mn = Math.min(r, g, b), av = (r + g + b) / 3, k = V * (1 - clamp((mx - mn) / 255, 0, 1)); r += (r - av) * k; g += (g - av) * k; b += (b - av) * k; }
          d[i] = r; d[i + 1] = g; d[i + 2] = b;
        }
        x.putImageData(id, 0, 0);
        return [await IX.one(c, IX.base(file.name) + '-adjusted', fmt, 0.92), auto ? { note: [`ავტო-დონეები: R ${lo[0]}–${up[0]}, G ${lo[1]}–${up[1]}, B ${lo[2]}–${up[2]}`, `Auto levels: R ${lo[0]}–${up[0]}, G ${lo[1]}–${up[1]}, B ${lo[2]}–${up[2]}`] } : null];
      } },
    { id: 'img-duotone', i: '🎭', n: ['დუოტონი (ორფეროვანი ეფექტი)', 'Duotone (two-colour effect)'], k: 'duotone two colour effect spotify gradient map tritone posterize color overlay dutoni', d: ['სურათი ორი ფერით — ბნელი ადგილები ერთი ფერით, ნათელი მეორით (Spotify-ის სტილი). მზა კომბინაციები ან შენი ფერები.', 'The image in two colours — shadows in one colour, highlights in another (Spotify style). Ready pairs or your own colours.'], wide: true,
      f: [F(), S('pre', ['მზა წყვილი', 'Preset'], [['custom', ['ჩემი ფერები ↓', 'My colours ↓']], ['#1e1b4b|#f472b6', ['ღამე / ვარდისფერი', 'Night / pink']], ['#0b3d2e|#c5f277', ['ტყე / ლაიმი', 'Forest / lime']], ['#14213d|#fca311', ['ლურჯი / ნარინჯისფერი', 'Navy / orange']], ['#3a0ca3|#4cc9f0', ['იისფერი / ცისფერი', 'Purple / cyan']], ['#2b2d42|#edf2f4', ['გრაფიტი / თეთრი', 'Graphite / white']], ['#5f0f40|#ffd60a', ['ბორდო / ყვითელი', 'Burgundy / yellow']]], '#1e1b4b|#f472b6'), R(K('c1', ['ბნელი ფერი', 'Shadow colour'], '#1e1b4b'), K('c2', ['ნათელი ფერი', 'Highlight colour'], '#f472b6')), R(RG('con', ['კონტრასტი', 'Contrast'], 10, -50, 100), RG('mix', ['ინტენსივობა %', 'Intensity %'], 100, 0, 100)), FMT],
      run: async ({ file, pre, c1, c2, con, mix, fmt }) => {
        const n = IX.need(file); if (n) return n; const [a, b] = pre && pre !== 'custom' ? pre.split('|').map(hexRGB) : [hexRGB(c1), hexRGB(c2)];
        const c = copyCv(await loadC(file, 3000)), id = gd(c), d = id.data, k = (100 + num(con, 0)) / 100, m = num(mix, 100) / 100;
        for (let i = 0; i < d.length; i += 4) { let L = (0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2]) / 255; L = clamp((L - 0.5) * k + 0.5, 0, 1); for (let j = 0; j < 3; j++) d[i + j] = d[i + j] * (1 - m) + (a[j] + (b[j] - a[j]) * L) * m; }
        c.getContext('2d').putImageData(id, 0, 0); return IX.one(fmt === 'jpg' ? IX.flat(c) : c, IX.base(file.name) + '-duotone', fmt);
      } },
    { id: 'img-vignette-grain', i: '🎞', n: ['ფირის ეფექტი: მარცვალი, ვინიეტი, ლაქა', 'Film look: grain, vignette, light leak'], k: 'film grain noise vignette light leak chromatic aberration analog retro fade lomo kodak firi', d: ['ანალოგური ფირის იერი: მარცვლოვნება (ზომით და ფერით), ვინიეტი, „გაცრეცილი“ შავი, ფერთა აცდენა (ქრომატული აბერაცია) და თბილი სინათლის ლაქა.', 'Analogue film look: grain (size and colour), vignette, faded blacks, colour fringing (chromatic aberration) and a warm light leak.'], wide: true,
      f: [F(), R(RG('gr', ['მარცვალი', 'Grain'], 30, 0, 100), RG('gs', ['მარცვლის ზომა', 'Grain size'], 1, 1, 4, 0.5)), C('gc', ['ფერადი მარცვალი', 'Colour grain']), R(RG('vig', ['ვინიეტი', 'Vignette'], 40, 0, 100), RG('fade', ['გაცრეცა', 'Fade'], 15, 0, 60)), R(RG('ca', ['ფერთა აცდენა (px)', 'Colour fringing (px)'], 0, 0, 12), C('leak', ['სინათლის ლაქა', 'Light leak'])), S('fmt', ['ფორმატი', 'Format'], [['jpg', 'JPG'], ['png', 'PNG'], ['webp', 'WebP']])],
      run: async ({ file, gr, gs, gc, vig, fade, ca, leak, fmt }) => {
        const n = IX.need(file); if (n) return n; const src = await loadC(file, 3000), W = src.width, H = src.height, c = copyCv(src), x = c.getContext('2d');
        const sh = Math.round(num(ca, 0) * Math.max(W, H) / 1500);
        if (sh) { const id = gd(c), d = id.data, s = gd(src).data; for (let y = 0; y < H; y++) for (let xx = 0; xx < W; xx++) { const i = (y * W + xx) * 4, l = (y * W + Math.max(0, xx - sh)) * 4, r = (y * W + Math.min(W - 1, xx + sh)) * 4; d[i] = s[l]; d[i + 2] = s[r + 2]; } x.putImageData(id, 0, 0); }
        if (num(fade, 0)) { x.globalCompositeOperation = 'lighten'; x.fillStyle = `rgb(${fade},${fade},${Math.round(fade * 1.1)})`; x.fillRect(0, 0, W, H); x.globalCompositeOperation = 'source-over'; }
        if (leak) { x.globalCompositeOperation = 'screen'; const g = x.createRadialGradient(W * 0.92, H * 0.1, 0, W * 0.92, H * 0.1, Math.max(W, H) * 0.7); g.addColorStop(0, 'rgba(255,140,40,.75)'); g.addColorStop(0.4, 'rgba(255,60,60,.25)'); g.addColorStop(1, 'rgba(255,0,0,0)'); x.fillStyle = g; x.fillRect(0, 0, W, H); x.globalCompositeOperation = 'source-over'; }
        if (num(vig, 0)) { const g = x.createRadialGradient(W / 2, H / 2, Math.min(W, H) * 0.3, W / 2, H / 2, Math.hypot(W, H) / 2); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, `rgba(0,0,0,${vig / 100})`); x.fillStyle = g; x.fillRect(0, 0, W, H); }
        if (num(gr, 0)) {
          const s = Math.max(1, num(gs, 1)), nw = Math.ceil(W / s), nh = Math.ceil(H / s), nc = IX.cv(nw, nh), nx = nc.getContext('2d'), nd = nx.createImageData(nw, nh), r = rng(7), A = gr * 1.1;
          for (let i = 0; i < nd.data.length; i += 4) { const v = (r() + r() + r() - 1.5) * A; if (gc) { nd.data[i] = 128 + v + (r() - 0.5) * A * 0.6; nd.data[i + 1] = 128 + v + (r() - 0.5) * A * 0.6; nd.data[i + 2] = 128 + v + (r() - 0.5) * A * 0.6; } else nd.data[i] = nd.data[i + 1] = nd.data[i + 2] = 128 + v; nd.data[i + 3] = 255; }
          nx.putImageData(nd, 0, 0); x.globalCompositeOperation = 'overlay'; x.imageSmoothingEnabled = s > 1; x.drawImage(nc, 0, 0, nw * s, nh * s); x.globalCompositeOperation = 'source-over';
        }
        return IX.one(c, IX.base(file.name) + '-film', fmt, 0.92);
      } },
    { id: 'img-shadow', i: '🌑', n: ['ჩრდილი, ნათება და სტიკერის კონტური', 'Shadow, glow & sticker outline'], k: 'drop shadow glow outline sticker white border transparent png cutout product shadow chrdili stikeri', d: ['გამჭვირვალე PNG-ს (მაგ. ფონმოშორებულს) უმატებს ჩრდილს, ნათებას ან სტიკერის თეთრ კონტურს. ჩვეულებრივ ფოტოზე ჩრდილი მართკუთხედის ირგვლივ დაიდება.', 'Adds a drop shadow, glow or white sticker outline to a transparent PNG (e.g. after background removal). On a normal photo the shadow goes around the rectangle.'], wide: true,
      f: [F('file', true), R(S('mode', ['ეფექტი', 'Effect'], [['drop', ['ჩრდილი', 'Drop shadow']], ['glow', ['ნათება', 'Glow']], ['sticker', ['სტიკერი (კონტური + ჩრდილი)', 'Sticker (outline + shadow)']], ['outline', ['მხოლოდ კონტური', 'Outline only']]]), K('col', ['ფერი', 'Colour'], '#000000')), R(RG('blur', ['გაბუნდოვნება', 'Blur'], 18, 0, 80), RG('op', ['გაუმჭვირვალობა %', 'Opacity %'], 45, 0, 100)), R(RG('dx', ['წანაცვლება X', 'Offset X'], 0, -100, 100), RG('dy', ['წანაცვლება Y', 'Offset Y'], 12, -100, 100)), R(N('ow', ['კონტურის სისქე (px)', 'Outline width (px)'], 10, 1, 80), K('oc', ['კონტურის ფერი', 'Outline colour'], '#ffffff'))],
      run: async ({ file, mode, col, blur, op, dx, dy, ow, oc }) => {
        const n = IX.need(file); if (n) return n; const res = [];
        for (const f of list(file)) {
          const src = limit(await IX.load(f), 3000), ol = mode === 'sticker' || mode === 'outline' ? num(ow, 10) : 0, bl = mode === 'outline' ? 0 : num(blur, 18), pad = Math.ceil(ol + bl * 2 + Math.max(Math.abs(num(dx, 0)), Math.abs(num(dy, 0))) + 4);
          const W = src.width + pad * 2, H = src.height + pad * 2, c = IX.cv(W, H), x = c.getContext('2d');
          let base = src;
          if (ol) { const s = IX.cv(W, H), sx = s.getContext('2d'); for (let a = 0; a < 32; a++) { const t = a / 32 * Math.PI * 2; sx.drawImage(src, pad + Math.cos(t) * ol, pad + Math.sin(t) * ol); } sx.drawImage(src, pad, pad); sx.globalCompositeOperation = 'source-in'; sx.fillStyle = oc; sx.fillRect(0, 0, W, H); sx.globalCompositeOperation = 'source-over'; if (mode === 'sticker') sx.drawImage(src, pad, pad); base = s; }
          const bx = base === src ? pad : 0;
          if (mode !== 'outline') { const [r, g, b] = hexRGB(mode === 'glow' && col === '#000000' ? '#ffd54a' : col); x.save(); x.shadowColor = `rgba(${r},${g},${b},${num(op, 45) / 100})`; x.shadowBlur = bl; x.shadowOffsetX = mode === 'glow' ? 0 : num(dx, 0); x.shadowOffsetY = mode === 'glow' ? 0 : num(dy, 12); x.drawImage(base, bx, bx); x.restore(); if (mode === 'glow') { x.save(); x.shadowColor = `rgba(${r},${g},${b},${num(op, 45) / 100})`; x.shadowBlur = bl / 2; x.drawImage(base, bx, bx); x.restore(); } }
          else x.drawImage(base, 0, 0);
          if (mode === 'outline') x.drawImage(src, pad, pad);
          res.push(await toItem(c, IX.base(f.name) + '-' + mode, 'png'));
        }
        return results(res, 'shadow.zip');
      } },
    { id: 'img-halftone', i: '⚫', n: ['ჰალფტონი (წერტილოვანი ბეჭდვის ეფექტი)', 'Halftone (print dot effect)'], k: 'halftone dots comic pop art newspaper screen print dot pattern lines halftoni', d: ['სურათი გადაიქცევა წერტილებად, კვადრატებად ან ხაზებად, როგორც გაზეთში ან კომიქსში. ერთფეროვანი ან ფერადი.', 'Turns the image into dots, squares or lines, like a newspaper or comic print. Single ink or colour.'], wide: true,
      f: [F(), R(S('shape', ['ფორმა', 'Shape'], [['dot', ['წერტილი', 'Dot']], ['sq', ['კვადრატი', 'Square']], ['line', ['ხაზი', 'Line']]]), RG('cell', ['უჯრის ზომა', 'Cell size'], 10, 3, 40)), R(RG('ang', ['კუთხე °', 'Angle °'], 45, 0, 90), RG('con', ['კონტრასტი', 'Contrast'], 0, -50, 100)), R(S('col', ['ფერი', 'Colour'], [['mono', ['ერთი მელანი', 'Single ink']], ['rgb', ['ფერადი წერტილები', 'Colour dots']]]), K('ink', ['მელანი', 'Ink'], '#111111')), R(K('paper', ['ქაღალდი', 'Paper'], '#f6f1e7'), FMT)],
      run: async ({ file, shape, cell, ang, con, col, ink, paper, fmt }) => {
        const n = IX.need(file); if (n) return n; const src = await loadC(file, 2400), W = src.width, H = src.height, cs = Math.max(3, num(cell, 10)) * Math.max(1, Math.max(W, H) / 1200);
        const sd = gd(src).data, c = IX.cv(W, H), x = c.getContext('2d'); x.fillStyle = paper; x.fillRect(0, 0, W, H); x.fillStyle = ink; x.strokeStyle = ink;
        const a = num(ang, 45) * Math.PI / 180, ca = Math.cos(a), sa = Math.sin(a), R0 = Math.hypot(W, H), k = (100 + num(con, 0)) / 100;
        for (let v = -R0; v < R0; v += cs) for (let u = -R0; u < R0; u += cs) {
          const px = W / 2 + u * ca - v * sa, py = H / 2 + u * sa + v * ca; if (px < -cs || py < -cs || px > W + cs || py > H + cs) continue;
          const sx = clamp(Math.round(px), 0, W - 1), sy = clamp(Math.round(py), 0, H - 1), i = (sy * W + sx) * 4; if (sd[i + 3] < 20) continue;
          const L = clamp(((0.299 * sd[i] + 0.587 * sd[i + 1] + 0.114 * sd[i + 2]) / 255 - 0.5) * k + 0.5, 0, 1), dk = 1 - L; if (dk < 0.02) continue;
          if (col === 'rgb') x.fillStyle = x.strokeStyle = `rgb(${sd[i]},${sd[i + 1]},${sd[i + 2]})`;
          const amt = col === 'rgb' ? Math.max(dk, 0.35) : dk;
          if (shape === 'dot') { x.beginPath(); x.arc(px, py, cs * 0.71 * Math.sqrt(amt), 0, Math.PI * 2); x.fill(); }
          else if (shape === 'sq') { const s = cs * Math.sqrt(amt); x.save(); x.translate(px, py); x.rotate(a); x.fillRect(-s / 2, -s / 2, s, s); x.restore(); }
          else { x.lineWidth = cs * amt; x.beginPath(); x.moveTo(px - ca * cs / 2, py - sa * cs / 2); x.lineTo(px + ca * cs / 2, py + sa * cs / 2); x.stroke(); }
        }
        return IX.one(c, IX.base(file.name) + '-halftone', fmt);
      } },
    { id: 'img-color-to-alpha', i: '🫥', n: ['ფერის გამჭვირვალედ ქცევა (თეთრი ფონის მოშორება)', 'Colour to transparency (remove white background)'], k: 'remove white background color to alpha transparent logo signature chroma key green screen make transparent png tetri fonis moshoreba', d: ['კონკრეტული ფერი (თეთრი ფონი, მწვანე ეკრანი, ფურცელი ხელმოწერის უკან) ხდება გამჭვირვალე. ლოგოებისთვის და ხელმოწერებისთვის AI-ზე უფრო ზუსტია.', 'One colour (white background, green screen, the paper behind a signature) becomes transparent. For logos and signatures it is more precise than AI.'], wide: true,
      f: [F(), R(S('key', ['რომელი ფერი', 'Which colour'], [['auto', ['ავტომატურად (კუთხეებიდან)', 'Auto (from corners)']], ['#ffffff', ['თეთრი', 'White']], ['#000000', ['შავი', 'Black']], ['#00b140', ['მწვანე ეკრანი', 'Green screen']], ['custom', ['ჩემი ფერი ↓', 'My colour ↓']]]), K('kc', ['ჩემი ფერი', 'My colour'], '#ffffff')), R(RG('tol', ['მგრძნობელობა', 'Tolerance'], 30, 0, 200), RG('soft', ['რბილი გადასვლა', 'Softness'], 40, 0, 150)), R(C('flood', ['მხოლოდ კიდეებიდან დაკავშირებული ფონი', 'Only background connected to edges'], true), C('decon', ['კიდეების ფერის გაწმენდა', 'Clean edge colour'], true)), C('trim', ['ცარიელი კიდეების მოჭრა', 'Trim empty edges'])],
      run: async ({ file, key, kc, tol, soft, flood, decon, trim }) => {
        const n = IX.need(file); if (n) return n; const c = copyCv(await loadC(file, 4000)), W = c.width, H = c.height, id = gd(c), d = id.data;
        let K2; if (key === 'auto') { const pts = [0, W - 1, (H - 1) * W, H * W - 1], s = [0, 0, 0]; for (const p of pts) for (let j = 0; j < 3; j++) s[j] += d[p * 4 + j] / 4; K2 = s; } else K2 = hexRGB(key === 'custom' ? kc : key);
        const T = num(tol, 30), SF = Math.max(1, num(soft, 40)), dist = i => Math.max(Math.abs(d[i] - K2[0]), Math.abs(d[i + 1] - K2[1]), Math.abs(d[i + 2] - K2[2]));
        let mask = null;
        if (flood) { mask = new Uint8Array(W * H); const st = []; const push = p => { if (!mask[p] && dist(p * 4) <= T + SF) { mask[p] = 1; st.push(p); } }; for (let x = 0; x < W; x++) { push(x); push((H - 1) * W + x); } for (let y = 0; y < H; y++) { push(y * W); push(y * W + W - 1); } while (st.length) { const p = st.pop(), x = p % W, y = (p / W) | 0; if (x > 0) push(p - 1); if (x < W - 1) push(p + 1); if (y > 0) push(p - W); if (y < H - 1) push(p + W); } }
        let cleared = 0;
        for (let p = 0; p < W * H; p++) {
          if (mask && !mask[p]) continue; const i = p * 4, ds = dist(i); if (ds > T + SF) continue;
          const a = ds <= T ? 0 : (ds - T) / SF; if (a === 0) cleared++;
          if (decon && a > 0) for (let j = 0; j < 3; j++) d[i + j] = clamp((d[i + j] - K2[j] * (1 - a)) / a, 0, 255);
          d[i + 3] = Math.min(d[i + 3], a * 255);
        }
        c.getContext('2d').putImageData(id, 0, 0); let o = c;
        if (trim) { const b = bbox(c, 'alpha', 0); if (b) { o = IX.cv(b.w, b.h); o.getContext('2d').drawImage(c, -b.x, -b.y); } }
        return [await IX.one(o, IX.base(file.name) + '-transparent', 'png'), { note: [`გამჭვირვალე გახდა ${U.fmt(cleared / (W * H) * 100, 1)}% პიქსელი. ფერი: rgb(${K2.map(Math.round).join(', ')}).`, `${U.fmt(cleared / (W * H) * 100, 1)}% of pixels became transparent. Colour: rgb(${K2.map(Math.round).join(', ')}).`] }];
      } },
    { id: 'img-trim', i: '⛶', n: ['ცარიელი კიდეების ავტომოჭრა', 'Auto-trim empty borders'], k: 'trim auto crop whitespace transparent border remove empty edges autocrop screenshot logo mochra', d: ['ავტომატურად აჭრის გამჭვირვალე ან ერთფეროვან (თეთრ, შავ) კიდეებს — ლოგოებისთვის, სკრინშოტებისთვის, სკანებისთვის. შეგიძლია დატოვო თანაბარი არე.', 'Automatically crops transparent or single-colour (white, black) borders — for logos, screenshots, scans. Optionally keep an even margin.'],
      f: [F('file', true), R(S('mode', ['რას ჭრის', 'Trim'], [['auto', ['ავტომატურად', 'Auto']], ['alpha', ['გამჭვირვალე კიდეებს', 'Transparent edges']], ['color', ['კუთხის ფერის კიდეებს', 'Edges matching the corner colour']]]), RG('tol', ['მგრძნობელობა', 'Tolerance'], 12, 0, 120)), R(N('pad', ['დასატოვებელი არე (px)', 'Margin to keep (px)'], 0, 0, 500), FMT)],
      run: async ({ file, mode, tol, pad, fmt }) => {
        const n = IX.need(file); if (n) return n; const res = [], rows = [];
        for (const f of list(file)) {
          const c = limit(await IX.load(f), 6000), d = gd(c).data, m = mode === 'auto' ? (d[3] < 250 || d[d.length - 1] < 250 ? 'alpha' : 'color') : mode, b = bbox(c, m, num(tol, 12));
          if (!b) { rows.push([f.name, tr('ცარიელია', 'empty')]); continue; }
          const p = num(pad, 0), o = IX.cv(b.w + 2 * p, b.h + 2 * p), x = o.getContext('2d');
          if (m === 'color' && p) { x.fillStyle = `rgba(${d[0]},${d[1]},${d[2]},${d[3] / 255})`; x.fillRect(0, 0, o.width, o.height); }
          x.drawImage(c, -b.x + p, -b.y + p); res.push(await toItem(o, IX.base(f.name) + '-trim', fmt)); rows.push([f.name, `${c.width}×${c.height} → ${o.width}×${o.height}`]);
        }
        return [res.length ? results(res, 'trimmed.zip') : null, { table: { head: [['ფაილი', 'File'], ['ზომა', 'Size']], rows } }];
      } },
    { id: 'img-grid-overlay', i: '#', n: ['ბადე სურათზე (მესამედები, ხატვისთვის)', 'Grid over image (thirds, for drawing)'], k: 'grid overlay rule of thirds golden ratio drawing grid artist reference squares diagonal composition bade', d: ['ადებს ბადეს: მესამედების წესი, ოქროს კვეთა ან N×M უჯრა ხატვისთვის (A1, B2… წარწერებით). შეიძლება შავ-თეთრადაც, ხატვის რეფერენსისთვის.', 'Overlays a grid: rule of thirds, golden ratio, or an N×M grid for drawing (with A1, B2… labels). Optional greyscale for a drawing reference.'], wide: true,
      f: [F(), R(S('mode', ['ბადე', 'Grid'], [['grid', ['სტრიქონები × სვეტები', 'Rows × columns']], ['px', ['კვადრატები (px)', 'Squares (px)']], ['thirds', ['მესამედების წესი', 'Rule of thirds']], ['golden', ['ოქროს კვეთა', 'Golden ratio']]]), N('rows', ['სტრიქონები', 'Rows'], 4, 1, 50)), R(N('cols', ['სვეტები', 'Columns'], 4, 1, 50), N('step', ['კვადრატი (px)', 'Square (px)'], 100, 10, 2000)), R(C('diag', ['დიაგონალები', 'Diagonals']), C('lab', ['წარწერები (A1…)', 'Labels (A1…)'], true)), R(K('lc', ['ხაზის ფერი', 'Line colour'], '#ff2d55'), RG('lw', ['სისქე', 'Width'], 2, 1, 12)), R(C('grey', ['შავ-თეთრი ფონი', 'Greyscale image']), FMT)],
      run: async ({ file, mode, rows, cols, step, diag, lab, lc, lw, grey, fmt }) => {
        const n = IX.need(file); if (n) return n; const src = await loadC(file, 4000), W = src.width, H = src.height, c = IX.cv(W, H), x = c.getContext('2d'), w = num(lw, 2) * Math.max(1, Math.max(W, H) / 1600);
        if (grey) x.filter = 'grayscale(1)'; x.drawImage(src, 0, 0); x.filter = 'none'; x.strokeStyle = lc; x.lineWidth = w; x.fillStyle = lc;
        let xs = [], ys = [];
        if (mode === 'thirds') { xs = [W / 3, W * 2 / 3]; ys = [H / 3, H * 2 / 3]; } else if (mode === 'golden') { const g = 0.381966; xs = [W * g, W * (1 - g)]; ys = [H * g, H * (1 - g)]; }
        else if (mode === 'px') { const s = Math.max(10, num(step, 100)); for (let v = s; v < W; v += s) xs.push(v); for (let v = s; v < H; v += s) ys.push(v); }
        else { const r = clamp(num(rows, 4), 1, 50), cc = clamp(num(cols, 4), 1, 50); for (let i = 1; i < cc; i++) xs.push(W * i / cc); for (let i = 1; i < r; i++) ys.push(H * i / r); }
        x.beginPath(); for (const v of xs) { x.moveTo(v, 0); x.lineTo(v, H); } for (const v of ys) { x.moveTo(0, v); x.lineTo(W, v); } if (diag) { x.moveTo(0, 0); x.lineTo(W, H); x.moveTo(W, 0); x.lineTo(0, H); } x.stroke();
        if (lab && (mode === 'grid' || mode === 'px')) { const X = [0, ...xs, W], Y = [0, ...ys, H], fs = Math.max(10, Math.min(X[1] - X[0], Y[1] - Y[0]) * 0.18); x.font = `700 ${fs}px ${FONT}`; x.textBaseline = 'top'; const colName = i => (i >= 26 ? String.fromCharCode(64 + Math.floor(i / 26)) : '') + String.fromCharCode(65 + i % 26); for (let r = 0; r < Y.length - 1; r++) for (let cc = 0; cc < X.length - 1; cc++) { const t = colName(cc) + (r + 1); x.lineWidth = Math.max(2, fs / 6); x.strokeStyle = 'rgba(255,255,255,.85)'; x.strokeText(t, X[cc] + fs * 0.25, Y[r] + fs * 0.2); x.fillText(t, X[cc] + fs * 0.25, Y[r] + fs * 0.2); } }
        return IX.one(c, IX.base(file.name) + '-grid', fmt);
      } },
    { id: 'img-histogram', i: '📊', n: ['ჰისტოგრამა და ექსპოზიციის ანალიზი', 'Histogram & exposure analysis'], k: 'histogram rgb luminance exposure clipping overexposed underexposed levels analysis photo histograma', d: ['RGB და სიკაშკაშის ჰისტოგრამა, საშუალო/მედიანა, „დამწვარი“ ნათელი და „ჩაკარგული“ ბნელი პიქსელების %. გეტყვის, ფოტო ბნელია, ნათელი თუ დაბალანსებული.', 'RGB and luminance histogram, mean/median, % of clipped highlights and crushed shadows. Tells you whether the photo is dark, bright or balanced.'], wide: true,
      f: [F(), R(S('mode', ['ჩვენება', 'Show'], [['all', ['RGB + სიკაშკაშე', 'RGB + luminance']], ['l', ['სიკაშკაშე', 'Luminance']], ['rgb', ['R, G, B ცალ-ცალკე', 'R, G, B separately']]]), C('log', ['ლოგარითმული სკალა', 'Log scale']))],
      run: async ({ file, mode, log }) => {
        const n = IX.need(file); if (n) return n; const src = await loadC(file, 1600), d = gd(src).data, h = [0, 1, 2, 3].map(() => new Float64Array(256)); let cnt = 0;
        for (let i = 0; i < d.length; i += 4) { if (d[i + 3] < 8) continue; cnt++; h[0][d[i]]++; h[1][d[i + 1]]++; h[2][d[i + 2]]++; h[3][Math.round(0.2126 * d[i] + 0.7152 * d[i + 1] + 0.0722 * d[i + 2])]++; }
        if (!cnt) return E('სურათი სრულად გამჭვირვალეა.', 'The image is fully transparent.');
        const tf = v => (log ? Math.log1p(v) : v), cols = ['rgba(239,68,68,.55)', 'rgba(34,197,94,.55)', 'rgba(59,130,246,.55)', 'rgba(160,160,160,.75)'];
        const draw = (idx, Wd = 512, Hd = 160) => { const c = IX.cv(Wd, Hd), x = c.getContext('2d'); x.fillStyle = '#111'; x.fillRect(0, 0, Wd, Hd); const mx = Math.max(...idx.map(k => Math.max(...h[k].map(tf)))) || 1; x.globalCompositeOperation = 'screen'; for (const k of idx) { x.fillStyle = cols[k]; x.beginPath(); x.moveTo(0, Hd); for (let v = 0; v < 256; v++) x.lineTo(v * Wd / 255, Hd - tf(h[k][v]) / mx * (Hd - 4)); x.lineTo(Wd, Hd); x.closePath(); x.fill(); } x.globalCompositeOperation = 'source-over'; x.strokeStyle = 'rgba(255,255,255,.15)'; for (const q of [64, 128, 192]) { x.beginPath(); x.moveTo(q * Wd / 255, 0); x.lineTo(q * Wd / 255, Hd); x.stroke(); } c.className = 'tbx2-cv'; return c; };
        const wrap = U.el('div'); if (mode === 'rgb') [0, 1, 2].forEach(k => wrap.append(draw([k], 512, 100))); else wrap.append(draw(mode === 'l' ? [3] : [0, 1, 2, 3]));
        const st = k => { let s = 0, s2 = 0, med = 0, acc = 0; for (let v = 0; v < 256; v++) { s += v * h[k][v]; s2 += v * v * h[k][v]; } for (let v = 0; v < 256; v++) { acc += h[k][v]; if (acc >= cnt / 2) { med = v; break; } } const mean = s / cnt; return [mean, med, Math.sqrt(Math.max(0, s2 / cnt - mean * mean))]; };
        const L = st(3), lowC = (h[3][0] + h[3][1] + h[3][2]) / cnt * 100, hiC = (h[3][255] + h[3][254] + h[3][253]) / cnt * 100;
        const key = L[0] < 85 ? tr('ბნელი (low-key) ან ნაკლებად განათებული', 'Dark (low-key) or underexposed') : L[0] > 170 ? tr('ნათელი (high-key) ან გადაჭარბებით განათებული', 'Bright (high-key) or overexposed') : tr('დაბალანსებული', 'Balanced');
        const rows = [['R', ...st(0)], ['G', ...st(1)], ['B', ...st(2)], [tr('სიკაშკაშე', 'Luminance'), ...L]].map(r => [r[0], U.fmt(r[1], 1), String(r[2]), U.fmt(r[3], 1)]);
        return [wrap, { kv: [[['ტონალობა', 'Tonal key'], key, 1], [['„დამწვარი“ ნათელი', 'Clipped highlights'], U.fmt(hiC, 2) + '%'], [['„ჩაკარგული“ ბნელი', 'Crushed shadows'], U.fmt(lowC, 2) + '%'], [['კონტრასტი (σ)', 'Contrast (σ)'], U.fmt(L[2], 1)], [['პიქსელები', 'Pixels'], `${src.width}×${src.height}`]] }, { table: { head: [['არხი', 'Channel'], ['საშუალო', 'Mean'], ['მედიანა', 'Median'], ['σ', 'σ']], rows } }];
      } },
    { id: 'img-ascii', i: '🔤', n: ['სურათი → ASCII ტექსტი', 'Image → ASCII art'], k: 'ascii art image to text characters text art terminal emoji blocks ascii', d: ['სურათი გადაიქცევა სიმბოლოებად: კლასიკური ASCII, დეტალური ან ბლოკები (█▓▒░). შეიძლება ფერადი HTML-ითაც.', 'Turns the image into characters: classic ASCII, detailed or blocks (█▓▒░). Optional colour HTML.'], wide: true,
      f: [F(), R(N('w', ['სიგანე (სიმბოლო)', 'Width (characters)'], 100, 20, 300), S('ramp', ['სიმბოლოები', 'Characters'], [['std', ' .:-=+*#%@'], ['fine', ` .'\`^",:;Il!i><~+_-?][}{1)(|/tfjrxnuvczXYUJCLQ0OZmwqpdbkhao*#MW&8%B@$`], ['block', ' ░▒▓█'], ['bin', ' 01']])), R(C('inv', ['ინვერსია (ბნელი ფონისთვის)', 'Invert (for dark background)']), C('color', ['ფერადი (HTML)', 'Colour (HTML)'])), RG('con', ['კონტრასტი', 'Contrast'], 10, -50, 100)],
      run: async ({ file, w, ramp, inv, color, con }) => {
        const n = IX.need(file); if (n) return n; const src = await loadC(file, 1600), cw = clamp(Math.round(num(w, 100)), 20, 300), ch = Math.max(1, Math.round(cw * src.height / src.width * (ramp === 'block' ? 0.55 : 0.5)));
        const R2 = { std: ' .:-=+*#%@', fine: ` .'\`^",:;Il!i><~+_-?][}{1)(|/tfjrxnuvczXYUJCLQ0OZmwqpdbkhao*#MW&8%B@$`, block: ' ░▒▓█', bin: ' 01' }[ramp] || ' .:-=+*#%@', small = IX.draw(src, cw, ch, '#fff'), d = gd(small).data, k = (100 + num(con, 0)) / 100;
        const lines = [], html = [];
        for (let y = 0; y < ch; y++) { let s = '', hs = ''; for (let x = 0; x < cw; x++) { const i = (y * cw + x) * 4; let L = clamp(((0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2]) / 255 - 0.5) * k + 0.5, 0, 1); if (!inv) L = 1 - L; const chr = R2[Math.min(R2.length - 1, Math.floor(L * R2.length))]; s += chr; if (color) hs += `<span style="color:rgb(${d[i]},${d[i + 1]},${d[i + 2]})">${chr === ' ' ? ' ' : U.esc(chr)}</span>`; } lines.push(s.replace(/\s+$/, '')); if (color) html.push(hs); }
        const txt = lines.join('\n');
        if (!color) return txt;
        const box = U.el('div', { class: 'tbx2-ascii' }); box.style.setProperty('--asz', Math.max(4, Math.min(10, 900 / cw)) + 'px'); box.style.background = inv ? '#000' : '#fff'; box.innerHTML = html.join('\n');
        const doc = `<!DOCTYPE html><meta charset="utf-8"><body style="background:${inv ? '#000' : '#fff'}"><pre style="font:8px/1 monospace">${html.join('\n')}</pre>`;
        return [box, fileBtn(IX.base(file.name) + '-ascii.html', new Blob([doc], { type: 'text/html' }), 'HTML'), txt];
      } },
    { id: 'img-pixel-art', i: '👾', n: ['პიქსელ-არტი და 8-ბიტიანი სტილი', 'Pixel art & 8-bit style'], k: 'pixel art pixelate 8 bit retro game boy pico-8 palette dithering sprite pixel arti', d: ['სურათი ხდება პიქსელ-არტი: ბლოკის ზომა, შეზღუდული პალიტრა (ავტო, PICO-8, Game Boy, CGA, შავ-თეთრი) და დიზერინგი. შედეგი მკვეთრად გადიდებული.', 'Turns the image into pixel art: block size, limited palette (auto, PICO-8, Game Boy, CGA, B&W) and dithering. Output is sharply upscaled.'], wide: true,
      f: [F(), R(N('px', ['პიქსელის ზომა', 'Pixel size'], 8, 2, 64), S('pal', ['პალიტრა', 'Palette'], [['a16', ['ავტო 16 ფერი', 'Auto 16 colours']], ['a8', ['ავტო 8 ფერი', 'Auto 8 colours']], ['a4', ['ავტო 4 ფერი', 'Auto 4 colours']], ['pico', 'PICO-8'], ['gb', 'Game Boy'], ['cga', 'CGA'], ['grey', ['4 ნაცრისფერი', '4 greys']], ['bw', ['შავ-თეთრი', 'Black & white']], ['none', ['ფერები უცვლელი', 'Keep colours']]])), R(C('dith', ['დიზერინგი (Floyd–Steinberg)', 'Dithering (Floyd–Steinberg)']), C('grid', ['ბადე', 'Grid'])), S('size', ['შედეგის ზომა', 'Output size'], [['orig', ['ორიგინალის ზომა', 'Original size']], ['small', ['პატარა (1 პიქსელი = 1 ბლოკი)', 'Small (1 pixel per block)']]])],
      run: async ({ file, px, pal, dith, grid, size }) => {
        const n = IX.need(file); if (n) return n; const src = await loadC(file, 2400), b = Math.max(2, num(px, 8)), sw = Math.max(1, Math.round(src.width / b)), sh = Math.max(1, Math.round(src.height / b));
        const small = IX.draw(src, sw, sh), id = gd(small), d = id.data;
        const PAL = { pico: '000000 1D2B53 7E2553 008751 AB5236 5F574F C2C3C7 FFF1E8 FF004D FFA300 FFEC27 00E436 29ADFF 83769C FF77A8 FFCCAA', gb: '0f380f 306230 8bac0f 9bbc0f', cga: '000000 55ffff ff55ff ffffff', grey: '000000 555555 aaaaaa ffffff', bw: '000000 ffffff' };
        let P2 = null; if (PAL[pal]) P2 = PAL[pal].split(' ').map(hexRGB); else if (/^a\d+$/.test(pal)) P2 = kmeans(d, +pal.slice(1));
        if (P2) {
          const near = (r, g, bb) => { let best = 0, bd = Infinity; for (let j = 0; j < P2.length; j++) { const p = P2[j], dd = (r - p[0]) ** 2 * 0.3 + (g - p[1]) ** 2 * 0.59 + (bb - p[2]) ** 2 * 0.11; if (dd < bd) { bd = dd; best = j; } } return P2[best]; };
          const f = new Float32Array(d.length); for (let i = 0; i < d.length; i++) f[i] = d[i];
          for (let y = 0; y < sh; y++) for (let x = 0; x < sw; x++) { const i = (y * sw + x) * 4, p = near(f[i], f[i + 1], f[i + 2]); for (let j = 0; j < 3; j++) { const e = f[i + j] - p[j]; d[i + j] = p[j]; if (dith) { if (x + 1 < sw) f[i + 4 + j] += e * 7 / 16; if (y + 1 < sh) { if (x > 0) f[i + sw * 4 - 4 + j] += e * 3 / 16; f[i + sw * 4 + j] += e * 5 / 16; if (x + 1 < sw) f[i + sw * 4 + 4 + j] += e / 16; } } } d[i + 3] = d[i + 3] < 128 ? 0 : 255; }
          small.getContext('2d').putImageData(id, 0, 0);
        }
        if (size === 'small') return IX.one(small, IX.base(file.name) + '-pixel', 'png');
        const sc = Math.max(1, Math.round(b)), c = IX.cv(sw * sc, sh * sc), x = c.getContext('2d'); x.imageSmoothingEnabled = false; x.drawImage(small, 0, 0, c.width, c.height);
        if (grid && sc >= 4) { x.strokeStyle = 'rgba(0,0,0,.18)'; x.lineWidth = 1; x.beginPath(); for (let i = 0; i <= sw; i++) { x.moveTo(i * sc + 0.5, 0); x.lineTo(i * sc + 0.5, c.height); } for (let i = 0; i <= sh; i++) { x.moveTo(0, i * sc + 0.5); x.lineTo(c.width, i * sc + 0.5); } x.stroke(); }
        return [await IX.one(c, IX.base(file.name) + '-pixel', 'png'), { note: [`${sw}×${sh} ბლოკი${P2 ? ', ' + P2.length + ' ფერი' : ''}.`, `${sw}×${sh} blocks${P2 ? ', ' + P2.length + ' colours' : ''}.`] }];
      } },
    { id: 'svg-to-png', i: '🧩', n: ['SVG → PNG / JPG / WebP', 'SVG → PNG / JPG / WebP'], k: 'svg to png convert svg rasterize vector to image svg to jpg webp export icon logo scale', d: ['ატვირთე SVG ან ჩასვი მისი კოდი და მიიღე PNG/JPG/WebP ნებისმიერი ზომით (2×, 4× ან ზუსტი სიგანე), გამჭვირვალე ან ფერადი ფონით.', 'Upload an SVG or paste its code and get PNG/JPG/WebP at any size (2×, 4× or exact width), transparent or with a background.'],
      f: [DF('file', ['SVG ფაილი', 'SVG file'], 'image/svg+xml,.svg'), A('code', ['ან SVG კოდი', 'or SVG code'], '', 5), R(S('scale', ['ზომა', 'Size'], [['1', '1×'], ['2', '2×'], ['4', '4×'], ['8', '8×'], ['w', ['ზუსტი სიგანე ↓', 'Exact width ↓']]], '2'), N('w', ['სიგანე (px)', 'Width (px)'], 1024, 16, 8000)), R(FMT, K('bg', ['ფონი (გამჭვ. = #0000)', 'Background (transparent = #0000)'], '#00000000'))],
      run: async ({ file, code, scale, w, fmt, bg }) => {
        let s = file ? await U.readText(file) : String(code || '').trim(); if (!s) return { note: ['ატვირთე SVG ფაილი ან ჩასვი <svg>…</svg> კოდი.', 'Upload an SVG file or paste <svg>…</svg> code.'] };
        const m = /<svg\b[^>]*>/i.exec(s); if (!m) return E('SVG ვერ მოიძებნა (<svg> ტეგი არ არის).', 'No SVG found (no <svg> tag).');
        let tag = m[0]; if (!/xmlns\s*=/.test(tag)) { tag = tag.replace(/<svg\b/i, '<svg xmlns="http://www.w3.org/2000/svg"'); s = s.replace(m[0], tag); }
        if (/xlink:/.test(s) && !/xmlns:xlink/.test(tag)) { const t2 = tag.replace(/<svg\b/i, '<svg xmlns:xlink="http://www.w3.org/1999/xlink"'); s = s.replace(tag, t2); tag = t2; }
        const at = k => { const r = new RegExp('\\s' + k + '\\s*=\\s*["\']([^"\']+)["\']', 'i').exec(tag); return r ? r[1] : null; };
        const unit = v => { const r = /^([\d.]+)\s*(px|pt|mm|cm|in|em|pc|%)?$/.exec(String(v || '').trim()); if (!r || r[2] === '%') return 0; return +r[1] * ({ pt: 4 / 3, mm: 96 / 25.4, cm: 96 / 2.54, in: 96, em: 16, pc: 16 }[r[2]] || 1); };
        const vb = (at('viewBox') || '').split(/[\s,]+/).map(Number); let W0 = unit(at('width')), H0 = unit(at('height'));
        if (vb.length === 4 && vb[2] > 0 && vb[3] > 0) { if (!W0 && !H0) { W0 = vb[2]; H0 = vb[3]; } else if (!W0) W0 = H0 * vb[2] / vb[3]; else if (!H0) H0 = W0 * vb[3] / vb[2]; }
        if (!W0 || !H0) { W0 = W0 || 300; H0 = H0 || 150; }
        const k = scale === 'w' ? num(w, 1024) / W0 : num(+scale, 2), OW = Math.round(W0 * k), OH = Math.round(H0 * k); if (OW * OH > 268e6 / 4) return E('ზომა ძალიან დიდია.', 'Size is too large.');
        const sized = s.replace(tag, tag.replace(/\s(width|height)\s*=\s*["'][^"']*["']/gi, '').replace(/<svg\b/i, `<svg width="${OW}" height="${OH}"${vb.length === 4 ? '' : ` viewBox="0 0 ${W0} ${H0}"`}`));
        const url = URL.createObjectURL(new Blob([sized], { type: 'image/svg+xml' }));
        try { const im = await U.img(url), c = IX.cv(OW, OH), x = c.getContext('2d'); const [r, g, b, a] = hexRGB(bg); if (a > 0 || fmt === 'jpg') { x.fillStyle = a > 0 ? `rgba(${r},${g},${b},${a / 255})` : '#fff'; x.fillRect(0, 0, OW, OH); } x.drawImage(im, 0, 0, OW, OH); return [await IX.one(c, file ? file.name : 'image', fmt), { note: [`${U.fmt(W0, 0)}×${U.fmt(H0, 0)} → ${OW}×${OH} px. გარე შრიფტები/სურათები SVG-ში შეიძლება არ ჩაიტვირთოს.`, `${U.fmt(W0, 0)}×${U.fmt(H0, 0)} → ${OW}×${OH} px. External fonts/images inside the SVG may not load.`] }]; }
        catch { return E('SVG ვერ დაიხატა — შეამოწმე კოდი.', 'Could not render the SVG — check the code.'); }
        finally { URL.revokeObjectURL(url); }
      } },
    { id: 'img-sprite', i: '🧱', n: ['სპრაიტების ფურცელი + CSS', 'Sprite sheet + CSS'], k: 'sprite sheet css sprites icons atlas game sprites json texture atlas combine icons spraiti', d: ['რამდენიმე ხატულა/სურათი ერთ PNG ფურცელზე + მზა CSS კლასები (background-position) და JSON კოორდინატები თამაშებისთვის. @2x რეჟიმი Retina ეკრანებისთვის.', 'Several icons/images on one PNG sheet + ready CSS classes (background-position) and JSON coordinates for games. @2x mode for Retina screens.'], live: false, btn: ['ფურცლის შექმნა', 'Build sheet'], wide: true,
      f: [F('file', true), R(N('cols', ['სვეტები (0 = ავტო)', 'Columns (0 = auto)'], 0, 0, 50), N('gap', ['დაშორება (px)', 'Gap (px)'], 2, 0, 64)), R(I('pre', ['CSS კლასის პრეფიქსი', 'CSS class prefix'], 'icon'), C('x2', ['@2x (Retina) — CSS-ში ნახევარი ზომა', '@2x (Retina) — half size in CSS']))],
      run: async ({ file, cols, gap, pre, x2 }) => {
        const n = IX.need(file); if (n) return n; const fs = list(file), ims = []; for (const f of fs) ims.push({ f, im: limit(await IX.load(f), 2048) });
        const N2 = ims.length, cc = num(cols, 0) > 0 ? Math.min(N2, cols) : Math.ceil(Math.sqrt(N2)), g = num(gap, 2), cw = Math.max(...ims.map(o => o.im.width)), chh = Math.max(...ims.map(o => o.im.height)), rows = Math.ceil(N2 / cc);
        const c = IX.cv(cc * cw + (cc - 1) * g, rows * chh + (rows - 1) * g), x = c.getContext('2d'), k = x2 ? 0.5 : 1, p = slug(pre || 'icon'), used = {}, css = [], json = {};
        css.push(`.${p}{display:inline-block;background-image:url(sprite.png);background-repeat:no-repeat;${x2 ? `background-size:${c.width * k}px ${c.height * k}px;` : ''}}`);
        ims.forEach(({ f, im }, i) => { const X = (i % cc) * (cw + g), Y = Math.floor(i / cc) * (chh + g); x.drawImage(im, X, Y); let nm = slug(IX.base(f.name)); if (used[nm]) nm += '-' + ++used[nm]; else used[nm] = 1; css.push(`.${p}-${nm}{width:${im.width * k}px;height:${im.height * k}px;background-position:-${X * k}px -${Y * k}px}`); json[nm] = { x: X, y: Y, w: im.width, h: im.height }; });
        const blob = await IX.blob(c, 'png'), cssT = css.join('\n'), jsT = JSON.stringify({ image: 'sprite.png', size: { w: c.width, h: c.height }, frames: json }, null, 2);
        const z = U.el('div', { class: 'tb-btns' }, `<button class="tb-btn pri">⬇ ZIP (PNG + CSS + JSON)</button>`); z.firstChild.onclick = () => U.zip([{ name: 'sprite.png', blob }, { name: 'sprite.css', blob: new Blob([cssT], { type: 'text/css' }) }, { name: 'sprite.json', blob: new Blob([jsT], { type: 'application/json' }) }], 'sprite.zip');
        return [results([{ name: 'sprite.png', blob, w: c.width, h: c.height }]), z, cssT, { note: [`${N2} სურათი, ${cc}×${rows} ბადე. HTML: <i class="${p} ${p}-სახელი"></i>`, `${N2} images, ${cc}×${rows} grid. HTML: <i class="${p} ${p}-name"></i>`] }];
      } },
    { id: 'img-merge', i: '➕', n: ['სურათების გაერთიანება (გვერდიგვერდ / ერთმანეთის ქვეშ)', 'Merge images (side by side / stacked)'], k: 'merge images combine join side by side stack vertically horizontally stitch screenshots long image gaertianeba', d: ['რამდენიმე სურათი ერთ ფაილად: ჰორიზონტალურად ან ვერტიკალურად (გრძელი სკრინშოტი), დაშორებით, სწორებით და ერთნაირ სიმაღლემდე/სიგანემდე მორგებით.', 'Several images into one file: horizontally or vertically (long screenshot), with gaps, alignment and matching height/width.'], wide: true,
      f: [F('file', true), R(S('dir', ['მიმართულება', 'Direction'], [['h', ['გვერდიგვერდ', 'Side by side']], ['v', ['ერთმანეთის ქვეშ', 'Stacked']]]), S('al', ['სწორება', 'Align'], [['c', ['ცენტრი', 'Centre']], ['s', ['დასაწყისი', 'Start']], ['e', ['ბოლო', 'End']]])), R(N('gap', ['დაშორება (px)', 'Gap (px)'], 0, 0, 500), N('pad', ['კიდის არე (px)', 'Outer padding (px)'], 0, 0, 500)), R(C('match', ['ერთნაირ სიმაღლემდე/სიგანემდე მორგება', 'Match height/width'], true), K('bg', ['ფონი', 'Background'], '#ffffff')), R(C('tr', ['გამჭვირვალე ფონი', 'Transparent background']), FMT)],
      run: async ({ file, dir, al, gap, pad, match, bg, tr: trans, fmt }) => {
        const fs = list(file); if (fs.length < 2) return { note: ['ატვირთე მინიმუმ 2 სურათი (თანმიმდევრობა = არჩევის რიგი).', 'Upload at least 2 images (order = selection order).'] };
        const ims = []; for (const f of fs) ims.push(limit(await IX.load(f), 6000)); const H2 = dir === 'h', g = num(gap, 0), p = num(pad, 0);
        const ref = H2 ? Math.min(...ims.map(i => i.height)) : Math.min(...ims.map(i => i.width));
        let sz = ims.map(i => match ? (H2 ? [i.width * ref / i.height, ref] : [ref, i.height * ref / i.width]) : [i.width, i.height]);
        let W = H2 ? sz.reduce((s, z) => s + z[0], 0) + g * (sz.length - 1) : Math.max(...sz.map(z => z[0])), H = H2 ? Math.max(...sz.map(z => z[1])) : sz.reduce((s, z) => s + z[1], 0) + g * (sz.length - 1);
        const cap = 16000 / Math.max(W + 2 * p, H + 2 * p); if (cap < 1) { sz = sz.map(z => [z[0] * cap, z[1] * cap]); W *= cap; H *= cap; }
        const c = IX.cv(W + 2 * p, H + 2 * p), x = c.getContext('2d'); if (!trans || fmt === 'jpg') { x.fillStyle = bg; x.fillRect(0, 0, c.width, c.height); }
        let o = p; ims.forEach((im, i) => { const [w, h] = sz[i], off = al === 's' ? 0 : al === 'e' ? 1 : 0.5; if (H2) { x.drawImage(IX.draw(im, w, h), o, p + (H - h) * off); o += w + g * (cap < 1 ? cap : 1); } else { x.drawImage(IX.draw(im, w, h), p + (W - w) * off, o); o += h + g * (cap < 1 ? cap : 1); } });
        return IX.one(c, 'merged', fmt);
      } },
    { id: 'img-mockup', i: '📱', n: ['მოკაპი: ეკრანის სურათი ტელეფონში / ლეპტოპში', 'Mockup: screenshot in a phone / laptop'], k: 'mockup device frame iphone phone laptop macbook tablet ipad monitor screenshot presentation app store mokapi', d: ['სკრინშოტს სვამს ტელეფონის, პლანშეტის, ლეპტოპის ან მონიტორის ჩარჩოში, ლამაზ ფონზე და ჩრდილით — პრეზენტაციისთვის, საიტისთვის, სოც. ქსელისთვის.', 'Puts a screenshot into a phone, tablet, laptop or monitor frame on a nice backdrop with a shadow — for presentations, websites, social posts.'], wide: true,
      f: [F(), R(S('dev', ['მოწყობილობა', 'Device'], [['phone', ['ტელეფონი', 'Phone']], ['phonel', ['ტელეფონი (ჰორიზონტ.)', 'Phone (landscape)']], ['tablet', ['პლანშეტი', 'Tablet']], ['laptop', ['ლეპტოპი', 'Laptop']], ['monitor', ['მონიტორი', 'Monitor']]]), S('body', ['კორპუსი', 'Body'], [['#111214', ['შავი', 'Black']], ['#c9ccd1', ['ვერცხლისფერი', 'Silver']], ['#f4f4f2', ['თეთრი', 'White']], ['#e6d3b3', ['ოქროსფერი', 'Gold']], ['#2d3a4f', ['ლურჯი', 'Blue']]])), R(S('back', ['ფონი', 'Backdrop'], [['g1', ['იასამნისფერი გრადიენტი', 'Purple gradient']], ['g2', ['ზღვა', 'Ocean']], ['g3', ['მზის ჩასვლა', 'Sunset']], ['g4', ['ნაცრისფერი', 'Soft grey']], ['col', ['ჩემი ფერი ↓', 'My colour ↓']], ['none', ['გამჭვირვალე', 'Transparent']]]), K('bc', ['ფონის ფერი', 'Backdrop colour'], '#eef2ff')), R(S('fit', ['ეკრანზე მორგება', 'Fit to screen'], [['cover', ['შევსება (მოჭრით)', 'Fill (crop)']], ['top', ['ზემოდან (გრძელი სკრინშოტი)', 'From top (long screenshot)']], ['contain', ['მთლიანად', 'Whole']]]), C('sh', ['ჩრდილი', 'Shadow'], true))],
      run: async ({ file, dev, body, back, bc, fit, sh }) => {
        const n = IX.need(file); if (n) return n; const im = limit(await IX.load(file), 3000);
        const D = { phone: { cw: 1600, ch: 2000, sw: 9, sh: 19.5, bz: 0.045, r: 0.16 }, phonel: { cw: 2200, ch: 1400, sw: 19.5, sh: 9, bz: 0.045, r: 0.16 }, tablet: { cw: 1700, ch: 2000, sw: 3, sh: 4, bz: 0.06, r: 0.06 }, laptop: { cw: 2400, ch: 1600, sw: 16, sh: 10, bz: 0.035, r: 0.03 }, monitor: { cw: 2200, ch: 1800, sw: 16, sh: 9, bz: 0.03, r: 0.015 } }[dev] || {};
        const c = IX.cv(D.cw, D.ch), x = c.getContext('2d');
        const G = { g1: ['#a78bfa', '#6366f1'], g2: ['#67e8f9', '#2563eb'], g3: ['#fdba74', '#ec4899'], g4: ['#f5f5f4', '#d6d3d1'] }[back];
        if (G) { const g = x.createLinearGradient(0, 0, D.cw, D.ch); g.addColorStop(0, G[0]); g.addColorStop(1, G[1]); x.fillStyle = g; x.fillRect(0, 0, D.cw, D.ch); } else if (back === 'col') { x.fillStyle = bc; x.fillRect(0, 0, D.cw, D.ch); }
        const lap = dev === 'laptop', mon = dev === 'monitor', availW = D.cw * 0.8, availH = D.ch * (lap ? 0.62 : mon ? 0.62 : 0.84);
        let sw = availW, shh = sw * D.sh / D.sw; if (shh > availH) { shh = availH; sw = shh * D.sw / D.sh; }
        const bz = Math.min(sw, shh) * D.bz * (lap || mon ? 1.6 : 1) + 4, BW = sw + 2 * bz, BH = shh + 2 * bz + (lap ? bz * 0.5 : 0), BX = (D.cw - BW) / 2, BY = (D.ch - BH) / 2 - (lap ? D.ch * 0.04 : mon ? D.ch * 0.08 : 0), R0 = Math.min(BW, BH) * D.r;
        x.save(); if (sh) { x.shadowColor = 'rgba(0,0,0,.35)'; x.shadowBlur = D.cw * 0.04; x.shadowOffsetY = D.cw * 0.015; }
        x.fillStyle = body; rrect(x, BX, BY, BW, BH, R0); x.fill(); x.restore();
        x.strokeStyle = 'rgba(255,255,255,.18)'; x.lineWidth = 3; rrect(x, BX + 1.5, BY + 1.5, BW - 3, BH - 3, R0); x.stroke();
        const SX = BX + bz, SY = BY + bz, SR = Math.max(0, R0 - bz * 0.9);
        x.save(); rrect(x, SX, SY, sw, shh, SR); x.clip(); x.fillStyle = '#000'; x.fillRect(SX, SY, sw, shh);
        if (fit === 'contain') x.drawImage(contain(im, sw, shh, '#000'), SX, SY); else x.drawImage(cover(im, sw, shh, 0.5, fit === 'top' ? 0 : 0.5), SX, SY); x.restore();
        if (dev === 'phone') { x.fillStyle = '#000'; rrect(x, SX + sw / 2 - sw * 0.15, SY + sw * 0.035, sw * 0.3, sw * 0.085, sw * 0.045); x.fill(); }
        if (dev === 'phonel') { x.fillStyle = '#000'; rrect(x, SX + shh * 0.035, SY + shh / 2 - shh * 0.15, shh * 0.085, shh * 0.3, shh * 0.045); x.fill(); }
        if (lap) { const by = BY + BH, bw = BW * 1.16, bh = Math.max(14, BH * 0.045); x.save(); if (sh) { x.shadowColor = 'rgba(0,0,0,.3)'; x.shadowBlur = 30; x.shadowOffsetY = 10; } const g = x.createLinearGradient(0, by, 0, by + bh); g.addColorStop(0, '#d9dce1'); g.addColorStop(1, '#9ea3ab'); x.fillStyle = body === '#111214' ? '#2a2c30' : g; x.beginPath(); x.moveTo(BX - (bw - BW) / 2, by); x.lineTo(BX + BW + (bw - BW) / 2, by); x.lineTo(BX + BW + (bw - BW) / 2 - bh * 0.6, by + bh); x.lineTo(BX - (bw - BW) / 2 + bh * 0.6, by + bh); x.closePath(); x.fill(); x.restore(); x.fillStyle = 'rgba(0,0,0,.25)'; rrect(x, D.cw / 2 - BW * 0.08, by, BW * 0.16, bh * 0.35, bh * 0.2); x.fill(); }
        if (mon) { const nx = D.cw / 2, ny = BY + BH; x.fillStyle = body; x.fillRect(nx - BW * 0.05, ny, BW * 0.1, D.ch * 0.1); rrect(x, nx - BW * 0.17, ny + D.ch * 0.1, BW * 0.34, D.ch * 0.02, 8); x.fill(); }
        return IX.one(c, IX.base(file.name) + '-mockup-' + dev, back === 'none' ? 'png' : 'jpg', 0.93);
      } },
    { id: 'insta-grid', i: '▦', n: ['Instagram პროფილის ბადე (3:4 / 4:5)', 'Instagram profile grid (3:4 / 4:5)'], k: 'instagram grid puzzle feed profile 3x3 3x4 tiles split giant square posting order 1080x1440 1080x1350 instagram bade', d: ['ერთი დიდი სურათი იჭრება Instagram-ის პროფილისთვის: 3 სვეტი, ახალი 3:4 (1080×1440) ან 4:5 ფორმატი. ფაილები დანომრილია ატვირთვის რიგით (post-01 პირველი იტვირთება).', 'One big image is cut for an Instagram profile: 3 columns, the new 3:4 (1080×1440) or 4:5 format. Files are numbered in posting order (upload post-01 first).'], live: false, btn: ['დაჭრა', 'Split'], wide: true,
      f: [F(), R(N('rows', ['სტრიქონები', 'Rows'], 3, 1, 6), S('tile', ['ფილის ფორმატი', 'Tile format'], [['1440', '3:4 · 1080×1440'], ['1350', '4:5 · 1080×1350'], ['1080', '1:1 · 1080×1080']])), R(RG('fy', ['ვერტიკალური ფოკუსი %', 'Vertical focus %'], 50, 0, 100), C('num', ['გადახედვაზე ნომრები', 'Numbers on preview'], true))],
      run: async ({ file, rows, tile, fy, num: nb }, U2, out) => {
        const n = IX.need(file); if (n) return n; const im = await IX.load(file), r = clamp(num(rows, 3), 1, 6), th = +tile || 1440, W = 3 * 1080, H = r * th, big = cover(im, W, H, 0.5, num(fy, 50) / 100), res = [];
        const total = 3 * r; for (let i = 0; i < r; i++) for (let j = 0; j < 3; j++) { const t = IX.cv(1080, th); t.getContext('2d').drawImage(big, j * 1080, i * th, 1080, th, 0, 0, 1080, th); const order = total - (i * 3 + j); res.push({ order, name: `post-${U.pad(order)}.jpg`, blob: await IX.blob(IX.flat(t), 'jpg', 0.93), w: 1080, h: th }); U.prog(out, `${res.length}/${total}`, res.length / total); }
        res.sort((a, b) => a.order - b.order);
        const pv = IX.draw(big, 900, 900 * H / W), px = pv.getContext('2d'), cw = pv.width / 3, chh = pv.height / r; px.strokeStyle = '#fff'; px.lineWidth = 4; for (let j = 1; j < 3; j++) { px.beginPath(); px.moveTo(j * cw, 0); px.lineTo(j * cw, pv.height); px.stroke(); } for (let i = 1; i < r; i++) { px.beginPath(); px.moveTo(0, i * chh); px.lineTo(pv.width, i * chh); px.stroke(); }
        if (nb) { px.font = `800 ${cw * 0.22}px ${FONT}`; px.textAlign = 'center'; px.textBaseline = 'middle'; for (let i = 0; i < r; i++) for (let j = 0; j < 3; j++) { const t = String(total - (i * 3 + j)); px.lineWidth = 8; px.strokeStyle = 'rgba(0,0,0,.6)'; px.strokeText(t, j * cw + cw / 2, i * chh + chh / 2); px.fillStyle = '#fff'; px.fillText(t, j * cw + cw / 2, i * chh + chh / 2); } }
        pv.className = 'tbx2-cv'; out.innerHTML = '';
        return [pv, results(res, 'instagram-grid.zip'), { note: ['ატვირთე რიგით: post-01, post-02 … — ბოლო ატვირთული ზედა მარცხენა კუთხეში აღმოჩნდება. პროფილზე ბადე 3:4-ით ჩანს; 4:5/1:1 ფილებს Instagram ოდნავ მოაჭრის.', 'Post in order: post-01, post-02 … — the last one ends up top-left. The profile grid shows tiles as 3:4; Instagram slightly crops 4:5/1:1 tiles.'] }];
      } },
    { id: 'carousel-split', i: '🎠', n: ['პანორამული კარუსელი (უწყვეტი სლაიდები)', 'Seamless carousel (panorama slides)'], k: 'carousel split panorama seamless swipe instagram carousel slides linkedin carousel 4:5 1080 karuseli', d: ['ფართო სურათი (პანორამა) იჭრება Instagram/LinkedIn კარუსელის სლაიდებად — გადაფურცვლისას უწყვეტად გრძელდება. 1:1, 4:5, 3:4 ან 9:16.', 'A wide image (panorama) is cut into Instagram/LinkedIn carousel slides that flow seamlessly when swiped. 1:1, 4:5, 3:4 or 9:16.'], live: false, btn: ['დაჭრა', 'Split'], wide: true,
      f: [F(), R(S('ratio', ['სლაიდის ფორმატი', 'Slide format'], [['1350', '4:5 · 1080×1350'], ['1080', '1:1 · 1080×1080'], ['1440', '3:4 · 1080×1440'], ['1920', '9:16 · 1080×1920']]), N('cnt', ['სლაიდები (0 = ავტო)', 'Slides (0 = auto)'], 0, 0, 20)), R(S('fit', ['მორგება', 'Fit'], [['crop', ['შევსება (მოჭრით)', 'Fill (crop)']], ['pad', ['მთლიანად (ფონით)', 'Whole (with background)']]]), K('bg', ['ფონი', 'Background'], '#ffffff'))],
      run: async ({ file, ratio, cnt, fit, bg }, U2, out) => {
        const n = IX.need(file); if (n) return n; const im = await IX.load(file), th = +ratio || 1350, auto = Math.max(1, Math.round((im.width / im.height) * th / 1080)), N2 = clamp(num(cnt, 0) || auto, 1, 20), W = 1080 * N2;
        const big = fit === 'pad' ? contain(im, W, th, bg) : cover(im, W, th), res = [];
        for (let i = 0; i < N2; i++) { const t = IX.cv(1080, th); t.getContext('2d').drawImage(big, i * 1080, 0, 1080, th, 0, 0, 1080, th); res.push({ name: `slide-${U.pad(i + 1)}.jpg`, blob: await IX.blob(IX.flat(t, bg), 'jpg', 0.93), w: 1080, h: th }); U.prog(out, `${i + 1}/${N2}`, (i + 1) / N2); }
        const pv = IX.draw(big, Math.min(1200, W), Math.min(1200, W) * th / W), px = pv.getContext('2d'); px.strokeStyle = 'rgba(255,255,255,.9)'; px.setLineDash([8, 6]); px.lineWidth = 2; for (let i = 1; i < N2; i++) { px.beginPath(); px.moveTo(i * pv.width / N2, 0); px.lineTo(i * pv.width / N2, pv.height); px.stroke(); }
        pv.className = 'tbx2-cv'; out.innerHTML = '';
        return [pv, results(res, 'carousel.zip'), { note: [`${N2} სლაიდი (ავტომატურად ${auto}). ატვირთე ერთ პოსტად slide-01-დან დაწყებული.`, `${N2} slides (auto would be ${auto}). Upload as one post starting with slide-01.`] }];
      } },
    { id: 'social-resize', i: '📐', n: ['ზომის მორგება სოც. ქსელებისთვის (ერთი კლიკით)', 'Resize for social media (one click)'], k: 'social media resize instagram story facebook cover youtube thumbnail banner linkedin twitter x header tiktok pinterest og image sizes soc qselebi', d: ['ერთი სურათი → ყველა საჭირო ზომა: Instagram (პოსტი, სთორი), Facebook, YouTube (thumbnail, ბანერი), LinkedIn, X, TikTok, Pinterest, OG. მოჭრით, ან მთლიანად — გაბუნდოვნებული ფონით.', 'One image → every size you need: Instagram (post, story), Facebook, YouTube (thumbnail, banner), LinkedIn, X, TikTok, Pinterest, OG. Cropped, or whole on a blurred background.'], live: false, btn: ['ზომების შექმნა', 'Make sizes'], wide: true,
      f: [F(), S('pre', ['რა ზომები', 'Which sizes'], [['ig-all', ['Instagram — ყველა', 'Instagram — all']], ['all', ['ყველა ქსელი', 'All networks']], ['ig-sq', 'Instagram 1:1 (1080×1080)'], ['ig-port', 'Instagram 4:5 (1080×1350)'], ['ig-story', 'Story / Reels / TikTok (1080×1920)'], ['fb-post', 'Facebook post (1200×630)'], ['fb-cover', 'Facebook cover (1640×624)'], ['yt-thumb', 'YouTube thumbnail (1280×720)'], ['yt-banner', 'YouTube banner (2560×1440)'], ['li-post', 'LinkedIn post (1200×627)'], ['li-banner', 'LinkedIn banner (1584×396)'], ['x-post', 'X post (1600×900)'], ['x-header', 'X header (1500×500)'], ['pin', 'Pinterest (1000×1500)'], ['og', 'OG / link preview (1200×630)'], ['custom', ['ჩემი ზომა ↓', 'Custom size ↓']]]), R(N('cw', ['სიგანე', 'Width'], 1200, 16, 8000), N('ch', ['სიმაღლე', 'Height'], 1200, 16, 8000)), R(S('mode', ['მორგება', 'Fit'], [['cover', ['მოჭრა (შევსება)', 'Crop (fill)']], ['blur', ['მთლიანად + გაბუნდოვნებული ფონი', 'Whole + blurred background']], ['color', ['მთლიანად + ფერადი ფონი', 'Whole + colour background']]]), K('bg', ['ფონის ფერი', 'Background colour'], '#ffffff')), R(RG('fx', ['ფოკუსი X %', 'Focus X %'], 50, 0, 100), RG('fy', ['ფოკუსი Y %', 'Focus Y %'], 50, 0, 100))],
      run: async ({ file, pre, cw, ch, mode, bg, fx, fy }, U2, out) => {
        const n = IX.need(file); if (n) return n; const im = await IX.load(file);
        const PS = { 'ig-sq': [1080, 1080], 'ig-port': [1080, 1350], 'ig-story': [1080, 1920], 'fb-post': [1200, 630], 'fb-cover': [1640, 624], 'yt-thumb': [1280, 720], 'yt-banner': [2560, 1440], 'li-post': [1200, 627], 'li-banner': [1584, 396], 'x-post': [1600, 900], 'x-header': [1500, 500], pin: [1000, 1500], og: [1200, 630] };
        const keys = pre === 'all' ? Object.keys(PS) : pre === 'ig-all' ? ['ig-sq', 'ig-port', 'ig-story'] : pre === 'custom' ? ['custom'] : [pre], res = [];
        for (const [i, k] of keys.entries()) { const [w, h] = k === 'custom' ? [clamp(num(cw, 1200), 16, 8000), clamp(num(ch, 1200), 16, 8000)] : PS[k]; const c = mode === 'cover' ? cover(im, w, h, num(fx, 50) / 100, num(fy, 50) / 100) : contain(im, w, h, mode === 'blur' ? 'blur' : bg); res.push({ name: `${IX.base(file.name)}-${k}-${w}x${h}.jpg`, blob: await IX.blob(IX.flat(c, bg), 'jpg', 0.92), w, h }); U.prog(out, `${i + 1}/${keys.length}`, (i + 1) / keys.length); }
        out.innerHTML = ''; return results(res, 'social-sizes.zip');
      } },
    { id: 'bg-replace', i: '🏞', n: ['ფონის შეცვლა (AI)', 'Replace background (AI)'], k: 'replace background change background ai blur background portrait mode color background product photo new background fonis shecvla', d: ['AI პოულობს ადამიანს/ობიექტს და ფონს ცვლის: ფერით, გრადიენტით, გაბუნდოვნებული ორიგინალით (პორტრეტის რეჟიმი) ან შენი სურათით. ყველაფერი ბრაუზერში.', 'AI finds the person/object and replaces the background: a colour, a gradient, the blurred original (portrait mode) or your own image. All in the browser.'], live: false, btn: ['ფონის შეცვლა', 'Replace background'], wide: true,
      f: [F(), R(S('mode', ['ახალი ფონი', 'New background'], [['blur', ['გაბუნდოვნებული ორიგინალი', 'Blurred original']], ['color', ['ფერი', 'Colour']], ['grad', ['გრადიენტი', 'Gradient']], ['image', ['ჩემი სურათი ↓', 'My image ↓']]]), F('bgf', false, ['ფონის სურათი', 'Background image'])), R(K('c1', ['ფერი 1', 'Colour 1'], '#e0e7ff'), K('c2', ['ფერი 2 (გრადიენტი)', 'Colour 2 (gradient)'], '#a5b4fc')), R(RG('blur', ['გაბუნდოვნება', 'Blur'], 14, 2, 60), RG('soft', ['კიდის სირბილე', 'Edge softness'], 1.5, 0, 8, 0.5)), R(RG('cut', ['კიდის სიმკვრივე', 'Edge tightness'], 0, -50, 50), C('sh', ['ჩრდილი ობიექტის ქვეშ', 'Shadow under subject'])), S('fmt', ['ფორმატი', 'Format'], [['jpg', 'JPG'], ['png', 'PNG'], ['webp', 'WebP']])],
      run: async ({ file, mode, bgf, c1, c2, blur, soft, cut, sh, fmt }, U2, out) => {
        const n = IX.need(file); if (n) return n; if (mode === 'image' && !bgf) return { note: ['ატვირთე ფონის სურათიც.', 'Upload the background image too.'] };
        const src = limit(await IX.load(file), 2600), mask = await maskFor(file, src, out), fg = cutout(src, mask, num(soft, 1.5) * Math.max(1, src.width / 1000), num(cut, 0)), W = src.width, H = src.height, c = IX.cv(W, H), x = c.getContext('2d');
        if (mode === 'blur') { x.filter = `blur(${num(blur, 14) * Math.max(1, W / 1200)}px)`; x.drawImage(src, -W * 0.03, -H * 0.03, W * 1.06, H * 1.06); x.filter = 'none'; }
        else if (mode === 'color') { x.fillStyle = c1; x.fillRect(0, 0, W, H); }
        else if (mode === 'grad') { const g = x.createLinearGradient(0, 0, W * 0.3, H); g.addColorStop(0, c1); g.addColorStop(1, c2); x.fillStyle = g; x.fillRect(0, 0, W, H); }
        else x.drawImage(cover(limit(await IX.load(bgf), 4000), W, H), 0, 0);
        if (sh) { x.save(); x.shadowColor = 'rgba(0,0,0,.45)'; x.shadowBlur = W * 0.03; x.shadowOffsetY = W * 0.012; x.drawImage(fg, 0, 0); x.restore(); }
        x.drawImage(fg, 0, 0); out.innerHTML = '';
        return [await IX.one(c, IX.base(file.name) + '-new-bg', fmt), { note: ['თმა და წვრილი დეტალები შეიძლება იდეალური არ იყოს — სცადე „კიდის სირბილე“ და „სიმკვრივე“.', 'Hair and fine details may not be perfect — try "Edge softness" and "Edge tightness".'] }];
      } },
    { id: 'img-text-behind', i: '🅃', n: ['ტექსტი ობიექტის უკან (AI)', 'Text behind subject (AI)'], k: 'text behind subject text behind person object pop out poster effect ai mask magazine cover teqsti ukan', d: ['პოპულარული ეფექტი: დიდი წარწერა ფონსა და ადამიანს/ობიექტს შორის — თითქოს ობიექტი ტექსტის წინ დგას. ქართული ტექსტი მუშაობს.', 'The popular effect: big text between the background and the person/object — as if the subject stands in front of the text. Georgian text works.'], live: false, btn: ['შექმნა', 'Create'], wide: true,
      f: [F(), I('t', ['ტექსტი', 'Text'], 'თბილისი'), R(RG('fs', ['ზომა %', 'Size %'], 28, 5, 80), RG('y', ['სიმაღლე %', 'Vertical %'], 38, 0, 100)), R(K('col', ['ფერი', 'Colour'], '#ffffff'), S('w', ['სისქე', 'Weight'], [['900', ['ძალიან სქელი', 'Black']], ['700', ['სქელი', 'Bold']], ['400', ['ჩვეულებრივი', 'Regular']]])), R(RG('op', ['გაუმჭვირვალობა %', 'Opacity %'], 100, 10, 100), RG('ls', ['ასოებს შორის', 'Letter spacing'], 0, -10, 40)), S('fmt', ['ფორმატი', 'Format'], [['jpg', 'JPG'], ['png', 'PNG'], ['webp', 'WebP']])],
      run: async ({ file, t, fs, y, col, w, op, ls, fmt }, U2, out) => {
        const n = IX.need(file); if (n) return n; if (!String(t || '').trim()) return { note: ['ჩაწერე ტექსტი.', 'Enter the text.'] };
        const src = limit(await IX.load(file), 2600), W = src.width, H = src.height, mask = await maskFor(file, src, out), fg = cutout(src, mask, 1, 10), c = copyCv(src), x = c.getContext('2d');
        let size = H * num(fs, 28) / 100; x.font = `${w} ${size}px ${FONT}`; try { x.letterSpacing = num(ls, 0) / 100 * size + 'px'; } catch { }
        const tw = x.measureText(t).width; if (tw > W * 0.96) { size *= W * 0.96 / tw; x.font = `${w} ${size}px ${FONT}`; }
        x.globalAlpha = num(op, 100) / 100; x.fillStyle = col; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(t, W / 2, H * num(y, 38) / 100); x.globalAlpha = 1;
        x.drawImage(fg, 0, 0); out.innerHTML = '';
        return IX.one(c, IX.base(file.name) + '-text-behind', fmt);
      } },
    { id: 'id-photo', i: '🪪', n: ['საბუთის ფოტო (3×4, 35×45) + ბეჭდვის ფურცელი', 'ID / passport photo (3×4, 35×45) + print sheet'], k: 'id photo passport photo 3x4 35x45 visa photo 2x2 inch print sheet 10x15 a4 photo booth pasportis foto sabutis foto', d: ['მოჭერი ფოტო საბუთის ზომაზე (35×45 მმ პასპორტი, 3×4, 2×2 ინჩი აშშ-ის ვიზა და სხვა), სახის მონიშვნით, და მიიღე 10×15 ან A4 ფურცელი რამდენიმე ასლით ბეჭდვისთვის (JPG + PDF).', 'Crop a photo to ID size (35×45 mm passport, 3×4, 2×2 inch US visa and more) with a face guide, and get a 10×15 or A4 sheet with several copies for printing (JPG + PDF).'],
      ui: (el, U2, out) => {
        const PRE = [['35x45', ['35×45 მმ — პასპორტი / ID (საქართველო, EU)', '35×45 mm — passport / ID (Georgia, EU)']], ['30x40', ['30×40 მმ — 3×4', '30×40 mm — 3×4']], ['51x51', ['2×2 ინჩი (51×51 მმ) — აშშ ვიზა', '2×2 inch (51×51 mm) — US visa']], ['33x48', ['33×48 მმ — ჩინეთის ვიზა', '33×48 mm — China visa']], ['40x60', ['40×60 მმ — 4×6', '40×60 mm — 4×6']], ['custom', ['ჩემი ზომა', 'Custom size']]];
        el.innerHTML = `<label class="tb-f">${tr('ფოტო', 'Photo')}<input type="file" accept="image/*" class="tb-file"></label>
<div class="tb-row2"><label class="tb-f">${tr('ზომა', 'Size')}<select class="pre">${PRE.map(([v, l]) => `<option value="${v}">${U.esc(tr(l))}</option>`).join('')}</select></label><label class="tb-f">${tr('სიგანე × სიმაღლე (მმ)', 'Width × height (mm)')}<input class="cw" type="number" value="35" min="10" max="200" style="width:48%"> <input class="ch" type="number" value="45" min="10" max="200" style="width:48%"></label></div>
<div class="tb-row2"><label class="tb-f">${tr('ბეჭდვის ფურცელი', 'Print sheet')}<select class="sheet"><option value="10x15">10×15 ${tr('სმ (ფოტო)', 'cm (photo)')}</option><option value="a4">A4</option><option value="none">${tr('არა, მხოლოდ ფოტო', 'No, photo only')}</option></select></label><label class="tb-f">DPI<select class="dpi"><option>300</option><option>600</option></select></label></div>
<div class="tb-row2"><label class="tb-f">${tr('ფონი (თუ გამჭვირვალეა)', 'Background (if transparent)')}<input class="bg" type="color" value="#ffffff"></label><label class="tb-f"><span><input class="cut" type="checkbox" checked> ${tr('საჭრელი ხაზები', 'Cut lines')}</span></label></div>
<div class="stage"></div><div class="tb-btns"><button class="tb-btn pri go" disabled>🪪 ${tr('ფოტოს შექმნა', 'Make photo')}</button><span class="tb-hint info" style="margin:0;align-self:center"></span></div>
<p class="tb-hint">${U.esc(tr('ჩარჩო ისე მოათავსე, რომ სახე ოვალში მოხვდეს: თავის ზედა ნაწილი ზედა ხაზთან, ნიკაპი ქვედასთან. ბეჭდე 100% მასშტაბით („Actual size“), მორგების გარეშე.', 'Place the frame so the face fits the oval: top of the head near the top line, chin near the bottom. Print at 100% ("Actual size"), no fit-to-page.'))}</p>`;
        const $ = s => el.querySelector(s); let im = null, sel = null, name = 'photo';
        const dims = () => { const p = $('.pre').value; if (p !== 'custom') { const [a, b] = p.split('x').map(Number); $('.cw').value = a; $('.ch').value = b; } return [clamp(+$('.cw').value || 35, 10, 200), clamp(+$('.ch').value || 45, 10, 200)]; };
        const guide = () => { const s = sel && sel.el.querySelector('.tb-sel'); if (!s || s.querySelector('.tbx2-guide')) return; const g = U.el('div', { class: 'tbx2-guide' }, `<svg viewBox="0 0 100 100" preserveAspectRatio="none"><ellipse cx="50" cy="47" rx="25" ry="33" fill="none" stroke="#fff" stroke-width=".8" stroke-dasharray="3 2" vector-effect="non-scaling-stroke"/><line x1="0" x2="100" y1="12" y2="12" stroke="#22d3ee" stroke-width="1" vector-effect="non-scaling-stroke"/><line x1="0" x2="100" y1="82" y2="82" stroke="#22d3ee" stroke-width="1" vector-effect="non-scaling-stroke"/><line x1="50" x2="50" y1="0" y2="100" stroke="rgba(255,255,255,.5)" stroke-width="1" vector-effect="non-scaling-stroke"/></svg>`); s.append(g); };
        const setRatio = () => { const [a, b] = dims(); if (sel) { sel.ratio(a / b); guide(); } };
        $('.tb-file').onchange = async e => { const f = e.target.files[0]; if (!f) return; name = f.name; im = await IX.load(f); const st = $('.stage'); st.innerHTML = ''; const [a, b] = dims(); sel = IX.selector(st, im, a / b, () => { const r = sel && sel.get(); if (r) $('.info').textContent = `${r.w} × ${r.h} px`; }); guide(); $('.go').disabled = false; };
        $('.pre').onchange = setRatio; $('.cw').onchange = () => { $('.pre').value = 'custom'; setRatio(); }; $('.ch').onchange = () => { $('.pre').value = 'custom'; setRatio(); };
        $('.go').onclick = async () => {
          try {
            const [mw, mh] = dims(), dpi = +$('.dpi').value, pw = Math.round(mw / 25.4 * dpi), ph = Math.round(mh / 25.4 * dpi), r = sel.get(), bg = $('.bg').value;
            const c = IX.cv(pw, ph), x = c.getContext('2d'); x.fillStyle = bg; x.fillRect(0, 0, pw, ph); x.imageSmoothingQuality = 'high'; const crop = IX.cv(r.w, r.h); crop.getContext('2d').drawImage(im, r.x, r.y, r.w, r.h, 0, 0, r.w, r.h); x.drawImage(IX.draw(crop, pw, ph), 0, 0);
            const items = [{ name: `${IX.base(name)}-${mw}x${mh}mm.jpg`, blob: await IX.blob(c, 'jpg', 0.95), w: pw, h: ph }], outs = [];
            const sh = $('.sheet').value;
            if (sh !== 'none') {
              let [SW, SH] = sh === 'a4' ? [210, 297] : [102, 152]; const M = 4, G = 2, fit = (w, h) => Math.max(0, Math.floor((w - 2 * M + G) / (mw + G))) * Math.max(0, Math.floor((h - 2 * M + G) / (mh + G)));
              if (fit(SH, SW) > fit(SW, SH)) [SW, SH] = [SH, SW];
              const nx = Math.floor((SW - 2 * M + G) / (mw + G)), ny = Math.floor((SH - 2 * M + G) / (mh + G));
              if (nx * ny > 0) {
                const k = dpi / 25.4, s = IX.cv(SW * k, SH * k), sx = s.getContext('2d'); sx.fillStyle = '#fff'; sx.fillRect(0, 0, s.width, s.height);
                const ox = (SW - nx * mw - (nx - 1) * G) / 2, oy = (SH - ny * mh - (ny - 1) * G) / 2;
                for (let i = 0; i < ny; i++) for (let j = 0; j < nx; j++) { const X = (ox + j * (mw + G)) * k, Y = (oy + i * (mh + G)) * k; sx.drawImage(c, X, Y, mw * k, mh * k); if ($('.cut').checked) { sx.strokeStyle = '#bbb'; sx.lineWidth = Math.max(1, k * 0.1); sx.strokeRect(X - k * 0.5, Y - k * 0.5, mw * k + k, mh * k + k); } }
                const sb = await IX.blob(s, 'jpg', 0.95); items.push({ name: `${IX.base(name)}-sheet-${sh}-${nx * ny}x.jpg`, blob: sb, w: s.width, h: s.height });
                const L = await lib(), d = await L.PDFDocument.create(), img = await d.embedJpg(new Uint8Array(await sb.arrayBuffer())); d.addPage([SW * MM, SH * MM]).drawImage(img, { x: 0, y: 0, width: SW * MM, height: SH * MM });
                outs.push(outPdf([await save(d, `${IX.base(name)}-sheet-${sh}.pdf`)]), { note: [`ფურცელზე ${nx * ny} ფოტო (${nx}×${ny}). PDF ზუსტ ზომაშია — ბეჭდე „Actual size / 100%“.`, `${nx * ny} photos on the sheet (${nx}×${ny}). The PDF is exact size — print at "Actual size / 100%".`] });
              }
            }
            out.innerHTML = ''; out.append(IX.results(items, 'id-photo.zip')); for (const o of outs) out.append(o instanceof Node ? o : U.el('p', { class: 'tb-hint' }, U.esc(tr(o.note))));
          } catch (e) { out.innerHTML = ''; out.append(U.el('div', { class: 'tb-err' }, U.esc(e.message || String(e)))); }
        };
      } },
  ]);

  /* ---------------- DOCX reader → block model ---------------- */
  const on = e => !!e && !/^(0|false|off|none)$/i.test(attr(e, 'val') || 'true');
  async function docx(file, wantImg) {
    const z = await zipOpen(file), main = await zText(z, 'word/document.xml'); if (!main) throw new Error(tr('ეს არ არის .docx ფაილი.', 'This is not a .docx file.'));
    const R2 = await rels(z, 'word/document.xml'), hd = {}, numF = {};
    const st = await zText(z, 'word/styles.xml'); if (st) for (const s of deep(xml(st), 'style')) { const id = attr(s, 'styleId'), nm = (attr(kid(s, 'name'), 'val') || '').toLowerCase(), ol = attr(deep(s, 'outlineLvl')[0], 'val'); let m = /^heading\s*(\d)/.exec(nm); if (m) hd[id] = +m[1]; else if (nm === 'title') hd[id] = 1; else if (nm === 'subtitle') hd[id] = 2; else if (ol !== null && +ol < 6) hd[id] = +ol + 1; }
    const nx = await zText(z, 'word/numbering.xml'); if (nx) { const d = xml(nx), ab = {}; for (const a of deep(d, 'abstractNum')) { const lv = {}; for (const l of kids(a, 'lvl')) lv[attr(l, 'ilvl')] = attr(kid(l, 'numFmt'), 'val') || 'bullet'; ab[attr(a, 'abstractNumId')] = lv; } for (const n of deep(d, 'num')) numF[attr(n, 'numId')] = ab[attr(kid(n, 'abstractNumId'), 'val')] || {}; }
    const imgs = {}; const img = async rid => { if (!wantImg || !R2[rid] || R2[rid].ext) return ''; if (!(rid in imgs)) imgs[rid] = await zDataURL(z, R2[rid].p); return imgs[rid]; };
    async function runs(node, fmt, acc) {
      for (const c of kids(node)) {
        const ln = c.localName;
        if (ln === 'r') {
          const rp = kid(c, 'rPr'), f = { ...fmt }; if (rp) { if (kid(rp, 'b')) f.b = on(kid(rp, 'b')); if (kid(rp, 'i')) f.i = on(kid(rp, 'i')); if (kid(rp, 'u')) f.u = (attr(kid(rp, 'u'), 'val') || 'single') !== 'none'; if (kid(rp, 'strike') || kid(rp, 'dstrike')) f.s = on(kid(rp, 'strike') || kid(rp, 'dstrike')); const va = attr(kid(rp, 'vertAlign'), 'val'); if (va) f.va = va; const col = attr(kid(rp, 'color'), 'val'); if (col && col !== 'auto' && col !== '000000') f.color = '#' + col; }
          for (const e of kids(c)) { const n2 = e.localName; if (n2 === 't') acc.push({ ...f, text: e.textContent }); else if (n2 === 'tab') acc.push({ ...f, text: '\t' }); else if (n2 === 'br' || n2 === 'cr') acc.push(attr(e, 'type') === 'page' ? { pb: 1 } : { br: 1 }); else if (n2 === 'noBreakHyphen') acc.push({ ...f, text: '-' }); else if (n2 === 'sym') acc.push({ ...f, text: String.fromCharCode(parseInt(attr(e, 'char') || '20', 16) & 0xffff) }); else if (n2 === 'drawing' || n2 === 'pict' || n2 === 'object' || n2 === 'AlternateContent') { const ch = n2 === 'AlternateContent' ? kid(e, 'Choice') || kid(e, 'Fallback') : e; const bl = deep(ch, 'blip')[0], vi = deep(ch, 'imagedata')[0], rid = bl ? attr(bl, 'embed') : vi ? attr(vi, 'id') : null; if (rid) { const u = await img(rid); if (u) acc.push({ img: u }); } for (const tb of deep(ch, 'txbxContent').slice(0, 1)) for (const p of kids(tb, 'p')) { const sub = []; await runs(p, {}, sub); if (sub.length) acc.push({ br: 1 }, ...sub); } } }
        } else if (ln === 'hyperlink') { const rid = attr(c, 'id'), href = rid && R2[rid] && R2[rid].ext ? R2[rid].t : ''; await runs(c, href ? { ...fmt, href } : fmt, acc); }
        else if (ln === 'ins' || ln === 'smartTag' || ln === 'fldSimple' || ln === 'customXml' || ln === 'bdo' || ln === 'dir') await runs(c, fmt, acc);
        else if (ln === 'sdt') await runs(kid(c, 'sdtContent'), fmt, acc);
        else if (ln === 'AlternateContent') await runs(kid(c, 'Choice') || kid(c, 'Fallback'), fmt, acc);
      }
      return acc;
    }
    async function body(node, out) {
      for (const c of kids(node)) {
        const ln = c.localName;
        if (ln === 'p') { const pp = kid(c, 'pPr'), sty = attr(kid(pp, 'pStyle'), 'val'), np = kid(pp, 'numPr'), ol = attr(kid(pp, 'outlineLvl'), 'val'), jc = attr(kid(pp, 'jc'), 'val'); let h = hd[sty] || (ol !== null && +ol < 6 ? +ol + 1 : 0); const b = { t: 'p', h, jc, runs: [] }; if (np) { const id = attr(kid(np, 'numId'), 'val'), lv = +(attr(kid(np, 'ilvl'), 'val') || 0); if (id && id !== '0') b.list = { id, lv, ord: ((numF[id] || {})[lv] || 'bullet') !== 'bullet' && ((numF[id] || {})[lv] || '') !== 'none' }; } await runs(c, {}, b.runs); const pbI = b.runs.findIndex(r => r.pb); if (pbI === 0) { out.push({ t: 'pb' }); b.runs = b.runs.filter(r => !r.pb); out.push(b); } else if (pbI > 0) { b.runs = b.runs.filter(r => !r.pb); out.push(b, { t: 'pb' }); } else out.push(b); }
        else if (ln === 'tbl') { const rows = [], open = {}; for (const tr2 of kids(c, 'tr')) { const row = []; let col = 0; for (const tc of kids(tr2, 'tc')) { const pr = kid(tc, 'tcPr'), span = +(attr(kid(pr, 'gridSpan'), 'val') || 1), vm = kid(pr, 'vMerge'), vv = vm ? attr(vm, 'val') || 'continue' : null; if (vv === 'continue' && open[col]) { open[col].rs++; col += span; continue; } const cell = { cs: span, rs: 1, blocks: [] }; await body(tc, cell.blocks); row.push(cell); if (vv === 'restart') open[col] = cell; else delete open[col]; col += span; } rows.push(row); } out.push({ t: 'tbl', rows }); }
        else if (ln === 'sdt') await body(kid(c, 'sdtContent'), out);
        else if (ln === 'AlternateContent') await body(kid(c, 'Choice') || kid(c, 'Fallback'), out);
        else if (ln === 'customXml') await body(c, out);
      }
      return out;
    }
    const d = xml(main), bd = deep(d, 'body')[0], blocks = await body(bd, []), core = await zText(z, 'docProps/core.xml'), title = (core && (deep(xml(core), 'title')[0] || {}).textContent) || IX.base(file.name);
    return { title, blocks };
  }
  const runHTML = r => { if (r.br) return '<br>'; if (r.img) return `<img src="${r.img}" alt="">`; if (!r.text) return ''; let h = escA(r.text).replace(/\t/g, '&emsp;'); if (r.b) h = `<b>${h}</b>`; if (r.i) h = `<i>${h}</i>`; if (r.u && !r.href) h = `<u>${h}</u>`; if (r.s) h = `<s>${h}</s>`; if (r.va === 'superscript') h = `<sup>${h}</sup>`; else if (r.va === 'subscript') h = `<sub>${h}</sub>`; if (r.color) h = `<span style="color:${escA(r.color)}">${h}</span>`; if (r.href && /^(https?:|mailto:)/i.test(r.href)) h = `<a href="${escA(r.href)}">${h}</a>`; return h; };
  function blocksHTML(bl) {
    const o = []; let stack = [];
    const close = (lv = -1) => { while (stack.length && stack.length - 1 > lv) o.push(stack.pop() ? '</ol>' : '</ul>'); };
    for (const b of bl) {
      if (b.t === 'p' && b.list && !b.h) { while (stack.length - 1 < b.list.lv) { stack.push(b.list.ord); o.push(b.list.ord ? '<ol>' : '<ul>'); } close(b.list.lv); o.push(`<li>${b.runs.map(runHTML).join('')}</li>`); continue; }
      close();
      if (b.t === 'pb') o.push('<div class="pb"></div>');
      else if (b.t === 'tbl') o.push('<table>' + b.rows.map(r => '<tr>' + r.map(c => `<td${c.cs > 1 ? ` colspan="${c.cs}"` : ''}${c.rs > 1 ? ` rowspan="${c.rs}"` : ''}>${blocksHTML(c.blocks)}</td>`).join('') + '</tr>').join('') + '</table>');
      else { const inner = b.runs.map(runHTML).join(''), cls = { center: 'dx-c', right: 'dx-r', end: 'dx-r', both: 'dx-j' }[b.jc]; const tg = b.h ? 'h' + Math.min(6, b.h) : 'p'; o.push(inner || b.h ? `<${tg}${cls ? ` class="${cls}"` : ''}>${inner || '&nbsp;'}</${tg}>` : '<p>&nbsp;</p>'); }
    }
    close(); return o.join('\n');
  }
  const runsText = rs => rs.map(r => (r.br ? '\n' : r.text || '')).join('');
  function blocksText(bl) { return bl.map(b => b.t === 'pb' ? '\f' : b.t === 'tbl' ? b.rows.map(r => r.map(c => blocksText(c.blocks).replace(/\s*\n\s*/g, ' ')).join('\t')).join('\n') + '\n' : (b.list ? '  '.repeat(b.list.lv) + (b.list.ord ? '- ' : '• ') : '') + runsText(b.runs)).join('\n').replace(/\n{3,}/g, '\n\n').trim(); }
  function blocksMD(bl) {
    const md = rs => rs.map(r => { if (r.br) return '  \n'; if (r.img) return ''; let t = (r.text || '').replace(/([*_`\\[\]])/g, '\\$1'); if (!t.trim()) return t; const lead = t.match(/^\s*/)[0], trail = t.match(/\s*$/)[0]; t = t.trim(); if (r.b) t = `**${t}**`; if (r.i) t = `*${t}*`; if (r.s) t = `~~${t}~~`; if (r.href) t = `[${t}](${r.href})`; return lead + t + trail; }).join('').replace(/\*\*\*\*/g, '');
    const o = []; let cnt = {};
    for (const b of bl) {
      if (b.t === 'pb') { o.push('\n---\n'); continue; }
      if (b.t === 'tbl') { if (!b.rows.length) continue; const w = Math.max(...b.rows.map(r => r.reduce((s, c) => s + c.cs, 0))), row = r => '| ' + Array.from({ length: w }, (_, j) => { let k = 0; for (const c of r) { if (k === j) return blocksText(c.blocks).replace(/\s*\n\s*/g, ' ').replace(/\|/g, '\\|'); k += c.cs; } return ''; }).join(' | ') + ' |'; o.push('', row(b.rows[0]), '|' + ' --- |'.repeat(w), ...b.rows.slice(1).map(row), ''); continue; }
      const t = md(b.runs).trim();
      if (b.h) { o.push('', '#'.repeat(Math.min(6, b.h)) + ' ' + t, ''); cnt = {}; }
      else if (b.list) { const k = b.list.id + ':' + b.list.lv; cnt[k] = (cnt[k] || 0) + 1; o.push('   '.repeat(b.list.lv) + (b.list.ord ? cnt[k] + '. ' : '- ') + t); }
      else { o.push(t, ''); cnt = {}; }
    }
    return o.join('\n').replace(/\n{3,}/g, '\n\n').trim();
  }

  /* print controls for ui tools (same options as PRINT_F) */
  const printCtl = keep => `<div class="tb-row2"><label class="tb-f">${tr('ქაღალდი', 'Paper')}<select class="psize"><option>A4</option><option>Letter</option><option>A5</option><option>A3</option></select></label><label class="tb-f">${tr('ორიენტაცია', 'Orientation')}<select class="orient"><option value="portrait">${tr('წიგნისებრი', 'Portrait')}</option><option value="landscape">${tr('ალბომური', 'Landscape')}</option></select></label></div><div class="tb-row2"><label class="tb-f">${tr('დაშორება (მმ)', 'Margin (mm)')}<input class="margin" type="number" value="15" min="0" max="50"></label><label class="tb-f">${tr('შრიფტი (pt)', 'Font (pt)')}<input class="fsz" type="number" value="11" min="6" max="24"></label></div>${keep ? `<label class="tb-f"><span><input class="keep" type="checkbox" checked> ${tr('სრული HTML დოკუმენტის სტილი შენარჩუნდეს', 'Keep the full HTML document styles')}</span></label>` : ''}`;
  const readPrint = el => ({ psize: el.querySelector('.psize').value, orient: el.querySelector('.orient').value, margin: clamp(+el.querySelector('.margin').value || 0, 0, 50), fsz: clamp(+el.querySelector('.fsz').value || 11, 6, 24) });
  /* CSV / TSV parser (auto delimiter, quotes) */
  function csv(s) {
    s = String(s || '').replace(/^\ufeff/, ''); const first = s.split('\n', 1)[0], dl = [',', ';', '\t', '|'].map(d => [d, first.split(d).length]).sort((a, b) => b[1] - a[1])[0][0], rows = []; let row = [], cell = '', q = false;
    for (let i = 0; i < s.length; i++) { const ch = s[i]; if (q) { if (ch === '"') { if (s[i + 1] === '"') { cell += '"'; i++; } else q = false; } else cell += ch; } else if (ch === '"' && !cell) q = true; else if (ch === dl) { row.push(cell); cell = ''; } else if (ch === '\n' || ch === '\r') { if (ch === '\r' && s[i + 1] === '\n') i++; row.push(cell); rows.push(row); row = []; cell = ''; } else cell += ch; }
    if (cell || row.length) { row.push(cell); rows.push(row); }
    return rows.filter(r => r.some(c => c !== '')).map(r => r.map(v => ({ v, n: /^-?[\d\s.,]+%?$/.test(v.trim()) && /\d/.test(v) })));
  }
  /* XLSX reader: values as shown (dates, percents), merges */
  async function xlsx(f, all) {
    const z = await zipOpen(f), wb = await zText(z, 'xl/workbook.xml'); if (!wb) throw new Error(tr('ეს არ არის .xlsx ფაილი.', 'This is not an .xlsx file.'));
    const wr = await rels(z, 'xl/workbook.xml'), wd = xml(wb), date1904 = attr(deep(wd, 'workbookPr')[0], 'date1904') === '1' || attr(deep(wd, 'workbookPr')[0], 'date1904') === 'true';
    const ss = []; const sx = await zText(z, 'xl/sharedStrings.xml'); if (sx) for (const si of deep(xml(sx), 'si')) ss.push(deep(si, 't').filter(t => !t.parentNode || t.parentNode.localName !== 'rPh').map(t => t.textContent).join(''));
    const fmts = {}, xf = []; const sty = await zText(z, 'xl/styles.xml'); if (sty) { const d = xml(sty); for (const n of deep(d, 'numFmt')) fmts[attr(n, 'numFmtId')] = attr(n, 'formatCode') || ''; const cx = deep(d, 'cellXfs')[0]; for (const x of kids(cx, 'xf')) xf.push(+(attr(x, 'numFmtId') || 0)); }
    const kind = s => { const id = xf[+s || 0] || 0, code = fmts[id] || ''; if ((id >= 14 && id <= 22) || (id >= 45 && id <= 47)) return id >= 18 && id <= 21 || id >= 45 ? 'time' : id === 22 ? 'dt' : 'date'; if (id === 9 || id === 10 || /%/.test(code)) return 'pct'; const c2 = code.replace(/"[^"]*"|\[[^\]]*\]|\\./g, ''); if (/[dy]/i.test(c2) || (/m/i.test(c2) && !/0/.test(c2))) return /[hs]/i.test(c2) ? 'dt' : 'date'; if (/[hs]/i.test(c2) && !/0/.test(c2)) return 'time'; const dec = /0\.(0+)/.exec(code); return dec ? 'f' + dec[1].length : ''; };
    const pad2 = v => String(v).padStart(2, '0');
    const show = (v, k) => { const n = +v; if (!Number.isFinite(n)) return v; if (k === 'date' || k === 'dt' || k === 'time') { const d = new Date(Date.UTC(date1904 ? 1904 : 1899, date1904 ? 0 : 11, date1904 ? 1 : 30) + Math.round(n * 86400000)); const ds = `${d.getUTCFullYear()}-${pad2(d.getUTCMonth() + 1)}-${pad2(d.getUTCDate())}`, ts = `${pad2(d.getUTCHours())}:${pad2(d.getUTCMinutes())}`; return k === 'date' ? ds : k === 'time' ? ts : ds + ' ' + ts; } if (k === 'pct') return +(n * 100).toFixed(2) + '%'; if (k && k[0] === 'f') return n.toFixed(+k.slice(1)); return String(+n.toPrecision(12)); };
    const ref = r => { const m = /^([A-Z]+)(\d+)$/.exec(r || ''); if (!m) return null; let c = 0; for (const ch of m[1]) c = c * 26 + ch.charCodeAt(0) - 64; return [+m[2] - 1, c - 1]; };
    const out = [];
    for (const s of deep(wd, 'sheet')) {
      if (!all && out.length) break; if (attr(s, 'state') === 'hidden') continue; const rid = [...s.attributes].find(a => a.localName === 'id' && a.prefix), rel = rid && wr[rid.value]; if (!rel) continue; const sxml = await zText(z, rel.p); if (!sxml) continue;
      const d = xml(sxml), rows = []; let n = 0;
      for (const row of deep(d, 'row')) { if (++n > 20000) break; const ri = +(attr(row, 'r') || n) - 1; for (const c of kids(row, 'c')) { const p = ref(attr(c, 'r')); if (!p || p[1] > 500) continue; const t = attr(c, 't'), v = kid(c, 'v'); let val = '', num2 = false; if (t === 's') val = ss[+(v && v.textContent)] ?? ''; else if (t === 'inlineStr') val = deep(c, 't').map(e => e.textContent).join(''); else if (t === 'b') val = v && v.textContent === '1' ? 'TRUE' : 'FALSE'; else if (t === 'str' || t === 'e') val = v ? v.textContent : ''; else if (v) { val = show(v.textContent, kind(attr(c, 's'))); num2 = true; } (rows[p[0]] = rows[p[0]] || [])[p[1]] = { v: val, n: num2 }; } }
      let last = rows.length; while (last > 0 && !(rows[last - 1] || []).some(c => c && c.v !== '')) last--;
      const R3 = Array.from({ length: last }, (_, i) => rows[i] || []), W = Math.max(0, ...R3.map(r => { let k = r.length; while (k > 0 && !(r[k - 1] && r[k - 1].v !== '')) k--; return k; }));
      const merges = deep(d, 'mergeCell').map(m => { const [a, b] = (attr(m, 'ref') || '').split(':').map(ref); return a && b ? { r0: a[0], c0: a[1], r1: b[0], c1: b[1] } : null; }).filter(m => m && m.r0 < last);
      out.push({ name: attr(s, 'name') || 'Sheet', rows: R3.map(r => Array.from({ length: W }, (_, i) => r[i] || { v: '' })), merges });
    }
    return out;
  }

  /* ======================= PDF ======================= */
  /* Myers O(ND) diff on arrays of strings (with common prefix/suffix trimmed). Returns ops or null if too different. */
  function myers(A, B, maxD = 3000) {
    let p = 0; while (p < A.length && p < B.length && A[p] === B[p]) p++;
    let s = 0; while (s < A.length - p && s < B.length - p && A[A.length - 1 - s] === B[B.length - 1 - s]) s++;
    const a = A.slice(p, A.length - s), b = B.slice(p, B.length - s), N = a.length, M = b.length, MAX = N + M, off = MAX + 1, V = new Int32Array(2 * MAX + 3), trace = [];
    const ops = []; for (let i = 0; i < p; i++) ops.push(['=', i, i]);
    let D = -1;
    outer: for (let d = 0; d <= MAX; d++) {
      if (d > maxD) return null; trace.push(V.slice(off - d, off + d + 1));
      for (let k = -d; k <= d; k += 2) { let x = (k === -d || (k !== d && V[off + k - 1] < V[off + k + 1])) ? V[off + k + 1] : V[off + k - 1] + 1, y = x - k; while (x < N && y < M && a[x] === b[y]) { x++; y++; } V[off + k] = x; if (x >= N && y >= M) { D = d; break outer; } }
    }
    const mid = []; let x = N, y = M;
    for (let d = D; d > 0; d--) {
      const T = trace[d], Vp = k => T[k + d], k = x - y, pk = (k === -d || (k !== d && Vp(k - 1) < Vp(k + 1))) ? k + 1 : k - 1, px = Vp(pk), py = px - pk;
      while (x > px && y > py) { x--; y--; mid.push(['=', x + p, y + p]); }
      if (x === px) { y--; mid.push(['+', -1, y + p]); } else { x--; mid.push(['-', x + p, -1]); }
    }
    while (x > 0 && y > 0) { x--; y--; mid.push(['=', x + p, y + p]); }
    mid.reverse(); ops.push(...mid); for (let i = 0; i < s; i++) ops.push(['=', A.length - s + i, B.length - s + i]);
    return ops;
  }
  /* rotation-aware placement of an embedded page into a box (visual size vw×vh at scale k) */
  function place(page, ep, rot, X, Y, k, D) {
    const w = ep.width * k, h = ep.height * k, r = ((rot % 360) + 360) % 360;
    if (r === 90) page.drawPage(ep, { x: X, y: Y + w, width: w, height: h, rotate: D(-90) });
    else if (r === 180) page.drawPage(ep, { x: X + w, y: Y + h, width: w, height: h, rotate: D(180) });
    else if (r === 270) page.drawPage(ep, { x: X + h, y: Y, width: w, height: h, rotate: D(90) });
    else page.drawPage(ep, { x: X, y: Y, width: w, height: h });
  }
  const embedBox = async (doc, p) => { const cb = p.getCropBox(); return doc.embedPage(p, { left: cb.x, bottom: cb.y, right: cb.x + cb.width, top: cb.y + cb.height }); };
  const isBlank = (c, thr = 0.002) => { const d = gd(c).data; let ink = 0; for (let i = 0; i < d.length; i += 16) if (d[i] < 235 || d[i + 1] < 235 || d[i + 2] < 235) ink++; return ink / (d.length / 16) < thr; };

  add('pdf', [
    { id: 'pdf-nup', i: '🗐', n: ['რამდენიმე გვერდი ერთ ფურცელზე (N-up)', 'Several pages per sheet (N-up)'], k: 'n-up nup 2 up 4 up pages per sheet print handout multiple pages one page save paper booklet print gverdebi ertze', d: ['2, 4, 6, 8, 9 ან 16 გვერდი ერთ ფურცელზე — ქაღალდის დაზოგვა, კონსპექტები, სლაიდების ამობეჭდვა. ორიენტაციას თავად არჩევს.', '2, 4, 6, 8, 9 or 16 pages on one sheet — save paper, handouts, slide printouts. Picks the orientation automatically.'], live: false, btn: ['შექმნა', 'Create'],
      f: [P(), R(S('n', ['გვერდი ფურცელზე', 'Pages per sheet'], ['2', '4', '6', '8', '9', '16'], '4'), S('sz', ['ფურცელი', 'Sheet'], SZ_OPT)), R(S('or', ['ორიენტაცია', 'Orientation'], [['auto', ['ავტო', 'Auto']], ['p', ['წიგნისებრი', 'Portrait']], ['l', ['ალბომური', 'Landscape']]]), S('ord', ['რიგი', 'Order'], [['row', ['სტრიქონებად (Z)', 'By rows (Z)']], ['col', ['სვეტებად (N)', 'By columns (N)']]])), R(N('m', ['კიდე (მმ)', 'Margin (mm)'], 8, 0, 40), N('g', ['დაშორება (მმ)', 'Gap (mm)'], 4, 0, 30)), C('bd', ['ჩარჩო თითო გვერდზე', 'Border around each page'])],
      run: async ({ file, n, sz, or, ord, m, g, bd }, U2, out) => {
        const nd = needP(file); if (nd) return nd; const L = await lib(), src = await openLib(file), doc = await L.PDFDocument.create(), pages = src.getPages(), K2 = +n || 4;
        const G0 = { 2: [1, 2], 4: [2, 2], 6: [2, 3], 8: [2, 4], 9: [3, 3], 16: [4, 4] }[K2] || [2, 2], [SW, SH] = SIZES[sz] || SIZES.a4, M2 = num(m, 8) * MM, GP = num(g, 4) * MM;
        const vis = p => { const cb = p.getCropBox(), r = p.getRotation().angle % 180 !== 0; return r ? [cb.height, cb.width] : [cb.width, cb.height]; };
        const [fw, fh] = vis(pages[0]);
        const score = (W, H, c, r) => Math.min((W - 2 * M2 - (c - 1) * GP) / c / fw, (H - 2 * M2 - (r - 1) * GP) / r / fh);
        const cand = [[SW, SH, G0[0], G0[1]], [SH, SW, G0[1], G0[0]], [SW, SH, G0[1], G0[0]], [SH, SW, G0[0], G0[1]]].filter(([W, H]) => or === 'auto' || (or === 'p' ? W < H : W > H));
        const [PW, PH, cols, rows] = cand.sort((a, b) => score(...b) - score(...a))[0];
        const cw = (PW - 2 * M2 - (cols - 1) * GP) / cols, ch = (PH - 2 * M2 - (rows - 1) * GP) / rows;
        let sheet = null;
        for (let i = 0; i < pages.length; i++) {
          const slot = i % K2; if (!slot) sheet = doc.addPage([PW, PH]);
          const p = pages[i], ep = await embedBox(doc, p), [vw, vh] = vis(p), k = Math.min(cw / vw, ch / vh), c = ord === 'col' ? Math.floor(slot / rows) : slot % cols, r = ord === 'col' ? slot % rows : Math.floor(slot / cols);
          const bx = M2 + c * (cw + GP), by = PH - M2 - (r + 1) * ch - r * GP, X = bx + (cw - vw * k) / 2, Y = by + (ch - vh * k) / 2;
          place(sheet, ep, p.getRotation().angle, X, Y, k, L.degrees);
          if (bd) sheet.drawRectangle({ x: X, y: Y, width: vw * k, height: vh * k, borderColor: L.rgb(0.6, 0.6, 0.6), borderWidth: 0.5 });
          if (i % 10 === 0) U.prog(out, `${i + 1}/${pages.length}`, i / pages.length);
        }
        out.innerHTML = ''; return [outPdf([await save(doc, pdfName(file, `-${K2}up`))]), { note: [`${pages.length} გვერდი → ${doc.getPageCount()} ფურცელი (${cols}×${rows}, ${PW > PH ? 'ალბომური' : 'წიგნისებრი'}).`, `${pages.length} pages → ${doc.getPageCount()} sheets (${cols}×${rows}, ${PW > PH ? 'landscape' : 'portrait'}).`] }];
      } },
    { id: 'pdf-crop-margins', i: '✂', n: ['PDF-ის კიდეების მოჭრა', 'Crop PDF margins'], k: 'crop pdf margins trim white space remove margins cropbox ebook reader kindle tablet pdf crop kidebi', d: ['ჭრის ცარიელ თეთრ კიდეებს ავტომატურად (თითო გვერდზე ან ერთნაირად ყველაზე) ან ზუსტად მილიმეტრებში — ტელეფონზე/პლანშეტზე წასაკითხად. შინაარსი არ იშლება, მხოლოდ ხილული არე იცვლება.', 'Crops empty white margins automatically (per page or the same for all) or by exact millimetres — for reading on a phone/tablet. Nothing is deleted, only the visible area changes.'], live: false, btn: ['მოჭრა', 'Crop'],
      f: [P(), R(S('mode', ['რეჟიმი', 'Mode'], [['same', ['ავტო — ერთნაირად ყველა გვერდზე', 'Auto — same for all pages']], ['each', ['ავტო — თითო გვერდი ცალკე', 'Auto — each page separately']], ['manual', ['ხელით (მმ) ↓', 'Manual (mm) ↓']]]), N('pad', ['დასატოვებელი არე (მმ)', 'Margin to keep (mm)'], 3, 0, 30)), R(N('t', ['ზემოდან', 'Top'], 10, 0, 200), N('b', ['ქვემოდან', 'Bottom'], 10, 0, 200)), R(N('l', ['მარცხნიდან', 'Left'], 10, 0, 200), N('r', ['მარჯვნიდან', 'Right'], 10, 0, 200))],
      run: async ({ file, mode, pad, t, b, l, r }, U2, out) => {
        const nd = needP(file); if (nd) return nd; const doc = await openLib(file), pages = doc.getPages(), boxes = [];
        if (mode === 'manual') { for (const p of pages) { const cb = p.getCropBox(); boxes.push({ x: cb.x + num(l, 0) * MM, y: cb.y + num(b, 0) * MM, w: cb.width - (num(l, 0) + num(r, 0)) * MM, h: cb.height - (num(t, 0) + num(b, 0)) * MM }); } }
        else {
          const js = await openJS(file);
          try { for (let i = 1; i <= js.numPages; i++) { U.prog(out, tr(`ანალიზი ${i}/${js.numPages}`, `Analysing ${i}/${js.numPages}`), i / js.numPages); const pg = await js.getPage(i), vp = pg.getViewport({ scale: 1.2 }), c = await render(pg, 1.2), bb = bbox(c, 'color', 18); if (!bb) { boxes.push(null); continue; } const [x1, y1] = vp.convertToPdfPoint(bb.x, bb.y), [x2, y2] = vp.convertToPdfPoint(bb.x + bb.w, bb.y + bb.h); boxes.push({ x: Math.min(x1, x2), y: Math.min(y1, y2), w: Math.abs(x2 - x1), h: Math.abs(y2 - y1) }); pg.cleanup(); } }
          finally { js.destroy(); }
          const P2 = num(pad, 3) * MM; for (const bx of boxes) if (bx) { bx.x -= P2; bx.y -= P2; bx.w += 2 * P2; bx.h += 2 * P2; }
          if (mode === 'same') { const v = boxes.filter(Boolean); if (v.length) { const u = { x: Math.min(...v.map(o => o.x)), y: Math.min(...v.map(o => o.y)) }; u.w = Math.max(...v.map(o => o.x + o.w)) - u.x; u.h = Math.max(...v.map(o => o.y + o.h)) - u.y; boxes.forEach((_, i) => (boxes[i] = { ...u })); } }
        }
        let changed = 0;
        pages.forEach((p, i) => { const bx = boxes[i]; if (!bx || bx.w < 10 || bx.h < 10) return; const mb = p.getMediaBox(), x = Math.max(mb.x, bx.x), y = Math.max(mb.y, bx.y), w = Math.min(mb.x + mb.width, bx.x + bx.w) - x, h = Math.min(mb.y + mb.height, bx.y + bx.h) - y; if (w < 10 || h < 10) return; p.setCropBox(x, y, w, h); p.setTrimBox(x, y, w, h); p.setBleedBox(x, y, w, h); p.setArtBox(x, y, w, h); changed++; });
        out.innerHTML = ''; return [outPdf([await save(doc, pdfName(file, '-cropped'))]), { note: [`მოიჭრა ${changed} გვერდი ${pages.length}-დან. მოჭრილი ნაწილი ფაილში რჩება (დამალულია), ამიტომ ზომა არ მცირდება.`, `Cropped ${changed} of ${pages.length} pages. The cut-off part stays in the file (hidden), so the size does not shrink.`] }];
      } },
    { id: 'pdf-reverse', i: '🔃', n: ['PDF გვერდების შებრუნება (ბოლოდან)', 'Reverse PDF page order'], k: 'reverse pdf pages order backwards last first scanner reverse order shebruneba', d: ['გვერდებს აწყობს უკუღმა: ბოლო ხდება პირველი. სასარგებლოა, როცა სკანერმა ან პრინტერმა უკუღმა დაალაგა.', 'Puts the pages in reverse order: the last becomes first. Handy when a scanner or printer ordered them backwards.'], live: false, btn: ['შებრუნება', 'Reverse'],
      f: [P(), I('rg', ['მხოლოდ ეს გვერდები (ცარიელი = ყველა)', 'Only these pages (empty = all)'], '', '1-10')],
      run: async ({ file, rg }) => {
        const nd = needP(file); if (nd) return nd; const L = await lib(), src = await openLib(file), n = src.getPageCount(), sel = rg && rg.trim() ? ranges(rg, n) : [...Array(n).keys()];
        if (!sel.length) return E('გვერდების დიაპაზონი არასწორია.', 'Invalid page range.');
        const set = new Set(sel), rev = [...sel].reverse(); let j = 0; const order = [...Array(n).keys()].map(i => (set.has(i) ? rev[j++] : i));
        const doc = await L.PDFDocument.create(); (await doc.copyPages(src, order)).forEach(p => doc.addPage(p));
        return outPdf([await save(doc, pdfName(file, '-reversed'))]);
      } },
    { id: 'pdf-insert-blank', i: '⬜', n: ['ცარიელი გვერდების ჩამატება', 'Insert blank pages'], k: 'insert blank page pdf add empty page notes page duplex printing even pages add page carieli gverdi', d: ['ჩაამატე ცარიელი გვერდები: არჩეული გვერდის შემდეგ/წინ, ყოველი გვერდის შემდეგ (შენიშვნებისთვის), დასაწყისში, ბოლოში ან ლუწ რაოდენობამდე (ორმხრივი ბეჭდვისთვის).', 'Insert blank pages: after/before chosen pages, after every page (for notes), at the start, at the end or up to an even count (for duplex printing).'], live: false, btn: ['ჩამატება', 'Insert'],
      f: [P(), R(S('where', ['სად', 'Where'], [['after', ['ამ გვერდების შემდეგ ↓', 'After these pages ↓']], ['before', ['ამ გვერდების წინ ↓', 'Before these pages ↓']], ['every', ['ყოველი გვერდის შემდეგ', 'After every page']], ['start', ['დასაწყისში', 'At the start']], ['end', ['ბოლოში', 'At the end']], ['even', ['ლუწ რაოდენობამდე', 'Up to an even count']]]), I('pg', ['გვერდები', 'Pages'], '1', '1, 3, 5-7')), R(N('cnt', ['რამდენი', 'How many'], 1, 1, 50), S('sz', ['ზომა', 'Size'], [['same', ['მეზობელი გვერდის', 'Same as neighbour']], ...SZ_OPT]))],
      run: async ({ file, where, pg, cnt, sz }) => {
        const nd = needP(file); if (nd) return nd; const doc = await openLib(file), n = doc.getPageCount(), k = clamp(Math.round(num(cnt, 1)), 1, 50);
        const sizeOf = i => { if (sz !== 'same') return SIZES[sz]; const p = doc.getPage(clamp(i, 0, doc.getPageCount() - 1)), r = p.getRotation().angle % 180 !== 0, s = p.getSize(); return r ? [s.height, s.width] : [s.width, s.height]; };
        let pos = [];
        if (where === 'after') pos = ranges(pg, n).map(i => i + 1); else if (where === 'before') pos = ranges(pg, n); else if (where === 'every') pos = [...Array(n).keys()].map(i => i + 1); else if (where === 'start') pos = [0]; else if (where === 'end') pos = [n]; else if (n % 2) pos = [n];
        pos = [...new Set(pos)].sort((a, b) => b - a); if (!pos.length) return where === 'even' ? { note: ['გვერდების რაოდენობა უკვე ლუწია.', 'The page count is already even.'] } : E('გვერდები არასწორადაა მითითებული.', 'Invalid pages.');
        const kk = where === 'even' ? 1 : k; for (const p of pos) { const s = sizeOf(p === 0 ? 0 : p - 1); for (let j = 0; j < kk; j++) doc.insertPage(p, s); }
        return [outPdf([await save(doc, pdfName(file, '-blank'))]), { note: [`ჩაემატა ${pos.length * kk} ცარიელი გვერდი: ${n} → ${doc.getPageCount()}.`, `Added ${pos.length * kk} blank pages: ${n} → ${doc.getPageCount()}.`] }];
      } },
    { id: 'pdf-delete-pages', i: '🗑', n: ['PDF გვერდების წაშლა (ცარიელების ავტოძებნით)', 'Delete PDF pages (auto-find blank ones)'], k: 'delete pages pdf remove pages blank pages remove empty pages odd even scanner blank gverdebis washla', d: ['წაშალე მითითებული გვერდები, ყველა ლუწი/კენტი, ან ავტომატურად იპოვე და მოაშორე ცარიელი გვერდები (სკანერის თეთრი ფურცლები).', 'Delete listed pages, all even/odd pages, or automatically find and remove blank pages (white scanner sheets).'], live: false, btn: ['წაშლა', 'Delete'],
      f: [P(), R(S('mode', ['რა წაიშალოს', 'What to delete'], [['list', ['ეს გვერდები ↓', 'These pages ↓']], ['blank', ['ცარიელი გვერდები (ავტო)', 'Blank pages (auto)']], ['even', ['ლუწი გვერდები', 'Even pages']], ['odd', ['კენტი გვერდები', 'Odd pages']]]), I('pg', ['გვერდები', 'Pages'], '', '2, 5-7')), RG('sens', ['ცარიელის მგრძნობელობა', 'Blank sensitivity'], 3, 1, 10)],
      run: async ({ file, mode, pg, sens }, U2, out) => {
        const nd = needP(file); if (nd) return nd; const L = await lib(), src = await openLib(file), n = src.getPageCount(); let del = [];
        if (mode === 'list') { del = ranges(pg, n); if (!del.length) return { note: ['ჩაწერე წასაშლელი გვერდები, მაგ. 2, 5-7.', 'Enter the pages to delete, e.g. 2, 5-7.'] }; }
        else if (mode === 'even') del = [...Array(n).keys()].filter(i => i % 2 === 1);
        else if (mode === 'odd') del = [...Array(n).keys()].filter(i => i % 2 === 0);
        else { const js = await openJS(file); try { for (let i = 1; i <= js.numPages; i++) { U.prog(out, tr(`შემოწმება ${i}/${js.numPages}`, `Checking ${i}/${js.numPages}`), i / js.numPages); const p = await js.getPage(i), tc = await p.getTextContent(), txt = tc.items.map(t => t.str || '').join('').trim(); if (txt.length > 3) continue; if (isBlank(await render(p, 0.5), 0.0006 * num(sens, 3))) del.push(i - 1); p.cleanup(); } } finally { js.destroy(); } }
        const ds = new Set(del), keep = [...Array(n).keys()].filter(i => !ds.has(i));
        if (!ds.size) { out.innerHTML = ''; return { note: ['წასაშლელი გვერდი ვერ მოიძებნა.', 'No pages to delete were found.'] }; }
        if (!keep.length) { out.innerHTML = ''; return E('ყველა გვერდის წაშლა შეუძლებელია.', 'Cannot delete every page.'); }
        const doc = await L.PDFDocument.create(); (await doc.copyPages(src, keep)).forEach(p => doc.addPage(p)); out.innerHTML = '';
        return [outPdf([await save(doc, pdfName(file, '-deleted'))]), { note: [`წაიშალა ${ds.size} გვერდი: ${[...ds].map(i => i + 1).join(', ')}. დარჩა ${keep.length}.`, `Deleted ${ds.size} pages: ${[...ds].map(i => i + 1).join(', ')}. ${keep.length} left.`] }];
      } },
    { id: 'pdf-grayscale', i: '🌫', n: ['PDF შავ-თეთრად (ნაცრისფერი)', 'PDF to grayscale (black & white)'], k: 'pdf grayscale black and white greyscale convert pdf monochrome print save ink b&w shav-tetri', d: ['ფერადი PDF ხდება ნაცრისფერი ან მკაცრად შავ-თეთრი — საღებავის დასაზოგად და ბეჭდვისთვის. გვერდები გამოსახულებად გადაიქცევა (ტექსტი აღარ მოინიშნება).', 'A colour PDF becomes greyscale or strict black & white — to save ink and for printing. Pages become images (text is no longer selectable).'], live: false, btn: ['გარდაქმნა', 'Convert'],
      f: [P(), R(S('mode', ['რეჟიმი', 'Mode'], [['grey', ['ნაცრისფერი', 'Greyscale']], ['bw', ['შავ-თეთრი (ტექსტისთვის)', 'Black & white (for text)']]]), S('dpi', ['ხარისხი (DPI)', 'Quality (DPI)'], ['100', '150', '200', '300'], '150')), R(RG('con', ['კონტრასტი', 'Contrast'], 0, -30, 60), RG('thr', ['შავ-თეთრის ზღვარი', 'B&W threshold'], 160, 60, 230))],
      run: async ({ file, mode, dpi, con, thr }, U2, out) => {
        const nd = needP(file); if (nd) return nd; const L = await lib(), js = await openJS(file), doc = await L.PDFDocument.create(), sc = (+dpi || 150) / 72, k = (100 + num(con, 0)) / 100, T = num(thr, 160);
        try {
          for (let i = 1; i <= js.numPages; i++) {
            U.prog(out, `${i}/${js.numPages}`, i / js.numPages); const p = await js.getPage(i), vp1 = p.getViewport({ scale: 1 }), c = await render(p, sc), x = c.getContext('2d'), id = gd(c), d = id.data;
            for (let j = 0; j < d.length; j += 4) { let v = 0.299 * d[j] + 0.587 * d[j + 1] + 0.114 * d[j + 2]; v = (v - 128) * k + 128; if (mode === 'bw') v = v < T ? 0 : 255; d[j] = d[j + 1] = d[j + 2] = clamp(v, 0, 255); }
            x.putImageData(id, 0, 0); const img = mode === 'bw' ? await doc.embedPng(await pngBytes(c)) : await doc.embedJpg(await jpgBytes(c, 0.8)); doc.addPage([vp1.width, vp1.height]).drawImage(img, { x: 0, y: 0, width: vp1.width, height: vp1.height }); p.cleanup();
          }
        } finally { js.destroy(); }
        out.innerHTML = ''; return [outPdf([{ ...(await save(doc, pdfName(file, '-grey'))), before: file.size }]), { note: ['ტექსტის მოსანიშნად შემდეგ გამოიყენე „PDF OCR“.', 'To make text selectable again, run "PDF OCR" afterwards.'] }];
      } },
    { id: 'pdf-info', i: 'ℹ', n: ['PDF-ის სრული ინფორმაცია (შრიფტები, ფორმები, დაცვა)', 'PDF full info (fonts, forms, security)'], k: 'pdf info properties fonts embedded version encryption password form fields attachments bookmarks page size metadata inspect pdf analyzer informacia', d: ['ყველაფერი PDF-ზე: ვერსია, დაცვა/პაროლი, გვერდების ზომები, შრიფტები (ჩაშენებულია თუ არა), ფორმის ველები, ხელმოწერები, დანართები, სანიშნეები, ბმულები, აქვს თუ არა ტექსტის ფენა.', 'Everything about a PDF: version, protection/password, page sizes, fonts (embedded or not), form fields, signatures, attachments, bookmarks, links, whether it has a text layer.'], live: false, btn: ['ანალიზი', 'Analyse'],
      f: [P()],
      run: async ({ file }, U2, out) => {
        const nd = needP(file); if (nd) return nd; const buf = new Uint8Array(await U.readBuf(file)), head = new TextDecoder('latin1').decode(buf.slice(0, 1024)), tail = new TextDecoder('latin1').decode(buf.slice(Math.max(0, buf.length - 4096)));
        const ver = (/%PDF-(\d\.\d)/.exec(head) || [])[1] || '?', lin = /\/Linearized/.test(head), enc = /\/Encrypt\b/.test(tail) || /\/Encrypt\b/.test(new TextDecoder('latin1').decode(buf.slice(Math.max(0, buf.length - 65536))));
        const kv = [[['ფაილი', 'File'], `${file.name} · ${U.size(file.size)}`, 1], [['PDF ვერსია', 'PDF version'], ver], [['ვებისთვის ოპტიმიზებული (Linearized)', 'Fast web view (linearized)'], lin ? tr('კი', 'Yes') : tr('არა', 'No')], [['დაშიფრული', 'Encrypted'], enc ? tr('კი', 'Yes') : tr('არა', 'No')]];
        let js; try { js = await (await PJ()).getDocument({ data: buf.slice(), isEvalSupported: false }).promise; }
        catch (e) { out.innerHTML = ''; if (e && e.name === 'PasswordException') { kv.push([['პაროლი', 'Password'], tr('საჭიროა პაროლი გასახსნელად — დანარჩენი ინფორმაცია დამალულია.', 'A password is required to open it — the rest is hidden.'), 1]); return { kv }; } return E('ფაილი ვერ წაიკითხა — შესაძლოა დაზიანებულია.', 'Could not read the file — it may be damaged.'); }
        try {
          const md = await js.getMetadata().catch(() => ({ info: {} })), inf = md.info || {}, n = js.numPages;
          const dt = s => { const m = /D:(\d{4})(\d{2})?(\d{2})?(\d{2})?(\d{2})?/.exec(s || ''); return m ? `${m[1]}-${m[2] || '01'}-${m[3] || '01'}${m[4] ? ` ${m[4]}:${m[5] || '00'}` : ''}` : s || ''; };
          kv.push([['გვერდები', 'Pages'], String(n), 1]);
          for (const [k, l] of [['Title', ['სათაური', 'Title']], ['Author', ['ავტორი', 'Author']], ['Subject', ['თემა', 'Subject']], ['Keywords', ['საკვანძო სიტყვები', 'Keywords']], ['Creator', ['შემქმნელი პროგრამა', 'Creator']], ['Producer', ['PDF-ის შემქმნელი', 'Producer']]]) if (inf[k]) kv.push([l, String(inf[k])]);
          if (inf.CreationDate) kv.push([['შექმნის თარიღი', 'Created'], dt(inf.CreationDate)]); if (inf.ModDate) kv.push([['შეცვლის თარიღი', 'Modified'], dt(inf.ModDate)]);
          if (inf.IsXFAPresent) kv.push([['XFA ფორმა', 'XFA form'], tr('კი (ბრაუზერში შეიძლება სწორად არ გამოჩნდეს)', 'Yes (may not display correctly in browsers)')]);
          const fo = await js.getFieldObjects().catch(() => null); if (fo) { const all = Object.values(fo).flat(), sig = all.filter(f => f.type === 'signature').length; kv.push([['ფორმის ველები', 'Form fields'], String(Object.keys(fo).length)]); if (sig) kv.push([['ციფრული ხელმოწერის ველები', 'Signature fields'], String(sig)]); } else kv.push([['ფორმის ველები', 'Form fields'], '0']);
          const att = await js.getAttachments().catch(() => null); if (att && Object.keys(att).length) kv.push([['დანართები', 'Attachments'], Object.values(att).map(a => `${a.filename} (${U.size(a.content ? a.content.length : 0)})`).join(', ')]);
          const ol = await js.getOutline().catch(() => null), cnt = o => (o || []).reduce((s, x) => s + 1 + cnt(x.items), 0); kv.push([['სანიშნეები', 'Bookmarks'], String(cnt(ol))]);
          const sizes = new Map(); let links = 0, annots = 0, textPages = 0; const lim = Math.min(n, 300);
          const NAMES = [['A4', 210, 297], ['A3', 297, 420], ['A5', 148, 210], ['Letter', 215.9, 279.4], ['Legal', 215.9, 355.6], ['B5', 176, 250], ['Tabloid', 279.4, 431.8]];
          for (let i = 1; i <= lim; i++) {
            if (i % 10 === 1) U.prog(out, `${i}/${lim}`, i / lim); const p = await js.getPage(i), vp = p.getViewport({ scale: 1 }), w = vp.width / MM, h = vp.height / MM, nm = (NAMES.find(([, a, b]) => (Math.abs(a - w) < 2 && Math.abs(b - h) < 2) || (Math.abs(a - h) < 2 && Math.abs(b - w) < 2)) || [''])[0];
            const key = `${Math.round(w)}×${Math.round(h)} mm${nm ? ' (' + nm + (w > h ? ', ' + tr('ალბომური', 'landscape') : '') + ')' : ''}`; sizes.set(key, (sizes.get(key) || []).concat(i));
            const an = await p.getAnnotations().catch(() => []); annots += an.length; links += an.filter(a => a.subtype === 'Link').length;
            if (i <= 20) { const tc = await p.getTextContent(); if (tc.items.some(t => (t.str || '').trim())) textPages++; } p.cleanup();
          }
          kv.push([['ტექსტის ფენა', 'Text layer'], textPages ? tr(`კი (${textPages}/${Math.min(n, 20)} შემოწმებული გვერდი)`, `Yes (${textPages}/${Math.min(n, 20)} pages checked)`) : tr('არა — სკანირებულია (გამოიყენე PDF OCR)', 'No — scanned (use PDF OCR)')]);
          kv.push([['ბმულები / ანოტაციები', 'Links / annotations'], `${links} / ${annots}${lim < n ? ' (' + tr('პირველი ', 'first ') + lim + ')' : ''}`]);
          const pr = s => { const a = []; let st = s[0], pv = s[0]; for (const v of s.slice(1).concat(Infinity)) { if (v === pv + 1) { pv = v; continue; } a.push(st === pv ? st : `${st}-${pv}`); st = pv = v; } return a.join(', '); };
          const sizeRows = [...sizes].map(([k, v]) => [k, String(v.length), pr(v)]);
          let fontRows = [];
          try {
            const L = await lib(), doc = await L.PDFDocument.load(buf, { ignoreEncryption: true, updateMetadata: false }), PN = L.PDFName.of, fonts = new Map();
            for (const p of doc.getPages().slice(0, 300)) { const res = p.node.Resources(); const fd = res && res.lookup(PN('Font')); if (!fd || !fd.entries) continue; for (const [, ref] of fd.entries()) { const f = doc.context.lookup(ref); if (!f || !f.get) continue; let base = String(f.get(PN('BaseFont')) || '').replace(/^\//, ''), sub = String(f.get(PN('Subtype')) || '').replace(/^\//, ''), desc = f.lookup(PN('FontDescriptor')); if (sub === 'Type0') { const df = f.lookup(PN('DescendantFonts')); const d0 = df && df.get ? doc.context.lookup(df.get(0)) : null; if (d0 && d0.lookup) desc = d0.lookup(PN('FontDescriptor')); } const emb = !!(desc && desc.get && (desc.get(PN('FontFile')) || desc.get(PN('FontFile2')) || desc.get(PN('FontFile3')))) || sub === 'Type3'; const nm = base.replace(/^[A-Z]{6}\+/, ''), sset = /^[A-Z]{6}\+/.test(base); const key = nm + '|' + sub; if (!fonts.has(key)) fonts.set(key, [nm || '(?)', sub, emb ? (sset ? tr('კი (ქვესიმრავლე)', 'Yes (subset)') : tr('კი', 'Yes')) : tr('არა', 'No')]); } }
            fontRows = [...fonts.values()];
          } catch { }
          out.innerHTML = '';
          return [{ kv }, { table: { head: [['გვერდის ზომა', 'Page size'], ['რაოდ.', 'Count'], ['გვერდები', 'Pages']], rows: sizeRows } }, fontRows.length ? { table: { head: [['შრიფტი', 'Font'], ['ტიპი', 'Type'], ['ჩაშენებული', 'Embedded']], rows: fontRows } } : { note: ['შრიფტები ვერ მოიძებნა (სკანირებული ან მხოლოდ სურათები).', 'No fonts found (scanned or images only).'] }];
        } finally { js.destroy(); }
      } },
    { id: 'pdf-compare-text', i: '⚖', n: ['ორი PDF-ის ტექსტის შედარება', 'Compare text of two PDFs'], k: 'compare pdf diff two pdf versions differences contract changes text diff redline track changes shedareba', d: ['პოულობს რა შეიცვალა ორ ვერსიას შორის (ხელშეკრულება, დოკუმენტი): წაშლილი სტრიქონები წითლად, დამატებული მწვანედ, სიტყვების დონეზე. გვერდის ნომრებით.', 'Finds what changed between two versions (contract, document): removed lines in red, added in green, down to words. With page numbers.'], live: false, btn: ['შედარება', 'Compare'], wide: true,
      f: [R(P('a', false, ['ძველი ვერსია (PDF)', 'Old version (PDF)']), P('b', false, ['ახალი ვერსია (PDF)', 'New version (PDF)'])), R(C('ws', ['ინტერვალების იგნორი', 'Ignore whitespace'], true), C('cs', ['რეგისტრის იგნორი', 'Ignore case'])), R(C('word', ['სიტყვების დონეზე', 'Word level'], true), N('ctx', ['კონტექსტი (სტრიქონი)', 'Context (lines)'], 2, 0, 20))],
      run: async ({ a, b, ws, cs, word, ctx }, U2, out) => {
        if (!a || !b) return { note: ['ატვირთე ორივე PDF — ძველი და ახალი.', 'Upload both PDFs — old and new.'] };
        const get = async (f, lab) => { const js = await openJS(f), L2 = []; try { for (let i = 1; i <= js.numPages; i++) { U.prog(out, `${lab} ${i}/${js.numPages}`, i / js.numPages); const p = await js.getPage(i); for (const l of await pageLines(p)) L2.push({ p: i, t: l.t }); p.cleanup(); } } finally { js.destroy(); } return L2; };
        const A2 = await get(a, 'A'), B2 = await get(b, 'B'); if (!A2.length && !B2.length) { out.innerHTML = ''; return E('ტექსტი ვერ მოიძებნა — ორივე სკანირებულია? ჯერ გამოიყენე PDF OCR.', 'No text found — are both scanned? Run PDF OCR first.'); }
        const norm = s => { let v = ws ? s.replace(/\s+/g, ' ').trim() : s; if (cs) v = v.toLowerCase(); return v; };
        const ops = myers(A2.map(l => norm(l.t)), B2.map(l => norm(l.t)), 4000); out.innerHTML = '';
        if (!ops) return E('ფაილები ზედმეტად განსხვავდება შესადარებლად.', 'The files differ too much to compare.');
        const box = U.el('div', { class: 'tbx2-diff' }), C2 = clamp(num(ctx, 2), 0, 20), html = [], txt = []; let add2 = 0, del2 = 0, same = 0, lastShown = -1;
        const show = new Uint8Array(ops.length); ops.forEach((o, i) => { if (o[0] !== '=') for (let j = Math.max(0, i - C2); j <= Math.min(ops.length - 1, i + C2); j++) show[j] = 1; });
        const wd = (x, y) => { const ta = x.split(/(\s+)/), tb = y.split(/(\s+)/), w = myers(ta.map(norm), tb.map(norm), 800); if (!w) return [`<del>${escA(x)}</del>`, `<ins>${escA(y)}</ins>`]; let ra = '', rb = ''; for (const [t, i, j] of w) { if (t === '=') { ra += escA(ta[i]); rb += escA(tb[j]); } else if (t === '-') ra += `<del>${escA(ta[i])}</del>`; else rb += `<ins>${escA(tb[j])}</ins>`; } return [ra, rb]; };
        for (let i = 0; i < ops.length; i++) {
          const [t, ia, ib] = ops[i]; if (t === '=') same++; else if (t === '-') del2++; else add2++;
          if (!show[i]) continue; if (lastShown >= 0 && i - lastShown > 1) { html.push(`<div class="s">⋯ ${i - lastShown - 1} ${tr('უცვლელი სტრიქონი', 'unchanged lines')}</div>`); txt.push('…'); }
          lastShown = i; const pg = t === '+' ? B2[ib].p : A2[ia].p, pl = `${tr('გვ.', 'p.')} ${pg}`;
          if (t === '-' && word && ops[i + 1] && ops[i + 1][0] === '+') { const [ra, rb] = wd(A2[ia].t, B2[ops[i + 1][2]].t); html.push(`<div class="d" title="${pl}">− ${ra}</div><div class="a" title="${tr('გვ.', 'p.')} ${B2[ops[i + 1][2]].p}">+ ${rb}</div>`); txt.push('- ' + A2[ia].t, '+ ' + B2[ops[i + 1][2]].t); add2++; show[i + 1] = 0; i++; lastShown = i; continue; }
          if (t === '=') { html.push(`<div title="${pl}">  ${escA(A2[ia].t)}</div>`); txt.push('  ' + A2[ia].t); }
          else if (t === '-') { html.push(`<div class="d" title="${pl}">− ${escA(A2[ia].t)}</div>`); txt.push(`- [${pl}] ` + A2[ia].t); }
          else { html.push(`<div class="a" title="${pl}">+ ${escA(B2[ib].t)}</div>`); txt.push(`+ [${pl}] ` + B2[ib].t); }
        }
        if (!add2 && !del2) return { note: ['ტექსტი იდენტურია (არჩეული პარამეტრებით).', 'The text is identical (with the chosen options).'] };
        box.innerHTML = html.join(''); const sim = same * 2 / Math.max(1, A2.length + B2.length) * 100;
        return [{ kv: [[['მსგავსება', 'Similarity'], U.fmt(sim, 1) + '%', 1], [['წაშლილი სტრიქონები', 'Removed lines'], String(del2)], [['დამატებული სტრიქონები', 'Added lines'], String(add2)], [['სტრიქონები (ძველი / ახალი)', 'Lines (old / new)'], `${A2.length} / ${B2.length}`]] }, box, fileBtn('pdf-diff.txt', new Blob([txt.join('\n')], { type: 'text/plain' }), tr('განსხვავება .txt', 'Diff .txt'))];
      } },
    { id: 'pdf-form-fill', i: '📝', n: ['PDF ფორმის შევსება (ქართულით)', 'Fill PDF form (with Georgian)'], k: 'fill pdf form fillable fields acroform checkbox dropdown fill out application form flatten georgian formis shevseba', d: ['ატვირთე შესავსები PDF (განაცხადი, ანკეტა) — ველები გამოჩნდება აქ, შეავსებ და ჩამოტვირთავ. ქართული ტექსტიც მუშაობს; „გაბრტყელებისას“ ქართული სურათად ჩაიხატება.', 'Upload a fillable PDF (application, questionnaire) — its fields appear here, fill them and download. Georgian text works; when flattening, Georgian is drawn as an image.'],
      ui: (el, U2, out) => {
        el.innerHTML = `<label class="tb-f">${tr('შესავსები PDF', 'Fillable PDF')}<input type="file" accept="application/pdf,.pdf" class="tb-file"></label><div class="tbx2-form"></div><div class="tb-btns"><label class="tb-hint" style="margin:0;align-self:center"><input type="checkbox" class="flat"> ${tr('გაბრტყელება (ველები აღარ შეიცვლება)', 'Flatten (fields no longer editable)')}</label><button class="tb-btn pri go" disabled>⬇ ${tr('შევსება და ჩამოტვირთვა', 'Fill & download')}</button></div>`;
        const box = el.querySelector('.tbx2-form'), go = el.querySelector('.go'); let buf = null, fname = 'form.pdf', defs = [];
        el.querySelector('.tb-file').onchange = async e => {
          const f = e.target.files[0]; out.innerHTML = ''; box.innerHTML = ''; go.disabled = true; if (!f) return; fname = f.name;
          try {
            const L = await lib(); buf = await U.readBuf(f); const doc = await L.PDFDocument.load(buf, { ignoreEncryption: true }), fields = doc.getForm().getFields(); defs = [];
            if (!fields.length) { out.append(U.el('div', { class: 'tb-err' }, U.esc(tr('ამ PDF-ში შესავსები ველები არ არის. ტექსტის დასამატებლად გამოიყენე „PDF-ზე ხელმოწერა / ტექსტი“.', 'This PDF has no fillable fields. To add text, use "Sign PDF / add text".')))); return; }
            let skipped = 0;
            fields.forEach((fl, i) => {
              const nm = fl.getName(), lab = `<span>${U.esc(nm)}</span>`; let html = '', type = '';
              if (fl instanceof L.PDFTextField) { type = 'text'; const v = fl.getText() || ''; html = fl.isMultiline() ? `<textarea data-i="${i}" rows="3">${U.esc(v)}</textarea>` : `<input data-i="${i}" type="text" value="${U.esc(v)}"${fl.getMaxLength() ? ` maxlength="${fl.getMaxLength()}"` : ''}>`; }
              else if (fl instanceof L.PDFCheckBox) { type = 'check'; html = `<span><input data-i="${i}" type="checkbox"${fl.isChecked() ? ' checked' : ''}> ${tr('მონიშნული', 'Checked')}</span>`; }
              else if (fl instanceof L.PDFRadioGroup) { type = 'radio'; const s = fl.getSelected(); html = `<select data-i="${i}"><option value="">—</option>${fl.getOptions().map(o => `<option${o === s ? ' selected' : ''}>${U.esc(o)}</option>`).join('')}</select>`; }
              else if (fl instanceof L.PDFDropdown) { type = 'drop'; const s = fl.getSelected()[0]; html = `<select data-i="${i}"><option value="">—</option>${fl.getOptions().map(o => `<option${o === s ? ' selected' : ''}>${U.esc(o)}</option>`).join('')}</select>`; }
              else if (fl instanceof L.PDFOptionList) { type = 'list'; const s = fl.getSelected(); html = `<select data-i="${i}" multiple size="${Math.min(5, fl.getOptions().length)}">${fl.getOptions().map(o => `<option${s.includes(o) ? ' selected' : ''}>${U.esc(o)}</option>`).join('')}</select>`; }
              else { skipped++; return; }
              defs.push({ i, type, nm }); box.append(U.el('label', { class: 'tb-f' }, lab + html));
            });
            box.prepend(U.el('p', { class: 'tb-hint' }, U.esc(tr(`${defs.length} ველი${skipped ? `, ${skipped} გამოტოვებული (ღილაკი/ხელმოწერა)` : ''}.`, `${defs.length} fields${skipped ? `, ${skipped} skipped (button/signature)` : ''}.`))));
            go.disabled = !defs.length;
          } catch (er) { out.append(U.el('div', { class: 'tb-err' }, U.esc(tr('PDF ვერ წაიკითხა: ', 'Could not read the PDF: ') + (er.message || er)))); }
        };
        go.onclick = async () => {
          out.innerHTML = '';
          try {
            const L = await lib(), doc = await L.PDFDocument.load(buf, { ignoreEncryption: true }), form = doc.getForm(), fields = form.getFields(), helv = await doc.embedFont(L.StandardFonts.Helvetica), flat = el.querySelector('.flat').checked;
            const latin = s => /^[\x20-\x7e\xa0-\xff\n\r\t]*$/.test(s), uni = [];
            for (const d of defs) {
              const fl = fields[d.i], inp = box.querySelector(`[data-i="${d.i}"]`); if (!inp) continue;
              if (d.type === 'text') { const v = inp.value; fl.setText(v || undefined); if (latin(v)) { try { fl.updateAppearances(helv); } catch { } } else uni.push({ fl, v }); }
              else if (d.type === 'check') inp.checked ? fl.check() : fl.uncheck();
              else if (d.type === 'radio') { if (inp.value) fl.select(inp.value); else fl.clear(); }
              else if (d.type === 'drop') { if (inp.value) fl.select(inp.value); else fl.clear(); try { fl.updateAppearances(helv); } catch { } }
              else if (d.type === 'list') { const s = [...inp.selectedOptions].map(o => o.value); if (s.length) fl.select(s); else fl.clear(); try { fl.updateAppearances(helv); } catch { } }
            }
            if (flat) {
              const pages = doc.getPages();
              for (const { fl, v } of uni) {
                for (const w of fl.acroField.getWidgets()) {
                  const r = w.getRectangle(), pref = w.P(); let pg = pref ? pages.find(p => p.ref === pref) : null; if (!pg) { const wr = doc.context.getObjectRef(w.dict); pg = pages.find(p => { const an = p.node.Annots(); return an && an.asArray().some(x => x === wr); }); } if (!pg || !v) continue;
                  const SC = 4, c = IX.cv(r.width * SC, r.height * SC), x = c.getContext('2d'), fs = Math.min(r.height * 0.68, 11) * SC; x.fillStyle = '#000'; x.font = `${fs}px ${FONT}`; x.textBaseline = 'top';
                  const lines = []; for (const para of v.split('\n')) { let line = ''; for (const wd of para.split(/\s+/)) { const t2 = line ? line + ' ' + wd : wd; if (x.measureText(t2).width > c.width - 4 * SC && line) { lines.push(line); line = wd; } else line = t2; } lines.push(line); }
                  const lh = fs * 1.2, y0 = lines.length === 1 ? (c.height - fs) / 2 : 2 * SC; lines.forEach((l, i) => x.fillText(l, 2 * SC, y0 + i * lh));
                  pg.drawImage(await doc.embedPng(await pngBytes(c)), { x: r.x, y: r.y, width: r.width, height: r.height });
                }
                form.removeField(fl);
              }
              try { form.flatten({ updateFieldAppearances: false }); }
              catch { for (const fl of form.getFields()) { try { if (fl.updateAppearances) fl.updateAppearances(helv); } catch { } } form.flatten({ updateFieldAppearances: false }); }
            } else if (uni.length) form.acroForm.dict.set(L.PDFName.of('NeedAppearances'), L.PDFBool.True);
            const b = new Blob([await doc.save({ updateFieldAppearances: false })], { type: 'application/pdf' });
            out.append(outPdf([{ name: IX.base(fname) + (flat ? '-filled-flat' : '-filled') + '.pdf', blob: b, pages: doc.getPageCount() }]));
            if (uni.length && !flat) out.append(U.el('p', { class: 'tb-hint' }, U.esc(tr('ქართული ტექსტი შენახულია ველში; Adobe Reader და ბრაუზერები თავად დახატავენ. თუ სადმე არ ჩანს — ჩართე „გაბრტყელება“.', 'Georgian text is stored in the field; Adobe Reader and browsers draw it themselves. If it does not show somewhere, turn on "Flatten".'))));
          } catch (er) { out.append(U.el('div', { class: 'tb-err' }, U.esc(er.message || String(er)))); }
        };
      } },
    { id: 'pdf-flatten', i: '🧊', n: ['PDF-ის გაბრტყელება (ფორმები, ანოტაციები)', 'Flatten PDF (forms, annotations)'], k: 'flatten pdf form fields annotations comments lock pdf make non editable print ready flatten gabrtyeleba', d: ['ფორმის ველებს და კომენტარებს აქცევს გვერდის ჩვეულებრივ ნაწილად — აღარ შეიცვლება და ყველგან ერთნაირად ჩანს. „სურათად“ რეჟიმი ყველაფერს ზუსტად აბრტყელებს.', 'Turns form fields and comments into ordinary page content — no longer editable and the same everywhere. "As image" mode flattens everything exactly.'], live: false, btn: ['გაბრტყელება', 'Flatten'],
      f: [P(), R(S('mode', ['რეჟიმი', 'Mode'], [['form', ['ფორმის ველები (ტექსტი რჩება)', 'Form fields (text stays)']], ['raster', ['ყველაფერი, სურათად', 'Everything, as image']]]), S('dpi', ['DPI (სურათისთვის)', 'DPI (image mode)'], ['150', '200', '300'], '200'))],
      run: async ({ file, mode, dpi }, U2, out) => {
        const nd = needP(file); if (nd) return nd;
        if (mode === 'form') {
          const doc = await openLib(file), form = doc.getForm(), n = form.getFields().length; if (!n) return { note: ['ამ PDF-ში ფორმის ველები არ არის. კომენტარების გასაბრტყელებლად აირჩიე „სურათად“.', 'This PDF has no form fields. To flatten comments choose "As image".'] };
          let warn = false; try { form.flatten(); } catch { warn = true; form.flatten({ updateFieldAppearances: false }); }
          return [outPdf([await save(doc, pdfName(file, '-flat'), { updateFieldAppearances: false })]), { note: warn ? ['ზოგიერთ ველს არალათინური ტექსტი ჰქონდა და შეიძლება არ გამოჩნდეს — ასეთ შემთხვევაში აირჩიე „სურათად“.', 'Some fields had non-Latin text and may not show — in that case choose "As image".'] : [`გაბრტყელდა ${n} ველი.`, `Flattened ${n} fields.`] }];
        }
        const L = await lib(), pj = await PJ(), js = await openJS(file), doc = await L.PDFDocument.create(), sc = (+dpi || 200) / 72, AM = pj.AnnotationMode || {};
        try { for (let i = 1; i <= js.numPages; i++) { U.prog(out, `${i}/${js.numPages}`, i / js.numPages); const p = await js.getPage(i), v1 = p.getViewport({ scale: 1 }), c = await render(p, sc, AM.ENABLE_STORAGE ?? AM.ENABLE), img = await doc.embedJpg(await jpgBytes(c, 0.88)); doc.addPage([v1.width, v1.height]).drawImage(img, { x: 0, y: 0, width: v1.width, height: v1.height }); p.cleanup(); } } finally { js.destroy(); }
        out.innerHTML = ''; return [outPdf([await save(doc, pdfName(file, '-flat'))]), { note: ['გვერდები სურათადაა — ტექსტი აღარ მოინიშნება (საჭიროებისას გამოიყენე PDF OCR).', 'Pages are images now — text is no longer selectable (use PDF OCR if needed).'] }];
      } },
    /* ---------- Office / e-book documents ---------- */
    { id: 'docx-to-pdf', i: '📘', n: ['Word (DOCX) → PDF', 'Word (DOCX) → PDF'], k: 'docx to pdf word to pdf convert word document pdf doc print georgian word pdf-ad', d: ['Word-ის ფაილი PDF-ად: სათაურები, სიები, ცხრილები, სურათები, მუქი/დახრილი ტექსტი, ბმულები. ბეჭდვის ფანჯრით ინახება, ტექსტი მოსანიშნი რჩება და ქართული სწორად ჩანს. რთული დიზაინი შეიძლება გამარტივდეს.', 'A Word file to PDF: headings, lists, tables, images, bold/italic text, links. Saved through the print dialog, so text stays selectable and Georgian displays correctly. Complex layouts may be simplified.'], live: false, btn: ['გადახედვა', 'Preview'], wide: true,
      f: [DF('file', ['Word ფაილი (.docx)', 'Word file (.docx)'], '.docx,application/vnd.openxmlformats-officedocument.wordprocessingml.document'), ...PRINT_F],
      run: async o => {
        const nd = needD(o.file, 'ატვირთე .docx ფაილი', 'Upload a .docx file'); if (nd) return nd; if (/\.doc$/i.test(o.file.name)) return E('ძველი .doc ფორმატი არ არის მხარდაჭერილი — შეინახე Word-ში .docx-ად.', 'The old .doc format is not supported — save it as .docx in Word.');
        const m = await docx(o.file, true); return printView(printDoc(blocksHTML(m.blocks), m.title, o, '.dx-c{text-align:center}.dx-r{text-align:right}.dx-j{text-align:justify}p{margin:0 0 .5em}'), m.title);
      } },
    { id: 'docx-to-text', i: '📄', n: ['Word (DOCX) → ტექსტი / Markdown / HTML', 'Word (DOCX) → text / Markdown / HTML'], k: 'docx to text word to text markdown html extract text from word convert docx md txt teqsti', d: ['ამოიღე Word-ის ტექსტი სუფთა სახით: ჩვეულებრივი ტექსტი, Markdown (სათაურები, სიები, ცხრილები) ან HTML.', 'Extract the text of a Word file cleanly: plain text, Markdown (headings, lists, tables) or HTML.'], live: false, btn: ['ამოღება', 'Extract'],
      f: [DF('file', ['Word ფაილი (.docx)', 'Word file (.docx)'], '.docx'), S('fmt', ['ფორმატი', 'Format'], [['txt', ['ტექსტი', 'Plain text']], ['md', 'Markdown'], ['html', 'HTML']])],
      run: async ({ file, fmt }) => {
        const nd = needD(file, 'ატვირთე .docx ფაილი', 'Upload a .docx file'); if (nd) return nd; const m = await docx(file, fmt === 'html');
        const s = fmt === 'md' ? blocksMD(m.blocks) : fmt === 'html' ? blocksHTML(m.blocks) : blocksText(m.blocks);
        return [fileBtn(IX.base(file.name) + '.' + fmt, new Blob([s], { type: 'text/plain' })), s.length > 300000 ? s.slice(0, 300000) + '\n…' : s];
      } },
    { id: 'pptx-to-text', i: '📽', n: ['PowerPoint (PPTX) → ტექსტი / Markdown', 'PowerPoint (PPTX) → text / Markdown'], k: 'pptx to text powerpoint extract text slides notes speaker notes markdown outline presentation prezentacia', d: ['სლაიდების ტექსტი სწორი რიგით: სათაურები, პუნქტები დონეებით, ცხრილები და მომხსენებლის შენიშვნები. Markdown ან ტექსტი.', 'The text of the slides in order: titles, bullets with levels, tables and speaker notes. Markdown or plain text.'], live: false, btn: ['ამოღება', 'Extract'],
      f: [DF('file', ['PowerPoint ფაილი (.pptx)', 'PowerPoint file (.pptx)'], '.pptx'), R(S('fmt', ['ფორმატი', 'Format'], [['md', 'Markdown'], ['txt', ['ტექსტი', 'Plain text']]]), C('notes', ['მომხსენებლის შენიშვნები', 'Speaker notes'], true))],
      run: async ({ file, fmt, notes }) => {
        const nd = needD(file, 'ატვირთე .pptx ფაილი', 'Upload a .pptx file'); if (nd) return nd; const z = await zipOpen(file), pres = await zText(z, 'ppt/presentation.xml'); if (!pres) return E('ეს არ არის .pptx ფაილი.', 'This is not a .pptx file.');
        const pr = await rels(z, 'ppt/presentation.xml'), ids = deep(xml(pres), 'sldId').map(s => rid(s)).filter(id => pr[id]).map(id => pr[id].p), md = fmt === 'md', outL = [];
        const para = p => { const lv = +(attr(kid(p, 'pPr'), 'lvl') || 0); let t = ''; for (const c of kids(p)) { if (c.localName === 'r' || c.localName === 'fld') t += deep(c, 't').map(e => e.textContent).join(''); else if (c.localName === 'br') t += ' '; } return { lv, t: t.trim() }; };
        const shapes = (node, acc) => { for (const c of kids(node)) { if (c.localName === 'sp') { const ph = deep(c, 'ph')[0], typ = attr(ph, 'type') || '', tb = kid(c, 'txBody'); if (!tb) continue; acc.push({ title: typ === 'title' || typ === 'ctrTitle', sub: typ === 'subTitle', ps: kids(tb, 'p').map(para).filter(p => p.t) }); } else if (c.localName === 'grpSp') shapes(c, acc); else if (c.localName === 'graphicFrame') { const tbl = deep(c, 'tbl')[0]; if (tbl) acc.push({ table: kids(tbl, 'tr').map(tr2 => kids(tr2, 'tc').map(tc => deep(tc, 'p').map(p => para(p).t).filter(Boolean).join(' '))) }); } else if (c.localName === 'AlternateContent') { const ch = kid(c, 'Choice'); if (ch) shapes(ch, acc); } } return acc; };
        for (const [i, p] of ids.entries()) {
          const s = await zText(z, p); if (!s) continue; const doc = xml(s), acc = shapes(deep(doc, 'spTree')[0], []), title = (acc.find(a => a.title) || { ps: [] }).ps.map(x => x.t).join(' ');
          outL.push(md ? `## ${i + 1}. ${title || tr('სლაიდი', 'Slide')}` : `— ${tr('სლაიდი', 'Slide')} ${i + 1}${title ? ': ' + title : ''} —`);
          for (const a of acc) { if (a.title) continue; if (a.table) { if (md && a.table.length) { const w = Math.max(...a.table.map(r => r.length)), row = r => '| ' + Array.from({ length: w }, (_, j) => (r[j] || '').replace(/\|/g, '\\|')).join(' | ') + ' |'; outL.push('', row(a.table[0]), '|' + ' --- |'.repeat(w), ...a.table.slice(1).map(row), ''); } else outL.push(...a.table.map(r => r.join('\t'))); continue; } for (const q of a.ps) outL.push(a.sub ? (md ? `*${q.t}*` : q.t) : (md ? '  '.repeat(q.lv) + '- ' + q.t : '  '.repeat(q.lv) + '• ' + q.t)); }
          if (notes) { const sr = await rels(z, p), nr = Object.values(sr).find(r => /notesSlide$/.test(r.type)); if (nr) { const ns = await zText(z, nr.p); if (ns) { const nd2 = xml(ns), body = deep(nd2, 'sp').filter(sp => attr(deep(sp, 'ph')[0], 'type') === 'body').flatMap(sp => deep(sp, 'p').map(pp => para(pp).t)).filter(Boolean); if (body.length) outL.push('', md ? '> ' + tr('შენიშვნები', 'Notes') + ': ' + body.join(' ') : '[' + tr('შენიშვნები', 'Notes') + '] ' + body.join(' ')); } } }
          outL.push('');
        }
        const t = outL.join('\n').replace(/\n{3,}/g, '\n\n').trim(); if (!t) return E('სლაიდებში ტექსტი ვერ მოიძებნა.', 'No text found in the slides.');
        return [fileBtn(IX.base(file.name) + '.' + fmt, new Blob([t], { type: 'text/plain' })), { note: [`${ids.length} სლაიდი.`, `${ids.length} slides.`] }, t];
      } },
    { id: 'epub-to-text', i: '📚', n: ['EPUB → ტექსტი / PDF', 'EPUB → text / PDF'], k: 'epub to text epub to pdf ebook convert e-book read extract chapters book wigni', d: ['ელ. წიგნი (EPUB) → სუფთა ტექსტი თავების მიხედვით, ან ლამაზად აწყობილი გვერდები სურათებით, PDF-ად შესანახად.', 'An e-book (EPUB) → clean text by chapters, or nicely laid-out pages with images to save as PDF.'], live: false, btn: ['გარდაქმნა', 'Convert'], wide: true,
      f: [DF('file', ['EPUB ფაილი', 'EPUB file'], '.epub,application/epub+zip'), S('mode', ['შედეგი', 'Result'], [['txt', ['ტექსტი (.txt)', 'Text (.txt)']], ['pdf', ['გვერდები → PDF (ბეჭდვით)', 'Pages → PDF (via print)']]]), ...PRINT_F],
      run: async o => {
        const nd = needD(o.file, 'ატვირთე .epub ფაილი', 'Upload an .epub file'); if (nd) return nd; const z = await zipOpen(o.file), ct = await zText(z, 'META-INF/container.xml'); if (!ct) return E('ეს არ არის EPUB ფაილი.', 'This is not an EPUB file.');
        if (z.file('META-INF/encryption.xml') && /EncryptedData/.test(await zText(z, 'META-INF/encryption.xml'))) return E('წიგნი DRM-ით არის დაცული — ვერ გაიხსნება.', 'The book is DRM-protected — it cannot be opened.');
        const opfP = attr(deep(xml(ct), 'rootfile')[0], 'full-path'), opf = xml(await zText(z, opfP) || '<x/>'), man = {}; for (const it of deep(opf, 'item')) man[attr(it, 'id')] = { href: relPath(opfP, decodeURIComponent(attr(it, 'href') || '')), mt: attr(it, 'media-type') || '' };
        const title = (deep(opf, 'title')[0] || {}).textContent || IX.base(o.file.name), spine = deep(opf, 'itemref').map(r => man[attr(r, 'idref')]).filter(x => x && /html|xml/.test(x.mt)), parts = [];
        for (const [i, it] of spine.entries()) {
          const s = await zText(z, it.href); if (!s) continue; let d = new DOMParser().parseFromString(s, 'application/xhtml+xml'); if (d.querySelector('parsererror')) d = new DOMParser().parseFromString(s, 'text/html'); const b = d.body || d.documentElement; if (!b) continue;
          if (o.mode === 'txt') { const blk = /^(p|div|h[1-6]|li|blockquote|pre|tr|section|article|br|dt|dd|figcaption)$/i, acc = []; let cur = ''; const walk = n => { for (const c of n.childNodes) { if (c.nodeType === 3) cur += c.nodeValue.replace(/\s+/g, ' '); else if (c.nodeType === 1) { const tg = c.localName; if (/^(script|style|head)$/i.test(tg)) continue; if (blk.test(tg)) { if (cur.trim()) acc.push(cur.trim()); cur = ''; walk(c); if (cur.trim()) acc.push(cur.trim()); cur = ''; } else walk(c); } } }; walk(b); if (cur.trim()) acc.push(cur.trim()); if (acc.length) parts.push(acc.join('\n\n')); }
          else { sanitize(b); b.querySelectorAll('style').forEach(e => e.remove()); for (const im of [...b.querySelectorAll('img, image')]) { const at = im.localName === 'image' ? [...im.attributes].find(a => a.localName === 'href') : im.getAttributeNode('src'); if (!at) continue; const du = await zDataURL(z, relPath(it.href, decodeURIComponent(at.value))); if (im.localName === 'image') { const ni = d.createElement('img'); ni.setAttribute('src', du); (im.closest('svg') || im).replaceWith(ni); } else im.setAttribute('src', du); } b.querySelectorAll('a[href]').forEach(a => { if (!/^https?:/i.test(a.getAttribute('href'))) a.removeAttribute('href'); }); parts.push(`<section${i ? ' style="page-break-before:always;break-before:page"' : ''}>${b.innerHTML}</section>`); }
        }
        if (!parts.length) return E('წიგნში ტექსტი ვერ მოიძებნა.', 'No text found in the book.');
        if (o.mode === 'txt') { const t = parts.join('\n\n* * *\n\n'); return [fileBtn(IX.base(o.file.name) + '.txt', new Blob([t], { type: 'text/plain' })), { note: [`${spine.length} თავი/ფაილი, ${U.fmt(t.length, 0)} სიმბოლო.`, `${spine.length} chapters/files, ${U.fmt(t.length, 0)} characters.`] }, t.length > 200000 ? t.slice(0, 200000) + '\n…' : t]; }
        return printView(printDoc(`<h1 style="text-align:center;margin-top:30%">${escA(title)}</h1><div class="pb"></div>` + parts.join(''), title, o, 'p{margin:0 0 .6em;text-align:justify}img{display:block;margin:.5em auto}'), title);
      } },
    { id: 'md-to-pdf', i: 'Ⓜ', n: ['Markdown → PDF', 'Markdown → PDF'], k: 'markdown to pdf md to pdf readme notes convert print document github markdown georgian', d: ['დაწერე ან ჩასვი Markdown (სათაურები, სიები, ცხრილები, კოდი) და ნახე ლამაზი გვერდი; შეინახე PDF-ად ბეჭდვის ფანჯრით — ტექსტი მოსანიშნია, ქართული სწორად ჩანს.', 'Write or paste Markdown (headings, lists, tables, code) and see a neat page; save as PDF via the print dialog — text stays selectable, Georgian displays correctly.'],
      ui: (el, U2, out) => {
        el.innerHTML = `<label class="tb-f">${tr('.md ფაილი (არასავალდებულო)', '.md file (optional)')}<input type="file" accept=".md,.markdown,.txt,text/markdown,text/plain" class="tb-file"></label><label class="tb-f">Markdown<textarea class="src" rows="12" style="font-family:var(--mono)"># ჩემი დოკუმენტი\n\nეს არის **Markdown** ტექსტი — ქართული და *English* ერთად.\n\n## სია\n\n- პირველი პუნქტი\n- მეორე პუნქტი\n\n| სახელი | ფასი |\n| --- | --- |\n| ყავა | 5 ₾ |\n| ჩაი | 3 ₾ |\n\n> ციტატა\n\n\`\`\`js\nconsole.log('გამარჯობა');\n\`\`\`</textarea></label>${printCtl()}`;
        const src = el.querySelector('.src'); let tm = 0, alive = true;
        const go = async () => { try { await U.lib('marked'); if (!alive) return; const raw = window.marked.parse(src.value || ''), d = new DOMParser().parseFromString(`<body>${raw}</body>`, 'text/html'); sanitize(d.body); const o = readPrint(el), title = (src.value.match(/^#\s+(.+)$/m) || [, 'document'])[1].trim(); out.innerHTML = ''; out.append(printView(printDoc(d.body.innerHTML, title, o), title)); } catch (e) { out.innerHTML = ''; out.append(U.el('div', { class: 'tb-err' }, U.esc(e.message || String(e)))); } };
        const sched = () => { clearTimeout(tm); tm = setTimeout(go, 400); };
        el.querySelector('.tb-file').onchange = async e => { const f = e.target.files[0]; if (f) { src.value = await U.readText(f); go(); } };
        el.addEventListener('input', sched); el.addEventListener('change', e => { if (!e.target.classList.contains('tb-file')) sched(); }); go();
        return () => { alive = false; clearTimeout(tm); };
      } },
    { id: 'html-to-pdf', i: '🌐', n: ['HTML → PDF', 'HTML → PDF'], k: 'html to pdf web page to pdf convert html file print invoice template save html as pdf', d: ['ატვირთე .html ფაილი ან ჩასვი HTML კოდი (ინვოისი, შაბლონი, წერილი) — ნახე და შეინახე PDF-ად. სკრიპტები არ ეშვება; გარე სურათები/სტილები შეიძლება არ ჩაიტვირთოს.', 'Upload an .html file or paste HTML code (invoice, template, letter) — preview it and save as PDF. Scripts do not run; external images/styles may not load.'],
      ui: (el, U2, out) => {
        el.innerHTML = `<label class="tb-f">${tr('.html ფაილი', '.html file')}<input type="file" accept=".html,.htm,text/html" class="tb-file"></label><label class="tb-f">${tr('ან HTML კოდი', 'or HTML code')}<textarea class="src" rows="10" style="font-family:var(--mono)"><h1 style="color:#4338ca">ინვოისი № 001</h1>\n<p>თარიღი: 2026-01-15</p>\n<table><tr><th>მომსახურება</th><th>თანხა</th></tr><tr><td>ვებგვერდის დიზაინი</td><td>1 200 ₾</td></tr></table></textarea></label>${printCtl(true)}`;
        const src = el.querySelector('.src'); let tm = 0;
        const go = () => { try { const s = src.value || '', o = readPrint(el), keep = el.querySelector('.keep').checked, d = new DOMParser().parseFromString(s, 'text/html'); sanitize(d.documentElement); const title = (d.title || 'document').trim(); let html; if (keep && /<html[\s>]/i.test(s)) { const stl = d.createElement('style'); stl.textContent = `@page{size:${o.psize} ${o.orient};margin:${o.margin}mm}html{-webkit-print-color-adjust:exact;print-color-adjust:exact}`; d.head.prepend(stl); if (!d.querySelector('meta[charset]')) { const m = d.createElement('meta'); m.setAttribute('charset', 'utf-8'); d.head.prepend(m); } html = '<!DOCTYPE html>' + d.documentElement.outerHTML; } else html = printDoc((d.head ? [...d.head.querySelectorAll('style')].map(x => x.outerHTML).join('') : '') + d.body.innerHTML, title, o); out.innerHTML = ''; out.append(printView(html, title)); } catch (e) { out.innerHTML = ''; out.append(U.el('div', { class: 'tb-err' }, U.esc(e.message || String(e)))); } };
        const sched = () => { clearTimeout(tm); tm = setTimeout(go, 400); };
        el.querySelector('.tb-file').onchange = async e => { const f = e.target.files[0]; if (f) { src.value = await U.readText(f); go(); } };
        el.addEventListener('input', sched); el.addEventListener('change', e => { if (!e.target.classList.contains('tb-file')) sched(); }); go();
        return () => clearTimeout(tm);
      } },
    { id: 'xlsx-to-pdf', i: '📊', n: ['Excel (XLSX / CSV) → PDF', 'Excel (XLSX / CSV) → PDF'], k: 'xlsx to pdf excel to pdf csv to pdf spreadsheet table print convert sheet cxrili', d: ['Excel-ის ფურცელი ან CSV → სუფთა ცხრილი PDF-ად: გაერთიანებული უჯრები, თარიღები, პროცენტები, სათაურის სტრიქონი ყოველ გვერდზე. ფორმულების მხოლოდ შენახული შედეგი ჩანს.', 'An Excel sheet or CSV → a clean table as PDF: merged cells, dates, percentages, header row on every page. Only saved formula results are shown.'], live: false, btn: ['გადახედვა', 'Preview'], wide: true,
      f: [DF('file', ['Excel ან CSV ფაილი', 'Excel or CSV file'], '.xlsx,.xlsm,.csv,.tsv,.txt'), R(S('which', ['ფურცლები', 'Sheets'], [['first', ['პირველი', 'First']], ['all', ['ყველა', 'All']]]), C('head', ['პირველი სტრიქონი — სათაური', 'First row is a header'], true)), R(C('lab', ['სვეტების ასოები და სტრიქონების ნომრები', 'Column letters & row numbers']), C('grid', ['ბადის ხაზები', 'Grid lines'], true)), R(S('psize', ['ქაღალდი', 'Paper'], [['A4', 'A4'], ['A3', 'A3'], ['Letter', 'Letter']]), S('orient', ['ორიენტაცია', 'Orientation'], [['landscape', ['ალბომური', 'Landscape']], ['portrait', ['წიგნისებრი', 'Portrait']]])), R(N('margin', ['დაშორება (მმ)', 'Margin (mm)'], 10, 0, 40), N('fsz', ['შრიფტი (pt)', 'Font (pt)'], 9, 5, 16))],
      run: async o => {
        const nd = needD(o.file, 'ატვირთე .xlsx ან .csv ფაილი', 'Upload an .xlsx or .csv file'); if (nd) return nd; const f = o.file; let sheets;
        if (/\.(csv|tsv|txt)$/i.test(f.name)) sheets = [{ name: IX.base(f.name), rows: csv(await U.readText(f)), merges: [] }];
        else if (/\.xls$/i.test(f.name)) return E('ძველი .xls ფორმატი არ არის მხარდაჭერილი — შეინახე .xlsx-ად.', 'The old .xls format is not supported — save it as .xlsx.');
        else sheets = await xlsx(f, o.which === 'all');
        const col = i => { let s = ''; i++; while (i) { const m = (i - 1) % 26; s = String.fromCharCode(65 + m) + s; i = (i - m - 1) / 26; } return s; };
        const parts = sheets.filter(s => s.rows.length).map((s, si) => {
          const W = Math.max(...s.rows.map(r => r.length)), skip = new Set(), span = {};
          for (const m of s.merges) { span[m.r0 + ',' + m.c0] = [m.r1 - m.r0 + 1, m.c1 - m.c0 + 1]; for (let r = m.r0; r <= m.r1; r++) for (let c = m.c0; c <= m.c1; c++) if (r !== m.r0 || c !== m.c0) skip.add(r + ',' + c); }
          const tr2 = (r, ri, tag) => `<tr>${o.lab ? `<th class="rn">${ri + 1}</th>` : ''}${Array.from({ length: W }, (_, c) => { if (skip.has(ri + ',' + c)) return ''; const sp = span[ri + ',' + c], v = r[c]; const cell = v && typeof v === 'object' ? v : { v: v ?? '' }; return `<${tag}${sp ? `${sp[0] > 1 ? ` rowspan="${sp[0]}"` : ''}${sp[1] > 1 ? ` colspan="${sp[1]}"` : ''}` : ''}${cell.n ? ' class="n"' : ''}>${escA(cell.v)}</${tag}>`; }).join('')}</tr>`;
          const rows = s.rows, h = o.head && rows.length > 1;
          return `${sheets.length > 1 ? `<h3${si ? ' style="page-break-before:always;break-before:page"' : ''}>${escA(s.name)}</h3>` : ''}<table>${o.lab ? `<thead><tr><th class="rn"></th>${Array.from({ length: W }, (_, c) => `<th class="rn">${col(c)}</th>`).join('')}</tr>${h ? tr2(rows[0], 0, 'th') : ''}</thead>` : h ? `<thead>${tr2(rows[0], 0, 'th')}</thead>` : ''}<tbody>${rows.slice(h ? 1 : 0).map((r, i) => tr2(r, i + (h ? 1 : 0), 'td')).join('')}</tbody></table>`;
        });
        if (!parts.length) return E('ფურცელი ცარიელია.', 'The sheet is empty.');
        const title = IX.base(f.name);
        return printView(printDoc(parts.join(''), title, o, `table{width:100%;font-size:1em}td,th{padding:2px 5px;${o.grid ? '' : 'border-color:transparent;'}}td.n{text-align:right;white-space:nowrap}th.rn{background:#e8e8e8;color:#555;font-weight:400;text-align:center}thead{display:table-header-group}h3{margin:0 0 6px}`), title);
      } },
    { id: 'pdf-to-docx', i: '📝', n: ['PDF → Word (DOCX)', 'PDF → Word (DOCX)'], k: 'pdf to word pdf to docx convert pdf editable word document extract text docx georgian pdf-dan word', d: ['PDF-ის ტექსტი რედაქტირებად Word ფაილად: აბზაცები, სათაურები (ზომით ამოცნობილი), გვერდების გაყოფა, გადატანილი სიტყვების გაერთიანება. დიზაინი, სურათები და ცხრილები არ გადადის — მხოლოდ ტექსტი.', 'The text of a PDF as an editable Word file: paragraphs, headings (detected by size), page breaks, re-joined hyphenated words. Layout, images and tables are not kept — text only.'], live: false, btn: ['DOCX-ის შექმნა', 'Make DOCX'],
      f: [P(), R(S('font', ['შრიფტი Word-ში', 'Font in Word'], ['Sylfaen', 'Arial', 'Calibri', 'Times New Roman', 'Noto Sans Georgian']), C('pb', ['გვერდების გაყოფა', 'Page breaks'], true))],
      run: async ({ file, font, pb }, U2, out) => {
        const nd = needP(file); if (nd) return nd; const js = await openJS(file), pages = [];
        try { for (let i = 1; i <= js.numPages; i++) { U.prog(out, `${i}/${js.numPages}`, i / js.numPages); const p = await js.getPage(i); pages.push(await pageLines(p)); p.cleanup(); } } finally { js.destroy(); }
        const all = pages.flat(); if (!all.length) { out.innerHTML = ''; return E('PDF-ში ტექსტი არ არის (სკანირებულია). ჯერ გამოიყენე „PDF OCR“.', 'The PDF has no text (it is scanned). Run "PDF OCR" first.'); }
        const hs = all.map(l => l.h).sort((a, b) => a - b), med = hs[Math.floor(hs.length / 2)] || 10, X = s => String(s).replace(/[^\x09\x0a\x0d\x20-\ud7ff\ue000-\ufffd\u{10000}-\u{10ffff}]/gu, '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
        const fnt = escA(font || 'Sylfaen'), rf = `<w:rFonts w:ascii="${fnt}" w:hAnsi="${fnt}" w:cs="${fnt}" w:eastAsia="${fnt}"/>`, P2 = [];
        let paras = 0;
        pages.forEach((ls, pi) => {
          const ps = []; let cur = null;
          for (const [i, l] of ls.entries()) { const big = l.h > med * 1.25, prev = ls[i - 1], gap = prev ? prev.y - l.y : 0, newP = !cur || big !== cur.big || gap > Math.max(l.h, prev.h) * 1.75 || Math.abs(l.h - prev.h) > med * 0.2 || (/[.!?:;»"]$/.test(cur.t) && l.x > prev.x + l.h * 0.8);
            if (newP) { cur = { t: l.t, big, h: l.h }; ps.push(cur); } else cur.t = /[\p{L}]-$/u.test(cur.t) && /^\p{Ll}/u.test(l.t) ? cur.t.slice(0, -1) + l.t : cur.t + ' ' + l.t; }
          for (const p of ps) { paras++; const lvl = p.big ? (p.h > med * 1.7 ? 32 : 28) : 22; P2.push(`<w:p><w:pPr>${p.big ? '<w:keepNext/><w:spacing w:before="240" w:after="120"/>' : '<w:spacing w:after="120"/>'}</w:pPr><w:r><w:rPr>${rf}${p.big ? '<w:b/>' : ''}<w:sz w:val="${lvl}"/><w:szCs w:val="${lvl}"/></w:rPr><w:t xml:space="preserve">${X(p.t)}</w:t></w:r></w:p>`); }
          if (pb && pi < pages.length - 1) P2.push('<w:p><w:r><w:br w:type="page"/></w:r></w:p>');
        });
        await U.lib('jszip'); const z = new window.JSZip();
        z.file('[Content_Types].xml', '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/></Types>');
        z.file('_rels/.rels', '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/></Relationships>');
        z.file('word/document.xml', `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:body>${P2.join('')}<w:sectPr><w:pgSz w:w="11906" w:h="16838"/><w:pgMar w:top="1134" w:right="1134" w:bottom="1134" w:left="1134" w:header="708" w:footer="708" w:gutter="0"/></w:sectPr></w:body></w:document>`);
        const blob = await z.generateAsync({ type: 'blob', mimeType: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document', compression: 'DEFLATE' }); out.innerHTML = '';
        return [fileBtn(IX.base(file.name) + '.docx', blob), { note: [`${pages.length} გვერდი, ${paras} აბზაცი. მხოლოდ ტექსტი გადადის — დიზაინი, სურათები და ცხრილები არა.`, `${pages.length} pages, ${paras} paragraphs. Only text is transferred — not layout, images or tables.`] }];
      } },
  ]);
})();
