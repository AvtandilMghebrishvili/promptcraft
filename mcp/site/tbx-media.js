/* PromptCraft Toolbox: audio, video and recording tools (our own code).
   Libraries (lazy): Mediabunny (MPL-2.0, unmodified) + @mediabunny/mp3-encoder (MPL-2.0, contains LAME, LGPL),
   gifenc (MIT), JSZip (MIT). Everything runs locally with WebCodecs / Web Audio. See vendor/tbx/LICENSES.txt. */
(() => {
  const { cat, add, U } = window.TBX;
  const IX = window.TBX.IX;
  const N = (k, l, v, min, max, step) => ({ k, t: 'n', l, v, min, max, step });
  const S = (k, l, o, v) => ({ k, t: 'sel', l, o, v: v ?? (Array.isArray(o[0]) ? o[0][0] : o[0]) });
  const C = (k, l, v = false) => ({ k, t: 'chk', l, v });
  const A = (k, l, v = '', h) => ({ k, t: 'a', l, v, h });
  const RG = (k, l, v, min, max, step) => ({ k, t: 'range', l, v, min, max, step });
  const R = (...f) => ({ t: 'row', f });
  const AF = (k = 'file', multi = false, l = multi ? ['აუდიო ფაილები', 'Audio files'] : ['აუდიო ან ვიდეო ფაილი', 'Audio or video file']) => ({ k, t: 'file', l, accept: 'audio/*,video/*,.mp3,.wav,.m4a,.ogg,.opus,.flac,.aac,.webm,.mp4,.mov', multi });
  const VF = (k = 'file', l = ['ვიდეო ფაილი', 'Video file']) => ({ k, t: 'file', l, accept: 'video/*,.mp4,.mov,.webm,.mkv,.m4v' });
  const tr = U.tr;
  cat('audio', '🎧', ['აუდიო', 'Audio'], 22);
  cat('video', '🎬', ['ვიდეო და ჩაწერა', 'Video & recording'], 23);

  /* safety net: an async button handler that fails must not leave the progress bar spinning */
  if (!window.__tbxMediaGuard) { window.__tbxMediaGuard = 1; window.addEventListener('unhandledrejection', ev => { const o = document.querySelector('.tb-out'); if (o && o.querySelector('.tb-prog')) { const e = ev.reason; o.innerHTML = `<div class="tb-err">${U.esc((e && e.message) || String(e))}</div>`; } }); }
  /* ---------------- Mediabunny loader ---------------- */
  let MBp = null, MBurl = '';
  function MB() {
    return (MBp = MBp || (async () => { MBurl = await U.modURL('vendor/tbx/mediabunny.min.mjs'); return import(MBurl); })());
  }
  let MP3p = null;
  function MP3() { // the encoder imports "mediabunny" by name: point it at our loaded copy so both share one module
    return (MP3p = MP3p || (async () => {
      const m = await MB(), r = await fetch(U.abs('vendor/tbx/mediabunny-mp3.min.mjs')); if (!r.ok) throw new Error('mp3 encoder');
      const src = (await r.text()).replace(/from\s*"mediabunny"/g, `from"${MBurl}"`);
      const e = await import(URL.createObjectURL(new Blob([src], { type: 'text/javascript' })));
      e.registerMp3Encoder(); return true;
    })());
  }
  const FMT = {
    mp4: ['Mp4OutputFormat', 'video/mp4'], webm: ['WebMOutputFormat', 'video/webm'], mov: ['MovOutputFormat', 'video/quicktime'], mkv: ['MkvOutputFormat', 'video/x-matroska'],
    mp3: ['Mp3OutputFormat', 'audio/mpeg'], wav: ['WavOutputFormat', 'audio/wav'], ogg: ['OggOutputFormat', 'audio/ogg'], m4a: ['Mp4OutputFormat', 'audio/mp4'], m4r: ['Mp4OutputFormat', 'audio/mp4'], aac: ['AdtsOutputFormat', 'audio/aac'], weba: ['WebMOutputFormat', 'audio/webm'],
  };
  const QMAP = m => ({ vlow: m.QUALITY_VERY_LOW, low: m.QUALITY_LOW, med: m.QUALITY_MEDIUM, high: m.QUALITY_HIGH, vhigh: m.QUALITY_VERY_HIGH });
  const fmtObj = (m, f) => (f === 'mp4' || f === 'm4a' || f === 'm4r' || f === 'mov') ? new m[FMT[f][0]]({ fastStart: 'in-memory' }) : new m[FMT[f][0]]();
  const input = async (m, file) => new m.Input({ source: new m.BlobSource(file), formats: m.ALL_FORMATS });
  const base = n => String(n || 'media').replace(/\.[^.]+$/, '');
  const tfmt = s => { s = Math.max(0, s || 0); const h = Math.floor(s / 3600), mi = Math.floor(s % 3600 / 60), se = s % 60; return (h ? h + ':' + U.pad(mi) : mi) + ':' + U.pad(se.toFixed(1), 4); };
  const parseT = s => { if (typeof s === 'number') return s; const p = String(s || '0').trim().split(':').map(Number); return p.reduce((a, b) => a * 60 + b, 0); };

  /* generic conversion with progress */
  async function convert(file, f, opts, out, label) {
    const m = await MB(); if (f === 'mp3') await MP3();
    const inp = await input(m, file), fmt = fmtObj(m, f), target = new m.BufferTarget(), output = new m.Output({ format: fmt, target });
    const conv = await m.Conversion.init({ input: inp, output, showWarnings: false, ...opts(m, fmt) });
    if (!conv.isValid) throw new Error(tr('ამ ფაილის გადაყვანა ამ ფორმატში ვერ ხერხდება: ', 'This file cannot be converted to this format: ') + conv.discardedTracks.map(d => d.reason).join(', '));
    conv.onProgress = p => U.prog(out, (label || tr('დამუშავება…', 'Processing…')) + ' ' + Math.round(p * 100) + '%', p);
    U.prog(out, label || tr('დამუშავება…', 'Processing…'), 0);
    await conv.execute();
    return new Blob([target.buffer], { type: FMT[f][1] });
  }
  /* AudioBuffer -> file */
  async function encodeAudio(buf, f, kbps = 192) {
    if (f === 'wav') return wav(buf);
    const m = await MB(); if (f === 'mp3') await MP3();
    const fmt = fmtObj(m, f), target = new m.BufferTarget(), output = new m.Output({ format: fmt, target });
    const codec = await m.getFirstEncodableAudioCodec(fmt.getSupportedAudioCodecs(), { numberOfChannels: buf.numberOfChannels, sampleRate: buf.sampleRate });
    if (!codec) throw new Error(tr('ეს ბრაუზერი ამ ფორმატს ვერ ქმნის. სცადე WAV ან MP3.', 'This browser cannot encode this format. Try WAV or MP3.'));
    if (codec === 'aac') kbps = Math.min(kbps, 192); /* Windows/macOS AAC encoders reject > 192 kbps */
    const src = new m.AudioBufferSource({ codec, bitrate: kbps * 1000 }); output.addAudioTrack(src); await output.start(); await src.add(buf); src.close(); await output.finalize();
    return new Blob([target.buffer], { type: FMT[f][1] });
  }
  function wav(buf) {
    const ch = buf.numberOfChannels, n = buf.length, sr = buf.sampleRate, d = new DataView(new ArrayBuffer(44 + n * ch * 2)); const w = (o, s) => [...s].forEach((c, i) => d.setUint8(o + i, c.charCodeAt(0)));
    w(0, 'RIFF'); d.setUint32(4, 36 + n * ch * 2, true); w(8, 'WAVEfmt '); d.setUint32(16, 16, true); d.setUint16(20, 1, true); d.setUint16(22, ch, true); d.setUint32(24, sr, true); d.setUint32(28, sr * ch * 2, true); d.setUint16(32, ch * 2, true); d.setUint16(34, 16, true); w(36, 'data'); d.setUint32(40, n * ch * 2, true);
    const cs = Array.from({ length: ch }, (_, i) => buf.getChannelData(i)); let o = 44; for (let i = 0; i < n; i++) for (let c = 0; c < ch; c++) { const v = Math.max(-1, Math.min(1, cs[c][i])); d.setInt16(o, v < 0 ? v * 0x8000 : v * 0x7fff, true); o += 2; }
    return new Blob([d.buffer], { type: 'audio/wav' });
  }
  let AC = null; const ac = () => (AC = AC || new (window.AudioContext || window.webkitAudioContext)());
  const decode = async f => { try { return await ac().decodeAudioData(await U.readBuf(f)); } catch { throw new Error(tr('ამ ფაილიდან ხმის წაკითხვა ვერ მოხერხდა.', 'Could not read audio from this file.')); } };
  const offline = (ch, len, sr) => new OfflineAudioContext(ch, Math.max(1, Math.round(len)), sr);
  const slice = (buf, a, b) => { const sr = buf.sampleRate, s = Math.max(0, Math.floor(a * sr)), e = Math.min(buf.length, Math.floor(b * sr)), o = new AudioBuffer({ length: Math.max(1, e - s), numberOfChannels: buf.numberOfChannels, sampleRate: sr }); for (let c = 0; c < buf.numberOfChannels; c++) o.copyToChannel(buf.getChannelData(c).subarray(s, e), c); return o; };
  const peak = buf => { let p = 0; for (let c = 0; c < buf.numberOfChannels; c++) { const d = buf.getChannelData(c); for (let i = 0; i < d.length; i++) { const v = Math.abs(d[i]); if (v > p) p = v; } } return p; };
  const rms = buf => { let s = 0, n = 0; for (let c = 0; c < buf.numberOfChannels; c++) { const d = buf.getChannelData(c); for (let i = 0; i < d.length; i += 4) { s += d[i] * d[i]; n++; } } return Math.sqrt(s / Math.max(1, n)); };
  const db = v => (v > 0 ? 20 * Math.log10(v) : -Infinity);
  function fades(buf, fin, fout) { const sr = buf.sampleRate, a = Math.floor(fin * sr), b = Math.floor(fout * sr); for (let c = 0; c < buf.numberOfChannels; c++) { const d = buf.getChannelData(c); for (let i = 0; i < a && i < d.length; i++) d[i] *= i / a; for (let i = 0; i < b && i < d.length; i++) d[d.length - 1 - i] *= i / b; } return buf; }
  function waveCanvas(buf, w = 1200, h = 160, col = '#c8ff5a', bg = null) {
    const c = IX.cv(w, h), x = c.getContext('2d'); if (bg) { x.fillStyle = bg; x.fillRect(0, 0, w, h); } x.fillStyle = col; const d = buf.getChannelData(0), st = d.length / w;
    for (let i = 0; i < w; i++) { let mn = 1, mx = -1; const s = Math.floor(i * st), e = Math.min(d.length, Math.floor((i + 1) * st)); for (let j = s; j < e; j += Math.max(1, (e - s) >> 6)) { const v = d[j]; if (v < mn) mn = v; if (v > mx) mx = v; } x.fillRect(i, (1 - mx) * h / 2, 1, Math.max(1, (mx - mn) * h / 2)); }
    return c;
  }
  /* media result: preview + size + download */
  function mediaOut(blob, name, extra) {
    const url = URL.createObjectURL(blob), isV = /^video|image\/gif/.test(blob.type), w = U.el('div');
    w.innerHTML = `${/gif/.test(blob.type) ? `<img src="${url}" class="tb-imgout">` : isV ? `<video src="${url}" controls playsinline style="max-width:100%;max-height:60vh;border-radius:12px;background:#000;display:block"></video>` : `<audio src="${url}" controls style="width:100%"></audio>`}<div class="tb-btns"><button class="tb-btn pri">⬇ ${U.esc(name)}</button><span class="tb-hint" style="margin:0;align-self:center">${U.size(blob.size)}${extra ? ' · ' + U.esc(extra) : ''}</span></div>`;
    w.querySelector('button').onclick = () => U.dl(name, blob); return w;
  }
  /* waveform with draggable selection; returns {get(){a,b}, play()} */
  function waveSel(host, buf, onChange) {
    const st = U.el('div', { class: 'tb-stage', style: 'display:block' }), c = waveCanvas(buf, 1200, 150); c.style.cssText = 'width:100%;height:120px;background:var(--bg-2);border-radius:10px;display:block'; st.append(c);
    const sel = U.el('div', { class: 'tb-sel', style: 'box-shadow:0 0 0 9999px rgba(0,0,0,.45);top:0;bottom:0;height:auto' }, '<i></i>'); const ph = U.el('div', { style: 'position:absolute;top:0;bottom:0;width:2px;background:#fff;left:0;display:none' }); st.append(sel, ph); host.append(st);
    const D = buf.duration; let a = 0, b = D, mode = null, sx = 0, a0 = 0, b0 = 0;
    const paint = () => { sel.style.left = a / D * 100 + '%'; sel.style.width = (b - a) / D * 100 + '%'; onChange && onChange(a, b); };
    const at = e => { const r = st.getBoundingClientRect(); return Math.min(1, Math.max(0, (e.clientX - r.left) / r.width)) * D; };
    st.addEventListener('pointerdown', e => { st.setPointerCapture(e.pointerId); sx = at(e); a0 = a; b0 = b; mode = e.target.tagName === 'I' ? 'size' : e.target === sel && b - a < D * 0.97 ? 'move' : 'new'; if (mode === 'new') { a = b = sx; } });
    st.addEventListener('pointermove', e => { if (!mode) return; const t = at(e); if (mode === 'move') { const len = b0 - a0; a = Math.min(D - len, Math.max(0, a0 + t - sx)); b = a + len; } else if (mode === 'size') b = Math.max(a + 0.05, t); else { a = Math.min(sx, t); b = Math.max(sx, t); } paint(); });
    st.addEventListener('pointerup', () => { mode = null; if (b - a < 0.05) { a = 0; b = D; } paint(); });
    let srcN = null, raf = 0;
    const stop = () => { if (srcN) { try { srcN.stop(); } catch { } srcN = null; } cancelAnimationFrame(raf); ph.style.display = 'none'; };
    paint();
    return { get: () => ({ a, b }), set(x, y) { a = Math.max(0, x); b = Math.min(D, Math.max(a + 0.05, y)); paint(); }, play() { stop(); const s = ac().createBufferSource(); s.buffer = buf; s.connect(ac().destination); const t0 = ac().currentTime; s.start(0, a, b - a); srcN = s; ph.style.display = 'block'; const tick = () => { const t = a + ac().currentTime - t0; if (t > b || !srcN) { stop(); return; } ph.style.left = t / D * 100 + '%'; raf = requestAnimationFrame(tick); }; tick(); s.onended = stop; }, stop };
  }
  const needF = f => (!f || (Array.isArray(f) && !f.length)) ? { note: ['ატვირთე ფაილი — ყველაფერი შენს კომპიუტერზე მუშავდება, ინტერნეტში არაფერი იგზავნება.', 'Upload a file — everything runs on your computer, nothing is uploaded.'] } : null;
  const AFMT = [['mp3', 'MP3'], ['wav', ['WAV (უდანაკარგო)', 'WAV (lossless)']], ['m4a', 'M4A (AAC)'], ['ogg', 'OGG (Opus)'], ['weba', 'WebM (Opus)']];
  const KB = [['192', '192 kbps'], ['128', '128 kbps'], ['256', '256 kbps'], ['320', '320 kbps'], ['96', '96 kbps'], ['64', '64 kbps']];
  window.TBX.media = { MB, convert, encodeAudio, decode, mediaOut };

  /* ================= AUDIO ================= */
  add('audio', [
    { id: 'audio-convert', i: '🔁', n: ['აუდიოს ფორმატის გადაყვანა', 'Convert audio format'], k: 'audio converter mp3 wav m4a ogg opus flac aac convert audio formatis gadayvana', d: ['MP3, WAV, M4A, OGG, FLAC, WebM და ვიდეოს ხმა — ნებისმიერიდან MP3, WAV, M4A (AAC), OGG ან WebM-ში, არჩეული ხარისხით.', 'MP3, WAV, M4A, OGG, FLAC, WebM and video sound — from any into MP3, WAV, M4A (AAC), OGG or WebM at the chosen quality.'], live: false, btn: ['გადაყვანა', 'Convert'],
      f: [AF('files', true), R(S('to', ['ფორმატი', 'Format'], AFMT), S('kb', ['ხარისხი', 'Bitrate'], KB)), C('mono', ['მონო (2× პატარა ფაილი)', 'Mono (2× smaller file)'])],
      run: async ({ files, to, kb, mono }, U, out) => {
        const n = needF(files); if (n) return n; const res = [];
        for (const [i, f] of files.entries()) { const b = await convert(f, to, m => ({ video: { discard: true }, audio: { bitrate: to === 'wav' ? undefined : +kb * 1000, numberOfChannels: mono ? 1 : undefined, forceTranscode: true } }), out, `${i + 1}/${files.length} · ${f.name}`); res.push({ name: `${base(f.name)}.${to}`, blob: b, before: f.size }); }
        out.innerHTML = ''; return res.length === 1 ? mediaOut(res[0].blob, res[0].name, `${U.size(res[0].before)} → ${U.size(res[0].blob.size)}`) : IX.results(res, 'audio.zip');
      } },
    { id: 'video-to-audio', i: '🎵', n: ['ვიდეოდან ხმის ამოღება (MP3)', 'Extract audio from video (MP3)'], k: 'video to mp3 extract audio from video sound music mp4 to mp3 xmis amogeba', d: ['ვიდეოდან (MP4, MOV, WebM) ამოიღებს ხმას MP3, M4A ან WAV ფაილად. შეგიძლია მხოლოდ ნაწილი ამოიღო დაწყების და დასრულების დროით.', 'Pulls the sound out of a video (MP4, MOV, WebM) as MP3, M4A or WAV. You can take only a part using start and end times.'], live: false, btn: ['ამოღება', 'Extract'],
      f: [VF(), R(S('to', ['ფორმატი', 'Format'], AFMT.slice(0, 3)), S('kb', ['ხარისხი', 'Bitrate'], KB)), R({ k: 'a', t: 's', l: ['დაწყება (წთ:წმ)', 'Start (m:s)'], v: '' }, { k: 'b', t: 's', l: ['დასრულება (წთ:წმ)', 'End (m:s)'], v: '' })],
      run: async ({ file, to, kb, a, b }, U, out) => { const n = needF(file); if (n) return n; const trim = {}; if (a) trim.start = parseT(a); if (b) trim.end = parseT(b); const bl = await convert(file, to, () => ({ video: { discard: true }, audio: { bitrate: to === 'wav' ? undefined : +kb * 1000, forceTranscode: true }, trim: Object.keys(trim).length ? trim : undefined }), out); out.innerHTML = ''; return mediaOut(bl, base(file.name) + '.' + to); } },
    { id: 'audio-trim', i: '✂', n: ['აუდიოს მოჭრა და რინგტონი', 'Trim audio & ringtone maker'], k: 'cut trim audio mp3 cutter ringtone iphone m4r fade in out mochra', d: ['ხედავ ტალღას, მონიშნავ საჭირო ნაწილს, უსმენ და ინახავ: ჩაქრობით (fade), MP3/WAV/M4A-ში ან iPhone-ის რინგტონად (.m4r, მაქს. 40 წმ).', 'See the waveform, select a part, listen and save: with fades, as MP3/WAV/M4A or an iPhone ringtone (.m4r, max 40 s).'],
      ui: (el, U, out) => {
        el.innerHTML = `<input type="file" class="fi" accept="audio/*,video/*"><div class="wv" style="margin-top:12px"></div><div class="tb-row2"><label class="tb-f">${tr('დაწყება (წმ)', 'Start (s)')}<input type="number" class="ta" step="0.1" min="0" value="0"></label><label class="tb-f">${tr('დასრულება (წმ)', 'End (s)')}<input type="number" class="tb2" step="0.1" min="0" value="0"></label></div><div class="tb-row2"><label class="tb-f">${tr('ჩართვა (fade in, წმ)', 'Fade in (s)')}<input type="number" class="fi1" step="0.1" min="0" value="0.5"></label><label class="tb-f">${tr('ჩაქრობა (fade out, წმ)', 'Fade out (s)')}<input type="number" class="fo" step="0.1" min="0" value="1.5"></label></div><label class="tb-f">${tr('ფორმატი', 'Format')}<select class="fm"><option value="mp3">MP3</option><option value="wav">WAV</option><option value="m4a">M4A</option><option value="m4r">${tr('iPhone რინგტონი (.m4r)', 'iPhone ringtone (.m4r)')}</option><option value="ogg">OGG</option></select></label><div class="tb-btns"><button class="tb-btn pl" disabled>▶ ${tr('მოსმენა', 'Play')}</button><button class="tb-btn st" disabled>■</button><button class="tb-btn pri go" disabled>✂ ${tr('შენახვა', 'Save')}</button><span class="tb-hint inf" style="margin:0;align-self:center"></span></div>`;
        let buf = null, ws = null, name = 'audio', lock = false; const q = s => el.querySelector(s);
        q('.fi').onchange = async e => { const f = e.target.files[0]; if (!f) return; name = f.name; U.prog(out, tr('ფაილის წაკითხვა…', 'Reading file…'), 0.3); buf = await decode(f); out.innerHTML = ''; q('.wv').innerHTML = ''; ws = waveSel(q('.wv'), buf, (a, b) => { if (lock) return; q('.ta').value = a.toFixed(1); q('.tb2').value = b.toFixed(1); q('.inf').textContent = `${tfmt(b - a)} / ${tfmt(buf.duration)}`; }); el.querySelectorAll('button').forEach(b => (b.disabled = false)); };
        ['.ta', '.tb2'].forEach(s => q(s).addEventListener('change', () => { if (!ws) return; lock = true; ws.set(+q('.ta').value, +q('.tb2').value); lock = false; q('.inf').textContent = `${tfmt(+q('.tb2').value - +q('.ta').value)} / ${tfmt(buf.duration)}`; }));
        q('.pl').onclick = () => ws && ws.play(); q('.st').onclick = () => ws && ws.stop();
        q('.go').onclick = async () => { let { a, b } = ws.get(); const fm = q('.fm').value; if (fm === 'm4r' && b - a > 40) b = a + 40; const part = fades(slice(buf, a, b), +q('.fi1').value, +q('.fo').value); U.prog(out, tr('შენახვა…', 'Saving…'), 0.5); try { const bl = await encodeAudio(part, fm, 192); out.innerHTML = ''; out.append(mediaOut(bl, `${base(name)}-${fm === 'm4r' ? 'ringtone' : 'cut'}.${fm}`, tfmt(b - a))); } catch (e) { out.innerHTML = `<div class="tb-err">${U.esc((e && e.message) || e)}</div>`; } };
        return () => ws && ws.stop();
      } },
    { id: 'audio-volume', i: '🔊', n: ['ხმის სიმაღლე და ნორმალიზაცია', 'Volume boost & normalise'], k: 'volume booster louder quieter normalize audio gain db loudness xmis simagle', d: ['ხმის გაძლიერება ან დაწევა dB-ით, ან ავტომატური ნორმალიზაცია: ჩუმი ჩანაწერი ხმამაღალი ხდება დამახინჯების (clipping) გარეშე.', 'Boost or lower volume in dB, or auto-normalise: a quiet recording becomes loud without clipping.'], live: false, btn: ['დამუშავება', 'Process'],
      f: [AF(), R(S('mode', ['რეჟიმი', 'Mode'], [['norm', ['ნორმალიზაცია (პიკი)', 'Normalise (peak)']], ['gain', ['ხელით (dB)', 'Manual (dB)']]]), RG('g', ['გაძლიერება dB', 'Gain dB'], 6, -24, 24)), R(N('pk', ['სამიზნე პიკი dBFS', 'Target peak dBFS'], -1, -12, 0, 0.5), S('to', ['ფორმატი', 'Format'], AFMT.slice(0, 4))), C('lim', ['ლიმიტერი (კომპრესია, დამახინჯების გარეშე)', 'Limiter (compression, no clipping)'], true)],
      run: async ({ file, mode, g, pk, to, lim }, U, out) => {
        const n = needF(file); if (n) return n; U.prog(out, tr('დამუშავება…', 'Processing…'), 0.3); const buf = await decode(file), p0 = peak(buf);
        const gainLin = mode === 'norm' ? Math.pow(10, pk / 20) / (p0 || 1) : Math.pow(10, g / 20);
        const o = offline(buf.numberOfChannels, buf.length, buf.sampleRate), s = o.createBufferSource(); s.buffer = buf; const gn = o.createGain(); gn.gain.value = gainLin; s.connect(gn);
        if (lim && gainLin > 1) { const c = o.createDynamicsCompressor(); c.threshold.value = -6; c.knee.value = 6; c.ratio.value = 12; c.attack.value = 0.003; c.release.value = 0.15; gn.connect(c); c.connect(o.destination); } else gn.connect(o.destination);
        s.start(); let res = await o.startRendering(); const p1 = peak(res); if (p1 > 1) { const k = 0.98 / p1; for (let c = 0; c < res.numberOfChannels; c++) { const d = res.getChannelData(c); for (let i = 0; i < d.length; i++) d[i] *= k; } }
        const bl = await encodeAudio(res, to); out.innerHTML = '';
        return [{ kv: [[['პიკი მანამდე', 'Peak before'], U.fmt(db(p0), 1) + ' dBFS'], [['პიკი მერე', 'Peak after'], U.fmt(db(peak(res)), 1) + ' dBFS', 1], [['RMS მანამდე → მერე', 'RMS before → after'], `${U.fmt(db(rms(buf)), 1)} → ${U.fmt(db(rms(res)), 1)} dB`], [['გაძლიერება', 'Gain'], U.fmt(db(gainLin), 1) + ' dB']] }, mediaOut(bl, `${base(file.name)}-loud.${to}`)];
      } },
    { id: 'audio-effects', i: '🎚', n: ['აუდიო ეფექტები (სიჩქარე, უკუღმა, ექო, ბასი)', 'Audio effects (speed, reverse, echo, bass)'], k: 'audio effects speed up slow down reverse echo reverb bass boost treble mono lofi nightcore pitch', d: ['სიჩქარე (nightcore / slowed), უკუღმა დაკვრა, ექო, ბასის და მაღალი სიხშირეების რეგულირება, ტელეფონის/რადიოს ეფექტი, მონო. ნახე წინასწარ და შეინახე.', 'Speed (nightcore / slowed), reverse, echo, bass and treble, telephone/radio effect, mono. Preview and save.'], live: false, btn: ['შექმნა', 'Render'],
      f: [AF(), R(RG('sp', ['სიჩქარე %', 'Speed %'], 100, 50, 200), C('rev', ['უკუღმა', 'Reverse'])), R(RG('bass', ['ბასი dB', 'Bass dB'], 0, -15, 15), RG('treb', ['მაღალი dB', 'Treble dB'], 0, -15, 15)), R(RG('echo', ['ექო %', 'Echo %'], 0, 0, 80), RG('ed', ['ექოს დაყოვნება მწმ', 'Echo delay ms'], 280, 50, 1000)), R(S('pre', ['სტილი', 'Style'], [['none', ['არცერთი', 'None']], ['phone', ['ტელეფონი', 'Telephone']], ['radio', ['ძველი რადიო', 'Old radio']], ['under', ['წყლის ქვეშ', 'Underwater']]]), C('mono', ['მონო', 'Mono'])), S('to', ['ფორმატი', 'Format'], AFMT.slice(0, 4))],
      run: async ({ file, sp, rev, bass, treb, echo, ed, pre, mono, to }, U, out) => {
        const n = needF(file); if (n) return n; U.prog(out, tr('დამუშავება…', 'Processing…'), 0.3); let buf = await decode(file);
        if (rev) { const r = new AudioBuffer({ length: buf.length, numberOfChannels: buf.numberOfChannels, sampleRate: buf.sampleRate }); for (let c = 0; c < buf.numberOfChannels; c++) r.copyToChannel(buf.getChannelData(c).slice().reverse(), c); buf = r; }
        const rate = sp / 100, tail = echo ? ed / 1000 * 6 : 0, ch = mono ? 1 : buf.numberOfChannels, o = offline(ch, (buf.duration / rate + tail) * buf.sampleRate, buf.sampleRate), s = o.createBufferSource(); s.buffer = buf; s.playbackRate.value = rate;
        let node = s; const chain = x => { node.connect(x); node = x; };
        const lo = o.createBiquadFilter(); lo.type = 'lowshelf'; lo.frequency.value = 200; lo.gain.value = bass; chain(lo); const hi = o.createBiquadFilter(); hi.type = 'highshelf'; hi.frequency.value = 3500; hi.gain.value = treb; chain(hi);
        if (pre === 'phone' || pre === 'radio') { const hp = o.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = pre === 'phone' ? 400 : 250; chain(hp); const lp = o.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = pre === 'phone' ? 3200 : 4500; chain(lp); }
        if (pre === 'under') { const lp = o.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 500; lp.Q.value = 4; chain(lp); }
        if (pre === 'radio') { const ws = o.createWaveShaper(), cv = new Float32Array(1024); for (let i = 0; i < 1024; i++) { const x = i / 512 - 1; cv[i] = Math.tanh(2.2 * x) / Math.tanh(2.2); } ws.curve = cv; chain(ws); }
        if (echo) { const dl = o.createDelay(2), fb = o.createGain(); dl.delayTime.value = ed / 1000; fb.gain.value = echo / 100; node.connect(dl); dl.connect(fb); fb.connect(dl); fb.connect(o.destination); }
        node.connect(o.destination); s.start(); const res = await o.startRendering(); const p = peak(res); if (p > 0.99) for (let c = 0; c < res.numberOfChannels; c++) { const d = res.getChannelData(c); for (let i = 0; i < d.length; i++) d[i] *= 0.98 / p; }
        const bl = await encodeAudio(res, to); out.innerHTML = ''; return mediaOut(bl, `${base(file.name)}-fx.${to}`, tfmt(res.duration));
      } },
    { id: 'audio-merge', i: '➕', n: ['აუდიოების გაერთიანება', 'Join audio files'], k: 'merge join combine audio mp3 joiner concatenate crossfade gaertianeba', d: ['რამდენიმე აუდიოს აერთებს ერთ ფაილად, არჩევის თანმიმდევრობით, სურვილისამებრ გლუვი გადასვლით (crossfade) ან პაუზით.', 'Joins several audio files into one in selection order, optionally with a smooth crossfade or a pause.'], live: false, btn: ['გაერთიანება', 'Join'],
      f: [AF('files', true), R(N('cf', ['გადასვლა (წმ, 0 = არა)', 'Crossfade (s, 0 = none)'], 0, 0, 10, 0.5), N('gap', ['პაუზა შორის (წმ)', 'Pause between (s)'], 0, 0, 30, 0.5)), S('to', ['ფორმატი', 'Format'], AFMT.slice(0, 4))],
      run: async ({ files, cf, gap, to }, U, out) => {
        const n = needF(files); if (n) return n; if (files.length < 2) return { note: ['აირჩიე მინიმუმ 2 ფაილი.', 'Choose at least 2 files.'] };
        const bufs = []; for (const [i, f] of files.entries()) { U.prog(out, `${i + 1}/${files.length}`, i / files.length); bufs.push(await decode(f)); }
        const sr = bufs[0].sampleRate, ch = Math.max(...bufs.map(b => b.numberOfChannels)), step = (cf > 0 ? -cf : gap), total = bufs.reduce((s, b) => s + b.duration, 0) + step * (bufs.length - 1), o = offline(ch, total * sr + sr, sr);
        let t = 0; for (const [i, b] of bufs.entries()) { const s = o.createBufferSource(), g = o.createGain(); s.buffer = b; s.connect(g); g.connect(o.destination); if (cf > 0) { if (i > 0) { g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(1, t + cf); } if (i < bufs.length - 1) { g.gain.setValueAtTime(1, t + b.duration - cf); g.gain.linearRampToValueAtTime(0, t + b.duration); } } s.start(t); t += b.duration + step; }
        const res = await o.startRendering(), bl = await encodeAudio(slice(res, 0, t - step), to); out.innerHTML = ''; return mediaOut(bl, `joined.${to}`, tfmt(t - step));
      } },
    { id: 'voice-recorder', i: '🎙', n: ['ხმის ჩამწერი', 'Voice recorder'], k: 'voice recorder microphone record audio dictaphone mp3 xmis chamtseri', d: ['ჩაწერე ხმა მიკროფონით, ხმის დონის ინდიკატორით, პაუზით და ტაიმერით. შეინახე WebM, MP3 ან WAV ფორმატში. ჩანაწერი კომპიუტერიდან არსად მიდის.', 'Record your voice with a level meter, pause and timer. Save as WebM, MP3 or WAV. The recording never leaves your computer.'],
      ui: (el, U, out) => {
        el.innerHTML = `<div style="display:flex;align-items:center;gap:14px;flex-wrap:wrap"><button class="tb-btn pri rec" style="height:46px;font-size:15px">● ${tr('ჩაწერა', 'Record')}</button><button class="tb-btn pa" disabled>❚❚ ${tr('პაუზა', 'Pause')}</button><button class="tb-btn sp" disabled>■ ${tr('გაჩერება', 'Stop')}</button><b class="tm" style="font-size:22px;font-variant-numeric:tabular-nums">0:00.0</b></div><div style="height:10px;background:var(--bg-2);border-radius:5px;overflow:hidden;margin-top:14px"><div class="lv" style="height:100%;width:0;background:var(--accent);transition:width .08s"></div></div><div class="tb-row2" style="margin-top:12px"><label class="tb-f">${tr('შენახვის ფორმატი', 'Save as')}<select class="fm"><option value="webm">WebM (Opus)</option><option value="mp3">MP3</option><option value="wav">WAV</option></select></label><label class="tb-f">${tr('ხმაურის ჩახშობა', 'Noise suppression')}<select class="ns"><option value="1">${tr('ჩართული', 'On')}</option><option value="0">${tr('გამორთული (მუსიკა)', 'Off (music)')}</option></select></label></div>`;
        const q = s => el.querySelector(s); let st = null, rec = null, chunks = [], t0 = 0, acc = 0, tm = 0, an = null, raf = 0;
        const stopAll = () => { cancelAnimationFrame(raf); clearInterval(tm); if (st) st.getTracks().forEach(t => t.stop()); st = null; };
        q('.rec').onclick = async () => {
          try { st = await navigator.mediaDevices.getUserMedia({ audio: { noiseSuppression: q('.ns').value === '1', echoCancellation: q('.ns').value === '1', autoGainControl: true } }); } catch (e) { out.innerHTML = ''; out.append(U.el('div', { class: 'tb-err' }, U.esc(tr('მიკროფონზე წვდომა არ არის: ', 'No microphone access: ') + e.message))); return; }
          chunks = []; rec = new MediaRecorder(st, { mimeType: MediaRecorder.isTypeSupported('audio/webm;codecs=opus') ? 'audio/webm;codecs=opus' : '' }); rec.ondataavailable = e => e.data.size && chunks.push(e.data);
          rec.onstop = async () => { stopAll(); const raw = new Blob(chunks, { type: rec.mimeType || 'audio/webm' }), fm = q('.fm').value; out.innerHTML = ''; let bl = raw, ext = 'webm'; if (fm !== 'webm') { U.prog(out, tr('გადაყვანა…', 'Converting…'), 0.5); const buf = await decode(raw); bl = await encodeAudio(buf, fm); ext = fm; out.innerHTML = ''; } out.append(mediaOut(bl, `recording-${new Date().toISOString().slice(0, 19).replace(/[T:]/g, '-')}.${ext}`, q('.tm').textContent)); };
          rec.start(250); t0 = performance.now(); acc = 0; tm = setInterval(() => { q('.tm').textContent = tfmt((acc + (rec.state === 'recording' ? performance.now() - t0 : 0)) / 1000); }, 100);
          const src = ac().createMediaStreamSource(st); an = ac().createAnalyser(); an.fftSize = 512; src.connect(an); const d = new Uint8Array(an.fftSize); const lv = () => { an.getByteTimeDomainData(d); let p = 0; for (const v of d) p = Math.max(p, Math.abs(v - 128)); q('.lv').style.width = Math.min(100, p / 1.28) + '%'; q('.lv').style.background = p > 120 ? '#ff7b7b' : 'var(--accent)'; raf = requestAnimationFrame(lv); }; lv();
          q('.rec').disabled = true; q('.pa').disabled = q('.sp').disabled = false;
        };
        q('.pa').onclick = () => { if (!rec) return; if (rec.state === 'recording') { rec.pause(); acc += performance.now() - t0; q('.pa').textContent = '▶ ' + tr('გაგრძელება', 'Resume'); } else { rec.resume(); t0 = performance.now(); q('.pa').textContent = '❚❚ ' + tr('პაუზა', 'Pause'); } };
        q('.sp').onclick = () => { if (rec && rec.state !== 'inactive') rec.stop(); q('.rec').disabled = false; q('.pa').disabled = q('.sp').disabled = true; };
        return () => { if (rec && rec.state !== 'inactive') rec.stop(); stopAll(); };
      } },
    { id: 'audio-info', i: '📊', n: ['აუდიოს ანალიზი და ტალღის სურათი', 'Audio analysis & waveform image'], k: 'audio info duration sample rate channels peak loudness waveform image png bpm analyze', d: ['აჩვენებს ხანგრძლივობას, სიხშირეს, არხებს, პიკს, საშუალო ხმამაღლობას და ჩუმ მონაკვეთებს. ქმნის ტალღის PNG სურათს პოსტისთვის ან ქავერისთვის.', 'Shows duration, sample rate, channels, peak, average loudness and silent parts. Makes a waveform PNG for a post or cover.'], wide: true,
      f: [AF(), R({ k: 'col', t: 'color', l: ['ტალღის ფერი', 'Wave colour'], v: '#c8ff5a' }, { k: 'bg', t: 'color', l: ['ფონი', 'Background'], v: '#0d0d10' })],
      run: async ({ file, col, bg }, U, out) => {
        const n = needF(file); if (n) return n; U.prog(out, tr('ანალიზი…', 'Analysing…'), 0.4); const buf = await decode(file), sr = buf.sampleRate, d = buf.getChannelData(0), win = Math.floor(sr * 0.05); let sil = 0;
        for (let i = 0; i < d.length; i += win) { let s = 0; for (let j = i; j < Math.min(d.length, i + win); j += 8) s += d[j] * d[j]; if (Math.sqrt(s / (win / 8)) < 0.003) sil += win; }
        const c = waveCanvas(buf, 1600, 400, col, bg), x = c.getContext('2d'); x.fillStyle = col + '99'; x.font = `500 22px 'Noto Sans Georgian', Inter, sans-serif`; x.fillText(`${file.name} · ${tfmt(buf.duration)}`, 24, 380);
        return [{ kv: [[['ხანგრძლივობა', 'Duration'], tfmt(buf.duration), 1], [['სიხშირე', 'Sample rate'], sr + ' Hz'], [['არხები', 'Channels'], buf.numberOfChannels === 1 ? tr('მონო', 'Mono') : buf.numberOfChannels === 2 ? tr('სტერეო', 'Stereo') : buf.numberOfChannels], [['პიკი', 'Peak'], U.fmt(db(peak(buf)), 1) + ' dBFS'], [['საშ. ხმამაღლობა (RMS)', 'Average loudness (RMS)'], U.fmt(db(rms(buf)), 1) + ' dBFS'], [['სიჩუმე', 'Silence'], U.fmt(sil / sr / buf.duration * 100, 1) + '%'], [['ფაილის ზომა', 'File size'], U.size(file.size)], [['ბიტრეიტი (საშ.)', 'Bitrate (avg)'], Math.round(file.size * 8 / buf.duration / 1000) + ' kbps']] }, { img: c.toDataURL('image/png'), name: base(file.name) + '-waveform.png' }];
      } },
    { id: 'bpm-detect', i: '🥁', n: ['BPM-ის (ტემპის) დადგენა', 'Detect BPM (tempo)'], k: 'bpm detector tempo beats per minute song music analyze tap', d: ['ადგენს სიმღერის ტემპს (BPM) დარტყმების ავტოკორელაციით. ასევე შეგიძლია ხელით „დააკაკუნო“ რიტმზე.', 'Detects a song\'s tempo (BPM) by beat autocorrelation. You can also tap along by hand.'], wide: true, live: false, btn: ['დადგენა', 'Detect'],
      f: [AF()],
      run: async ({ file }, U, out) => {
        const n = needF(file); if (n) return n; U.prog(out, tr('ანალიზი…', 'Analysing…'), 0.4); const buf = await decode(file), len = Math.min(buf.duration, 90), o = offline(1, len * 11025, 11025), s = o.createBufferSource(); s.buffer = buf; const lp = o.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 160; s.connect(lp); lp.connect(o.destination); s.start(0, Math.min(Math.max(0, buf.duration / 2 - len / 2), buf.duration)); const r = (await o.startRendering()).getChannelData(0);
        const hop = 110, env = []; for (let i = 0; i + hop < r.length; i += hop) { let e = 0; for (let j = i; j < i + hop; j++) e += r[j] * r[j]; env.push(e); } const on = env.map((v, i) => Math.max(0, v - (env[i - 1] || 0))); const fps = 11025 / hop;
        const sc = []; for (let bpm = 60; bpm <= 200; bpm += 0.5) { const lag = fps * 60 / bpm; let s2 = 0; for (let i = 0; i + lag * 2 < on.length; i++) s2 += on[i] * (on[Math.round(i + lag)] + 0.5 * on[Math.round(i + lag * 2)]); sc.push([bpm, s2]); } sc.sort((a, b) => b[1] - a[1]);
        let best = sc[0][0]; while (best < 75) best *= 2; while (best > 185) best /= 2;
        const tap = U.el('div'); tap.innerHTML = `<div class="tb-btns"><button class="tb-btn">👆 ${tr('დააკაკუნე რიტმზე', 'Tap the beat')}</button><b class="tv" style="align-self:center"></b></div>`; const ts = []; tap.querySelector('button').onclick = () => { ts.push(performance.now()); if (ts.length > 12) ts.shift(); if (ts.length > 2) tap.querySelector('.tv').textContent = Math.round(60000 / ((ts[ts.length - 1] - ts[0]) / (ts.length - 1))) + ' BPM'; };
        out.innerHTML = ''; return [{ big: Math.round(best) + ' BPM' }, { kv: [[['სხვა შესაძლო', 'Alternatives'], [best / 2, best * 2].filter(x => x >= 50 && x <= 220).map(Math.round).join(' / ') + ' BPM'], [['გაანალიზდა', 'Analysed'], tfmt(len)]] }, tap];
      } },
    { id: 'noise-gen', i: '🌊', n: ['ფონური ხმაური (თეთრი, ვარდისფერი, ყავისფერი)', 'Background noise (white, pink, brown)'], k: 'white noise pink brown noise sleep focus rain generator ambient baby', d: ['თეთრი, ვარდისფერი და ყავისფერი ხმაური ძილისთვის, კონცენტრაციისთვის ან ბავშვისთვის, ტაიმერით. შეგიძლია ჩამოტვირთო WAV ფაილად.', 'White, pink and brown noise for sleep, focus or a baby, with a timer. You can download it as WAV.'],
      ui: (el, U) => {
        el.innerHTML = `<div class="tb-row2"><label class="tb-f">${tr('ტიპი', 'Type')}<select class="ty"><option value="pink">${tr('ვარდისფერი (რბილი)', 'Pink (soft)')}</option><option value="brown">${tr('ყავისფერი (ღრმა, წვიმის მსგავსი)', 'Brown (deep, rain-like)')}</option><option value="white">${tr('თეთრი', 'White')}</option></select></label><label class="tb-f">${tr('ტაიმერი (წთ, 0 = უსასრულო)', 'Timer (min, 0 = endless)')}<input type="number" class="tmr" value="30" min="0"></label></div><label class="tb-f">${tr('ხმა', 'Volume')}<input type="range" class="vol" min="0" max="100" value="40"></label><div class="tb-btns"><button class="tb-btn pri go">▶ ${tr('დაწყება', 'Start')}</button><button class="tb-btn dl">⬇ WAV (60 ${tr('წმ', 's')})</button></div>`;
        const q = s => el.querySelector(s); let src = null, g = null, to = 0;
        const make = (type, sec, sr = 44100) => { const b = new AudioBuffer({ length: sec * sr, numberOfChannels: 2, sampleRate: sr }); for (let c = 0; c < 2; c++) { const d = b.getChannelData(c); let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0, last = 0; for (let i = 0; i < d.length; i++) { const w = Math.random() * 2 - 1; if (type === 'white') d[i] = w * 0.5; else if (type === 'brown') { last = (last + 0.02 * w) / 1.02; d[i] = last * 3.5; } else { b0 = 0.99886 * b0 + w * 0.0555179; b1 = 0.99332 * b1 + w * 0.0750759; b2 = 0.969 * b2 + w * 0.153852; b3 = 0.8665 * b3 + w * 0.3104856; b4 = 0.55 * b4 + w * 0.5329522; b5 = -0.7616 * b5 - w * 0.016898; d[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + w * 0.5362) * 0.11; b6 = w * 0.115926; } } } return b; };
        const stop = () => { if (src) { try { src.stop(); } catch { } src = null; } clearTimeout(to); q('.go').textContent = '▶ ' + tr('დაწყება', 'Start'); };
        q('.go').onclick = () => { if (src) return stop(); src = ac().createBufferSource(); src.buffer = make(q('.ty').value, 10); src.loop = true; g = ac().createGain(); g.gain.value = q('.vol').value / 100; src.connect(g); g.connect(ac().destination); ac().resume(); src.start(); q('.go').textContent = '■ ' + tr('გაჩერება', 'Stop'); const m = +q('.tmr').value; if (m) to = setTimeout(stop, m * 60000); };
        q('.vol').oninput = () => g && (g.gain.value = q('.vol').value / 100);
        q('.dl').onclick = () => U.dl(`${q('.ty').value}-noise-60s.wav`, wav(make(q('.ty').value, 60)));
        return stop;
      } },
    { id: 'tts', i: '🗣', n: ['ტექსტის ხმოვანი წაკითხვა (TTS)', 'Text to speech (read aloud)'], k: 'text to speech tts read aloud voice speak georgian narrator', d: ['ბრაუზერი ტექსტს ხმამაღლა კითხულობს შენი კომპიუტერის ხმებით (სიჩქარე, ტონი). ქართული ხმა მხოლოდ მაშინ გამოჩნდება, თუ Windows-ში დაყენებულია.', 'The browser reads text aloud with your computer\'s voices (speed, pitch). A Georgian voice appears only if it is installed in Windows.'],
      ui: (el, U) => {
        el.innerHTML = `<label class="tb-f">${tr('ტექსტი', 'Text')}<textarea class="tx" rows="5">${U.esc(tr('გამარჯობა! ეს არის PromptCraft-ის ხმოვანი წამკითხველი.', 'Hello! This is the PromptCraft read-aloud tool.'))}</textarea></label><label class="tb-f">${tr('ხმა', 'Voice')}<select class="vo"></select></label><div class="tb-row2"><label class="tb-f">${tr('სიჩქარე', 'Speed')}<input type="range" class="rt" min="0.5" max="2" step="0.1" value="1"></label><label class="tb-f">${tr('ტონი', 'Pitch')}<input type="range" class="pt" min="0" max="2" step="0.1" value="1"></label></div><div class="tb-btns"><button class="tb-btn pri go">▶ ${tr('წაკითხვა', 'Speak')}</button><button class="tb-btn st">■</button></div><div class="tb-hint nt"></div>`;
        const q = s => el.querySelector(s), ss = window.speechSynthesis; if (!ss) { q('.nt').textContent = tr('ეს ბრაუზერი TTS-ს არ უჭერს მხარს.', 'This browser does not support TTS.'); return; }
        const fill = () => { const vs = ss.getVoices(); q('.vo').innerHTML = vs.map((v, i) => `<option value="${i}"${/^ka/i.test(v.lang) ? ' selected' : ''}>${U.esc(v.name)} (${U.esc(v.lang)})</option>`).join(''); q('.nt').textContent = vs.some(v => /^ka/i.test(v.lang)) ? '' : tr('ქართული ხმა ვერ მოიძებნა. Windows: პარამეტრები → დრო და ენა → მეტყველება → ხმის დამატება.', 'No Georgian voice found. Windows: Settings → Time & language → Speech → Add voices.'); };
        fill(); ss.onvoiceschanged = fill;
        q('.go').onclick = () => { ss.cancel(); const u = new SpeechSynthesisUtterance(q('.tx').value); const v = ss.getVoices()[+q('.vo').value]; if (v) { u.voice = v; u.lang = v.lang; } u.rate = +q('.rt').value; u.pitch = +q('.pt').value; ss.speak(u); };
        q('.st').onclick = () => ss.cancel(); return () => ss.cancel();
      } },
    { id: 'dictation', i: '📝', n: ['ხმით კარნახი (მეტყველება → ტექსტი)', 'Dictation (speech → text)'], k: 'speech to text dictation voice typing georgian transcribe microphone karnaxi', d: ['ილაპარაკე და ტექსტი თავისით იწერება: ქართული, ინგლისური, რუსული. იყენებს Chrome/Edge-ის ამოცნობას (ხმა Google/Microsoft-ის სერვერზე მუშავდება).', 'Speak and the text types itself: Georgian, English, Russian. Uses Chrome/Edge recognition (audio is processed on Google/Microsoft servers).'],
      ui: (el, U) => {
        el.innerHTML = `<div class="tb-row2"><label class="tb-f">${tr('ენა', 'Language')}<select class="lg"><option value="ka-GE">ქართული</option><option value="en-US">English</option><option value="ru-RU">Русский</option></select></label><div class="tb-btns" style="align-items:end"><button class="tb-btn pri go">🎙 ${tr('დაწყება', 'Start')}</button><button class="tb-btn cp">${tr('კოპირება', 'Copy')}</button></div></div><textarea class="tx" rows="9" style="width:100%;margin-top:10px" placeholder="${U.esc(tr('აქ გამოჩნდება ტექსტი…', 'Text appears here…'))}"></textarea><div class="tb-hint nt">${tr('თქვი „წერტილი“ ან „მძიმე“ პუნქტუაციისთვის (ინგლისურად: period, comma).', 'Say "period" or "comma" for punctuation.')}</div>`;
        const q = s => el.querySelector(s), SR = window.SpeechRecognition || window.webkitSpeechRecognition; let r = null, on = false;
        if (!SR) { q('.nt').textContent = tr('ეს ბრაუზერი ხმის ამოცნობას არ უჭერს მხარს. გამოიყენე Chrome ან Edge.', 'This browser has no speech recognition. Use Chrome or Edge.'); q('.go').disabled = true; }
        const P = s => s.replace(/\s*(წერტილი|period)\b/gi, '.').replace(/\s*(მძიმე|comma)\b/gi, ',').replace(/\s*(კითხვის ნიშანი|question mark)\b/gi, '?').replace(/\s*(ახალი ხაზი|new line)\b/gi, '\n');
        q('.go').onclick = () => { if (on) { r.stop(); return; } r = new SR(); r.lang = q('.lg').value; r.continuous = true; r.interimResults = true; let baseT = q('.tx').value; r.onresult = e => { let fin = '', tmp = ''; for (let i = e.resultIndex; i < e.results.length; i++) (e.results[i].isFinal ? (fin += e.results[i][0].transcript) : (tmp += e.results[i][0].transcript)); if (fin) baseT = (baseT + ' ' + P(fin)).replace(/^\s+/, ''); q('.tx').value = baseT + (tmp ? ' ' + tmp : ''); }; r.onend = () => { on = false; q('.go').textContent = '🎙 ' + tr('დაწყება', 'Start'); }; r.onerror = e => { q('.nt').textContent = tr('შეცდომა: ', 'Error: ') + e.error; }; r.start(); on = true; q('.go').textContent = '■ ' + tr('გაჩერება', 'Stop'); };
        q('.cp').onclick = e => U.copy(q('.tx').value, e.target); return () => r && r.stop();
      } },
  ]);

  /* ================= VIDEO ================= */
  const RES = [['0', ['იგივე', 'Same']], ['2160', '4K (2160p)'], ['1080', '1080p'], ['720', '720p'], ['480', '480p'], ['360', '360p']];
  const QL = [['high', ['მაღალი', 'High']], ['med', ['საშუალო', 'Medium']], ['low', ['დაბალი (პატარა ფაილი)', 'Low (small file)']], ['vhigh', ['ძალიან მაღალი', 'Very high']], ['vlow', ['ძალიან დაბალი', 'Very low']]];
  const dims = async (m, file, h) => { if (!+h) return {}; const inp = await input(m, file), vt = await inp.getPrimaryVideoTrack(); if (!vt) return {}; const W = vt.displayWidth, H = vt.displayHeight, short = Math.min(W, H); if (short <= +h) return {}; const s = +h / short; return { width: Math.round(W * s / 2) * 2, height: Math.round(H * s / 2) * 2, fit: 'contain' }; };
  async function vInfo(file) { const m = await MB(), inp = await input(m, file), vt = await inp.getPrimaryVideoTrack(), at = await inp.getPrimaryAudioTrack(), dur = await inp.computeDuration(); let fps = null, br = null; if (vt) { try { const st = await vt.computePacketStats(120); fps = st.averagePacketRate; br = st.averageBitrate; } catch { } } return { m, inp, vt, at, dur, fps, br, mime: await inp.getMimeType().catch(() => '') }; }
  const videoPreview = (host, file) => { const v = U.el('video', { controls: '', playsinline: '', style: 'max-width:100%;max-height:50vh;border-radius:12px;background:#000;display:block' }); v.src = URL.createObjectURL(file); host.innerHTML = ''; host.append(v); return v; };

  add('video', [
    { id: 'video-convert', i: '🔁', n: ['ვიდეოს ფორმატის გადაყვანა', 'Convert video format'], k: 'video converter mp4 webm mov mkv convert video h264 vp9 av1 formatis gadayvana', d: ['MOV, MKV, WebM, MP4 — ნებისმიერიდან MP4 (H.264, ყველგან იხსნება), WebM ან MOV-ში. შეგიძლია შეცვალო გარჩევადობა, ხარისხი და კადრების სიხშირე.', 'MOV, MKV, WebM, MP4 — any into MP4 (H.264, plays everywhere), WebM or MOV. Change resolution, quality and frame rate.'], live: false, btn: ['გადაყვანა', 'Convert'],
      f: [VF(), R(S('to', ['ფორმატი', 'Format'], [['mp4', 'MP4'], ['webm', 'WebM'], ['mov', 'MOV'], ['mkv', 'MKV']]), S('res', ['გარჩევადობა', 'Resolution'], RES)), R(S('q', ['ხარისხი', 'Quality'], QL), N('fps', ['კადრები/წმ (0 = იგივე)', 'FPS (0 = same)'], 0, 0, 120))],
      run: async ({ file, to, res, q, fps }, U, out) => { const n = needF(file); if (n) return n; const m = await MB(), dm = await dims(m, file, res); const bl = await convert(file, to, m2 => ({ video: { ...dm, bitrate: QMAP(m2)[q], frameRate: +fps || undefined, forceTranscode: true }, audio: { bitrate: QMAP(m2)[q] } }), out); out.innerHTML = ''; return mediaOut(bl, `${base(file.name)}.${to}`, `${U.size(file.size)} → ${U.size(bl.size)}`); } },
    { id: 'video-compress', i: '🗜', n: ['ვიდეოს შეკუმშვა', 'Compress video'], k: 'compress video reduce size mp4 smaller whatsapp email shrink shekumshva', d: ['ამცირებს ვიდეოს ზომას გარჩევადობის და ბიტრეიტის შემცირებით — WhatsApp-ისთვის, ფოსტისთვის ან საიტისთვის. შეგიძლია მიუთითო სასურველი ზომა MB-ში.', 'Shrinks a video by lowering resolution and bitrate — for WhatsApp, email or a website. You can set a target size in MB.'], live: false, btn: ['შეკუმშვა', 'Compress'],
      f: [VF(), R(S('res', ['მაქს. გარჩევადობა', 'Max resolution'], RES.slice(2).concat([['0', ['იგივე', 'Same']]]), '720'), S('q', ['ხარისხი', 'Quality'], QL.slice(1), 'med')), R(N('mb', ['სასურველი ზომა MB (0 = არა)', 'Target size MB (0 = off)'], 0, 0, 4000), C('mute', ['ხმის მოშორება', 'Remove sound']))],
      run: async ({ file, res, q, mb, mute }, U, out) => {
        const n = needF(file); if (n) return n; const I2 = await vInfo(file), m = I2.m, dm = await dims(m, file, res); let vb = QMAP(m)[q], ab = 96000;
        if (+mb) { const tot = mb * 8e6 * 0.94 / I2.dur; ab = mute ? 0 : Math.min(128000, Math.max(48000, tot * 0.08)); vb = Math.max(150000, tot - ab); }
        const bl = await convert(file, 'mp4', () => ({ video: { ...dm, bitrate: vb, forceTranscode: true }, audio: mute ? { discard: true } : { bitrate: ab || 96000, forceTranscode: true } }), out); out.innerHTML = '';
        return [mediaOut(bl, `${base(file.name)}-small.mp4`, `${U.size(file.size)} → ${U.size(bl.size)} (−${Math.max(0, Math.round((1 - bl.size / file.size) * 100))}%)`), bl.size > file.size ? { note: ['ფაილი გაიზარდა — ორიგინალი უკვე კარგად იყო შეკუმშული. აირჩიე ნაკლები გარჩევადობა ან ხარისხი.', 'The file grew — the original was already well compressed. Pick a lower resolution or quality.'] } : null];
      } },
    { id: 'video-trim', i: '✂', n: ['ვიდეოს მოჭრა', 'Trim video'], k: 'cut trim video clip start end shorten mp4 cutter mochra', d: ['ნახე ვიდეო, დააყენე დაწყება და დასრულება მიმდინარე კადრიდან ერთი ღილაკით და შეინახე მხოლოდ ეს ნაწილი. ხარისხი არ იკარგება, როცა შესაძლებელია.', 'Watch the video, set start and end from the current frame with one click and save just that part. No quality loss when possible.'],
      ui: (el, U, out) => {
        el.innerHTML = `<input type="file" class="fi" accept="video/*"><div class="pv" style="margin-top:12px"></div><div class="tb-row2"><label class="tb-f">${tr('დაწყება (წმ)', 'Start (s)')}<div style="display:flex;gap:6px"><input type="number" class="ta" step="0.1" min="0" value="0" style="flex:1"><button class="tb-btn sa" type="button">⤓ ${tr('ახლა', 'Now')}</button></div></label><label class="tb-f">${tr('დასრულება (წმ)', 'End (s)')}<div style="display:flex;gap:6px"><input type="number" class="tb2" step="0.1" min="0" value="0" style="flex:1"><button class="tb-btn sb" type="button">⤓ ${tr('ახლა', 'Now')}</button></div></label></div><label class="tb-f"><span><input type="checkbox" class="pr"> ${tr('ზუსტი მოჭრა (ხელახალი კოდირება, უფრო ნელი)', 'Frame-exact cut (re-encode, slower)')}</span></label><div class="tb-btns"><button class="tb-btn pri go" disabled>✂ ${tr('მოჭრა და შენახვა', 'Trim & save')}</button><span class="tb-hint inf" style="margin:0;align-self:center"></span></div>`;
        const q = s => el.querySelector(s); let file = null, v = null;
        q('.fi').onchange = e => { file = e.target.files[0]; if (!file) return; v = videoPreview(q('.pv'), file); v.onloadedmetadata = () => { q('.tb2').value = v.duration.toFixed(1); q('.go').disabled = false; q('.inf').textContent = tfmt(v.duration); }; };
        q('.sa').onclick = () => v && (q('.ta').value = v.currentTime.toFixed(1)); q('.sb').onclick = () => v && (q('.tb2').value = v.currentTime.toFixed(1));
        q('.go').onclick = async () => { const a = +q('.ta').value, b = +q('.tb2').value; if (!(b > a)) { out.innerHTML = ''; out.append(U.el('div', { class: 'tb-err' }, U.esc(tr('დასრულება უნდა იყოს დაწყების შემდეგ.', 'End must be after start.')))); return; } const ext = /webm/.test(file.type) ? 'webm' : 'mp4'; try { const bl = await convert(file, ext, () => ({ trim: { start: a, end: b }, copy: q('.pr').checked ? false : {} }), out); out.innerHTML = ''; out.append(mediaOut(bl, `${base(file.name)}-cut.${ext}`, tfmt(b - a))); } catch (e) { out.innerHTML = ''; out.append(U.el('div', { class: 'tb-err' }, U.esc(e.message))); } };
      } },
    { id: 'video-to-gif', i: '🎞', n: ['ვიდეო → GIF', 'Video → GIF'], k: 'video to gif convert mp4 to gif animated gif maker meme', d: ['ვიდეოს ნაწილი ანიმირებულ GIF-ად: დაწყება, ხანგრძლივობა, სიგანე და კადრები წამში. იდეალურია მემებისთვის და ინსტრუქციებისთვის.', 'A part of a video as an animated GIF: start, length, width and frames per second. Ideal for memes and how-tos.'], live: false, btn: ['GIF-ის შექმნა', 'Make GIF'],
      f: [VF(), R(N('a', ['დაწყება (წმ)', 'Start (s)'], 0, 0, 100000, 0.1), N('len', ['ხანგრძლივობა (წმ)', 'Length (s)'], 4, 0.5, 30, 0.5)), R(N('w', ['სიგანე px', 'Width px'], 480, 80, 1200), N('fps', ['კადრები/წმ', 'FPS'], 12, 2, 30))],
      run: async ({ file, a, len, w, fps }, U, out) => {
        const n = needF(file); if (n) return n; const m = await MB(), inp = await input(m, file), vt = await inp.getPrimaryVideoTrack(); if (!vt) return { err: tr('ვიდეო ტრეკი ვერ მოიძებნა.', 'No video track found.') };
        const H = Math.round(w * vt.displayHeight / vt.displayWidth / 2) * 2, sink = new m.CanvasSink(vt, { width: w, height: H, fit: 'fill', poolSize: 2 }), G = await U.mod('vendor/tbx/gifenc.mjs'), enc = G.GIFEncoder(), cnt = Math.round(len * fps), ts = Array.from({ length: cnt }, (_, i) => +a + i / fps); let k = 0;
        for await (const wc of sink.canvasesAtTimestamps(ts)) { if (!wc) continue; const d = wc.canvas.getContext('2d').getImageData(0, 0, w, H).data, pal = G.quantize(d, 256, { format: 'rgb444' }), idx = G.applyPalette(d, pal, 'rgb444'); enc.writeFrame(idx, w, H, { palette: pal, delay: Math.round(1000 / fps) }); U.prog(out, `GIF ${++k}/${cnt}`, k / cnt); }
        enc.finish(); const bl = new Blob([enc.bytes()], { type: 'image/gif' }); out.innerHTML = ''; return mediaOut(bl, base(file.name) + '.gif', `${w}×${H} · ${k} ${tr('კადრი', 'frames')}`);
      } },
    { id: 'video-mute', i: '🔇', n: ['ვიდეოდან ხმის მოშორება', 'Remove sound from video'], k: 'mute video remove audio silent video strip sound', d: ['შლის ხმის ბილიკს ვიდეოდან ხარისხის დაკარგვის გარეშე (გამოსახულება უცვლელად კოპირდება).', 'Removes the audio track from a video without quality loss (the picture is copied unchanged).'], live: false, btn: ['მოშორება', 'Remove'],
      f: [VF()], run: async ({ file }, U, out) => { const n = needF(file); if (n) return n; const ext = /webm/.test(file.type) ? 'webm' : 'mp4'; const bl = await convert(file, ext, () => ({ audio: { discard: true } }), out); out.innerHTML = ''; return mediaOut(bl, `${base(file.name)}-muted.${ext}`); } },
    { id: 'video-add-music', i: '🎶', n: ['ვიდეოზე მუსიკის დადება', 'Add music to video'], k: 'add music to video background audio replace soundtrack voiceover mix', d: ['ვიდეოს უმატებს მუსიკას ან ხმოვან ჩანაწერს: ორიგინალის ჩანაცვლება ან შერევა, ხმის დონეები და ბოლოში ჩაქრობა. გამოსახულება ხარისხს არ კარგავს.', 'Adds music or a voiceover to a video: replace or mix with the original, volume levels and a fade at the end. The picture keeps full quality.'], live: false, btn: ['შექმნა', 'Create'],
      f: [R(VF('file'), AF('music', false, ['მუსიკა / ხმა', 'Music / voice'])), R(RG('mv', ['მუსიკის ხმა %', 'Music volume %'], 80, 0, 150), RG('ov', ['ორიგინალის ხმა % (0 = ჩანაცვლება)', 'Original volume % (0 = replace)'], 0, 0, 150)), R(N('off', ['მუსიკის დაწყება (წმ)', 'Music starts at (s)'], 0, 0, 100000, 0.1), N('fo', ['ბოლოში ჩაქრობა (წმ)', 'Fade out (s)'], 2, 0, 20, 0.5)), C('loop', ['მუსიკის გამეორება, თუ მოკლეა', 'Loop music if shorter'], true)],
      run: async ({ file, music, mv, ov, off, fo, loop }, U, out) => {
        if (!file || !music) return { note: ['ატვირთე ვიდეოც და მუსიკაც.', 'Upload both the video and the music.'] }; U.prog(out, tr('მომზადება…', 'Preparing…'), 0.05);
        const m = await MB(), inp = await input(m, file), vt = await inp.getPrimaryVideoTrack(); if (!vt) return { err: tr('ვიდეო ტრეკი ვერ მოიძებნა.', 'No video track found.') };
        const dur = await inp.computeDuration(), sr = 48000, mus = await decode(music), o = offline(2, dur * sr, sr);
        const addSrc = (b, vol, at, lp) => { const s = o.createBufferSource(), g = o.createGain(); s.buffer = b; s.loop = lp; g.gain.value = vol; if (fo > 0) { g.gain.setValueAtTime(vol, Math.max(0, dur - fo)); g.gain.linearRampToValueAtTime(0, dur); } s.connect(g); g.connect(o.destination); s.start(at); };
        addSrc(mus, mv / 100, +off, loop); if (+ov > 0) { try { addSrc(await decode(file), ov / 100, 0, false); } catch { } }
        const mix = await o.startRendering(); let ext = ['avc', 'hevc'].includes(vt.codec) ? 'mp4' : 'webm'; const fmt = fmtObj(m, ext);
        if (!fmt.getSupportedVideoCodecs().includes(vt.codec)) ext = 'mkv';
        const F = fmtObj(m, ext), target = new m.BufferTarget(), output = new m.Output({ format: F, target }), vsrc = new m.EncodedVideoPacketSource(vt.codec); output.addVideoTrack(vsrc, { rotation: vt.rotation });
        const acodec = await m.getFirstEncodableAudioCodec(F.getSupportedAudioCodecs(), { numberOfChannels: 2, sampleRate: sr }); if (!acodec) return { err: tr('ხმის კოდეკი ვერ მოიძებნა.', 'No audio codec available.') };
        const asrc = new m.AudioBufferSource({ codec: acodec, bitrate: 160000 }); output.addAudioTrack(asrc); await output.start();
        const sink = new m.EncodedPacketSink(vt), cfg = await vt.getDecoderConfig(); let first = true, k = 0;
        for await (const pk of sink.packets()) { await vsrc.add(pk, first ? { decoderConfig: cfg } : undefined); first = false; if (++k % 30 === 0) U.prog(out, tr('ვიდეოს კოპირება…', 'Copying video…'), Math.min(0.9, pk.timestamp / dur)); }
        vsrc.close(); U.prog(out, tr('ხმის კოდირება…', 'Encoding audio…'), 0.92); await asrc.add(mix); asrc.close(); await output.finalize();
        out.innerHTML = ''; return mediaOut(new Blob([target.buffer], { type: FMT[ext][1] }), `${base(file.name)}-music.${ext}`, tfmt(dur));
      } },
    { id: 'video-frames', i: '📸', n: ['კადრების ამოღება ვიდეოდან', 'Extract frames from video'], k: 'video frames extract screenshot thumbnail snapshot jpg png every second', d: ['ვიდეოდან კადრებს იღებს სურათებად: ყოველ N წამში, ან ზუსტად იმ მომენტში, რომელზეც გაჩერებ. ჩამოიტვირთება ZIP-ად.', 'Takes frames from a video as images: every N seconds, or exactly at the moment you pause. Downloads as ZIP.'],
      ui: (el, U, out) => {
        el.innerHTML = `<input type="file" class="fi" accept="video/*"><div class="pv" style="margin-top:12px"></div><div class="tb-row2"><label class="tb-f">${tr('ყოველ N წამში', 'Every N seconds')}<input type="number" class="ev" value="2" min="0.1" step="0.1"></label><label class="tb-f">${tr('ფორმატი', 'Format')}<select class="fm"><option value="jpg">JPG</option><option value="png">PNG</option><option value="webp">WebP</option></select></label></div><div class="tb-btns"><button class="tb-btn pri now" disabled>📸 ${tr('ეს კადრი', 'This frame')}</button><button class="tb-btn all" disabled>🎞 ${tr('ყველა N წამში', 'All every N s')}</button></div>`;
        const q = s => el.querySelector(s); let file = null, v = null;
        q('.fi').onchange = e => { file = e.target.files[0]; if (!file) return; v = videoPreview(q('.pv'), file); q('.now').disabled = q('.all').disabled = false; };
        const grab = async ts => { const m = await MB(), inp = await input(m, file), vt = await inp.getPrimaryVideoTrack(), sink = new m.CanvasSink(vt, { poolSize: 1 }), res = [], fm = q('.fm').value; let k = 0; for await (const wc of sink.canvasesAtTimestamps(ts)) { if (!wc) continue; const c = IX.cv(wc.canvas.width, wc.canvas.height); c.getContext('2d').drawImage(wc.canvas, 0, 0); res.push({ name: `${base(file.name)}-${String(wc.timestamp.toFixed(2)).replace('.', '_')}s.${fm}`, blob: await IX.blob(fm === 'jpg' ? IX.flat(c) : c, fm, 0.92), w: c.width, h: c.height }); U.prog(out, `${++k}/${ts.length}`, k / ts.length); } out.innerHTML = ''; out.append(IX.results(res, base(file.name) + '-frames.zip')); };
        q('.now').onclick = () => grab([v.currentTime]);
        q('.all').onclick = async () => { const m = await MB(), d = await (await input(m, file)).computeDuration(), ev = Math.max(0.1, +q('.ev').value), ts = []; for (let t = 0; t < d && ts.length < 500; t += ev) ts.push(t); grab(ts); };
      } },
    { id: 'video-transform', i: '⟳', n: ['ვიდეოს შემობრუნება, სარკე და მოჭრა', 'Rotate, flip & crop video'], k: 'rotate video flip mirror crop video vertical horizontal 9:16 tiktok reels square', d: ['მოაბრუნე 90°/180°, ასახე სარკისებურად ან მოჭერი 9:16 (TikTok/Reels), 1:1 ან 16:9 ფორმატზე ცენტრიდან.', 'Rotate 90°/180°, mirror, or crop to 9:16 (TikTok/Reels), 1:1 or 16:9 from the centre.'], live: false, btn: ['შენახვა', 'Save'],
      f: [VF(), R(S('rot', ['შემობრუნება', 'Rotate'], [['0', '—'], ['90', '90° ↻'], ['180', '180°'], ['270', '90° ↺']]), C('flip', ['სარკე (ჰორიზონტალურად)', 'Mirror (horizontal)'])), R(S('crop', ['მოჭრა', 'Crop'], [['0', ['არა', 'None']], ['0.5625', '9:16 (TikTok / Reels)'], ['1', '1:1'], ['0.8', '4:5'], ['1.7778', '16:9']]), S('q', ['ხარისხი', 'Quality'], QL))],
      run: async ({ file, rot, flip, crop, q }, U, out) => {
        const n = needF(file); if (n) return n; const m = await MB(), inp = await input(m, file), vt = await inp.getPrimaryVideoTrack(); let W = vt.displayWidth, H = vt.displayHeight; if (+rot % 180) [W, H] = [H, W];
        let cr; if (+crop) { const r = +crop; let w = W, h = Math.round(W / r); if (h > H) { h = H; w = Math.round(H * r); } w -= w % 2; h -= h % 2; cr = { left: Math.round((W - w) / 4) * 2, top: Math.round((H - h) / 4) * 2, width: w, height: h }; }
        const bl = await convert(file, 'mp4', m2 => ({ video: { rotate: +rot || undefined, flip: flip || undefined, crop: cr, bitrate: QMAP(m2)[q], forceTranscode: true } }), out); out.innerHTML = ''; return mediaOut(bl, `${base(file.name)}-edited.mp4`);
      } },
    { id: 'video-info', i: 'ℹ', n: ['ვიდეოს ინფორმაცია', 'Video info'], k: 'video info metadata codec resolution fps bitrate duration mediainfo', d: ['აჩვენებს ხანგრძლივობას, გარჩევადობას, კოდეკს, კადრებს წამში, ბიტრეიტს, ხმის კოდეკს და არხებს — MediaInfo-ს მსგავსად.', 'Shows duration, resolution, codec, frames per second, bitrate, audio codec and channels — like MediaInfo.'],
      f: [VF()], run: async ({ file }) => { const n = needF(file); if (n) return n; const I2 = await vInfo(file), v = I2.vt, a = I2.at, g = (x, y) => (y ? g(y, x % y) : x); const rows = [[['ფაილი', 'File'], file.name], [['ზომა', 'Size'], U.size(file.size)], [['ხანგრძლივობა', 'Duration'], tfmt(I2.dur), 1], [['კონტეინერი', 'Container'], I2.mime || file.type]]; if (v) { const d = g(v.displayWidth, v.displayHeight); rows.push([['გარჩევადობა', 'Resolution'], `${v.displayWidth} × ${v.displayHeight} (${v.displayWidth / d}:${v.displayHeight / d})`, 1], [['ვიდეო კოდეკი', 'Video codec'], (await v.getCodecParameterString().catch(() => null)) || v.codec || '—'], [['კადრები/წმ', 'Frame rate'], I2.fps ? U.fmt(I2.fps, 2) : '—'], [['ვიდეოს ბიტრეიტი', 'Video bitrate'], I2.br ? Math.round(I2.br / 1000) + ' kbps' : '—'], [['შემობრუნება', 'Rotation'], v.rotation + '°']); } if (a) rows.push([['ხმის კოდეკი', 'Audio codec'], a.codec || '—'], [['ხმა', 'Audio'], `${a.sampleRate} Hz · ${a.numberOfChannels === 1 ? tr('მონო', 'mono') : a.numberOfChannels === 2 ? tr('სტერეო', 'stereo') : a.numberOfChannels + ' ch'}`]); else rows.push([['ხმა', 'Audio'], tr('არ არის', 'none')]); rows.push([['საერთო ბიტრეიტი', 'Overall bitrate'], Math.round(file.size * 8 / I2.dur / 1000) + ' kbps']); return { kv: rows }; } },
    { id: 'screen-recorder', i: '🖥', n: ['ეკრანის ჩაწერა', 'Screen recorder'], k: 'screen recorder record screen capture video tutorial desktop tab window ekranis chatsera', d: ['ჩაწერე მთელი ეკრანი, ფანჯარა ან ბრაუზერის ჩანართი — მიკროფონით და სისტემის ხმით. შეინახე WebM ან MP4-ად. არანაირი ვოტერმარკი და ლიმიტი.', 'Record the whole screen, a window or a browser tab — with microphone and system sound. Save as WebM or MP4. No watermark, no limits.'],
      ui: (el, U, out) => {
        el.innerHTML = `<div class="tb-row2"><label class="tb-f"><span><input type="checkbox" class="mic" checked> 🎙 ${tr('მიკროფონი', 'Microphone')}</span></label><label class="tb-f"><span><input type="checkbox" class="sys" checked> 🔊 ${tr('სისტემის / ჩანართის ხმა', 'System / tab sound')}</span></label></div><div class="tb-row2"><label class="tb-f">${tr('ხარისხი', 'Quality')}<select class="ql"><option value="8">${tr('მაღალი', 'High')} (8 Mbps)</option><option value="4">${tr('საშუალო', 'Medium')} (4 Mbps)</option><option value="16">${tr('ძალიან მაღალი', 'Very high')} (16 Mbps)</option></select></label><label class="tb-f"><span><input type="checkbox" class="mp4"> ${tr('შენახვისას MP4-ად გადაყვანა', 'Convert to MP4 when saving')}</span></label></div><div style="display:flex;align-items:center;gap:12px;flex-wrap:wrap"><button class="tb-btn pri go" style="height:46px">● ${tr('ჩაწერის დაწყება', 'Start recording')}</button><button class="tb-btn sp" disabled>■ ${tr('გაჩერება', 'Stop')}</button><b class="tm" style="font-size:20px;font-variant-numeric:tabular-nums"></b></div><video class="lv" muted playsinline style="max-width:100%;max-height:40vh;border-radius:12px;margin-top:12px;display:none;background:#000"></video>`;
        return recorder(el, U, out, 'screen');
      } },
    { id: 'webcam-recorder', i: '📷', n: ['ვებკამერით ჩაწერა და ფოტო', 'Webcam recorder & photo'], k: 'webcam recorder camera record video selfie photo booth mirror kamera', d: ['ჩაწერე ვიდეო ვებკამერით და მიკროფონით, ან გადაიღე ფოტო. სარკისებური ხედი, ტაიმერი, შენახვა WebM ან MP4-ად.', 'Record video with webcam and microphone, or take a photo. Mirrored view, timer, save as WebM or MP4.'],
      ui: (el, U, out) => {
        el.innerHTML = `<div class="tb-row2"><label class="tb-f">${tr('გარჩევადობა', 'Resolution')}<select class="rs"><option value="1080">1080p</option><option value="720" selected>720p</option><option value="480">480p</option></select></label><label class="tb-f"><span><input type="checkbox" class="mp4"> ${tr('შენახვისას MP4-ად გადაყვანა', 'Convert to MP4 when saving')}</span></label></div><video class="lv" muted playsinline style="max-width:100%;max-height:50vh;border-radius:12px;margin-top:6px;background:#000;transform:scaleX(-1);display:none"></video><div style="display:flex;align-items:center;gap:12px;flex-wrap:wrap;margin-top:10px"><button class="tb-btn on">📷 ${tr('კამერის ჩართვა', 'Turn on camera')}</button><button class="tb-btn pri go" disabled>● ${tr('ჩაწერა', 'Record')}</button><button class="tb-btn sp" disabled>■</button><button class="tb-btn ph" disabled>📸 ${tr('ფოტო', 'Photo')}</button><b class="tm" style="font-size:20px;font-variant-numeric:tabular-nums"></b></div>`;
        return recorder(el, U, out, 'cam');
      } },
    { id: 'slideshow', i: '🖼', n: ['სლაიდშოუ ვიდეო ფოტოებიდან', 'Slideshow video from photos'], k: 'slideshow video maker photos to video mp4 music ken burns reels story', d: ['ფოტოებიდან ქმნის MP4 ვიდეოს: ხანგრძლივობა თითო ფოტოზე, გადასვლები, ნელი მიახლოება (Ken Burns), 16:9 / 9:16 / 1:1 და ფონური მუსიკა.', 'Makes an MP4 video from photos: time per photo, transitions, slow zoom (Ken Burns), 16:9 / 9:16 / 1:1 and background music.'], live: false, btn: ['ვიდეოს შექმნა', 'Create video'],
      f: [{ k: 'files', t: 'file', l: ['ფოტოები', 'Photos'], accept: 'image/*', multi: true }, AF('music', false, ['მუსიკა (არასავალდებულო)', 'Music (optional)']), R(S('ar', ['ფორმატი', 'Format'], [['16:9', '16:9 (YouTube)'], ['9:16', '9:16 (Reels / TikTok)'], ['1:1', '1:1'], ['4:5', '4:5']]), S('res', ['ხარისხი', 'Quality'], [['1080', '1080p'], ['720', '720p']])), R(N('sec', ['წამი თითო ფოტოზე', 'Seconds per photo'], 3, 0.5, 30, 0.5), RG('tr', ['გადასვლა (წმ)', 'Transition (s)'], 0.8, 0, 2, 0.1)), R(C('kb', ['ნელი მიახლოება (Ken Burns)', 'Slow zoom (Ken Burns)'], true), { k: 'bg', t: 'color', l: ['ფონი', 'Background'], v: '#000000' })],
      run: async ({ files, music, ar, res, sec, tr: trn, kb, bg }, U, out) => {
        if (!files || !files.length) return { note: ['აირჩიე ფოტოები.', 'Choose photos.'] }; const m = await MB(), [aw, ah] = ar.split(':').map(Number), short = +res, W = Math.round((aw >= ah ? short * aw / ah : short) / 2) * 2, H = Math.round((aw >= ah ? short : short * ah / aw) / 2) * 2, fps = 30;
        const ims = []; for (const f of files) ims.push(await IX.load(f)); const total = ims.length * sec, c = IX.cv(W, H), x = c.getContext('2d');
        const F = fmtObj(m, 'mp4'), target = new m.BufferTarget(), output = new m.Output({ format: F, target }), vc = await m.getFirstEncodableVideoCodec(F.getSupportedVideoCodecs(), { width: W, height: H }); if (!vc) return { err: tr('ვიდეოს კოდეკი მიუწვდომელია ამ ბრაუზერში.', 'No video codec available in this browser.') };
        const vsrc = new m.CanvasSource(c, { codec: vc, bitrate: m.QUALITY_HIGH }); output.addVideoTrack(vsrc, { frameRate: fps });
        let asrc = null, mix = null; if (music) { const mb = await decode(music), o = offline(2, total * 48000, 48000), s = o.createBufferSource(), g = o.createGain(); s.buffer = mb; s.loop = true; g.gain.setValueAtTime(1, Math.max(0, total - 2)); g.gain.linearRampToValueAtTime(0, total); s.connect(g); g.connect(o.destination); s.start(); mix = await o.startRendering(); const ac2 = await m.getFirstEncodableAudioCodec(F.getSupportedAudioCodecs(), { numberOfChannels: 2, sampleRate: 48000 }); if (ac2) { asrc = new m.AudioBufferSource({ codec: ac2, bitrate: 160000 }); output.addAudioTrack(asrc); } }
        await output.start();
        const draw = (im, p, alpha) => { const s0 = Math.max(W / im.width, H / im.height), z = kb ? 1 + 0.08 * p : 1, s = s0 * z, w = im.width * s, h = im.height * s, dx = kb ? (p - 0.5) * (w - W) * 0.3 : 0; x.globalAlpha = alpha; x.drawImage(im, (W - w) / 2 + dx, (H - h) / 2, w, h); x.globalAlpha = 1; };
        const N2 = Math.round(total * fps); for (let i = 0; i < N2; i++) { const t = i / fps, k = Math.min(ims.length - 1, Math.floor(t / sec)), p = (t - k * sec) / sec; x.fillStyle = bg; x.fillRect(0, 0, W, H); draw(ims[k], p, 1); const into = (k + 1) * sec - t; if (trn > 0 && k < ims.length - 1 && into < trn) draw(ims[k + 1], 0, 1 - into / trn); await vsrc.add(t, 1 / fps); if (i % 15 === 0) U.prog(out, `${tr('კადრი', 'Frame')} ${i}/${N2}`, i / N2); }
        vsrc.close(); if (asrc) { await asrc.add(mix); asrc.close(); } await output.finalize(); out.innerHTML = '';
        return mediaOut(new Blob([target.buffer], { type: 'video/mp4' }), 'slideshow.mp4', `${W}×${H} · ${tfmt(total)}`);
      } },
  ]);

  /* shared recorder for screen + webcam */
  function recorder(el, U, out, kind) {
    const q = s => el.querySelector(s); let st = null, rec = null, chunks = [], t0 = 0, tm = 0, extra = [];
    const stopStreams = () => { clearInterval(tm); [st, ...extra].forEach(s => s && s.getTracks().forEach(t => t.stop())); st = null; extra = []; const v = q('.lv'); v.srcObject = null; v.style.display = 'none'; };
    const pickMime = () => ['video/webm;codecs=vp9,opus', 'video/webm;codecs=vp8,opus', 'video/webm'].find(t => MediaRecorder.isTypeSupported(t)) || '';
    const begin = stream => {
      chunks = []; rec = new MediaRecorder(stream, { mimeType: pickMime(), videoBitsPerSecond: (+(q('.ql')?.value || 6)) * 1e6 }); rec.ondataavailable = e => e.data.size && chunks.push(e.data);
      rec.onstop = async () => { clearInterval(tm); const raw = new Blob(chunks, { type: 'video/webm' }), nm = `${kind === 'screen' ? 'screen' : 'camera'}-${new Date().toISOString().slice(0, 19).replace(/[T:]/g, '-')}`; if (kind === 'screen') stopStreams(); out.innerHTML = ''; if (q('.mp4').checked) { try { const f = new File([raw], nm + '.webm', { type: 'video/webm' }); const bl = await convert(f, 'mp4', m => ({ video: { bitrate: m.QUALITY_HIGH, forceTranscode: true }, audio: { codec: 'aac', forceTranscode: true } }), out, tr('MP4-ად გადაყვანა…', 'Converting to MP4…')); out.innerHTML = ''; out.append(mediaOut(bl, nm + '.mp4', q('.tm').textContent)); return; } catch (e) { out.append(U.el('div', { class: 'tb-hint' }, U.esc(tr('MP4 ვერ შეიქმნა, ინახება WebM: ', 'MP4 failed, saving WebM: ') + e.message))); } } out.append(mediaOut(raw, nm + '.webm', q('.tm').textContent)); q('.go').disabled = false; q('.sp').disabled = true; };
      rec.start(500); t0 = performance.now(); tm = setInterval(() => (q('.tm').textContent = '● ' + tfmt((performance.now() - t0) / 1000)), 200); q('.go').disabled = true; q('.sp').disabled = false;
    };
    if (kind === 'screen') {
      q('.go').onclick = async () => {
        try {
          const ds = await navigator.mediaDevices.getDisplayMedia({ video: { frameRate: 30 }, audio: q('.sys').checked }); st = ds; const tracks = [...ds.getVideoTracks()];
          const auds = []; if (ds.getAudioTracks().length) auds.push(ds); if (q('.mic').checked) { try { const ms = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true } }); extra.push(ms); auds.push(ms); } catch { } }
          if (auds.length === 1) tracks.push(...auds[0].getAudioTracks()); else if (auds.length > 1) { const dst = ac().createMediaStreamDestination(); auds.forEach(s => ac().createMediaStreamSource(s).connect(dst)); tracks.push(...dst.stream.getAudioTracks()); }
          ds.getVideoTracks()[0].onended = () => rec && rec.state !== 'inactive' && rec.stop(); const v = q('.lv'); v.srcObject = ds; v.style.display = 'block'; v.play(); begin(new MediaStream(tracks));
        } catch (e) { out.innerHTML = ''; out.append(U.el('div', { class: 'tb-err' }, U.esc(tr('ეკრანის ჩაწერა გაუქმდა ან არ არის ნებადართული: ', 'Screen capture cancelled or not allowed: ') + e.message))); }
      };
    } else {
      q('.on').onclick = async () => { try { const h = +q('.rs').value; st = await navigator.mediaDevices.getUserMedia({ video: { height: { ideal: h }, width: { ideal: Math.round(h * 16 / 9) } }, audio: true }); const v = q('.lv'); v.srcObject = st; v.style.display = 'block'; v.play(); q('.go').disabled = q('.ph').disabled = false; q('.on').disabled = true; } catch (e) { out.innerHTML = ''; out.append(U.el('div', { class: 'tb-err' }, U.esc(tr('კამერაზე წვდომა არ არის: ', 'No camera access: ') + e.message))); } };
      q('.go').onclick = () => st && begin(st);
      q('.ph').onclick = async () => { const v = q('.lv'), c = IX.cv(v.videoWidth, v.videoHeight), x = c.getContext('2d'); x.translate(c.width, 0); x.scale(-1, 1); x.drawImage(v, 0, 0); out.innerHTML = ''; out.append(await IX.one(c, `photo-${Date.now()}.jpg`, 'jpg', 0.93)); };
    }
    q('.sp').onclick = () => { if (rec && rec.state !== 'inactive') rec.stop(); };
    return () => { if (rec && rec.state !== 'inactive') rec.stop(); stopStreams(); };
  }
})();
