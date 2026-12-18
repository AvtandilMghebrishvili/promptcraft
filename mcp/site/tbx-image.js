/* PromptCraft Toolbox: image tools (our own code).
   Libraries (lazy): JSZip (MIT), ImageTracer (Unlicense), gifenc (MIT), tesseract.js (Apache-2.0),
   ONNX Runtime Web (MIT) + U2-Net "silueta" model (Apache-2.0, via rembg MIT). See vendor/tbx/LICENSES.txt. */
(() => {
  const { cat, add, U } = window.TBX;
  const N = (k, l, v, min, max, step) => ({ k, t: 'n', l, v, min, max, step });
  const S = (k, l, o, v) => ({ k, t: 'sel', l, o, v: v ?? (Array.isArray(o[0]) ? o[0][0] : o[0]) });
  const C = (k, l, v = false) => ({ k, t: 'chk', l, v });
  const I = (k, l, v = '', ph) => ({ k, t: 's', l, v, ph });
  const A = (k, l, v = '', h) => ({ k, t: 'a', l, v, h });
  const K = (k, l, v) => ({ k, t: 'color', l, v });
  const RG = (k, l, v, min, max, step) => ({ k, t: 'range', l, v, min, max, step });
  const R = (...f) => ({ t: 'row', f });
  const F = (k = 'file', multi = false, l = multi ? ['სურათები (შეგიძლია რამდენიმე)', 'Images (several allowed)'] : ['სურათი', 'Image']) => ({ k, t: 'file', l, accept: 'image/*', multi });
  const tr = U.tr;

  cat('image', '🖼', ['სურათები და ფოტო', 'Images & photo'], 20);

  /* ---------------- shared image helpers (also used by PDF tools) ---------------- */
  const IX = {};
  IX.load = async f => { try { return await createImageBitmap(f, { imageOrientation: 'from-image' }); } catch { return await U.img(await U.readURL(f)); } };
  IX.cv = (w, h) => U.canvas(Math.max(1, Math.round(w)), Math.max(1, Math.round(h)));
  IX.draw = (src, w, h, bg) => {
    w = Math.max(1, Math.round(w)); h = Math.max(1, Math.round(h));
    let cur = src, cw = src.width, ch = src.height;
    while (cw / 2 >= w && ch / 2 >= h) { cw = Math.round(cw / 2); ch = Math.round(ch / 2); const c = IX.cv(cw, ch), x = c.getContext('2d'); x.imageSmoothingQuality = 'high'; x.drawImage(cur, 0, 0, cw, ch); cur = c; }
    const c = IX.cv(w, h), x = c.getContext('2d'); if (bg) { x.fillStyle = bg; x.fillRect(0, 0, w, h); } x.imageSmoothingQuality = 'high'; x.drawImage(cur, 0, 0, w, h); return c;
  };
  IX.MIME = { jpg: 'image/jpeg', jpeg: 'image/jpeg', png: 'image/png', webp: 'image/webp' };
  IX.blob = (c, fmt = 'png', q = 0.9) => {
    if (fmt === 'bmp') return Promise.resolve(IX.bmp(c));
    if (fmt === 'ico') return IX.ico([c]);
    return new Promise(r => c.toBlob(r, IX.MIME[fmt] || 'image/png', q));
  };
  IX.base = n => String(n || 'image').replace(/\.[^.]+$/, '');
  IX.extOf = f => { const m = /\.([a-z0-9]+)$/i.exec(f.name || ''); const e = (m ? m[1] : (f.type || '').split('/')[1] || 'png').toLowerCase(); return e === 'jpeg' ? 'jpg' : e; };
  IX.flat = (c, bg = '#ffffff') => { const o = IX.cv(c.width, c.height), x = o.getContext('2d'); x.fillStyle = bg; x.fillRect(0, 0, o.width, o.height); x.drawImage(c, 0, 0); return o; };
  IX.bmp = c => {
    const w = c.width, h = c.height, d = c.getContext('2d').getImageData(0, 0, w, h).data, row = (w * 3 + 3) & ~3, size = 54 + row * h, b = new DataView(new ArrayBuffer(size));
    b.setUint16(0, 0x424d); b.setUint32(2, size, true); b.setUint32(10, 54, true); b.setUint32(14, 40, true); b.setInt32(18, w, true); b.setInt32(22, h, true); b.setUint16(26, 1, true); b.setUint16(28, 24, true); b.setUint32(34, row * h, true);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = ((h - 1 - y) * w + x) * 4, o = 54 + y * row + x * 3, a = d[i + 3] / 255; b.setUint8(o, d[i + 2] * a + 255 * (1 - a)); b.setUint8(o + 1, d[i + 1] * a + 255 * (1 - a)); b.setUint8(o + 2, d[i] * a + 255 * (1 - a)); }
    return new Blob([b.buffer], { type: 'image/bmp' });
  };
  IX.ico = async cs => {
    const pngs = await Promise.all(cs.map(c => new Promise(r => c.toBlob(r, 'image/png')).then(b => b.arrayBuffer())));
    const head = new DataView(new ArrayBuffer(6 + 16 * cs.length)); head.setUint16(2, 1, true); head.setUint16(4, cs.length, true);
    let off = 6 + 16 * cs.length;
    cs.forEach((c, i) => { const o = 6 + 16 * i; head.setUint8(o, c.width >= 256 ? 0 : c.width); head.setUint8(o + 1, c.height >= 256 ? 0 : c.height); head.setUint16(o + 4, 1, true); head.setUint16(o + 6, 32, true); head.setUint32(o + 8, pngs[i].byteLength, true); head.setUint32(o + 12, off, true); off += pngs[i].byteLength; });
    return new Blob([head.buffer, ...pngs], { type: 'image/x-icon' });
  };
  /* result cards: [{name, blob, w, h, before}] -> DOM node with per-file download and ZIP */
  IX.results = (items, zipName = 'images.zip') => {
    const wrap = U.el('div'), g = U.el('div', { class: 'tb-ires' + (items.length === 1 ? ' one' : '') });
    let tb = 0, ta = 0;
    for (const it of items) {
      const url = URL.createObjectURL(it.blob), d = U.el('div');
      const sv = it.before ? Math.round((1 - it.blob.size / it.before) * 100) : null; if (it.before) { tb += it.before; ta += it.blob.size; }
      d.innerHTML = `<img src="${url}" alt=""><b title="${U.esc(it.name)}">${U.esc(it.name)}</b><span>${it.w ? `${it.w}×${it.h} · ` : ''}${U.size(it.blob.size)}${sv !== null ? ` · <span class="${sv > 0 ? 'ok' : ''}">${sv > 0 ? '−' + sv : '+' + -sv}%</span>` : ''}</span><button class="tb-btn pri">⬇ ${tr('ჩამოტვირთვა', 'Download')}</button>`;
      d.querySelector('button').onclick = () => U.dl(it.name, it.blob);
      g.append(d);
    }
    if (items.length > 1 || tb) {
      const s = U.el('div', { class: 'tb-btns' });
      s.innerHTML = `${items.length > 1 ? `<button class="tb-btn pri">⬇ ZIP (${items.length})</button>` : ''}${tb ? `<span class="tb-hint" style="margin:0;align-self:center">${tr('სულ', 'Total')}: ${U.size(tb)} → ${U.size(ta)} (${tb > ta ? '−' : '+'}${Math.abs(Math.round((1 - ta / tb) * 100))}%)</span>` : ''}`;
      const zb = s.querySelector('button'); if (zb) zb.onclick = () => U.zip(items, zipName);
      wrap.append(s);
    }
    wrap.prepend(g); return wrap;
  };
  IX.one = async (c, name, fmt = 'png', q = 0.92, before) => { const blob = await IX.blob(c, fmt, q); return IX.results([{ name: `${IX.base(name)}.${fmt}`, blob, w: c.width, h: c.height, before }]); };
  IX.need = (file, out) => { if (!file || (Array.isArray(file) && !file.length)) return { note: ['ატვირთე სურათი — ყველაფერი შენს ბრაუზერში მუშავდება, სერვერზე არაფერი იგზავნება.', 'Upload an image — everything runs in your browser, nothing is uploaded.'] }; return null; };
  /* rectangle selector over a preview; returns {get():{x,y,w,h} in image px, set ratio} */
  IX.selector = (host, src, ratio = 0, onChange) => {
    const st = U.el('div', { class: 'tb-stage' }); const pv = IX.draw(src, Math.min(src.width, 900), Math.min(src.width, 900) * src.height / src.width); st.append(pv);
    const sel = U.el('div', { class: 'tb-sel' }, '<i></i>'); st.append(sel); host.append(st);
    let r = { x: 0.1, y: 0.1, w: 0.8, h: 0.8 }, rat = ratio;
    const fit = () => { if (rat) { const pw = pv.clientWidth || pv.width, ph = pv.clientHeight || pv.height; let w = r.w * pw, h = w / rat; if (h > ph * 0.98) { h = ph * 0.9; w = h * rat; } if (w > pw) { w = pw * 0.9; h = w / rat; } r.w = w / pw; r.h = h / ph; r.x = Math.min(r.x, 1 - r.w); r.y = Math.min(r.y, 1 - r.h); r.x = Math.max(0, r.x); r.y = Math.max(0, r.y); } };
    const paint = () => { sel.style.left = r.x * 100 + '%'; sel.style.top = r.y * 100 + '%'; sel.style.width = r.w * 100 + '%'; sel.style.height = r.h * 100 + '%'; onChange && onChange(); };
    let mode = null, sx = 0, sy = 0, s0 = null;
    st.addEventListener('pointerdown', e => { const b = st.getBoundingClientRect(); sx = (e.clientX - b.left) / b.width; sy = (e.clientY - b.top) / b.height; s0 = { ...r }; mode = e.target.tagName === 'I' ? 'size' : e.target === sel ? 'move' : 'new'; if (mode === 'new') r = { x: sx, y: sy, w: 0.01, h: 0.01 }; st.setPointerCapture(e.pointerId); });
    st.addEventListener('pointermove', e => {
      if (!mode) return; const b = st.getBoundingClientRect(), px = Math.min(1, Math.max(0, (e.clientX - b.left) / b.width)), py = Math.min(1, Math.max(0, (e.clientY - b.top) / b.height));
      if (mode === 'move') { r.x = Math.min(1 - r.w, Math.max(0, s0.x + px - sx)); r.y = Math.min(1 - r.h, Math.max(0, s0.y + py - sy)); }
      else { const ox = mode === 'size' ? s0.x : sx, oy = mode === 'size' ? s0.y : sy; r.x = Math.min(ox, px); r.y = Math.min(oy, py); r.w = Math.max(0.01, Math.abs(px - ox)); r.h = Math.max(0.01, Math.abs(py - oy)); if (rat) { const asp = b.width / b.height; r.h = Math.min(1 - r.y, r.w * asp / rat); r.w = r.h * rat / asp; } }
      paint();
    });
    st.addEventListener('pointerup', () => { mode = null; });
    requestAnimationFrame(() => { fit(); paint(); });
    return { get: () => ({ x: Math.round(r.x * src.width), y: Math.round(r.y * src.height), w: Math.max(1, Math.round(r.w * src.width)), h: Math.max(1, Math.round(r.h * src.height)) }), ratio(v) { rat = v; r = { x: 0.1, y: 0.1, w: 0.8, h: 0.8 }; fit(); paint(); }, el: st };
  };
  /* Lanczos-3 resampling (separable) for quality upscaling */
  IX.lanczos = (src, W, H) => {
    const w = src.width, h = src.height, s = src.getContext('2d').getImageData(0, 0, w, h).data;
    const k = x => { if (x === 0) return 1; if (x <= -3 || x >= 3) return 0; const p = Math.PI * x; return (3 * Math.sin(p) * Math.sin(p / 3)) / (p * p); };
    const pass = (inp, iw, ih, ow, horiz) => { // resample along one axis
      const oh = ih, OW = horiz ? ow : iw, OH = horiz ? oh : ow, out = new Float32Array(OW * OH * 4), n = horiz ? iw : ih, scale = n / ow;
      const taps = []; for (let o = 0; o < ow; o++) { const c = (o + 0.5) * scale - 0.5, lo = Math.floor(c) - 2, ws = []; let sum = 0; for (let j = lo; j < lo + 6; j++) { const wt = k(c - j); ws.push([Math.min(n - 1, Math.max(0, j)), wt]); sum += wt; } taps.push(ws.map(([j, wt]) => [j, wt / sum])); }
      if (horiz) { for (let y = 0; y < ih; y++) for (let o = 0; o < ow; o++) { let r = 0, g = 0, b = 0, a = 0; for (const [j, wt] of taps[o]) { const i = (y * iw + j) * 4; r += inp[i] * wt; g += inp[i + 1] * wt; b += inp[i + 2] * wt; a += inp[i + 3] * wt; } const q = (y * ow + o) * 4; out[q] = r; out[q + 1] = g; out[q + 2] = b; out[q + 3] = a; } }
      else { for (let o = 0; o < ow; o++) for (let x = 0; x < iw; x++) { let r = 0, g = 0, b = 0, a = 0; for (const [j, wt] of taps[o]) { const i = (j * iw + x) * 4; r += inp[i] * wt; g += inp[i + 1] * wt; b += inp[i + 2] * wt; a += inp[i + 3] * wt; } const q = (o * iw + x) * 4; out[q] = r; out[q + 1] = g; out[q + 2] = b; out[q + 3] = a; } }
      return out;
    };
    const t = pass(s, w, h, W, true), u = pass(t, W, h, H, false), c = IX.cv(W, H), x = c.getContext('2d'), id = x.createImageData(W, H);
    for (let i = 0; i < u.length; i++) id.data[i] = u[i]; x.putImageData(id, 0, 0); return c;
  };
  IX.unsharp = (c, amount = 0.6, radius = 1.2) => {
    if (amount <= 0) return c; const w = c.width, h = c.height, bl = IX.cv(w, h), bx = bl.getContext('2d'); bx.filter = `blur(${radius}px)`; bx.drawImage(c, 0, 0);
    const x = c.getContext('2d'), o = x.getImageData(0, 0, w, h), b = bx.getImageData(0, 0, w, h).data, d = o.data;
    for (let i = 0; i < d.length; i += 4) for (let j = 0; j < 3; j++) d[i + j] = d[i + j] + amount * (d[i + j] - b[i + j]);
    x.putImageData(o, 0, 0); return c;
  };
  window.TBX.IX = IX;

  /* ---------------- EXIF reader (JPEG) ---------------- */
  const EXT = { 0x010f: 'Make', 0x0110: 'Model', 0x0112: 'Orientation', 0x0131: 'Software', 0x0132: 'DateTime', 0x013b: 'Artist', 0x8298: 'Copyright', 0x829a: 'ExposureTime', 0x829d: 'FNumber', 0x8827: 'ISO', 0x9003: 'DateTimeOriginal', 0x920a: 'FocalLength', 0xa405: 'FocalLength35mm', 0xa434: 'LensModel', 0x9209: 'Flash', 0xa002: 'PixelXDimension', 0xa003: 'PixelYDimension', 0x9286: 'UserComment', 0x8769: 'ExifIFD', 0x8825: 'GPSIFD' };
  const GPS = { 1: 'GPSLatitudeRef', 2: 'GPSLatitude', 3: 'GPSLongitudeRef', 4: 'GPSLongitude', 6: 'GPSAltitude' };
  function exif(buf) {
    const v = new DataView(buf); if (v.getUint16(0) !== 0xffd8) return null; let o = 2;
    while (o < v.byteLength - 4) { const m = v.getUint16(o), len = v.getUint16(o + 2); if (m === 0xffe1 && v.getUint32(o + 4) === 0x45786966) { return tiff(v, o + 10); } if ((m & 0xff00) !== 0xff00) break; o += 2 + len; }
    return null;
  }
  function tiff(v, t) {
    const le = v.getUint16(t) === 0x4949, u16 = p => v.getUint16(p, le), u32 = p => v.getUint32(p, le), i32 = p => v.getInt32(p, le), out = {};
    const val = (type, cnt, p) => {
      const sz = { 1: 1, 2: 1, 3: 2, 4: 4, 5: 8, 7: 1, 9: 4, 10: 8 }[type] || 1, at = sz * cnt > 4 ? t + u32(p) : p;
      if (type === 2) { let s = ''; for (let i = 0; i < cnt; i++) { const c = v.getUint8(at + i); if (!c) break; s += String.fromCharCode(c); } return s.trim(); }
      const one = i => type === 3 ? u16(at + i * 2) : type === 4 ? u32(at + i * 4) : type === 9 ? i32(at + i * 4) : type === 5 ? u32(at + i * 8) / (u32(at + i * 8 + 4) || 1) : type === 10 ? i32(at + i * 8) / (i32(at + i * 8 + 4) || 1) : v.getUint8(at + i);
      if (type === 7) return cnt > 64 ? `(${cnt} bytes)` : Array.from({ length: cnt }, (_, i) => String.fromCharCode(v.getUint8(at + i))).join('').replace(/[^\x20-\x7e]/g, '').trim();
      return cnt === 1 ? one(0) : Array.from({ length: Math.min(cnt, 8) }, (_, i) => one(i));
    };
    const ifd = (p, map) => { const n = u16(p); for (let i = 0; i < n; i++) { const e = p + 2 + i * 12, tag = u16(e), name = map[tag]; if (!name) continue; try { out[name] = val(u16(e + 2), u32(e + 4), e + 8); } catch { } } };
    ifd(t + u32(t + 4), EXT); if (out.ExifIFD) ifd(t + out.ExifIFD, EXT); if (out.GPSIFD) ifd(t + out.GPSIFD, GPS);
    delete out.ExifIFD; delete out.GPSIFD; return out;
  }

  /* ---------------- filters ---------------- */
  const PRE = { none: [100, 100, 100, 0, 0, 0, 0, 0], vivid: [105, 115, 140, 0, 0, 0, 0, 0], bw: [100, 120, 0, 0, 0, 0, 0, 0], vintage: [105, 90, 80, 0, 0, 45, 0, 35], warm: [103, 105, 115, -8, 0, 20, 0, 0], cool: [100, 105, 95, 12, 0, 0, 0, 0], fade: [112, 80, 85, 0, 0, 10, 0, 0], drama: [95, 140, 110, 0, 0, 0, 0, 55] };
  const filterCSS = v => `brightness(${v.br}%) contrast(${v.co}%) saturate(${v.sa}%) hue-rotate(${v.hu}deg) blur(${v.bl}px) sepia(${v.se}%) grayscale(${v.gr}%) invert(${v.inv ? 100 : 0}%)`;

  const SEG = { url: 'vendor/tbx/models/silueta.onnx', size: 320, sess: null };
  async function segment(src, out) {
    await U.lib('ort'); const ort = window.ort;
    ort.env.wasm.wasmPaths = { wasm: U.abs('vendor/tbx/ort/ort-wasm-simd-threaded.wasm'), mjs: await U.modURL('vendor/tbx/ort/ort-wasm-simd-threaded.mjs') };
    ort.env.wasm.numThreads = 1;
    if (!SEG.sess) {
      const r = await fetch(U.abs(SEG.url)); if (!r.ok) throw new Error(tr('AI მოდელი ვერ მოიძებნა (vendor/tbx/models/silueta.onnx). გაუშვი get_models.ps1 ან ჩამოტვირთე rembg-ის silueta.onnx.', 'AI model not found (vendor/tbx/models/silueta.onnx). Run get_models.ps1 or download rembg silueta.onnx.'));
      const total = +r.headers.get('content-length') || 44e6, rd = r.body.getReader(), parts = []; let got = 0;
      for (; ;) { const { done, value } = await rd.read(); if (done) break; parts.push(value); got += value.length; U.prog(out, tr(`AI მოდელის ჩატვირთვა… ${U.size(got)} (მხოლოდ პირველად)`, `Loading AI model… ${U.size(got)} (first time only)`), got / total); }
      const buf = new Uint8Array(got); let o = 0; for (const p of parts) { buf.set(p, o); o += p.length; }
      U.prog(out, tr('მოდელის მომზადება…', 'Preparing model…'), 1);
      SEG.sess = await ort.InferenceSession.create(buf, { executionProviders: ['wasm'] });
    }
    U.prog(out, tr('ფონის ამოცნობა…', 'Detecting the subject…'), 1);
    const S2 = SEG.size, c = IX.draw(src, S2, S2), d = c.getContext('2d').getImageData(0, 0, S2, S2).data, inp = new Float32Array(3 * S2 * S2);
    let mx = 0; for (let i = 0; i < d.length; i += 4) mx = Math.max(mx, d[i], d[i + 1], d[i + 2]); mx = mx || 255;
    const mean = [0.485, 0.456, 0.406], sd = [0.229, 0.224, 0.225];
    for (let i = 0, p = 0; i < d.length; i += 4, p++) for (let ch = 0; ch < 3; ch++) inp[ch * S2 * S2 + p] = (d[i + ch] / mx - mean[ch]) / sd[ch];
    const feeds = { [SEG.sess.inputNames[0]]: new ort.Tensor('float32', inp, [1, 3, S2, S2]) };
    const res = await SEG.sess.run(feeds), m = res[SEG.sess.outputNames[0]].data;
    let lo = Infinity, hi = -Infinity; for (let i = 0; i < S2 * S2; i++) { lo = Math.min(lo, m[i]); hi = Math.max(hi, m[i]); }
    const mc = IX.cv(S2, S2), mx2 = mc.getContext('2d'), md = mx2.createImageData(S2, S2);
    for (let i = 0; i < S2 * S2; i++) { const a = (m[i] - lo) / (hi - lo || 1) * 255; md.data[i * 4] = md.data[i * 4 + 1] = md.data[i * 4 + 2] = 255; md.data[i * 4 + 3] = a; }
    mx2.putImageData(md, 0, 0); return mc;
  }

  let tessW = null, tessL = '';
  async function ocr(img, langs, out) {
    await U.lib('tess');
    if (!tessW || tessL !== langs) {
      if (tessW) await tessW.terminate();
      U.prog(out, tr('OCR ძრავის ჩატვირთვა…', 'Loading OCR engine…'), 0.05);
      tessW = await window.Tesseract.createWorker(langs.split('+'), 1, { workerPath: U.abs('vendor/tbx/tess/worker.min.js'), corePath: U.abs('vendor/tbx/tess/core'), langPath: U.abs('vendor/tbx/tess/lang'), cacheMethod: 'none', logger: m => { if (m.status) U.prog(out.__p || out, ({ 'recognizing text': tr('ტექსტის ამოცნობა…', 'Recognising text…'), 'loading language traineddata': tr('ენის მონაცემების ჩატვირთვა…', 'Loading language data…') })[m.status] || m.status, m.progress); } });
      tessL = langs;
    }
    return (await tessW.recognize(img)).data;
  }
  window.TBX.ocr = ocr;
  const LANGS = [['kat+eng', ['ქართული + ინგლისური', 'Georgian + English']], ['kat', ['ქართული', 'Georgian']], ['eng', ['ინგლისური', 'English']], ['rus', ['რუსული', 'Russian']], ['kat+eng+rus', ['ქართ. + ინგ. + რუს.', 'Geo + Eng + Rus']]];
  window.TBX.OCR_LANGS = LANGS;

  const POS = [['br', ['ქვედა მარჯვენა', 'Bottom right']], ['bl', ['ქვედა მარცხენა', 'Bottom left']], ['tr', ['ზედა მარჯვენა', 'Top right']], ['tl', ['ზედა მარცხენა', 'Top left']], ['c', ['ცენტრი', 'Centre']], ['b', ['ქვედა ცენტრი', 'Bottom centre']], ['tile', ['მთელ სურათზე (ბადე)', 'Tiled']]];
  const FONT = `'Noto Sans Georgian', 'FiraGO', Inter, Arial, sans-serif`;
  const RATIOS = [['0', ['თავისუფალი', 'Free']], ['1', '1:1'], ['0.8', '4:5'], ['1.7778', '16:9'], ['0.5625', '9:16'], ['1.5', '3:2'], ['1.3333', '4:3'], ['0.6667', '2:3']];

  add('image', [
    { id: 'img-resize', i: '↔', n: ['სურათის ზომის შეცვლა', 'Resize images'], k: 'resize image scale width height pixels zoma shecvla batch', d: ['ერთი ან ბევრი სურათის ზომის შეცვლა პროცენტით, სიგანით, სიმაღლით ან ზუსტი ზომით. თანაფარდობა ინახება, შედეგი ჩამოიტვირთება ცალ-ცალკე ან ZIP-ად.', 'Resize one or many images by percent, width, height or exact size. Aspect ratio is kept; download each or all as ZIP.'], wide: true,
      f: [F('files', true), R(S('mode', ['რეჟიმი', 'Mode'], [['pct', ['პროცენტი', 'Percent']], ['w', ['სიგანე', 'Width']], ['h', ['სიმაღლე', 'Height']], ['fit', ['ჩაეტიოს ჩარჩოში', 'Fit inside box']], ['exact', ['ზუსტი (გაწელვით)', 'Exact (stretch)']], ['cover', ['შევსება და მოჭრა', 'Fill and crop']]]), N('pct', ['%', '%'], 50, 1, 1000)), R(N('w', ['სიგანე px', 'Width px'], 1080, 1, 20000), N('h', ['სიმაღლე px', 'Height px'], 1080, 1, 20000)), R(S('fmt', ['ფორმატი', 'Format'], [['keep', ['იგივე', 'Same']], ['jpg', 'JPG'], ['png', 'PNG'], ['webp', 'WebP']]), RG('q', ['ხარისხი', 'Quality'], 90, 10, 100))],
      run: async ({ files, mode, pct, w, h, fmt, q }, U, out) => {
        const n = IX.need(files); if (n) return n; const res = [];
        for (const [i, f] of files.entries()) {
          U.prog(out, `${i + 1}/${files.length} · ${f.name}`, i / files.length); const im = await IX.load(f), W0 = im.width, H0 = im.height; let W, H, c;
          if (mode === 'pct') { W = W0 * pct / 100; H = H0 * pct / 100; } else if (mode === 'w') { W = w; H = w * H0 / W0; } else if (mode === 'h') { H = h; W = h * W0 / H0; } else if (mode === 'fit') { const s = Math.min(w / W0, h / H0); W = W0 * s; H = H0 * s; } else { W = w; H = h; }
          if (mode === 'cover') { const s = Math.max(w / W0, h / H0), t = IX.draw(im, W0 * s, H0 * s); c = IX.cv(w, h); c.getContext('2d').drawImage(t, -(t.width - w) / 2, -(t.height - h) / 2); }
          else c = W > W0 * 1.5 ? IX.unsharp(IX.lanczos(IX.draw(im, W0, H0), Math.round(W), Math.round(H)), 0.3) : IX.draw(im, W, H);
          const e = fmt === 'keep' ? (['jpg', 'png', 'webp'].includes(IX.extOf(f)) ? IX.extOf(f) : 'png') : fmt;
          res.push({ name: `${IX.base(f.name)}-${c.width}x${c.height}.${e}`, blob: await IX.blob(e === 'jpg' ? IX.flat(c) : c, e, q / 100), w: c.width, h: c.height, before: f.size });
        }
        return IX.results(res, 'resized.zip');
      } },
    { id: 'img-compress', i: '🗜', n: ['სურათის შეკუმშვა', 'Compress images'], k: 'compress image reduce size jpg webp optimize kb shekumshva', d: ['ამცირებს ფოტოს ზომას (KB/MB) ხარისხის შერჩევით, საჭიროებისამებრ მაქსიმალური სიგანითაც. აჩვენებს რამდენი პროცენტი დაიზოგა. WebP ჩვეულებრივ 25–35%-ით პატარაა JPG-ზე.', 'Reduces photo file size with a quality setting and optional max width, and shows how much was saved. WebP is usually 25–35% smaller than JPG.'], wide: true,
      f: [F('files', true), R(RG('q', ['ხარისხი', 'Quality'], 75, 10, 100), S('fmt', ['ფორმატი', 'Format'], [['jpg', 'JPG'], ['webp', 'WebP'], ['keep', ['იგივე', 'Same']]])), R(N('max', ['მაქს. სიგანე/სიმაღლე px (0 = არა)', 'Max side px (0 = off)'], 2048, 0, 20000), N('target', ['სასურველი ზომა KB (0 = არა)', 'Target size KB (0 = off)'], 0, 0, 100000))],
      run: async ({ files, q, fmt, max, target }, U, out) => {
        const n = IX.need(files); if (n) return n; const res = [];
        for (const [i, f] of files.entries()) {
          U.prog(out, `${i + 1}/${files.length} · ${f.name}`, i / files.length); const im = await IX.load(f); const s = max ? Math.min(1, max / Math.max(im.width, im.height)) : 1; let c = IX.draw(im, im.width * s, im.height * s);
          const e = fmt === 'keep' ? (IX.extOf(f) === 'png' ? 'png' : IX.extOf(f) === 'webp' ? 'webp' : 'jpg') : fmt; if (e === 'jpg') c = IX.flat(c);
          let qq = q / 100, b = await IX.blob(c, e, qq);
          if (target && e !== 'png') { let lo = 0.05, hi = qq; for (let k = 0; k < 7 && b.size > target * 1024; k++) { qq = (lo + hi) / 2; const t = await IX.blob(c, e, qq); if (t.size > target * 1024) hi = qq; else { lo = qq; b = t; } } if (b.size > target * 1024) b = await IX.blob(c, e, lo); }
          res.push({ name: `${IX.base(f.name)}.${e}`, blob: b, w: c.width, h: c.height, before: f.size });
        }
        return [IX.results(res, 'compressed.zip'), { note: ['PNG უდანაკარგოა, ამიტომ მისი ხარისხი არ იცვლება: ფოტოებისთვის აირჩიე JPG ან WebP.', 'PNG is lossless so quality has no effect: choose JPG or WebP for photos.'] }];
      } },
    { id: 'img-convert', i: '🔁', n: ['სურათის ფორმატის გადაყვანა', 'Convert image format'], k: 'convert image format png jpg webp bmp ico heic gif to png formatis gadayvana', d: ['PNG, JPG, WebP, BMP, ICO — ნებისმიერიდან ნებისმიერში, ბევრი ფაილი ერთად. JPG-ში გამჭვირვალე ფონი შენი არჩეული ფერით ივსება.', 'PNG, JPG, WebP, BMP, ICO — any to any, many files at once. Transparent areas are filled with your colour for JPG.'], wide: true,
      f: [F('files', true), R(S('to', ['რაში', 'To'], [['png', 'PNG'], ['jpg', 'JPG'], ['webp', 'WebP'], ['bmp', 'BMP'], ['ico', 'ICO']]), RG('q', ['ხარისხი', 'Quality'], 92, 10, 100), K('bg', ['ფონი (JPG/BMP)', 'Background (JPG/BMP)'], '#ffffff'))],
      run: async ({ files, to, q, bg }, U, out) => {
        const n = IX.need(files); if (n) return n; const res = [];
        for (const [i, f] of files.entries()) { U.prog(out, `${i + 1}/${files.length} · ${f.name}`, i / files.length); const im = await IX.load(f); let c = IX.draw(im, im.width, im.height); if (to === 'ico') c = IX.draw(im, Math.min(256, im.width), Math.min(256, im.width) * im.height / im.width); if (to === 'jpg' || to === 'bmp') c = IX.flat(c, bg); res.push({ name: `${IX.base(f.name)}.${to}`, blob: await IX.blob(c, to, q / 100), w: c.width, h: c.height, before: f.size }); }
        return IX.results(res, 'converted.zip');
      } },
    { id: 'img-crop', i: '✂', n: ['სურათის მოჭრა', 'Crop image'], k: 'crop image cut ratio 1:1 instagram mochra', d: ['მონიშნე არე მაუსით ან თითით (გადაათრიე, კუთხით გაადიდე). მზა თანაფარდობები: 1:1, 4:5, 16:9, 9:16 და სხვა.', 'Select an area with mouse or finger (drag, resize from the corner). Ready ratios: 1:1, 4:5, 16:9, 9:16 and more.'],
      ui: (el, U, out) => {
        el.innerHTML = `<label class="tb-f">${tr('სურათი', 'Image')}<input type="file" accept="image/*" class="tb-file"></label><div class="tb-row2"><label class="tb-f">${tr('თანაფარდობა', 'Ratio')}<select class="rat">${RATIOS.map(([v, l]) => `<option value="${v}">${U.esc(tr(l))}</option>`).join('')}</select></label><label class="tb-f">${tr('ფორმატი', 'Format')}<select class="fmt"><option>png</option><option>jpg</option><option>webp</option></select></label></div><div class="stage"></div><div class="tb-btns"><button class="tb-btn pri go" disabled>✂ ${tr('მოჭრა', 'Crop')}</button><span class="tb-hint info" style="margin:0;align-self:center"></span></div>`;
        let im = null, sel = null, name = 'image'; const info = el.querySelector('.info');
        el.querySelector('.tb-file').onchange = async e => { const f = e.target.files[0]; if (!f) return; name = f.name; im = await IX.load(f); const st = el.querySelector('.stage'); st.innerHTML = ''; sel = IX.selector(st, im, +el.querySelector('.rat').value, () => { const r = sel && sel.get(); if (r) info.textContent = `${r.w} × ${r.h} px`; }); el.querySelector('.go').disabled = false; };
        el.querySelector('.rat').onchange = e => sel && sel.ratio(+e.target.value);
        el.querySelector('.go').onclick = async () => { const r = sel.get(), c = IX.cv(r.w, r.h); c.getContext('2d').drawImage(im, r.x, r.y, r.w, r.h, 0, 0, r.w, r.h); const fm = el.querySelector('.fmt').value; out.innerHTML = ''; out.append(await IX.one(fm === 'jpg' ? IX.flat(c) : c, name.replace(/(\.[^.]+)?$/, '-crop$1'), fm)); };
      } },
    { id: 'img-rotate', i: '⟳', n: ['შემობრუნება და სარკე', 'Rotate & flip'], k: 'rotate flip mirror image 90 180 straighten shemobruneba', d: ['მოაბრუნე 90°/180°/270° ან ნებისმიერი კუთხით (ჰორიზონტის გასწორება), ასახე ჰორიზონტალურად ან ვერტიკალურად.', 'Rotate by 90°/180°/270° or any angle (straighten the horizon), mirror horizontally or vertically.'],
      f: [F(), R(RG('a', ['კუთხე °', 'Angle °'], 0, -180, 180), S('q', ['სწრაფი', 'Quick'], [['0', '—'], ['90', '90° ↻'], ['180', '180°'], ['270', '90° ↺']])), R(C('fh', ['ჰორიზონტალური სარკე', 'Flip horizontal']), C('fv', ['ვერტიკალური სარკე', 'Flip vertical'])), R(C('crop', ['ცარიელი კუთხეები მოიჭრას', 'Crop empty corners'], true), K('bg', ['ფონი (თუ არ იჭრება)', 'Background (if not cropped)'], '#00000000'))],
      run: async ({ file, a, q, fh, fv, crop, bg }) => {
        const n = IX.need(file); if (n) return n; const im = await IX.load(file), ang = ((+a + +q) % 360) * Math.PI / 180, W = im.width, H = im.height, cs = Math.abs(Math.cos(ang)), sn = Math.abs(Math.sin(ang));
        let OW = W * cs + H * sn, OH = W * sn + H * cs;
        if (crop && (+a % 90)) { const t = Math.abs(ang % (Math.PI / 2)); const s = Math.min(W, H) / (Math.min(W, H) * Math.cos(t) + Math.max(W, H) * Math.sin(t)); const rot90 = Math.round(Math.abs(+q) / 90) % 2; OW = (rot90 ? H : W) * s; OH = (rot90 ? W : H) * s; }
        const c = IX.cv(OW, OH), x = c.getContext('2d'); if (bg && !/^#?0{8}$/.test(bg) && bg !== '#00000000') { x.fillStyle = bg; x.fillRect(0, 0, c.width, c.height); } x.imageSmoothingQuality = 'high'; x.translate(c.width / 2, c.height / 2); x.rotate(ang); x.scale(fh ? -1 : 1, fv ? -1 : 1); x.drawImage(im, -W / 2, -H / 2);
        return IX.one(c, file.name, IX.extOf(file) === 'jpg' ? 'jpg' : 'png');
      } },
    { id: 'img-filters', i: '🎛', n: ['ფოტო ფილტრები და ფერის კორექცია', 'Photo filters & colour correction'], k: 'filter photo brightness contrast saturation vintage black white sepia blur effects filtri', d: ['სიკაშკაშე, კონტრასტი, გაჯერება, ტონი, სიმკვეთრე, ვინიეტი და მზა სტილები (ვინტაჟი, შავ-თეთრი, თბილი, ცივი, დრამა). ცვლილება მაშინვე ჩანს.', 'Brightness, contrast, saturation, hue, sharpness, vignette and ready looks (vintage, B&W, warm, cool, drama). Changes show instantly.'], wide: true,
      f: [F(), S('pre', ['მზა სტილი', 'Preset'], [['custom', ['ხელით', 'Manual']], ['vivid', ['ცოცხალი', 'Vivid']], ['bw', ['შავ-თეთრი', 'Black & white']], ['vintage', ['ვინტაჟი', 'Vintage']], ['warm', ['თბილი', 'Warm']], ['cool', ['ცივი', 'Cool']], ['fade', ['მქრქალი', 'Faded']], ['drama', ['დრამა', 'Drama']]]), R(RG('br', ['სიკაშკაშე %', 'Brightness %'], 100, 0, 200), RG('co', ['კონტრასტი %', 'Contrast %'], 100, 0, 200)), R(RG('sa', ['გაჯერება %', 'Saturation %'], 100, 0, 300), RG('hu', ['ტონი °', 'Hue °'], 0, -180, 180)), R(RG('se', ['სეპია %', 'Sepia %'], 0, 0, 100), RG('gr', ['შავ-თეთრი %', 'Greyscale %'], 0, 0, 100)), R(RG('bl', ['დაბინდვა px', 'Blur px'], 0, 0, 20), RG('sh', ['სიმკვეთრე', 'Sharpen'], 0, 0, 200)), R(RG('vi', ['ვინიეტი %', 'Vignette %'], 0, 0, 100), C('inv', ['ინვერსია', 'Invert']))],
      run: async (v) => {
        const n = IX.need(v.file); if (n) return n; const im = await IX.load(v.file);
        if (v.pre !== 'custom' && PRE[v.pre]) { const p = PRE[v.pre];[v.br, v.co, v.sa, v.hu, v.bl, v.se, v.gr, v.vi] = p; }
        const s = Math.min(1, 4000 / Math.max(im.width, im.height)), c = IX.cv(im.width * s, im.height * s), x = c.getContext('2d'); x.filter = filterCSS(v); x.drawImage(im, 0, 0, c.width, c.height); x.filter = 'none';
        if (+v.sh) IX.unsharp(c, v.sh / 100, 1.4);
        if (+v.vi) { const g = x.createRadialGradient(c.width / 2, c.height / 2, Math.min(c.width, c.height) * 0.35, c.width / 2, c.height / 2, Math.hypot(c.width, c.height) / 2); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, `rgba(0,0,0,${v.vi / 100 * 0.85})`); x.fillStyle = g; x.fillRect(0, 0, c.width, c.height); }
        return IX.one(c, v.file.name, IX.extOf(v.file) === 'png' ? 'png' : 'jpg', 0.92);
      } },
    { id: 'img-watermark', i: '©', n: ['ვოტერმარკი სურათზე', 'Watermark images'], k: 'watermark logo text copyright protect photo votermarki', d: ['ტექსტის ან ლოგოს დადება ერთ ან ბევრ ფოტოზე: პოზიცია, გამჭვირვალობა, ზომა, კუთხე ან მთელ სურათზე ბადედ.', 'Put text or a logo on one or many photos: position, opacity, size, angle or tiled across the image.'], wide: true,
      f: [F('files', true), I('t', ['ტექსტი', 'Text'], '© PromptCraft'), { k: 'logo', t: 'file', l: ['ლოგო (PNG, არასავალდებულო)', 'Logo (PNG, optional)'], accept: 'image/*' }, R(S('pos', ['პოზიცია', 'Position'], POS), RG('op', ['გამჭვირვალობა %', 'Opacity %'], 55, 5, 100)), R(RG('sz', ['ზომა %', 'Size %'], 5, 1, 30), RG('rot', ['კუთხე °', 'Angle °'], 0, -90, 90)), R(K('col', ['ფერი', 'Colour'], '#ffffff'), C('sh', ['ჩრდილი', 'Shadow'], true))],
      run: async ({ files, t, logo, pos, op, sz, rot, col, sh }, U, out) => {
        const n = IX.need(files); if (n) return n; const lg = logo ? await IX.load(logo) : null, res = [];
        for (const [i, f] of files.entries()) {
          U.prog(out, `${i + 1}/${files.length}`, i / files.length); const im = await IX.load(f), c = IX.draw(im, im.width, im.height), x = c.getContext('2d'), m = Math.min(c.width, c.height), fs = m * sz / 100;
          x.globalAlpha = op / 100; x.font = `700 ${fs}px ${FONT}`; x.fillStyle = col; x.textBaseline = 'middle'; x.textAlign = 'center'; if (sh) { x.shadowColor = 'rgba(0,0,0,.5)'; x.shadowBlur = fs / 6; }
          const tw = lg ? fs * 3 : x.measureText(t).width, th = lg ? fs * 3 * lg.height / lg.width : fs;
          const stamp = (cx, cy) => { x.save(); x.translate(cx, cy); x.rotate(rot * Math.PI / 180); if (lg) x.drawImage(lg, -tw / 2, -th / 2, tw, th); else x.fillText(t, 0, 0); x.restore(); };
          const pad = m * 0.04;
          if (pos === 'tile') { const sx = tw * 1.8 + fs, sy = th * 4; for (let yy = sy / 2, r = 0; yy < c.height + sy; yy += sy, r++) for (let xx = (r % 2) * sx / 2; xx < c.width + sx; xx += sx) stamp(xx, yy); }
          else { const P = { br: [c.width - pad - tw / 2, c.height - pad - th / 2], bl: [pad + tw / 2, c.height - pad - th / 2], tr: [c.width - pad - tw / 2, pad + th / 2], tl: [pad + tw / 2, pad + th / 2], c: [c.width / 2, c.height / 2], b: [c.width / 2, c.height - pad - th / 2] }[pos]; stamp(...P); }
          const e = IX.extOf(f) === 'png' ? 'png' : 'jpg'; res.push({ name: `${IX.base(f.name)}-wm.${e}`, blob: await IX.blob(e === 'jpg' ? IX.flat(c) : c, e, 0.92), w: c.width, h: c.height });
        }
        return IX.results(res, 'watermarked.zip');
      } },
    { id: 'img-text', i: '🅣', n: ['ტექსტი სურათზე / მემი', 'Text on image / meme'], k: 'meme generator caption text on photo top bottom impact memi', d: ['ზედა და ქვედა წარწერა მემის სტილში (თეთრი ასოები შავი კონტურით), ან ნებისმიერი წარწერა ფოტოზე. ქართული შრიფტი მუშაობს.', 'Top and bottom captions in meme style (white letters with black outline) or any caption on a photo. Georgian fonts work.'], wide: true,
      f: [F(), A('top', ['ზედა ტექსტი', 'Top text'], 'როცა კოდი პირველივე ცდაზე', 40), A('bot', ['ქვედა ტექსტი', 'Bottom text'], 'გაეშვა', 40), R(RG('fs', ['ზომა %', 'Size %'], 9, 3, 25), S('st', ['სტილი', 'Style'], [['meme', ['მემი (კონტური)', 'Meme (outline)']], ['bar', ['ზოლზე', 'On a bar']], ['clean', ['სუფთა ჩრდილით', 'Clean with shadow']]])), R(K('col', ['ფერი', 'Colour'], '#ffffff'), C('up', ['დიდი ასოები (ლათინური)', 'Uppercase (Latin)'], true))],
      run: async ({ file, top, bot, fs, st, col, up }) => {
        const n = IX.need(file); if (n) return n; const im = await IX.load(file), s = Math.min(1, 2400 / Math.max(im.width, im.height)), c = IX.draw(im, im.width * s, im.height * s), x = c.getContext('2d'), sz = c.width * fs / 100;
        /* never upper-case Georgian: toUpperCase() turns Mkhedruli into Mtavruli */
        const cap = t => up ? t.replace(/[a-zа-я]/g, ch => ch.toUpperCase()) : t;
        const wrap = (t, maxW) => { const out = []; for (const para of t.split('\n')) { let line = ''; for (const w of para.split(/\s+/)) { const tt = line ? line + ' ' + w : w; if (x.measureText(tt).width > maxW && line) { out.push(line); line = w; } else line = tt; } out.push(line); } return out.filter(l => l !== ''); };
        x.font = `900 ${sz}px ${st === 'meme' ? `Impact, 'Noto Sans Georgian', 'Arial Black', sans-serif` : FONT}`; x.textAlign = 'center'; x.lineJoin = 'round';
        const draw = (t, fromTop) => {
          const lines = wrap(cap(t), c.width * 0.92), lh = sz * 1.12, total = lines.length * lh, y0 = fromTop ? sz * 0.35 : c.height - total - sz * 0.35;
          if (st === 'bar' && lines.length) { x.fillStyle = 'rgba(0,0,0,.62)'; x.fillRect(0, fromTop ? 0 : y0 - sz * 0.25, c.width, total + sz * 0.6); }
          lines.forEach((l, i) => { const y = y0 + i * lh + sz * 0.9; if (st === 'meme') { x.strokeStyle = '#000'; x.lineWidth = sz / 7; x.strokeText(l, c.width / 2, y); } if (st === 'clean') { x.shadowColor = 'rgba(0,0,0,.7)'; x.shadowBlur = sz / 4; } x.fillStyle = col; x.fillText(l, c.width / 2, y); x.shadowBlur = 0; });
        };
        if (top) draw(top, true); if (bot) draw(bot, false); return IX.one(c, file.name.replace(/(\.[^.]+)?$/, '-meme$1'), 'jpg', 0.92);
      } },
    { id: 'img-collage', i: '▦', n: ['კოლაჟის შექმნა', 'Photo collage'], k: 'collage grid photos combine merge images side by side kolaji', d: ['2–16 ფოტოსგან ბადე ან ზოლი: სვეტების რაოდენობა, დაშორება, მომრგვალება, ფონი და საბოლოო სიგანე. ფოტოები თანაბრად იჭრება ცენტრიდან.', 'A grid or strip from 2–16 photos: columns, gap, rounding, background and final width. Photos are centre-cropped evenly.'], wide: true,
      f: [F('files', true), R(S('lay', ['განლაგება', 'Layout'], [['grid', ['ბადე', 'Grid']], ['h', ['ჰორიზონტალური ზოლი', 'Horizontal strip']], ['v', ['ვერტიკალური ზოლი', 'Vertical strip']]]), N('cols', ['სვეტები', 'Columns'], 2, 1, 8)), R(N('W', ['სიგანე px', 'Width px'], 1600, 200, 8000), S('ar', ['უჯრის ფორმა', 'Cell shape'], [['1', '1:1'], ['0.8', '4:5'], ['1.5', '3:2'], ['0.6667', '2:3'], ['1.7778', '16:9']])), R(RG('gap', ['დაშორება px', 'Gap px'], 12, 0, 80), RG('rad', ['მომრგვალება px', 'Radius px'], 0, 0, 80)), K('bg', ['ფონი', 'Background'], '#ffffff')],
      run: async ({ files, lay, cols, W, ar, gap, rad, bg }) => {
        const n = IX.need(files); if (n) return n; const ims = await Promise.all(files.slice(0, 16).map(IX.load)); const k = ims.length;
        const cl = lay === 'h' ? k : lay === 'v' ? 1 : Math.min(cols, k), rows = Math.ceil(k / cl), cw = (W - gap * (cl + 1)) / cl, ch = lay === 'grid' ? cw / ar : lay === 'h' ? cw / ar : cw / ar;
        const c = IX.cv(W, rows * ch + gap * (rows + 1)), x = c.getContext('2d'); x.fillStyle = bg; x.fillRect(0, 0, c.width, c.height);
        ims.forEach((im, i) => { const r = Math.floor(i / cl), col = i % cl, inRow = r === rows - 1 ? k - r * cl : cl, off = (cl - inRow) * (cw + gap) / 2, X = gap + col * (cw + gap) + off, Y = gap + r * (ch + gap), s = Math.max(cw / im.width, ch / im.height), sw = cw / s, sh = ch / s; x.save(); x.beginPath(); x.roundRect(X, Y, cw, ch, rad); x.clip(); x.drawImage(im, (im.width - sw) / 2, (im.height - sh) / 2, sw, sh, X, Y, cw, ch); x.restore(); });
        return IX.one(c, 'collage.jpg', 'jpg', 0.92);
      } },
    { id: 'img-to-svg', i: '✒', n: ['სურათი → SVG (ვექტორიზაცია)', 'Image → SVG (vectorise)'], k: 'png to svg vectorize trace vector logo icon converter vektori', d: ['რასტრულ სურათს (ლოგო, იკონი, ნახატი) აქცევს ვექტორულ SVG-ად, რომელიც ნებისმიერ ზომაზე მკვეთრია. საუკეთესოა მარტივი ფერების სურათებზე.', 'Turns a raster image (logo, icon, drawing) into a vector SVG that stays sharp at any size. Works best on images with few colours.'], wide: true, live: false, btn: ['ვექტორიზაცია', 'Vectorise'],
      f: [F(), R(N('cols', ['ფერების რაოდენობა', 'Number of colours'], 8, 2, 64), S('pre', ['დეტალიზაცია', 'Detail'], [['default', ['საშუალო', 'Medium']], ['detailed', ['მაღალი', 'High']], ['posterized2', ['პოსტერი', 'Poster']], ['curvy', ['მრუდები', 'Curvy']], ['sharp', ['მკვეთრი კუთხეები', 'Sharp corners']], ['smoothed', ['გლუვი', 'Smooth']]])), R(RG('blur', ['წინასწარი გაგლუვება', 'Pre-smoothing'], 0, 0, 5), N('max', ['მაქს. სიგანე (სისწრაფისთვის)', 'Max width (for speed)'], 800, 100, 3000))],
      run: async ({ file, cols, pre, blur, max }, U, out) => {
        const n = IX.need(file); if (n) return n; U.prog(out, tr('ვექტორიზაცია…', 'Vectorising…'), 0.3); await U.lib('tracer'); await new Promise(r => setTimeout(r, 30));
        const im = await IX.load(file), s = Math.min(1, max / im.width), c = IX.draw(im, im.width * s, im.height * s), d = c.getContext('2d').getImageData(0, 0, c.width, c.height);
        const T = window.ImageTracer, o = Object.assign({}, T.optionpresets[pre] || T.optionpresets.default, { numberofcolors: +cols, blurradius: +blur, viewbox: true, roundcoords: 1 });
        const svg = T.imagedataToSVG(d, o), blob = new Blob([svg], { type: 'image/svg+xml' });
        const box = U.el('div'); box.innerHTML = `<div style="background:repeating-conic-gradient(#222 0 25%,#2b2b31 0 50%) 0 0/18px 18px;border-radius:12px;padding:10px"><img src="${URL.createObjectURL(blob)}" style="max-width:100%;display:block;margin:auto;max-height:60vh"></div>`;
        return [box, { kv: [[['ზომა', 'Size'], U.size(blob.size)], [['ფორმები', 'Paths'], (svg.match(/<path/g) || []).length]] }, { file: { name: IX.base(file.name) + '.svg', data: blob } }];
      } },
    { id: 'bg-remove', i: '🪄', n: ['ფონის მოშორება (AI)', 'Remove background (AI)'], k: 'remove background ai transparent png cutout person product fonis moshoreba rembg', d: ['ხელოვნური ინტელექტი პოულობს მთავარ ობიექტს (ადამიანი, პროდუქტი, ცხოველი) და ფონს აშორებს: გამჭვირვალე PNG, ფერადი ფონი ან გაბუნდოვანებული ფონი. ყველაფერი შენს კომპიუტერზე მუშავდება.', 'AI finds the main subject (person, product, animal) and removes the background: transparent PNG, a colour, or a blurred background. Everything runs on your computer.'], wide: true, live: false, btn: ['ფონის მოშორება', 'Remove background'],
      f: [F(), R(S('mode', ['ახალი ფონი', 'New background'], [['none', ['გამჭვირვალე', 'Transparent']], ['color', ['ფერი', 'Colour']], ['blur', ['გაბუნდოვანებული', 'Blurred']], ['bw', ['შავ-თეთრი ფონი', 'B&W background']]]), K('bg', ['ფონის ფერი', 'Background colour'], '#ffffff')), R(RG('soft', ['კიდეების სირბილე', 'Edge softness'], 1, 0, 6), RG('thr', ['სიმკაცრე', 'Strictness'], 0, 0, 80))],
      run: async ({ file, mode, bg, soft, thr }, U, out) => {
        const n = IX.need(file); if (n) return n; const im = await IX.load(file), s = Math.min(1, 4096 / Math.max(im.width, im.height)), W = Math.round(im.width * s), H = Math.round(im.height * s), base = IX.draw(im, W, H);
        const mask = await segment(base, out), mc = IX.cv(W, H), mx = mc.getContext('2d'); mx.imageSmoothingQuality = 'high'; mx.filter = `blur(${soft * Math.max(W, H) / 1000}px)`; mx.drawImage(mask, 0, 0, W, H); mx.filter = 'none';
        if (+thr) { const d = mx.getImageData(0, 0, W, H); const k = thr / 100; for (let i = 3; i < d.data.length; i += 4) { const a = d.data[i] / 255; d.data[i] = Math.max(0, Math.min(1, (a - k / 2) / (1 - k))) * 255; } mx.putImageData(d, 0, 0); }
        const fg = IX.cv(W, H), fx = fg.getContext('2d'); fx.drawImage(base, 0, 0); fx.globalCompositeOperation = 'destination-in'; fx.drawImage(mc, 0, 0);
        let res = fg;
        if (mode !== 'none') { res = IX.cv(W, H); const x = res.getContext('2d'); if (mode === 'color') { x.fillStyle = bg; x.fillRect(0, 0, W, H); } else { x.filter = mode === 'blur' ? `blur(${Math.max(W, H) / 90}px)` : 'grayscale(1)'; x.drawImage(base, 0, 0); x.filter = 'none'; } x.drawImage(fg, 0, 0); }
        out.innerHTML = ''; return IX.one(res, IX.base(file.name) + '-nobg.png', mode === 'none' ? 'png' : 'jpg', 0.93);
      } },
    { id: 'img-upscale', i: '🔍', n: ['სურათის გადიდება (მაღალი ხარისხით)', 'Upscale image (high quality)'], k: 'upscale enlarge image resolution 2x 4x enhance sharpen gadideba', d: ['ადიდებს 2×, 3× ან 4×-ჯერ Lanczos-3 ალგორითმით და ფრთხილი გამკვეთრებით — ჩვეულებრივ გადიდებაზე ბევრად სუფთაა. საუკეთესოა პატარა ლოგოებზე, სკრინშოტებზე და ფოტოებზე.', 'Enlarges 2×, 3× or 4× with Lanczos-3 resampling and careful sharpening — much cleaner than ordinary scaling. Best for small logos, screenshots and photos.'], wide: true, live: false, btn: ['გადიდება', 'Upscale'],
      f: [F(), R(S('k', ['რამდენჯერ', 'Scale'], [['2', '2×'], ['3', '3×'], ['4', '4×']]), RG('sh', ['გამკვეთრება', 'Sharpening'], 45, 0, 150)), C('dn', ['ხმაურის შემცირება (JPEG არტეფაქტები)', 'Reduce noise (JPEG artefacts)'], true)],
      run: async ({ file, k, sh, dn }, U, out) => {
        const n = IX.need(file); if (n) return n; const im = await IX.load(file), W = im.width * k, H = im.height * k;
        if (W * H > 64e6) return { err: tr(`შედეგი ძალიან დიდია (${W}×${H}). აირჩიე ნაკლები მასშტაბი ან პატარა სურათი.`, `Result too large (${W}×${H}). Choose a smaller scale or image.`) };
        U.prog(out, tr('გადიდება…', 'Upscaling…'), 0.4); await new Promise(r => setTimeout(r, 30));
        let src = IX.draw(im, im.width, im.height); if (dn) { const t = IX.cv(src.width, src.height), x = t.getContext('2d'); x.filter = 'blur(0.45px)'; x.drawImage(src, 0, 0); src = t; }
        const c = IX.unsharp(IX.lanczos(src, W, H), sh / 100, 0.8 + k * 0.3);
        out.innerHTML = ''; return [await IX.one(c, `${IX.base(file.name)}-x${k}.png`, IX.extOf(file) === 'jpg' ? 'jpg' : 'png', 0.95), { note: ['ეს არის მაღალი ხარისხის მათემატიკური გადიდება. AI გადიდება (Real-ESRGAN) შემდეგ ვერსიაშია დაგეგმილი.', 'This is high-quality mathematical upscaling. AI upscaling (Real-ESRGAN) is planned for a later version.'] }];
      } },
    { id: 'img-exif', i: '🔎', n: ['სურათის ინფო, EXIF და მეტამონაცემების წაშლა', 'Image info, EXIF & strip metadata'], k: 'exif metadata gps location camera info remove strip privacy image info', d: ['აჩვენებს ზომას, ფორმატს, კამერას, ობიექტივს, ექსპოზიციას, თარიღს და GPS ლოკაციას (რუკის ბმულით). ერთი ღილაკით შლის ყველა მეტამონაცემს, სანამ ფოტოს გააზიარებ.', 'Shows size, format, camera, lens, exposure, date and GPS location (with a map link). One button strips all metadata before you share a photo.'], wide: true,
      f: [F()],
      run: async ({ file }) => {
        const n = IX.need(file); if (n) return n; const buf = await U.readBuf(file), im = await IX.load(file), e = exif(buf) || {}, g = (a, b) => (a / b) | 0, gcd = (a, b) => (b ? gcd(b, a % b) : a), d = gcd(im.width, im.height);
        const dms = v => Array.isArray(v) ? v[0] + v[1] / 60 + v[2] / 3600 : v; let gps = null;
        if (e.GPSLatitude && e.GPSLongitude) { const la = dms(e.GPSLatitude) * (e.GPSLatitudeRef === 'S' ? -1 : 1), lo = dms(e.GPSLongitude) * (e.GPSLongitudeRef === 'W' ? -1 : 1); gps = [la, lo]; }
        const rows = [[['ფაილი', 'File'], file.name], [['ზომა', 'Size'], `${im.width} × ${im.height} px · ${U.fmt(im.width * im.height / 1e6, 1)} MP`, 1], [['თანაფარდობა', 'Ratio'], `${im.width / d}:${im.height / d}`], [['ფაილის ზომა', 'File size'], U.size(file.size)], [['ტიპი', 'Type'], file.type || '—']];
        const lab = { Make: ['მწარმოებელი', 'Make'], Model: ['კამერა', 'Camera'], LensModel: ['ობიექტივი', 'Lens'], DateTimeOriginal: ['გადაღების დრო', 'Taken'], ExposureTime: ['ექსპოზიცია', 'Exposure'], FNumber: ['დიაფრაგმა', 'Aperture'], ISO: ['ISO', 'ISO'], FocalLength: ['ფოკუსი', 'Focal length'], FocalLength35mm: ['ფოკუსი (35mm)', 'Focal (35mm)'], Software: ['პროგრამა', 'Software'], Artist: ['ავტორი', 'Artist'], Copyright: ['საავტორო', 'Copyright'], Orientation: ['ორიენტაცია', 'Orientation'] };
        for (const [k, l] of Object.entries(lab)) if (e[k] !== undefined && e[k] !== '') { let v = e[k]; if (k === 'ExposureTime') v = v < 1 ? `1/${Math.round(1 / v)} s` : v + ' s'; if (k === 'FNumber') v = 'f/' + U.fmt(v, 1); if (k === 'FocalLength') v = U.fmt(v, 0) + ' mm'; if (k === 'FocalLength35mm') v = v + ' mm'; rows.push([l, String(v)]); }
        if (gps) rows.push([['📍 GPS', '📍 GPS'], `<a href="https://www.openstreetmap.org/?mlat=${gps[0]}&mlon=${gps[1]}#map=16/${gps[0]}/${gps[1]}" target="_blank" rel="noopener">${gps[0].toFixed(6)}, ${gps[1].toFixed(6)}</a>`, 1]);
        const strip = U.el('div', { class: 'tb-btns' }, `<button class="tb-btn pri">🧹 ${tr('მეტამონაცემების წაშლა და ჩამოტვირთვა', 'Strip metadata & download')}</button>`);
        strip.firstChild.onclick = async () => { const c = IX.draw(im, im.width, im.height), ex = IX.extOf(file), fm = ['png', 'webp'].includes(ex) ? ex : 'jpg'; U.dl(`${IX.base(file.name)}-clean.${fm}`, await IX.blob(fm === 'jpg' ? IX.flat(c) : c, fm, 0.95)); };
        return [{ kv: rows.map(r => [r[0], String(r[1]).startsWith('<a') ? r[1] : U.esc(r[1]), r[2] === 1 && !String(r[1]).startsWith('<a')]), raw: true }, gps ? { note: ['⚠ ეს ფოტო შეიცავს ზუსტ ლოკაციას. გაზიარებამდე წაშალე მეტამონაცემები.', '⚠ This photo contains an exact location. Strip metadata before sharing.'] } : Object.keys(e).length ? null : { note: ['EXIF მონაცემები ვერ მოიძებნა (ან უკვე წაშლილია).', 'No EXIF data found (or already stripped).'] }, strip];
      } },
    { id: 'img-censor', i: '▩', n: ['ბუნდოვანი / პიქსელური არე', 'Blur / pixelate an area'], k: 'blur face pixelate censor hide license plate privacy area dabundoveba', d: ['მონიშნე სახე, ნომერი ან პირადი ინფორმაცია და დაფარე დაბინდვით, პიქსელებით ან შავი ზოლით. რამდენიმე არე ზედიზედ.', 'Select a face, plate or private detail and hide it with blur, pixels or a black bar. Several areas one after another.'],
      ui: (el, U, out) => {
        el.innerHTML = `<label class="tb-f">${tr('სურათი', 'Image')}<input type="file" accept="image/*" class="tb-file"></label><div class="tb-row2"><label class="tb-f">${tr('ეფექტი', 'Effect')}<select class="ef"><option value="pix">${tr('პიქსელები', 'Pixelate')}</option><option value="blur">${tr('დაბინდვა', 'Blur')}</option><option value="bar">${tr('შავი ზოლი', 'Black bar')}</option></select></label><label class="tb-f">${tr('სიძლიერე', 'Strength')}<input type="range" class="str" min="4" max="60" value="18"></label></div><div class="stage"></div><div class="tb-btns"><button class="tb-btn go" disabled>▩ ${tr('მონიშნულის დაფარვა', 'Hide selection')}</button><button class="tb-btn pri save" disabled>⬇ ${tr('შენახვა', 'Save')}</button><button class="tb-btn undo" disabled>↶</button></div><div class="tb-hint">${tr('გადაათრიე სურათზე არის მოსანიშნად, მერე დააჭირე „დაფარვას“. გაიმეორე სხვა არეებისთვის.', 'Drag on the image to select, then press "Hide". Repeat for more areas.')}</div>`;
        let work = null, sel = null, name = 'image', hist = []; const st = el.querySelector('.stage');
        const show = () => { st.innerHTML = ''; sel = IX.selector(st, work, 0); };
        el.querySelector('.tb-file').onchange = async e => { const f = e.target.files[0]; if (!f) return; name = f.name; const im = await IX.load(f); work = IX.draw(im, im.width, im.height); hist = []; show(); el.querySelectorAll('button').forEach(b => (b.disabled = false)); };
        el.querySelector('.go').onclick = () => {
          const r = sel.get(), ef = el.querySelector('.ef').value, k = +el.querySelector('.str').value, x = work.getContext('2d'); hist.push(x.getImageData(0, 0, work.width, work.height));
          if (ef === 'bar') { x.fillStyle = '#000'; x.fillRect(r.x, r.y, r.w, r.h); }
          else if (ef === 'blur') { const t = IX.cv(work.width, work.height), tx = t.getContext('2d'); tx.filter = `blur(${k * Math.max(work.width, work.height) / 1500}px)`; tx.drawImage(work, 0, 0); x.drawImage(t, r.x, r.y, r.w, r.h, r.x, r.y, r.w, r.h); }
          else { const b = Math.max(2, Math.round(k * Math.max(work.width, work.height) / 1500)), t = IX.cv(Math.ceil(r.w / b), Math.ceil(r.h / b)); t.getContext('2d').drawImage(work, r.x, r.y, r.w, r.h, 0, 0, t.width, t.height); x.imageSmoothingEnabled = false; x.drawImage(t, 0, 0, t.width, t.height, r.x, r.y, r.w, r.h); x.imageSmoothingEnabled = true; }
          show();
        };
        el.querySelector('.undo').onclick = () => { if (hist.length) { work.getContext('2d').putImageData(hist.pop(), 0, 0); show(); } };
        el.querySelector('.save').onclick = async () => { out.innerHTML = ''; out.append(await IX.one(work, name.replace(/(\.[^.]+)?$/, '-hidden$1'), IX.extOf({ name }) === 'png' ? 'png' : 'jpg', 0.93)); };
      } },
    { id: 'img-frame', i: '🖼', n: ['ჩარჩო, ჩრდილი და ფონი სკრინშოტისთვის', 'Frame, shadow & backdrop (screenshot beautifier)'], k: 'screenshot beautifier frame border shadow rounded corners mockup background gradient avatar circle', d: ['სკრინშოტს ან ფოტოს ალამაზებს: მომრგვალებული კუთხეები, ჩრდილი, გრადიენტული ფონი, ბრაუზერის ჩარჩო ან წრიული ავატარი. იდეალურია პოსტებისთვის და პრეზენტაციებისთვის.', 'Beautifies a screenshot or photo: rounded corners, shadow, gradient backdrop, browser frame or round avatar. Ideal for posts and slides.'], wide: true,
      f: [F(), R(S('sty', ['სტილი', 'Style'], [['card', ['ბარათი ჩრდილით', 'Card with shadow']], ['browser', ['ბრაუზერის ფანჯარა', 'Browser window']], ['circle', ['წრიული ავატარი', 'Round avatar']], ['polaroid', ['პოლაროიდი', 'Polaroid']], ['border', ['მარტივი ჩარჩო', 'Simple border']]]), S('bgk', ['ფონი', 'Backdrop'], [['g1', ['ლაიმი → ცისფერი', 'Lime → blue']], ['g2', ['ვარდისფერი → ნარინჯისფერი', 'Pink → orange']], ['g3', ['იასამნისფერი → ლურჯი', 'Violet → blue']], ['dark', ['მუქი', 'Dark']], ['solid', ['ჩემი ფერი', 'My colour']], ['none', ['გამჭვირვალე', 'Transparent']]])), R(RG('pad', ['დაშორება %', 'Padding %'], 8, 0, 30), RG('rad', ['მომრგვალება', 'Radius'], 18, 0, 80)), R(K('col', ['ფერი (ჩარჩო/ფონი)', 'Colour (border/backdrop)'], '#c8ff5a'), RG('shd', ['ჩრდილი', 'Shadow'], 40, 0, 100))],
      run: async ({ file, sty, bgk, pad, rad, col, shd }) => {
        const n = IX.need(file); if (n) return n; const im = await IX.load(file), s = Math.min(1, 2400 / Math.max(im.width, im.height)), iw = Math.round(im.width * s), ih = Math.round(im.height * s), src = IX.draw(im, iw, ih);
        const p = Math.round(Math.max(iw, ih) * pad / 100), bar = sty === 'browser' ? Math.round(iw * 0.045) + 10 : 0, pol = sty === 'polaroid' ? Math.round(iw * 0.06) : 0;
        let W = iw + p * 2 + pol * 2, H = ih + p * 2 + bar + pol * (sty === 'polaroid' ? 4.5 : 2); if (sty === 'circle') { W = H = Math.min(iw, ih) + p * 2; }
        const c = IX.cv(W, H), x = c.getContext('2d');
        const G = { g1: ['#c8ff5a', '#4fc3f7'], g2: ['#ff6fb5', '#ffb347'], g3: ['#8e7bff', '#3b82f6'] }[bgk];
        if (G) { const g = x.createLinearGradient(0, 0, W, H); g.addColorStop(0, G[0]); g.addColorStop(1, G[1]); x.fillStyle = g; x.fillRect(0, 0, W, H); } else if (bgk === 'dark') { x.fillStyle = '#121216'; x.fillRect(0, 0, W, H); } else if (bgk === 'solid') { x.fillStyle = col; x.fillRect(0, 0, W, H); }
        x.shadowColor = `rgba(0,0,0,${shd / 160})`; x.shadowBlur = shd * Math.max(W, H) / 2500; x.shadowOffsetY = shd * Math.max(W, H) / 5000;
        if (sty === 'circle') { const d = Math.min(iw, ih); x.beginPath(); x.arc(W / 2, H / 2, d / 2, 0, Math.PI * 2); x.fillStyle = '#fff'; x.fill(); x.shadowColor = 'transparent'; x.save(); x.clip(); x.drawImage(src, (iw - d) / 2, (ih - d) / 2, d, d, p, p, d, d); x.restore(); if (bgk === 'solid' || bgk === 'none') { x.lineWidth = Math.max(4, d / 40); x.strokeStyle = col; x.stroke(); } return IX.one(c, IX.base(file.name) + '-avatar.png', 'png'); }
        if (sty === 'polaroid') { x.fillStyle = '#fbfbf7'; x.fillRect(p, p, iw + pol * 2, ih + pol * 4.5); x.shadowColor = 'transparent'; x.drawImage(src, p + pol, p + pol); return IX.one(c, IX.base(file.name) + '-polaroid.png', 'png'); }
        const r = sty === 'border' ? 0 : rad * Math.max(iw, ih) / 1000; x.beginPath(); x.roundRect(p, p, iw, ih + bar, r); x.fillStyle = sty === 'browser' ? '#1e1e24' : sty === 'border' ? col : '#fff'; x.fill(); x.shadowColor = 'transparent';
        if (sty === 'border') { const b = Math.max(3, iw / 60); x.drawImage(src, p + b, p + b, iw - 2 * b, ih - 2 * b); }
        else { if (sty === 'browser') { ['#ff5f57', '#febc2e', '#28c840'].forEach((cc, i) => { x.beginPath(); x.arc(p + bar * 0.55 + i * bar * 0.45, p + bar / 2, bar * 0.14, 0, 7); x.fillStyle = cc; x.fill(); }); x.fillStyle = '#2c2c34'; x.beginPath(); x.roundRect(p + bar * 2, p + bar * 0.25, iw - bar * 2.6, bar * 0.5, bar * 0.25); x.fill(); } x.save(); x.beginPath(); x.roundRect(p, p + bar, iw, ih, sty === 'browser' ? [0, 0, r, r] : r); x.clip(); x.drawImage(src, p, p + bar); x.restore(); }
        return IX.one(c, IX.base(file.name) + '-framed.png', 'png');
      } },
    { id: 'img-ico', i: '⭐', n: ['ICO / ფავიკონი სურათიდან', 'ICO / favicon from image'], k: 'ico favicon converter png to ico icon sizes apple touch', d: ['ლოგოდან ქმნის favicon.ico-ს (16–256px ერთ ფაილში), PNG ზომებს Apple/Android-ისთვის და HTML კოდს.', 'Builds favicon.ico (16–256px in one file), PNG sizes for Apple/Android and the HTML code from your logo.'], wide: true,
      f: [F(), R(C('sq', ['კვადრატად მოჭრა ცენტრიდან', 'Crop to square from centre'], true), K('bg', ['ფონი (გამჭვირვალისთვის)', 'Background (for transparent)'], '#00000000'))],
      run: async ({ file, sq, bg }) => {
        const n = IX.need(file); if (n) return n; const im = await IX.load(file), d = Math.min(im.width, im.height);
        const mk = sz => { const c = IX.cv(sz, sz), x = c.getContext('2d'); if (bg && bg !== '#00000000') { x.fillStyle = bg; x.fillRect(0, 0, sz, sz); } x.imageSmoothingQuality = 'high'; if (sq) x.drawImage(IX.draw(im, im.width * sz / d, im.height * sz / d), -(im.width * sz / d - sz) / 2, -(im.height * sz / d - sz) / 2); else { const s = sz / Math.max(im.width, im.height); x.drawImage(IX.draw(im, im.width * s, im.height * s), (sz - im.width * s) / 2, (sz - im.height * s) / 2); } return c; };
        const ico = await IX.ico([16, 32, 48, 64, 128, 256].map(mk)), pngs = await Promise.all([[180, 'apple-touch-icon.png'], [192, 'android-chrome-192.png'], [512, 'android-chrome-512.png'], [32, 'favicon-32.png'], [16, 'favicon-16.png']].map(async ([s, nm]) => ({ name: nm, blob: await IX.blob(mk(s), 'png'), w: s, h: s })));
        return [IX.results([{ name: 'favicon.ico', blob: ico, w: 256, h: 256 }, ...pngs], 'favicons.zip'), '<link rel="icon" href="/favicon.ico" sizes="any">\n<link rel="icon" type="image/png" sizes="32x32" href="/favicon-32.png">\n<link rel="apple-touch-icon" href="/apple-touch-icon.png">\n<link rel="manifest" href="/site.webmanifest">'];
      } },
    { id: 'img-gif', i: '🎞', n: ['ანიმირებული GIF სურათებიდან', 'Animated GIF from images'], k: 'gif maker animated gif from images slideshow animation', d: ['რამდენიმე სურათიდან ქმნის ანიმირებულ GIF-ს: კადრის ხანგრძლივობა, ზომა, ციკლი და ბუმერანგი (წინ-უკან).', 'Makes an animated GIF from several images: frame duration, size, loop and boomerang (forward-back).'], wide: true, live: false, btn: ['GIF-ის შექმნა', 'Make GIF'],
      f: [F('files', true), R(N('ms', ['კადრი (მწმ)', 'Frame (ms)'], 500, 20, 10000), N('W', ['სიგანე px', 'Width px'], 480, 32, 1200)), R(C('boom', ['ბუმერანგი', 'Boomerang']), N('loops', ['გამეორება (0 = უსასრულო)', 'Repeat (0 = forever)'], 0, 0, 100))],
      run: async ({ files, ms, W, boom, loops }, U, out) => {
        const n = IX.need(files); if (n) return n; if (files.length < 2) return { note: ['აირჩიე მინიმუმ 2 სურათი.', 'Choose at least 2 images.'] };
        const G = await U.mod('vendor/tbx/gifenc.mjs'), ims = await Promise.all(files.map(IX.load)), H = Math.round(W * ims[0].height / ims[0].width), enc = G.GIFEncoder();
        let seq = ims.map((_, i) => i); if (boom) seq = seq.concat(seq.slice(1, -1).reverse());
        for (const [k, i] of seq.entries()) { U.prog(out, `${k + 1}/${seq.length}`, k / seq.length); const im = ims[i], c = IX.cv(W, H), x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, W, H); const s = Math.max(W / im.width, H / im.height); x.drawImage(IX.draw(im, im.width * s, im.height * s), (W - im.width * s) / 2, (H - im.height * s) / 2); const d = x.getImageData(0, 0, W, H).data, pal = G.quantize(d, 256), idx = G.applyPalette(d, pal); enc.writeFrame(idx, W, H, { palette: pal, delay: ms, repeat: loops ? loops : 0 }); await new Promise(r => setTimeout(r)); }
        enc.finish(); const blob = new Blob([enc.bytes()], { type: 'image/gif' }); out.innerHTML = '';
        return IX.results([{ name: 'animation.gif', blob, w: W, h: H }]);
      } },
    { id: 'img-split', i: '⊞', n: ['სურათის დაჭრა ნაწილებად (Instagram ბადე)', 'Split image into tiles (Instagram grid)'], k: 'split image grid tiles instagram carousel panorama slice', d: ['ჭრის სურათს სტრიქონებად და სვეტებად: Instagram-ის 3×3 ბადისთვის, პანორამული კარუსელისთვის ან ბეჭდვისთვის. ნაწილები ჩამოიტვირთება ZIP-ად, სწორი თანმიმდევრობით.', 'Splits an image into rows and columns: for a 3×3 Instagram grid, a panoramic carousel or printing. Pieces download as a ZIP in the right order.'], wide: true,
      f: [F(), R(N('rows', ['სტრიქონები', 'Rows'], 1, 1, 10), N('cols', ['სვეტები', 'Columns'], 3, 1, 10)), C('sq', ['ნაწილები კვადრატული (1080×1080)', 'Square pieces (1080×1080)'], false)],
      run: async ({ file, rows, cols, sq }) => {
        const n = IX.need(file); if (n) return n; const im = await IX.load(file); let src = IX.draw(im, im.width, im.height);
        if (sq) { const tw = 1080 * cols, th = 1080 * rows, s = Math.max(tw / im.width, th / im.height), t = IX.draw(im, im.width * s, im.height * s); src = IX.cv(tw, th); src.getContext('2d').drawImage(t, -(t.width - tw) / 2, -(t.height - th) / 2); }
        const tw = src.width / cols, th = src.height / rows, res = [];
        for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) { const t = IX.cv(tw, th); t.getContext('2d').drawImage(src, c * tw, r * th, tw, th, 0, 0, t.width, t.height); res.push({ name: `${IX.base(file.name)}-${U.pad(r * cols + c + 1)}.jpg`, blob: await IX.blob(IX.flat(t), 'jpg', 0.93), w: t.width, h: t.height }); }
        return [IX.results(res, 'tiles.zip'), rows > 1 ? { note: ['Instagram-ზე ბადისთვის ატვირთე ბოლოდან პირველისკენ (ბოლო ნაწილი პირველი).', 'For an Instagram grid upload from last to first (last piece first).'] } : null];
      } },
    { id: 'img-compare', i: '◧', n: ['ორი სურათის შედარება (სლაიდერი)', 'Compare two images (slider)'], k: 'compare before after slider image difference', d: ['„მანამდე / მერე“ სლაიდერი: ატვირთე ორი სურათი და გადაათრიე ხაზი. ასევე აჩვენებს განსხვავების რუკას.', '"Before / after" slider: upload two images and drag the line. Also shows a difference map.'], wide: true,
      f: [R({ k: 'a', t: 'file', l: ['მანამდე', 'Before'], accept: 'image/*' }, { k: 'b', t: 'file', l: ['მერე', 'After'], accept: 'image/*' }), C('diff', ['განსხვავების რუკა', 'Difference map'])],
      run: async ({ a, b, diff }) => {
        if (!a || !b) return { note: ['ატვირთე ორივე სურათი.', 'Upload both images.'] }; const A1 = await IX.load(a), B1 = await IX.load(b), W = Math.min(A1.width, 1600), H = Math.round(W * A1.height / A1.width), ca = IX.draw(A1, W, H), cb = IX.draw(B1, W, H);
        if (diff) { const x = ca.getContext('2d'), da = x.getImageData(0, 0, W, H), db = cb.getContext('2d').getImageData(0, 0, W, H).data; let ch = 0; for (let i = 0; i < da.data.length; i += 4) { const dd = (Math.abs(da.data[i] - db[i]) + Math.abs(da.data[i + 1] - db[i + 1]) + Math.abs(da.data[i + 2] - db[i + 2])) / 3; if (dd > 12) ch++; da.data[i] = Math.min(255, dd * 4); da.data[i + 1] = da.data[i + 2] = dd > 12 ? 40 : dd; } x.putImageData(da, 0, 0); const u = ca.toDataURL(); return [{ img: u, name: 'difference.png' }, { kv: [[['შეცვლილი პიქსელები', 'Changed pixels'], U.fmt(ch / (W * H) * 100, 2) + '%', 1]] }]; }
        const box = U.el('div', { class: 'tb-cmp' }); box.innerHTML = `<img src="${cb.toDataURL('image/jpeg', 0.9)}"><div class="top"><img src="${ca.toDataURL('image/jpeg', 0.9)}"></div><div class="bar"></div>`;
        const set = f => { box.querySelector('.top').style.width = f * 100 + '%'; box.querySelector('.bar').style.left = f * 100 + '%'; box.querySelector('.top img').style.width = box.clientWidth + 'px'; };
        const mv = e => { const r = box.getBoundingClientRect(); set(Math.min(1, Math.max(0, (e.clientX - r.left) / r.width))); };
        box.addEventListener('pointerdown', e => { box.setPointerCapture(e.pointerId); mv(e); box.onpointermove = mv; }); box.addEventListener('pointerup', () => (box.onpointermove = null));
        requestAnimationFrame(() => set(0.5)); return [box, { note: ['მარცხნივ „მანამდე“, მარჯვნივ „მერე“.', 'Left is "before", right is "after".'] }];
      } },
    { id: 'img-ocr', i: '🔤', n: ['ტექსტის ამოღება სურათიდან (OCR, ქართული)', 'Text from image (OCR, Georgian)'], k: 'ocr image to text extract text recognize georgian scan photo teqstis amogeba', d: ['ფოტოდან, სკრინშოტიდან ან სკანიდან ამოიღებს ტექსტს: ქართული, ინგლისური და რუსული. ყველაფერი ოფლაინ, შენს კომპიუტერზე. საუკეთესო შედეგისთვის გამოიყენე მკვეთრი, სწორი ფოტო.', 'Extracts text from a photo, screenshot or scan: Georgian, English and Russian. Fully offline on your computer. Use a sharp, straight photo for best results.'], wide: true, live: false, btn: ['ტექსტის ამოღება', 'Extract text'],
      f: [F(), R(S('lang', ['ენა', 'Language'], LANGS), C('pre', ['გაუმჯობესება (შავ-თეთრი, კონტრასტი)', 'Enhance (greyscale, contrast)'], true))],
      run: async ({ file, lang, pre }, U, out) => {
        const n = IX.need(file); if (n) return n; const im = await IX.load(file), s = Math.max(1, Math.min(2.5, 1800 / Math.max(im.width, im.height))), c = IX.cv(im.width * s, im.height * s), x = c.getContext('2d'); if (pre) x.filter = 'grayscale(1) contrast(1.35)'; x.drawImage(im, 0, 0, c.width, c.height);
        const d = await ocr(c, lang, out); out.innerHTML = ''; const txt = (d.text || '').trim();
        return [{ kv: [[['სიზუსტე', 'Confidence'], Math.round(d.confidence || 0) + '%', 1], [['სიტყვები', 'Words'], txt ? txt.split(/\s+/).length : 0]] }, txt || tr('ტექსტი ვერ მოიძებნა.', 'No text found.')];
      } },
    { id: 'signature', i: '✍', n: ['ხელმოწერის შექმნა', 'Draw a signature'], k: 'signature draw sign pad transparent png handwriting xelmotsera', d: ['მოაწერე ხელი მაუსით ან თითით და ჩამოტვირთე გამჭვირვალე PNG — დოკუმენტებისთვის და PDF ხელმოწერის ხელსაწყოსთვის.', 'Sign with mouse or finger and download a transparent PNG — for documents and the PDF signing tool.'],
      ui: (el, U) => {
        el.innerHTML = `<div class="tb-row2"><label class="tb-f">${tr('ფერი', 'Colour')}<input type="color" class="col" value="#0b2a8a"></label><label class="tb-f">${tr('სისქე', 'Width')}<input type="range" class="wd" min="1" max="12" value="3"></label></div><canvas class="pad" width="1200" height="400" style="width:100%;max-width:720px;aspect-ratio:3/1;background:#fff;border-radius:12px;touch-action:none;cursor:crosshair;display:block"></canvas><div class="tb-btns"><button class="tb-btn pri save">⬇ PNG</button><button class="tb-btn clr">${tr('გასუფთავება', 'Clear')}</button><button class="tb-btn copy">${tr('PDF-ში ჩასასმელად შენახვა', 'Keep for PDF signing')}</button></div>`;
        const c = el.querySelector('.pad'), x = c.getContext('2d'); let dn = false, pts = [];
        const pos = e => { const r = c.getBoundingClientRect(); return [(e.clientX - r.left) * c.width / r.width, (e.clientY - r.top) * c.height / r.height, e.pressure || 0.5]; };
        c.onpointerdown = e => { dn = true; pts = [pos(e)]; c.setPointerCapture(e.pointerId); };
        c.onpointermove = e => { if (!dn) return; const p = pos(e); pts.push(p); if (pts.length < 3) return; const [a, b, d] = pts.slice(-3); x.strokeStyle = el.querySelector('.col').value; x.lineCap = x.lineJoin = 'round'; x.lineWidth = el.querySelector('.wd').value * 2 * (0.6 + p[2] * 0.8); x.beginPath(); x.moveTo((a[0] + b[0]) / 2, (a[1] + b[1]) / 2); x.quadraticCurveTo(b[0], b[1], (b[0] + d[0]) / 2, (b[1] + d[1]) / 2); x.stroke(); };
        c.onpointerup = () => (dn = false);
        const trim = () => { const d = x.getImageData(0, 0, c.width, c.height).data; let x0 = c.width, y0 = c.height, x1 = 0, y1 = 0; for (let y = 0; y < c.height; y++) for (let xx = 0; xx < c.width; xx++) if (d[(y * c.width + xx) * 4 + 3]) { x0 = Math.min(x0, xx); x1 = Math.max(x1, xx); y0 = Math.min(y0, y); y1 = Math.max(y1, y); } if (x1 < x0) return null; const t = IX.cv(x1 - x0 + 20, y1 - y0 + 20); t.getContext('2d').drawImage(c, x0 - 10, y0 - 10, t.width, t.height, 0, 0, t.width, t.height); return t; };
        el.querySelector('.clr').onclick = () => x.clearRect(0, 0, c.width, c.height);
        el.querySelector('.save').onclick = () => { const t = trim(); if (t) t.toBlob(b => U.dl('signature.png', b)); };
        el.querySelector('.copy').onclick = e => { const t = trim(); if (t) { try { localStorage.setItem('pc.tbx.sig', t.toDataURL('image/png')); } catch { } e.target.textContent = '✓ ' + tr('შენახულია', 'Saved'); } };
      } },
  ]);
})();
