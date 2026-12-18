/* PromptCraft Toolbox: PDF tools (our own code).
   Libraries (lazy): pdf-lib (MIT), PDF.js (Apache-2.0), JSZip (MIT), tesseract.js (Apache-2.0). See vendor/tbx/LICENSES.txt.
   Georgian text is drawn on a canvas and embedded as an image, so it shows correctly without embedding a font. */
(() => {
  const { cat, add, U } = window.TBX;
  const IX = window.TBX.IX;
  const N = (k, l, v, min, max, step) => ({ k, t: 'n', l, v, min, max, step });
  const S = (k, l, o, v) => ({ k, t: 'sel', l, o, v: v ?? (Array.isArray(o[0]) ? o[0][0] : o[0]) });
  const C = (k, l, v = false) => ({ k, t: 'chk', l, v });
  const I = (k, l, v = '', ph) => ({ k, t: 's', l, v, ph });
  const A = (k, l, v = '', h) => ({ k, t: 'a', l, v, h });
  const K = (k, l, v) => ({ k, t: 'color', l, v });
  const RG = (k, l, v, min, max, step) => ({ k, t: 'range', l, v, min, max, step });
  const R = (...f) => ({ t: 'row', f });
  const P = (k = 'file', multi = false, l = multi ? ['PDF ფაილები', 'PDF files'] : ['PDF ფაილი', 'PDF file']) => ({ k, t: 'file', l, accept: 'application/pdf,.pdf', multi });
  const tr = U.tr;
  cat('pdf', '📄', ['PDF ხელსაწყოები', 'PDF tools'], 21);

  const lib = async () => { await U.lib('pdflib'); return window.PDFLib; };
  let pdfjs = null;
  async function PJ() {
    if (pdfjs) return pdfjs; pdfjs = await U.mod('vendor/tbx/pdfjs/pdf.min.mjs');
    pdfjs.GlobalWorkerOptions.workerPort = new Worker(await U.modURL('vendor/tbx/pdfjs/pdf.worker.min.mjs'), { type: 'module' });
    return pdfjs;
  }
  const openJS = async f => (await PJ()).getDocument({ data: new Uint8Array(await U.readBuf(f)), isEvalSupported: false }).promise;
  const openLib = async (f, opt = {}) => (await lib()).PDFDocument.load(await U.readBuf(f), { ignoreEncryption: true, ...opt });
  const need = f => (!f || (Array.isArray(f) && !f.length)) ? { note: ['ატვირთე PDF — ფაილი შენს ბრაუზერში მუშავდება და არსად იგზავნება.', 'Upload a PDF — it is processed in your browser and sent nowhere.'] } : null;
  const save = async (doc, name) => { const b = new Blob([await doc.save()], { type: 'application/pdf' }); return { name, blob: b }; };
  const outPdf = (items, zipName = 'pdf.zip') => {
    const w = U.el('div', { class: 'tb-list' });
    for (const it of items) { const d = U.el('div'); d.innerHTML = `<span>📄 ${U.esc(it.name)}${it.pages ? ` · ${it.pages} ${tr('გვ.', 'pp')}` : ''}</span><span style="flex:0 0 auto;color:var(--muted)">${U.size(it.blob.size)}${it.before ? ` (${it.blob.size < it.before ? '−' : '+'}${Math.abs(Math.round((1 - it.blob.size / it.before) * 100))}%)` : ''}</span><button class="tb-btn pri">⬇</button>`; d.querySelector('button').onclick = () => U.dl(it.name, it.blob); w.append(d); }
    if (items.length > 1) { const b = U.el('div', { class: 'tb-btns' }, `<button class="tb-btn pri">⬇ ZIP (${items.length})</button>`); b.firstChild.onclick = () => U.zip(items, zipName); const o = U.el('div'); o.append(w, b); return o; }
    return w;
  };
  /* "1-3, 5, 8-" -> [0,1,2,4,7,8,...] (0-based, in order, valid only) */
  const ranges = (s, n) => { const out = []; for (const part of String(s || '').split(/[,;\s]+/).filter(Boolean)) { const m = /^(\d*)\s*[-–]\s*(\d*)$/.exec(part); if (m) { const a = m[1] ? +m[1] : 1, b = m[2] ? +m[2] : n; for (let i = a; i <= b; i++) if (i >= 1 && i <= n) out.push(i - 1); } else if (/^\d+$/.test(part) && +part >= 1 && +part <= n) out.push(+part - 1); } return out; };
  const groups = (s, n) => String(s || '').split(/[;\n]+/).map(g => ranges(g, n)).filter(g => g.length);
  async function render(page, scale) { const vp = page.getViewport({ scale }), c = IX.cv(vp.width, vp.height), x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); await page.render({ canvasContext: x, viewport: vp }).promise; return c; }
  /* text (any script, incl. Georgian) drawn to a PNG for embedding */
  function textPNG(text, px, color, weight = 700) { const m = IX.cv(10, 10).getContext('2d'); const font = `${weight} ${px}px 'Noto Sans Georgian', 'FiraGO', Inter, Arial, sans-serif`; m.font = font; const lines = String(text).split('\n'), w = Math.max(...lines.map(l => m.measureText(l).width)) + px * 0.4, h = lines.length * px * 1.25 + px * 0.3, c = IX.cv(w, h), x = c.getContext('2d'); x.font = font; x.fillStyle = color; x.textBaseline = 'top'; lines.forEach((l, i) => x.fillText(l, px * 0.2, px * 0.15 + i * px * 1.25)); return c; }
  const pngBytes = async c => new Uint8Array(await (await IX.blob(c, 'png')).arrayBuffer());
  const jpgBytes = async (c, q = 0.85) => new Uint8Array(await (await IX.blob(c, 'jpg', q)).arrayBuffer());
  const SIZES = { a4: [595.28, 841.89], letter: [612, 792], a5: [419.53, 595.28], a3: [841.89, 1190.55] };

  add('pdf', [
    { id: 'pdf-merge', i: '➕', n: ['PDF-ების გაერთიანება', 'Merge PDFs'], k: 'merge pdf combine join pdf files gaertianeba', d: ['რამდენიმე PDF ერთ ფაილად. რიგი შეცვალე ისრებით, საჭიროების შემთხვევაში სურათებიც (JPG/PNG) ჩაამატე როგორც გვერდები.', 'Several PDFs into one file. Reorder with arrows; images (JPG/PNG) can be added as pages too.'],
      ui: (el, U, out) => {
        el.innerHTML = `<label class="tb-f">${tr('PDF ან სურათები', 'PDFs or images')}<input type="file" multiple accept="application/pdf,.pdf,image/*" class="fi"></label><div class="tb-list lst" style="margin-top:10px"></div><div class="tb-btns"><button class="tb-btn pri go" disabled>➕ ${tr('გაერთიანება', 'Merge')}</button></div>`;
        let files = []; const lst = el.querySelector('.lst');
        const paint = () => { lst.innerHTML = files.map((f, i) => `<div><span>${i + 1}. ${U.esc(f.name)}</span><span style="flex:0 0 auto;color:var(--muted)">${U.size(f.size)}</span><button class="tb-chip" data-u="${i}">↑</button><button class="tb-chip" data-d="${i}">↓</button><button class="tb-chip" data-x="${i}">✕</button></div>`).join(''); el.querySelector('.go').disabled = files.length < 1; };
        el.querySelector('.fi').onchange = e => { files = files.concat([...e.target.files]); e.target.value = ''; paint(); };
        lst.onclick = e => { const b = e.target.closest('button'); if (!b) return; const i = +(b.dataset.u ?? b.dataset.d ?? b.dataset.x); if (b.dataset.x !== undefined) files.splice(i, 1); else { const j = b.dataset.u !== undefined ? i - 1 : i + 1; if (j >= 0 && j < files.length) [files[i], files[j]] = [files[j], files[i]]; } paint(); };
        el.querySelector('.go').onclick = async () => {
          const L = await lib(), doc = await L.PDFDocument.create();
          for (const [i, f] of files.entries()) {
            U.prog(out, `${i + 1}/${files.length} · ${f.name}`, i / files.length);
            if (/pdf$/i.test(f.type) || /\.pdf$/i.test(f.name)) { const src = await openLib(f); (await doc.copyPages(src, src.getPageIndices())).forEach(p => doc.addPage(p)); }
            else { const im = await IX.load(f), c = IX.draw(im, im.width, im.height), j = await doc.embedJpg(await jpgBytes(IX.flat(c), 0.92)), [pw, ph] = SIZES.a4, s = Math.min((pw - 40) / im.width, (ph - 40) / im.height, 1), pg = doc.addPage([pw, ph]); pg.drawImage(j, { x: (pw - im.width * s) / 2, y: (ph - im.height * s) / 2, width: im.width * s, height: im.height * s }); }
          }
          const r = await save(doc, 'merged.pdf'); r.pages = doc.getPageCount(); out.innerHTML = ''; out.append(outPdf([r]));
        };
      } },
    { id: 'pdf-split', i: '✂', n: ['PDF-ის დაყოფა / გვერდების ამოღება', 'Split PDF / extract pages'], k: 'split pdf extract pages separate every page range dayofa', d: ['დაყავი PDF: ყოველი გვერდი ცალკე, ყოველ N გვერდად, ან შენი დიაპაზონებით (მაგ. „1-3; 4-6; 7-“). ერთი დიაპაზონი = ერთი ფაილი.', 'Split a PDF: every page, every N pages, or your own ranges (e.g. "1-3; 4-6; 7-"). One range = one file.'], live: false, btn: ['დაყოფა', 'Split'],
      f: [P(), S('mode', ['როგორ', 'How'], [['ranges', ['ჩემი დიაპაზონები', 'My ranges']], ['each', ['ყოველი გვერდი ცალკე', 'Every page']], ['every', ['ყოველ N გვერდად', 'Every N pages']], ['extract', ['მხოლოდ არჩეული გვერდები ერთ ფაილად', 'Selected pages into one file']]]), R(I('r', ['დიაპაზონები', 'Ranges'], '1-2; 3-'), N('nn', ['N', 'N'], 2, 1, 1000))],
      run: async ({ file, mode, r, nn }, U, out) => {
        const n = need(file); if (n) return n; const L = await lib(), src = await openLib(file), cnt = src.getPageCount(), base = file.name.replace(/\.pdf$/i, '');
        let gs = mode === 'each' ? Array.from({ length: cnt }, (_, i) => [i]) : mode === 'every' ? Array.from({ length: Math.ceil(cnt / nn) }, (_, k) => Array.from({ length: Math.min(nn, cnt - k * nn) }, (_, j) => k * nn + j)) : mode === 'extract' ? [ranges(r.replace(/;/g, ','), cnt)] : groups(r, cnt);
        gs = gs.filter(g => g.length); if (!gs.length) return { err: tr(`დიაპაზონი არასწორია. ფაილში ${cnt} გვერდია.`, `Invalid range. The file has ${cnt} pages.`) };
        const res = [];
        for (const [k, g] of gs.entries()) { U.prog(out, `${k + 1}/${gs.length}`, k / gs.length); const d = await L.PDFDocument.create(); (await d.copyPages(src, g)).forEach(p => d.addPage(p)); const it = await save(d, `${base}-${g.length === 1 ? 'p' + (g[0] + 1) : (g[0] + 1) + '-' + (g[g.length - 1] + 1)}.pdf`); it.pages = g.length; res.push(it); }
        out.innerHTML = ''; return [outPdf(res, base + '-split.zip'), { note: [`ფაილში სულ ${cnt} გვერდია.`, `The file has ${cnt} pages in total.`] }];
      } },
    { id: 'pdf-organize', i: '🗂', n: ['PDF გვერდების მართვა (რიგი, შემობრუნება, წაშლა)', 'Organise PDF pages (order, rotate, delete)'], k: 'organize pdf pages reorder rotate delete remove pages thumbnails sort', d: ['ხედავ ყველა გვერდს მინიატურებად: გადაათრიე რიგის შესაცვლელად, მოაბრუნე ↻, წაშალე ✕ და შეინახე ახალი PDF.', 'See every page as a thumbnail: drag to reorder, rotate ↻, delete ✕ and save a new PDF.'],
      ui: (el, U, out) => {
        el.innerHTML = `<label class="tb-f">${tr('PDF ფაილი', 'PDF file')}<input type="file" accept="application/pdf,.pdf" class="fi"></label><div class="tb-thumbs th" style="margin-top:12px"></div><div class="tb-btns"><button class="tb-btn pri go" disabled>💾 ${tr('ახალი PDF-ის შენახვა', 'Save new PDF')}</button><button class="tb-btn rall" disabled>↻ ${tr('ყველას შემობრუნება', 'Rotate all')}</button></div>`;
        let file = null, pages = []; const th = el.querySelector('.th');
        const paint = () => { th.innerHTML = ''; pages.forEach((p, i) => { const d = U.el('div', { draggable: 'true', 'data-i': i }); if (p.del) d.className = 'del'; d.append(p.c); p.c.style.transform = `rotate(${p.rot}deg)`; d.insertAdjacentHTML('beforeend', `<div style="display:flex;gap:4px;justify-content:center;margin-top:6px;align-items:center"><span>${p.n}</span><button class="tb-chip" data-r="${i}">↻</button><button class="tb-chip" data-x="${i}">${p.del ? '↺' : '✕'}</button></div>`); th.append(d); }); };
        let drag = -1; th.ondragstart = e => { drag = +e.target.closest('[data-i]').dataset.i; }; th.ondragover = e => e.preventDefault();
        th.ondrop = e => { e.preventDefault(); const t = e.target.closest('[data-i]'); if (!t || drag < 0) return; const to = +t.dataset.i, [m] = pages.splice(drag, 1); pages.splice(to, 0, m); drag = -1; paint(); };
        th.onclick = e => { const b = e.target.closest('button'); if (!b) return; if (b.dataset.r !== undefined) pages[+b.dataset.r].rot = (pages[+b.dataset.r].rot + 90) % 360; else pages[+b.dataset.x].del = !pages[+b.dataset.x].del; paint(); };
        el.querySelector('.rall').onclick = () => { pages.forEach(p => (p.rot = (p.rot + 90) % 360)); paint(); };
        let tok = 0; el.querySelector('.fi').onchange = async e => { const f = e.target.files[0]; if (!f) return; const my = ++tok; const d = await openJS(f), arr = []; for (let i = 1; i <= d.numPages; i++) { if (my !== tok) return; U.prog(out, `${i}/${d.numPages}`, i / d.numPages); const pg = await d.getPage(i), c = await render(pg, 150 / pg.getViewport({ scale: 1 }).width); arr.push({ n: i, c, rot: 0, del: false }); } if (my !== tok) return; file = f; pages = arr; out.innerHTML = ''; paint(); el.querySelector('.go').disabled = el.querySelector('.rall').disabled = false; };
        el.querySelector('.go').onclick = async () => { const L = await lib(), src = await openLib(file), d = await L.PDFDocument.create(), keep = pages.filter(p => !p.del); if (!keep.length) return; const cp = await d.copyPages(src, keep.map(p => p.n - 1)); cp.forEach((p, i) => { if (keep[i].rot) p.setRotation(L.degrees((p.getRotation().angle + keep[i].rot) % 360)); d.addPage(p); }); const r = await save(d, file.name.replace(/\.pdf$/i, '') + '-edited.pdf'); r.pages = keep.length; out.innerHTML = ''; out.append(outPdf([r])); };
      } },
    { id: 'pdf-rotate', i: '⟳', n: ['PDF-ის შემობრუნება', 'Rotate PDF'], k: 'rotate pdf pages 90 180 landscape', d: ['მოაბრუნე ყველა ან არჩეული გვერდები 90°, 180° ან 270°-ით.', 'Rotate all or selected pages by 90°, 180° or 270°.'], live: false, btn: ['შემობრუნება', 'Rotate'],
      f: [P(), R(S('a', ['კუთხე', 'Angle'], [['90', '90° ↻'], ['180', '180°'], ['270', '90° ↺']]), I('r', ['გვერდები (ცარიელი = ყველა)', 'Pages (empty = all)'], ''))],
      run: async ({ file, a, r }) => { const n = need(file); if (n) return n; const L = await lib(), d = await openLib(file), cnt = d.getPageCount(), sel = r.trim() ? ranges(r, cnt) : d.getPageIndices(); sel.forEach(i => { const p = d.getPage(i); p.setRotation(L.degrees((p.getRotation().angle + +a) % 360)); }); const it = await save(d, file.name.replace(/\.pdf$/i, '') + '-rotated.pdf'); it.pages = cnt; return outPdf([it]); } },
    { id: 'img-to-pdf', i: '🖼', n: ['სურათები → PDF', 'Images → PDF'], k: 'jpg to pdf png to pdf images to pdf photo scan convert', d: ['ფოტოები ან სკანები ერთ PDF-ად: A4/Letter/სურათის ზომა, ორიენტაცია, დაშორება და შეკუმშვა. თანმიმდევრობა = არჩევის თანმიმდევრობა.', 'Photos or scans into one PDF: A4/Letter/image size, orientation, margins and compression. Order = selection order.'], live: false, btn: ['PDF-ის შექმნა', 'Make PDF'],
      f: [{ k: 'files', t: 'file', l: ['სურათები', 'Images'], accept: 'image/*', multi: true }, R(S('size', ['გვერდის ზომა', 'Page size'], [['a4', 'A4'], ['letter', 'Letter'], ['a5', 'A5'], ['fit', ['სურათის ზომა', 'Image size']]]), S('or', ['ორიენტაცია', 'Orientation'], [['auto', ['ავტომატური', 'Auto']], ['p', ['ვერტიკალური', 'Portrait']], ['l', ['ჰორიზონტალური', 'Landscape']]])), R(N('m', ['დაშორება (მმ)', 'Margin (mm)'], 10, 0, 60), RG('q', ['ხარისხი', 'Quality'], 85, 30, 100)), N('maxpx', ['მაქს. გარჩევადობა px', 'Max resolution px'], 2400, 600, 8000)],
      run: async ({ files, size, or, m, q, maxpx }, U, out) => {
        const n = need(files); if (n) return { note: ['აირჩიე სურათები.', 'Choose images.'] }; const L = await lib(), d = await L.PDFDocument.create(), mm = m * 72 / 25.4;
        for (const [i, f] of files.entries()) {
          U.prog(out, `${i + 1}/${files.length}`, i / files.length); const im = await IX.load(f), s = Math.min(1, maxpx / Math.max(im.width, im.height)), c = IX.flat(IX.draw(im, im.width * s, im.height * s)), j = await d.embedJpg(await jpgBytes(c, q / 100));
          let [pw, ph] = size === 'fit' ? [im.width * 0.75 + 2 * mm, im.height * 0.75 + 2 * mm] : SIZES[size]; const land = or === 'l' || (or === 'auto' && im.width > im.height); if (size !== 'fit' && land) [pw, ph] = [ph, pw];
          const k = Math.min((pw - 2 * mm) / c.width, (ph - 2 * mm) / c.height), pg = d.addPage([pw, ph]); pg.drawImage(j, { x: (pw - c.width * k) / 2, y: (ph - c.height * k) / 2, width: c.width * k, height: c.height * k });
        }
        const it = await save(d, 'images.pdf'); it.pages = files.length; out.innerHTML = ''; return outPdf([it]);
      } },
    { id: 'pdf-to-img', i: '🖼', n: ['PDF → სურათები (JPG/PNG)', 'PDF → images (JPG/PNG)'], k: 'pdf to jpg pdf to png convert pages images render', d: ['PDF-ის ყოველი გვერდი სურათად, არჩეული გარჩევადობით (DPI). ჩამოიტვირთება ცალკე ან ZIP-ად.', 'Every PDF page as an image at the chosen resolution (DPI). Download one by one or as ZIP.'], wide: true, live: false, btn: ['გადაყვანა', 'Convert'],
      f: [P(), R(S('fmt', ['ფორმატი', 'Format'], [['jpg', 'JPG'], ['png', 'PNG'], ['webp', 'WebP']]), S('dpi', ['ხარისხი (DPI)', 'Resolution (DPI)'], [['150', '150 (ეკრანი / screen)'], ['96', '96'], ['200', '200'], ['300', '300 (ბეჭდვა / print)']])), I('r', ['გვერდები (ცარიელი = ყველა)', 'Pages (empty = all)'], '')],
      run: async ({ file, fmt, dpi, r }, U, out) => {
        const n = need(file); if (n) return n; const d = await openJS(file), sel = r.trim() ? ranges(r, d.numPages) : Array.from({ length: d.numPages }, (_, i) => i), res = [], base = file.name.replace(/\.pdf$/i, '');
        for (const [k, i] of sel.entries()) { U.prog(out, `${k + 1}/${sel.length}`, k / sel.length); const c = await render(await d.getPage(i + 1), dpi / 72); res.push({ name: `${base}-${U.pad(i + 1, 3)}.${fmt}`, blob: await IX.blob(c, fmt, 0.9), w: c.width, h: c.height }); }
        out.innerHTML = ''; return IX.results(res, base + '-images.zip');
      } },
    { id: 'pdf-text', i: '📝', n: ['ტექსტის ამოღება PDF-იდან', 'Extract text from PDF'], k: 'pdf to text extract text copy pdf txt words', d: ['PDF-ის ტექსტს ამოიღებს გვერდების მიხედვით (.txt). თუ PDF სკანირებულია (სურათია), გამოიყენე „PDF OCR“.', 'Extracts the text of a PDF page by page (.txt). If the PDF is a scan (images), use "PDF OCR".'], wide: true, live: false, btn: ['ამოღება', 'Extract'],
      f: [P(), C('pg', ['გვერდის ნომრები ტექსტში', 'Page markers in text'], true)],
      run: async ({ file, pg }, U, out) => {
        const n = need(file); if (n) return n; const d = await openJS(file), parts = []; let chars = 0;
        for (let i = 1; i <= d.numPages; i++) { U.prog(out, `${i}/${d.numPages}`, i / d.numPages); const tc = await (await d.getPage(i)).getTextContent(); let s = '', lastY = null; for (const it of tc.items) { if (lastY !== null && Math.abs(it.transform[5] - lastY) > 2) s += '\n'; s += it.str + (it.hasEOL ? '\n' : ''); lastY = it.transform[5]; } s = s.replace(/\n{3,}/g, '\n\n').trim(); chars += s.length; parts.push(pg ? `--- ${tr('გვერდი', 'Page')} ${i} ---\n${s}` : s); }
        out.innerHTML = ''; const txt = parts.join('\n\n');
        return [{ kv: [[['გვერდები', 'Pages'], d.numPages], [['სიმბოლოები', 'Characters'], U.fmt(chars, 0), 1]] }, chars < d.numPages * 20 ? { note: ['ტექსტი თითქმის არ არის — ეს სკანირებული PDF-ია. სცადე „PDF OCR“.', 'Almost no text — this is a scanned PDF. Try "PDF OCR".'] } : null, txt];
      } },
    { id: 'pdf-ocr', i: '🔤', n: ['PDF OCR — სკანიდან ტექსტი (ქართული)', 'PDF OCR — text from scans (Georgian)'], k: 'ocr pdf scanned pdf to text georgian recognize scan', d: ['სკანირებული PDF-ის გვერდებს „კითხულობს“ და ტექსტად აქცევს: ქართული, ინგლისური, რუსული. ერთი გვერდი რამდენიმე წამს ჭირდება.', 'Reads the pages of a scanned PDF and turns them into text: Georgian, English, Russian. Each page takes a few seconds.'], wide: true, live: false, btn: ['ამოცნობა', 'Recognise'],
      f: [P(), R(S('lang', ['ენა', 'Language'], window.TBX.OCR_LANGS || [['kat+eng', 'kat+eng']]), I('r', ['გვერდები (ცარიელი = ყველა)', 'Pages (empty = all)'], ''))],
      run: async ({ file, lang, r }, U, out) => {
        const n = need(file); if (n) return n; const d = await openJS(file), sel = r.trim() ? ranges(r, d.numPages) : Array.from({ length: d.numPages }, (_, i) => i), parts = []; let conf = 0;
        for (const [k, i] of sel.entries()) { const p = U.el('div'); out.innerHTML = ''; out.append(U.el('div', { class: 'tb-hint' }, `${tr('გვერდი', 'Page')} ${i + 1} (${k + 1}/${sel.length})`), p); out.__p = p; const c = await render(await d.getPage(i + 1), 2.2); const g = c.getContext('2d'); g.filter = 'grayscale(1) contrast(1.3)'; g.drawImage(c, 0, 0); const res = await window.TBX.ocr(c, lang, out); conf += res.confidence || 0; parts.push(`--- ${tr('გვერდი', 'Page')} ${i + 1} ---\n${(res.text || '').trim()}`); }
        out.__p = null; out.innerHTML = ''; return [{ kv: [[['გვერდები', 'Pages'], sel.length], [['საშ. სიზუსტე', 'Avg confidence'], Math.round(conf / sel.length) + '%', 1]] }, parts.join('\n\n')];
      } },
    { id: 'pdf-compress', i: '🗜', n: ['PDF-ის შეკუმშვა', 'Compress PDF'], k: 'compress pdf reduce pdf size smaller email shekumshva', d: ['ამცირებს PDF-ს: „უსაფრთხო“ რეჟიმი ასუფთავებს სტრუქტურას (ტექსტი რჩება), „ძლიერი“ გვერდებს გადააქცევს შეკუმშულ სურათებად — ბევრად პატარაა, მაგრამ ტექსტი აღარ მოინიშნება.', 'Shrinks a PDF: "safe" rebuilds the structure (text stays), "strong" turns pages into compressed images — much smaller, but text is no longer selectable.'], live: false, btn: ['შეკუმშვა', 'Compress'],
      f: [P(), R(S('mode', ['რეჟიმი', 'Mode'], [['strong', ['ძლიერი (სურათებად)', 'Strong (as images)']], ['safe', ['უსაფრთხო (ტექსტი რჩება)', 'Safe (keeps text)']]]), S('dpi', ['DPI (ძლიერი)', 'DPI (strong)'], [['110', '110'], ['80', '80'], ['150', '150'], ['200', '200']])), RG('q', ['JPG ხარისხი', 'JPG quality'], 60, 20, 95), C('gray', ['შავ-თეთრი', 'Greyscale'])],
      run: async ({ file, mode, dpi, q, gray }, U, out) => {
        const n = need(file); if (n) return n; const L = await lib(); let doc;
        if (mode === 'safe') { const s = await openLib(file, { updateMetadata: false }); doc = await L.PDFDocument.create(); (await doc.copyPages(s, s.getPageIndices())).forEach(p => doc.addPage(p)); }
        else { const d = await openJS(file); doc = await L.PDFDocument.create(); for (let i = 1; i <= d.numPages; i++) { U.prog(out, `${i}/${d.numPages}`, i / d.numPages); const pg = await d.getPage(i), vp = pg.getViewport({ scale: 1 }); let c = await render(pg, dpi / 72); if (gray) { const g = IX.cv(c.width, c.height), x = g.getContext('2d'); x.filter = 'grayscale(1)'; x.drawImage(c, 0, 0); c = g; } const j = await doc.embedJpg(await jpgBytes(c, q / 100)); doc.addPage([vp.width, vp.height]).drawImage(j, { x: 0, y: 0, width: vp.width, height: vp.height }); } }
        const b = new Blob([await doc.save({ useObjectStreams: true })], { type: 'application/pdf' }); out.innerHTML = '';
        return [outPdf([{ name: file.name.replace(/\.pdf$/i, '') + '-small.pdf', blob: b, before: file.size, pages: doc.getPageCount() }]), b.size >= file.size ? { note: ['ფაილი უკვე კარგადაა შეკუმშული. სცადე „ძლიერი“ რეჟიმი ნაკლები DPI-ით.', 'The file is already well compressed. Try "strong" mode with lower DPI.'] } : null];
      } },
    { id: 'pdf-watermark', i: '©', n: ['ვოტერმარკი PDF-ზე', 'Watermark a PDF'], k: 'watermark pdf stamp confidential draft text logo', d: ['ტექსტი (ქართულიც) ან ლოგო ყველა გვერდზე: დიაგონალზე, ცენტრში ან კუთხეში, გამჭვირვალობით.', 'Text (Georgian too) or a logo on every page: diagonal, centre or corner, with opacity.'], live: false, btn: ['დადება', 'Apply'],
      f: [P(), I('t', ['ტექსტი', 'Text'], 'კონფიდენციალური'), { k: 'logo', t: 'file', l: ['ან ლოგო (PNG)', 'Or a logo (PNG)'], accept: 'image/*' }, R(S('pos', ['პოზიცია', 'Position'], [['diag', ['დიაგონალზე', 'Diagonal']], ['c', ['ცენტრში', 'Centre']], ['br', ['ქვედა მარჯვენა', 'Bottom right']], ['tl', ['ზედა მარცხენა', 'Top left']], ['tile', ['ბადედ', 'Tiled']]]), RG('op', ['გამჭვირვალობა %', 'Opacity %'], 18, 3, 100)), R(K('col', ['ფერი', 'Colour'], '#d32f2f'), RG('sz', ['ზომა %', 'Size %'], 60, 5, 100))],
      run: async ({ file, t, logo, pos, op, col, sz }) => {
        const n = need(file); if (n) return n; const L = await lib(), d = await openLib(file);
        let src; if (logo) { const li = await IX.load(logo); src = IX.draw(li, li.width, li.height); } else src = textPNG(t, 120, col);
        const img = await d.embedPng(await pngBytes(src));
        for (const p of d.getPages()) {
          const { width: W, height: H } = p.getSize(), w = (pos === 'diag' || pos === 'c' ? Math.hypot(W, H) * 0.8 : W * 0.4) * sz / 100, h = w * img.height / img.width, o = { opacity: op / 100 };
          if (pos === 'diag') { const a = Math.atan2(H, W); p.drawImage(img, { ...o, x: W / 2 - (w / 2) * Math.cos(a) + (h / 2) * Math.sin(a), y: H / 2 - (w / 2) * Math.sin(a) - (h / 2) * Math.cos(a), width: w, height: h, rotate: L.degrees(a * 180 / Math.PI) }); }
          else if (pos === 'tile') { const tw = W * 0.3 * sz / 60, th = tw * img.height / img.width; for (let y = th; y < H; y += th * 4) for (let x = (Math.round(y / th) % 2) * tw * 0.6; x < W; x += tw * 1.6) p.drawImage(img, { ...o, x, y, width: tw, height: th, rotate: L.degrees(25) }); }
          else { const m = 24, X = pos === 'br' ? W - w - m : pos === 'tl' ? m : (W - w) / 2, Y = pos === 'br' ? m : pos === 'tl' ? H - h - m : (H - h) / 2; p.drawImage(img, { ...o, x: X, y: Y, width: w, height: h }); }
        }
        const it = await save(d, file.name.replace(/\.pdf$/i, '') + '-watermark.pdf'); it.pages = d.getPageCount(); return outPdf([it]);
      } },
    { id: 'pdf-page-numbers', i: '#', n: ['გვერდების დანომვრა PDF-ში', 'Add page numbers to PDF'], k: 'page numbers pdf numbering footer header bates', d: ['ამატებს გვერდის ნომრებს: „1“, „1 / 10“, „გვერდი 1 – 10-დან“ და სხვა, არჩეულ პოზიციაზე, საწყისი ნომრით.', 'Adds page numbers: "1", "1 / 10", "Page 1 of 10" and more, at the chosen position and starting number.'], live: false, btn: ['დანომვრა', 'Number pages'],
      f: [P(), R(S('fmt', ['ფორმატი', 'Format'], [['n', '1'], ['nN', '1 / 10'], ['ka', ['გვერდი 1 / 10', 'Page 1 / 10 (Georgian)']], ['en', 'Page 1 of 10'], ['dash', '— 1 —']]), S('pos', ['პოზიცია', 'Position'], [['bc', ['ქვემოთ ცენტრში', 'Bottom centre']], ['br', ['ქვემოთ მარჯვნივ', 'Bottom right']], ['bl', ['ქვემოთ მარცხნივ', 'Bottom left']], ['tc', ['ზემოთ ცენტრში', 'Top centre']], ['tr', ['ზემოთ მარჯვნივ', 'Top right']]])), R(N('start', ['საწყისი ნომერი', 'Start number'], 1, 0, 100000), N('skip', ['გამოტოვე პირველი N გვერდი', 'Skip first N pages'], 0, 0, 1000)), R(N('fs', ['შრიფტის ზომა', 'Font size'], 10, 6, 36), K('col', ['ფერი', 'Colour'], '#333333'))],
      run: async ({ file, fmt, pos, start, skip, fs, col }) => {
        const n = need(file); if (n) return n; const d = await openLib(file), pages = d.getPages(), tot = pages.length - skip + start - 1;
        for (const [i, p] of pages.entries()) {
          if (i < skip) continue; const k = i - skip + start, s = { n: `${k}`, nN: `${k} / ${tot}`, ka: `გვერდი ${k} / ${tot}`, en: `Page ${k} of ${tot}`, dash: `— ${k} —` }[fmt];
          const c = textPNG(s, fs * 4, col, 500), img = await d.embedPng(await pngBytes(c)), w = c.width / 4, h = c.height / 4, { width: W, height: H } = p.getSize(), m = 22;
          const X = pos.endsWith('c') ? (W - w) / 2 : pos.endsWith('r') ? W - w - m : m, Y = pos[0] === 'b' ? m - 4 : H - h - m + 4; p.drawImage(img, { x: X, y: Y, width: w, height: h });
        }
        const it = await save(d, file.name.replace(/\.pdf$/i, '') + '-numbered.pdf'); it.pages = pages.length; return outPdf([it]);
      } },
    { id: 'pdf-meta', i: 'ℹ', n: ['PDF ინფორმაცია და მეტამონაცემები', 'PDF info & metadata'], k: 'pdf info metadata title author properties edit remove pages size', d: ['აჩვენებს გვერდებს, ზომას (A4 თუ არა), ავტორს, პროგრამას, თარიღებს. შეგიძლია შეცვალო სათაური/ავტორი ან სულ წაშალო მეტამონაცემები.', 'Shows pages, page size (A4 or not), author, producer and dates. You can edit title/author or strip the metadata.'], live: false, btn: ['შენახვა', 'Save'],
      f: [P(), R(I('title', ['ახალი სათაური', 'New title'], ''), I('author', ['ახალი ავტორი', 'New author'], '')), R(I('subject', ['თემა', 'Subject'], ''), I('kw', ['საკვანძო სიტყვები', 'Keywords'], '')), C('strip', ['ყველა მეტამონაცემის წაშლა', 'Strip all metadata'])],
      run: async ({ file, title, author, subject, kw, strip }) => {
        const n = need(file); if (n) return n; const d = await openLib(file, { updateMetadata: false }), p = d.getPage(0), { width: W, height: H } = p.getSize(), mm = v => Math.round(v * 25.4 / 72);
        const nm = Object.entries({ A4: [210, 297], A3: [297, 420], A5: [148, 210], Letter: [216, 279], Legal: [216, 356] }).find(([, [a, b]]) => Math.abs(Math.min(mm(W), mm(H)) - a) < 3 && Math.abs(Math.max(mm(W), mm(H)) - b) < 3);
        const info = [[['გვერდები', 'Pages'], d.getPageCount(), 1], [['გვერდის ზომა', 'Page size'], `${mm(W)} × ${mm(H)} mm${nm ? ' (' + nm[0] + ')' : ''}`], [['ფაილის ზომა', 'File size'], U.size(file.size)], [['სათაური', 'Title'], d.getTitle() || '—'], [['ავტორი', 'Author'], d.getAuthor() || '—'], [['თემა', 'Subject'], d.getSubject() || '—'], [['შემქმნელი', 'Creator'], d.getCreator() || '—'], [['პროგრამა', 'Producer'], d.getProducer() || '—'], [['შექმნილია', 'Created'], d.getCreationDate() ? d.getCreationDate().toLocaleString() : '—'], [['შეცვლილია', 'Modified'], d.getModificationDate() ? d.getModificationDate().toLocaleString() : '—']];
        if (strip) { ['setTitle', 'setAuthor', 'setSubject', 'setCreator', 'setProducer'].forEach(f => d[f]('')); d.setKeywords([]); d.setCreationDate(new Date(0)); d.setModificationDate(new Date(0)); }
        else { if (title) d.setTitle(title); if (author) d.setAuthor(author); if (subject) d.setSubject(subject); if (kw) d.setKeywords(kw.split(/[,;]\s*/)); }
        const ch = strip || title || author || subject || kw; const it = ch ? await save(d, file.name.replace(/\.pdf$/i, '') + (strip ? '-clean' : '-meta') + '.pdf') : null;
        return [{ kv: info }, it ? outPdf([it]) : { note: ['შეავსე ველი ან მონიშნე „წაშლა“ და დააჭირე „შენახვას“, რომ ახალი ფაილი მიიღო.', 'Fill a field or tick "strip" and press "Save" to get a new file.'] }];
      } },
    { id: 'pdf-sign', i: '✍', n: ['PDF-ზე ხელმოწერა / ბეჭედი', 'Sign PDF / stamp'], k: 'sign pdf signature stamp seal place image on pdf fill', d: ['ჩასვი ხელმოწერა (დახატული „ხელმოწერის შექმნა“-ში ან ატვირთული PNG), ბეჭედი ან ტექსტი (თარიღი, სახელი) PDF-ის არჩეულ გვერდზე და ადგილზე.', 'Place a signature (drawn in "Draw a signature" or an uploaded PNG), stamp or text (date, name) on the chosen page and position.'],
      ui: (el, U, out) => {
        el.innerHTML = `<label class="tb-f">PDF<input type="file" accept="application/pdf,.pdf" class="fi"></label><div class="tb-row2"><label class="tb-f">${tr('ხელმოწერა / ბეჭედი (PNG)', 'Signature / stamp (PNG)')}<input type="file" accept="image/*" class="si"></label><label class="tb-f">${tr('ან ტექსტი', 'Or text')}<input type="text" class="tx" value="${U.esc(new Date().toLocaleDateString('ka-GE'))}"></label></div><div class="tb-row2"><label class="tb-f">${tr('გვერდი', 'Page')}<input type="number" class="pg" min="1" value="1"></label><label class="tb-f">${tr('ზომა', 'Size')}<input type="range" class="sz" min="5" max="60" value="22"></label></div><div class="stage" style="margin-top:10px"></div><div class="tb-btns"><button class="tb-btn pri go" disabled>✍ ${tr('ჩასმა და შენახვა', 'Place & save')}</button></div><div class="tb-hint">${tr('დააჭირე გვერდზე იმ ადგილას, სადაც ხელმოწერა უნდა იყოს.', 'Click on the page where the signature should go.')}</div>`;
        let file = null, doc = null, sig = null, pt = { x: 0.65, y: 0.85 }; const st = el.querySelector('.stage');
        try { const s = localStorage.getItem('pc.tbx.sig'); if (s) U.img(s).then(i => { sig = i; }); } catch { }
        const show = async () => { if (!doc) return; const n = Math.min(doc.numPages, Math.max(1, +el.querySelector('.pg').value)), c = await render(await doc.getPage(n), 700 / (await doc.getPage(n)).getViewport({ scale: 1 }).width); const x = c.getContext('2d'), s = sig || (el.querySelector('.tx').value ? textPNG(el.querySelector('.tx').value, 80, '#0b2a8a', 500) : null); if (s) { const w = c.width * el.querySelector('.sz').value / 100, h = w * s.height / s.width; x.drawImage(s, pt.x * c.width - w / 2, pt.y * c.height - h / 2, w, h); } c.style.cssText = 'max-width:100%;border-radius:8px;cursor:crosshair;box-shadow:0 4px 18px rgba(0,0,0,.4)'; c.onclick = e => { const r = c.getBoundingClientRect(); pt = { x: (e.clientX - r.left) / r.width, y: (e.clientY - r.top) / r.height }; show(); }; st.innerHTML = ''; st.append(c); };
        el.querySelector('.fi').onchange = async e => { const f = e.target.files[0]; if (!f || f === file) return; file = f; doc = await openJS(f); el.querySelector('.pg').max = doc.numPages; el.querySelector('.go').disabled = false; show(); };
        el.querySelector('.si').onchange = async e => { const f = e.target.files[0]; if (f) { sig = await IX.load(f); show(); } };
        ['.tx', '.pg', '.sz'].forEach(s => el.querySelector(s).addEventListener('input', () => { if (s === '.tx') sig = null; show(); }));
        el.querySelector('.go').onclick = async () => {
          const d = await openLib(file), n = Math.min(d.getPageCount(), Math.max(1, +el.querySelector('.pg').value)), p = d.getPage(n - 1), { width: W, height: H } = p.getSize();
          const s = sig ? (() => { const c = IX.cv(sig.width, sig.height); c.getContext('2d').drawImage(sig, 0, 0); return c; })() : textPNG(el.querySelector('.tx').value, 120, '#0b2a8a', 500);
          const img = await d.embedPng(await pngBytes(s)), w = W * el.querySelector('.sz').value / 100, h = w * s.height / s.width;
          p.drawImage(img, { x: pt.x * W - w / 2, y: H - pt.y * H - h / 2, width: w, height: h });
          const it = await save(d, file.name.replace(/\.pdf$/i, '') + '-signed.pdf'); it.pages = d.getPageCount(); out.innerHTML = ''; out.append(outPdf([it]));
        };
      } },
    { id: 'text-to-pdf', i: '🅰', n: ['ტექსტი → PDF (ქართულით)', 'Text → PDF (with Georgian)'], k: 'text to pdf txt to pdf write pdf georgian document create', d: ['აკრიფე ან ჩასვი ტექსტი და მიიღე სუფთა A4 PDF: სათაური, შრიფტის ზომა, დაშორებები, გვერდების ნომრები. ქართული სწორად ჩანს.', 'Type or paste text and get a clean A4 PDF: title, font size, margins, page numbers. Georgian displays correctly.'], live: false, btn: ['PDF-ის შექმნა', 'Make PDF'],
      f: [I('title', ['სათაური', 'Title'], 'ჩემი დოკუმენტი'), A('t', ['ტექსტი', 'Text'], 'აქ ჩაწერე ან ჩასვი ტექსტი. ქართული, English და Русский ერთად მუშაობს.\n\nახალი აბზაცი ცარიელი ხაზით იწყება.', 160), R(N('fs', ['შრიფტის ზომა', 'Font size'], 12, 8, 28), N('m', ['დაშორება (მმ)', 'Margin (mm)'], 20, 5, 50)), C('num', ['გვერდების ნომრები', 'Page numbers'], true)],
      run: async ({ title, t, fs, m, num }, U, out) => {
        const L = await lib(), d = await L.PDFDocument.create(), [PW, PH] = SIZES.a4, SC = 3, W = PW * SC, H = PH * SC, M = m * 72 / 25.4 * SC, lh = fs * 1.45 * SC, font = s => `${s}px 'Noto Sans Georgian', 'FiraGO', Inter, Arial, sans-serif`;
        const meas = IX.cv(10, 10).getContext('2d'); const lines = [];
        if (title) { meas.font = '700 ' + font(fs * 1.8 * SC); lines.push({ t: title, f: '700 ' + font(fs * 1.8 * SC), h: fs * 2.6 * SC }); }
        meas.font = font(fs * SC);
        for (const para of t.split('\n')) { if (!para.trim()) { lines.push({ t: '', f: font(fs * SC), h: lh * 0.6 }); continue; } let line = ''; for (const w of para.split(/\s+/)) { const tt = line ? line + ' ' + w : w; if (meas.measureText(tt).width > W - 2 * M && line) { lines.push({ t: line, f: font(fs * SC), h: lh }); line = w; } else line = tt; } lines.push({ t: line, f: font(fs * SC), h: lh }); }
        const pages = []; let cur = [], y = M; for (const l of lines) { if (y + l.h > H - M && cur.length) { pages.push(cur); cur = []; y = M; } cur.push(l); y += l.h; } if (cur.length) pages.push(cur);
        for (const [i, pl] of pages.entries()) { U.prog(out, `${i + 1}/${pages.length}`, i / pages.length); const c = IX.cv(W, H), x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, W, H); x.fillStyle = '#111'; x.textBaseline = 'top'; let yy = M; for (const l of pl) { x.font = l.f; x.fillText(l.t, M, yy); yy += l.h; } if (num) { x.font = font(9 * SC); x.fillStyle = '#777'; x.textAlign = 'center'; x.fillText(`${i + 1} / ${pages.length}`, W / 2, H - M / 2); x.textAlign = 'left'; } const img = await d.embedPng(await pngBytes(c)); d.addPage([PW, PH]).drawImage(img, { x: 0, y: 0, width: PW, height: PH }); }
        if (title) d.setTitle(title); const it = await save(d, (title || 'document').replace(/[\\/:*?"<>|]+/g, '') + '.pdf'); it.pages = pages.length; out.innerHTML = '';
        return [outPdf([it]), { note: ['ტექსტი გვერდზე სურათად იხატება (300 DPI), ამიტომ ქართული ნებისმიერ კომპიუტერზე სწორად ჩანს. ტექსტის მოსანიშნად გამოიყენე Word/Docs-ის „PDF-ად შენახვა“.', 'Text is drawn as a 300-DPI image, so Georgian shows correctly everywhere. For selectable text use Word/Docs "Save as PDF".'] }];
      } },
  ]);
})();
