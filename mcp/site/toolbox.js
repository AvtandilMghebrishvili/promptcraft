/* PromptCraft Toolbox engine (v25). Our own catalogue of browser tools.
   Tools are declared in tbx-*.js files with TBX.add(cat, [...]). Everything runs
   locally in the browser; nothing is uploaded. Third-party libraries live in
   vendor/tbx/ (see LICENSES.txt) and are loaded only when a tool needs them. */
(() => {
  'use strict';
  const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
  let API = null;
  const L = () => (API && API.lang && API.lang()) || 'ka';
  const tr = (a, b) => (Array.isArray(a) ? (L() === 'ka' ? a[0] : a[1] ?? a[0]) : L() === 'ka' ? a : b ?? a);

  /* ---------- Georgian helpers shared by search and tools ---------- */
  const KA = 'აბგდევზთიკლმნოპჟრსტუფქღყშჩცძწჭხჯჰ';
  const KB_LAT = 'abgdevzTiklmnopJrstufqRySCcZwWxjh';           // Georgian keyboard / AcadNusx layout
  const TR_LAT = ['a', 'b', 'g', 'd', 'e', 'v', 'z', 't', 'i', "k'", 'l', 'm', 'n', 'o', "p'", 'zh', 'r', 's', "t'", 'u', 'p', 'k', 'gh', "q'", 'sh', 'ch', 'ts', 'dz', "ts'", "ch'", 'kh', 'j', 'h'];
  const kbToKa = s => s.replace(/[a-zA-Z]/g, ch => { const i = KB_LAT.indexOf(ch); if (i >= 0) return KA[i]; const j = KB_LAT.indexOf(ch.toLowerCase()); return j >= 0 ? KA[j] : ch; });
  const kaToKb = s => s.replace(/[ა-ჰ]/g, ch => KB_LAT[KA.indexOf(ch)] || ch);
  const kaToLat = (s, strict = true) => s.replace(/[ა-ჰ]/g, ch => { const t = TR_LAT[KA.indexOf(ch)] || ch; return strict ? t : t.replace("'", ''); });
  const fold = s => kaToLat(String(s).toLowerCase(), false).replace(/[^a-z0-9]+/g, ' ');

  /* ---------- registry ---------- */
  const CATS = {};
  const TOOLS = [];
  const BYID = {};
  function cat(id, ic, n, order) { CATS[id] = CATS[id] || { id, ic, n, order: order ?? 50, list: [] }; return CATS[id]; }
  function add(c, list) {
    for (const t of list) {
      if (BYID[t.id]) { console.warn('TBX duplicate id', t.id); continue; }
      t.c = c; BYID[t.id] = t; TOOLS.push(t); (CATS[c] || cat(c, '•', [c, c])).list.push(t);
      t._hay = (fold(t.n[0]) + ' ' + fold(t.n[1]) + ' ' + fold(t.k || '') + ' ' + t.n[0] + ' ' + (t.k || '')).toLowerCase();
    }
  }

  /* ---------- lazy libraries ---------- */
  const LIBS = { qr: 'vendor/tbx/qrcode.js', jsqr: 'vendor/tbx/jsQR.js', barcode: 'vendor/tbx/JsBarcode.min.js', yaml: 'vendor/tbx/js-yaml.min.js', marked: 'vendor/tbx/marked.umd.js', pdflib: 'vendor/tbx/pdf-lib.min.js', jszip: 'vendor/tbx/jszip.min.js', tess: 'vendor/tbx/tess/tesseract.min.js', ort: 'vendor/tbx/ort/ort.wasm.min.js', tracer: 'vendor/tbx/imagetracer.js' };
  const loaded = {};
  const abs = p => new URL(p, location.href).href;
  /* ES modules are fetched and imported from a Blob, so they work even when the local server sends the wrong MIME type */
  const mods = {};
  async function modURL(p) { const r = await fetch(abs(p)); if (!r.ok) throw new Error('load ' + p + ' (' + r.status + ')'); return URL.createObjectURL(new Blob([await r.text()], { type: 'text/javascript' })); }
  function mod(p) { return (mods[p] = mods[p] || modURL(p).then(u => import(u))); }
  function lib(name) {
    if (loaded[name]) return loaded[name];
    return (loaded[name] = new Promise((res, rej) => { const s = document.createElement('script'); s.src = LIBS[name] || name; s.onload = res; s.onerror = () => rej(new Error('load ' + name)); document.head.append(s); }));
  }

  /* ---------- small utils given to tools ---------- */
  const U = {
    esc, tr, L, kbToKa, kaToKb, kaToLat, KA, lib, mod, modURL, abs,
    size(b) { return b < 1024 ? b + ' B' : b < 1048576 ? U.fmt(b / 1024, 1) + ' KB' : U.fmt(b / 1048576, 2) + ' MB'; },
    async zip(files, name = 'promptcraft.zip') { await lib('jszip'); const z = new window.JSZip(); const used = {}; for (const f of files) { let n = f.name; if (used[n]) { n = n.replace(/(\.[^.]+)?$/, `-${++used[f.name]}$1`); } else used[n] = 1; z.file(n, f.blob || f.data); } U.dl(name, await z.generateAsync({ type: 'blob' })); },
    prog(el, text, frac) { el.innerHTML = `<div class="tb-prog"><div class="tb-prog-t">${esc(text)}</div><div class="tb-prog-b"><span style="width:${Math.round((frac ?? 0) * 100)}%"></span></div></div>`; },
    fmt(n, d = 2) { if (n === null || n === undefined || !isFinite(n)) return '—'; const r = Math.round(n * 10 ** d) / 10 ** d; return r.toLocaleString(L() === 'ka' ? 'ka-GE' : 'en-US', { maximumFractionDigits: d }); },
    money(n, cur = '₾') { return U.fmt(n, 2) + ' ' + cur; },
    lines: s => String(s ?? '').split(/\r?\n/),
    dl(name, data, mime = 'text/plain;charset=utf-8') { const b = data instanceof Blob ? data : new Blob([data], { type: mime }); const a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = name; document.body.append(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1500); },
    async copy(text, btn) { try { await navigator.clipboard.writeText(text); } catch { const ta = document.createElement('textarea'); ta.value = text; document.body.append(ta); ta.select(); document.execCommand('copy'); ta.remove(); } if (btn) { const o = btn.textContent; btn.textContent = '✓'; setTimeout(() => (btn.textContent = o), 1100); } },
    readText: f => new Promise((res, rej) => { const r = new FileReader(); r.onload = () => res(r.result); r.onerror = rej; r.readAsText(f); }),
    readBuf: f => new Promise((res, rej) => { const r = new FileReader(); r.onload = () => res(r.result); r.onerror = rej; r.readAsArrayBuffer(f); }),
    readURL: f => new Promise((res, rej) => { const r = new FileReader(); r.onload = () => res(r.result); r.onerror = rej; r.readAsDataURL(f); }),
    img: src => new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = src; }),
    rnd(n) { const a = new Uint32Array(n); crypto.getRandomValues(a); return a; },
    rint(max) { return U.rnd(1)[0] % max; },
    hex: buf => [...new Uint8Array(buf)].map(b => b.toString(16).padStart(2, '0')).join(''),
    async hash(alg, data) { const d = typeof data === 'string' ? new TextEncoder().encode(data) : data; return U.hex(await crypto.subtle.digest(alg, d)); },
    b64e: s => btoa(String.fromCharCode(...new TextEncoder().encode(s))),
    b64d: s => new TextDecoder().decode(Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/').replace(/\s+/g, '')), c => c.charCodeAt(0))),
    pad: (n, w = 2) => String(n).padStart(w, '0'),
    d2s: d => `${d.getFullYear()}-${U.pad(d.getMonth() + 1)}-${U.pad(d.getDate())}`,
    today: () => U.d2s(new Date()),
    el(tag, attrs = {}, html = '') { const e = document.createElement(tag); for (const [k, v] of Object.entries(attrs)) e.setAttribute(k, v); if (html) e.innerHTML = html; return e; },
    canvas(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; },
    run: id => open(id),
  };

  /* ---------- CSS ---------- */
  const CSS = `
.tb{display:grid;grid-template-columns:232px 1fr;gap:20px;align-items:start}
@media(max-width:860px){.tb{grid-template-columns:1fr}}
.tb-side{position:sticky;top:120px;max-height:calc(100vh - 140px);overflow:auto;padding-right:4px}
@media(max-width:860px){.tb-side{position:static;max-height:none;display:flex;gap:6px;overflow-x:auto;padding-bottom:6px}.tb-side .tb-cat{white-space:nowrap;flex:0 0 auto;width:auto}.tb-side h4{display:none}}
.tb-side h4{margin:14px 8px 6px;font-size:11px;letter-spacing:.08em;text-transform:uppercase;color:var(--muted);font-weight:600}
.tb-cat{display:flex;align-items:center;gap:9px;width:100%;padding:8px 10px;border:0;border-radius:10px;background:none;color:var(--text);cursor:pointer;font-size:14px;text-align:left}
.tb-cat:hover{background:var(--bg-2)}
.tb-cat[aria-pressed=true]{background:rgba(200,255,90,.12);color:var(--accent)}
.tb-cat .i{width:22px;text-align:center;font-size:15px}
.tb-cat .c{margin-left:auto;font-size:11px;color:var(--muted);font-variant-numeric:tabular-nums}
.tb-top{display:flex;gap:10px;align-items:center;margin:0 0 16px;flex-wrap:wrap}
.tb-search{flex:1 1 280px;position:relative}
.tb-search input{width:100%;box-sizing:border-box;height:46px;padding:0 16px 0 42px;border-radius:14px;border:1px solid var(--line-2);background:var(--bg-2);color:var(--text);font:15px var(--sans)}
.tb-search input:focus{outline:none;border-color:var(--accent)}
.tb-search:before{content:"⌕";position:absolute;left:15px;top:50%;transform:translateY(-52%);font-size:22px;line-height:1;color:var(--muted);pointer-events:none}
.tb-count{font-size:13px;color:var(--muted)}
.tb-head{display:flex;align-items:baseline;gap:4px 10px;margin:4px 0 12px;flex-wrap:wrap}
.tb-head h2{margin:0;font-size:20px}
.tb-head p{margin:0;color:var(--muted);font-size:13px}
.tb-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(230px,1fr));gap:10px}
.tb-card{position:relative;display:flex;gap:12px;align-items:flex-start;padding:14px;border-radius:14px;border:1px solid var(--line);background:var(--card);cursor:pointer;text-align:left;color:var(--text);transition:border-color .15s,transform .15s}
.tb-card:hover{border-color:rgba(200,255,90,.45);transform:translateY(-1px)}
.tb-card .i{flex:0 0 38px;height:38px;border-radius:11px;display:grid;place-items:center;background:var(--bg-2);font-size:19px}
.tb-card>span:nth-child(2){padding-right:16px;min-width:0}
.tb-card b{display:block;font-size:14px;font-weight:600;line-height:1.3}
.tb-card small{display:block;margin-top:3px;font-size:12px;color:var(--muted);line-height:1.35;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}
.tb-fav{position:absolute;right:8px;top:8px;border:0;background:none;color:var(--muted);cursor:pointer;font-size:15px;opacity:.5}
.tb-fav[aria-pressed=true]{color:var(--accent);opacity:1}
.tb-card:hover .tb-fav{opacity:1}
.tb-tool{background:var(--card);border:1px solid var(--line);border-radius:18px;padding:20px}
.tb-tool-h{display:flex;gap:14px;align-items:center;margin-bottom:6px}
.tb-tool-h .i{width:48px;height:48px;border-radius:14px;display:grid;place-items:center;background:rgba(200,255,90,.12);font-size:24px}
.tb-tool-h h2{margin:0;font-size:21px}
.tb-tool-h .crumb{font-size:12px;color:var(--muted);cursor:pointer}
.tb-tool-h .crumb:hover{color:var(--accent)}
.tb-tool-h .sp{flex:1}
.tb-desc{color:var(--muted);font-size:13.5px;line-height:1.55;margin:4px 0 16px;max-width:900px}
.tb-body{display:grid;grid-template-columns:minmax(260px,420px) 1fr;gap:18px}
.tb-body.wide{grid-template-columns:1fr}
@media(max-width:860px){.tb-body{grid-template-columns:1fr}}
@media(max-width:640px){.tb-head h2{font-size:17px}.tb-tool{padding:14px}.tb-tool-h h2{font-size:18px}.tb-tool-h .i{width:40px;height:40px;font-size:20px}.tb-grid{grid-template-columns:1fr}.tb-row2{grid-template-columns:1fr}.tb-top{flex-wrap:wrap}.tb-search{flex:1 1 100%}.tb-count{display:none}.tb-search input{font-size:14px}}
.tb-f{display:flex;flex-direction:column;gap:5px;margin:0 0 12px;font-size:12.5px;color:var(--muted)}
.tb-f input[type=text],.tb-f input[type=number],.tb-f input[type=password],.tb-f input[type=date],.tb-f input[type=time],.tb-f input[type=datetime-local],.tb-f select,.tb-f textarea{width:100%;box-sizing:border-box;padding:9px 11px;border-radius:10px;border:1px solid var(--line-2);background:var(--bg-2);color:var(--text);font:14px var(--sans)}
.tb-f textarea{min-height:130px;resize:vertical;font:13px/1.5 var(--mono)}
.tb-f input:focus,.tb-f select:focus,.tb-f textarea:focus{outline:none;border-color:var(--accent)}
.tb-f input[type=color]{width:100%;height:40px;border:1px solid var(--line-2);border-radius:10px;background:var(--bg-2);padding:3px}
.tb-f input[type=range]{width:100%;accent-color:var(--accent)}
.tb-f.chk{flex-direction:row;align-items:center;gap:8px;color:var(--text);font-size:13.5px}
.tb-f.chk input{accent-color:var(--accent);width:17px;height:17px}
.tb-f .rv{color:var(--text);font-variant-numeric:tabular-nums}
.tb-row2{display:grid;grid-template-columns:1fr 1fr;gap:10px}
.tb-drop{border:2px dashed var(--line-2);border-radius:12px;padding:20px;text-align:center;color:var(--muted);cursor:pointer;font-size:13px}
.tb-drop.on{border-color:var(--accent);color:var(--accent)}
.tb-out{min-width:0;overflow-x:auto}
.tb-main,.tb-in,.tb-tool{min-width:0} /* v28: wide output must not stretch the tool past a phone screen */
.tb-pre{white-space:pre-wrap;word-break:break-word;font:13px/1.55 var(--mono);background:var(--bg-2);border:1px solid var(--line);border-radius:12px;padding:14px;min-height:90px;max-height:560px;overflow:auto;margin:0}
.tb-kv{width:100%;border-collapse:collapse;font-size:14px}
.tb-kv td{padding:9px 10px;border-bottom:1px solid var(--line);vertical-align:top}
.tb-kv td:first-child{color:var(--muted);width:46%}
.tb-kv td:last-child{font-variant-numeric:tabular-nums;word-break:break-word}
.tb-kv tr.big td:last-child{font-size:22px;font-weight:700;color:var(--accent)}
.tb-tbl{width:100%;border-collapse:collapse;font-size:13px}
.tb-tbl th,.tb-tbl td{padding:7px 9px;border-bottom:1px solid var(--line);text-align:left;vertical-align:top}
.tb-tbl th{color:var(--muted);font-weight:600;position:sticky;top:0;background:var(--card)}
.tb-scroll{max-height:560px;overflow:auto;border:1px solid var(--line);border-radius:12px}
.tb-btns{display:flex;flex-wrap:wrap;gap:8px;margin:10px 0 0}
.tb-btn{height:36px;padding:0 15px;border-radius:999px;border:1px solid var(--line-2);background:none;color:var(--text);cursor:pointer;font-size:13px}
.tb-btn:hover{border-color:var(--accent)}
.tb-btn.pri{background:var(--accent);color:var(--accent-ink,#0d0d10);border-color:var(--accent);font-weight:600}
.tb-err{color:#ff7b7b;font-size:13px;padding:10px 12px;border:1px solid rgba(255,123,123,.35);border-radius:10px;background:rgba(255,123,123,.06)}
.tb-big{font-size:clamp(34px,6vw,64px);font-weight:700;font-variant-numeric:tabular-nums;color:var(--accent);text-align:center;padding:16px 0;letter-spacing:.02em}
.tb-rel{margin-top:22px}
.tb-rel h4{margin:0 0 8px;font-size:12px;color:var(--muted);font-weight:600;text-transform:uppercase;letter-spacing:.08em}
.tb-chips{display:flex;flex-wrap:wrap;gap:7px}
.tb-chip{padding:6px 12px;border-radius:999px;border:1px solid var(--line-2);background:var(--bg-2);color:var(--text);cursor:pointer;font-size:12.5px}
.tb-chip:hover{border-color:var(--accent)}
.tb-sw{display:inline-block;width:100%;height:64px;border-radius:12px;border:1px solid var(--line)}
.tb-pal{display:grid;grid-template-columns:repeat(auto-fill,minmax(90px,1fr));gap:8px}
.tb-pal div{border-radius:10px;overflow:hidden;border:1px solid var(--line);font:11px var(--mono);cursor:pointer}
.tb-pal div span{display:block;height:58px}
.tb-pal div em{display:block;padding:5px 7px;font-style:normal;color:var(--text);background:var(--bg-2)}
.tb-imgout{max-width:100%;border-radius:12px;background:repeating-conic-gradient(#222 0 25%,#2b2b31 0 50%) 0 0/18px 18px;display:block}
.tb-empty{color:var(--muted);padding:40px 0;text-align:center}
.tb-prog{padding:14px;border:1px solid var(--line);border-radius:12px}.tb-prog-t{font-size:13px;color:var(--muted);margin-bottom:8px}.tb-prog-b{height:6px;background:var(--bg-2);border-radius:3px;overflow:hidden}.tb-prog-b span{display:block;height:100%;background:var(--accent);transition:width .2s}
.tb-ires{display:grid;grid-template-columns:repeat(auto-fill,minmax(170px,1fr));gap:10px}.tb-ires>div{border:1px solid var(--line);border-radius:12px;padding:8px;font-size:12px;color:var(--muted);display:flex;flex-direction:column;gap:6px;min-width:0}.tb-ires img{width:100%;height:130px;object-fit:contain;border-radius:8px;background:repeating-conic-gradient(#222 0 25%,#2b2b31 0 50%) 0 0/14px 14px}.tb-in input[type=file]{width:100%;box-sizing:border-box;padding:12px;border:2px dashed var(--line-2);border-radius:12px;color:var(--muted);font-size:13px;background:none;cursor:pointer}.tb-in input[type=file]:hover{border-color:var(--accent)}.tb-in input[type=file]::file-selector-button{margin-right:12px;height:32px;padding:0 14px;border-radius:999px;border:1px solid var(--accent);background:var(--accent);color:var(--accent-ink,#0d0d10);font-weight:600;cursor:pointer}
.tb-ires.one{grid-template-columns:1fr}.tb-ires.one img{height:auto;max-height:62vh}.tb-ires.one button{align-self:flex-start}
.tb-ires b{color:var(--text);font-weight:600;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.tb-ires .ok{color:var(--accent)}
.tb-stage{position:relative;display:inline-block;max-width:100%;user-select:none;touch-action:none}.tb-stage img,.tb-stage canvas{display:block;max-width:100%;max-height:70vh;border-radius:10px}.tb-sel{position:absolute;border:2px solid var(--accent);box-shadow:0 0 0 9999px rgba(0,0,0,.55);cursor:move}.tb-sel i{position:absolute;width:14px;height:14px;background:var(--accent);border-radius:3px;right:-8px;bottom:-8px;cursor:nwse-resize}
.tb-cmp{position:relative;overflow:hidden;border-radius:12px;max-width:100%;touch-action:none;cursor:ew-resize}.tb-cmp img{display:block;max-width:100%}.tb-cmp .top{position:absolute;inset:0;overflow:hidden}.tb-cmp .top img{max-width:none}.tb-cmp .bar{position:absolute;top:0;bottom:0;width:3px;background:var(--accent);margin-left:-1px}
.tb-list{display:grid;gap:6px}.tb-list>div{display:flex;align-items:center;gap:8px;padding:8px 10px;border:1px solid var(--line);border-radius:10px;font-size:13px}.tb-list>div span{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.tb-thumbs{display:grid;grid-template-columns:repeat(auto-fill,minmax(120px,1fr));gap:10px}.tb-thumbs>div{border:1px solid var(--line);border-radius:10px;padding:6px;text-align:center;font-size:12px;color:var(--muted);cursor:grab;background:var(--bg-2)}.tb-thumbs>div.del{opacity:.3}.tb-thumbs canvas{max-width:100%;height:auto;border-radius:6px;background:#fff;transition:transform .2s}.tb-thumbs .tb-chip{padding:3px 8px;font-size:11px}
.tb-hint{font-size:12px;color:var(--muted);margin-top:8px}
.tb-mark{background:rgba(200,255,90,.25);color:var(--text);border-radius:3px}
`;

  /* ---------- state ---------- */
  const LS = { fav: 'pc.tbx.fav', rec: 'pc.tbx.recent', cat: 'pc.tbx.cat' };
  const getL = k => { try { return JSON.parse(localStorage.getItem(k) || '[]'); } catch { return []; } };
  const setL = (k, v) => localStorage.setItem(k, JSON.stringify(v));
  let ROOT = null, curCat = localStorage.getItem(LS.cat) || 'home', query = '', curTool = null, cleanup = null;

  function catList() { return Object.values(CATS).sort((a, b) => a.order - b.order); }

  function sideHTML() {
    const fav = getL(LS.fav).filter(id => BYID[id]);
    const btn = (id, ic, n, c) => `<button class="tb-cat" data-cat="${id}" aria-pressed="${curCat === id && !query}"><span class="i">${ic}</span>${esc(n)}<span class="c">${c}</span></button>`;
    return `${btn('home', '🏠', tr('მთავარი', 'Home'), TOOLS.length)}${btn('fav', '★', tr('რჩეულები', 'Favourites'), fav.length)}
      <h4>${tr('კატეგორიები', 'Categories')}</h4>${catList().filter(c => c.list.length).map(c => btn(c.id, c.ic, tr(c.n), c.list.length)).join('')}`;
  }

  function card(t) {
    const fav = getL(LS.fav).includes(t.id);
    return `<div class="tb-card" role="button" tabindex="0" data-open="${t.id}"><span class="i">${t.i || '•'}</span><span><b>${esc(tr(t.n))}</b><small>${esc(t.d ? tr(t.d).split(/(?<=[.!?])\s/)[0] : '')}</small></span><button class="tb-fav" data-fav="${t.id}" aria-pressed="${fav}" title="${tr('რჩეულებში', 'Favourite')}">★</button></div>`;
  }

  function search(q) {
    const raw = q.trim().toLowerCase(); if (!raw) return [];
    const variants = new Set([fold(raw).trim(), fold(kbToKa(raw)).trim(), raw]);
    const words = [...variants].map(v => v.split(/\s+/).filter(Boolean));
    const scored = [];
    for (const t of TOOLS) {
      let best = 0;
      for (const ws of words) {
        if (!ws.length) continue;
        if (ws.every(w => t._hay.includes(w))) { const nm = fold(tr(t.n)); best = Math.max(best, ws.every(w => nm.includes(w)) ? (nm.startsWith(ws[0]) ? 3 : 2) : 1); }
        else continue;
        if (best < 2 && /[ა-ჰ]/.test(raw) && raw.split(/\s+/).every(w => (t.n[0] + ' ' + (t.k || '')).toLowerCase().includes(w))) best = 1.5;
      }
      if (best) scored.push([best, t]);
    }
    return scored.sort((a, b) => b[0] - a[0]).map(x => x[1]);
  }

  function renderList() {
    const main = ROOT.querySelector('.tb-main');
    ROOT.querySelector('.tb-side').innerHTML = sideHTML();
    let title, sub = '', list;
    if (query) { list = search(query); title = tr('ძიება', 'Search'); sub = `${list.length} ${tr('ხელსაწყო', 'tools')}`; }
    else if (curCat === 'fav') { list = getL(LS.fav).map(id => BYID[id]).filter(Boolean); title = tr('რჩეულები', 'Favourites'); sub = list.length ? '' : tr('დააჭირე ★ ნებისმიერ ხელსაწყოზე', 'Press ★ on any tool'); }
    else if (curCat === 'home') {
      const rec = getL(LS.rec).map(id => BYID[id]).filter(Boolean).slice(0, 8);
      const pop = (window.TBX_POPULAR || []).map(id => BYID[id]).filter(Boolean);
      main.innerHTML = `<div class="tb-head"><h2>🧰 ${tr('ყველა ხელსაწყო', 'All tools')}</h2><p>${TOOLS.length} ${tr('ხელსაწყო · ყველაფერი მუშაობს შენს ბრაუზერში, ფაილები არსად იგზავნება', 'tools · everything runs in your browser, files are never uploaded')}</p></div>
        ${rec.length ? `<div class="tb-head"><h2 style="font-size:15px">🕘 ${tr('ბოლოს გამოყენებული', 'Recently used')}</h2></div><div class="tb-grid">${rec.map(card).join('')}</div>` : ''}
        ${pop.length ? `<div class="tb-head" style="margin-top:18px"><h2 style="font-size:15px">🔥 ${tr('პოპულარული', 'Popular')}</h2></div><div class="tb-grid">${pop.map(card).join('')}</div>` : ''}
        ${catList().filter(c => c.list.length).map(c => `<div class="tb-head" style="margin-top:22px"><h2 style="font-size:15px">${c.ic} ${esc(tr(c.n))}</h2><p>${c.list.length}</p><button class="tb-chip" data-cat="${c.id}" style="margin-left:auto">${tr('ყველა →', 'All →')}</button></div><div class="tb-grid">${c.list.slice(0, 4).map(card).join('')}</div>`).join('')}`;
      return;
    } else { const c = CATS[curCat] || catList()[0]; list = c.list; title = c.ic + ' ' + tr(c.n); sub = `${list.length} ${tr('ხელსაწყო', 'tools')}`; }
    main.innerHTML = `<div class="tb-head"><h2>${esc(title)}</h2><p>${esc(sub)}</p></div>${list.length ? `<div class="tb-grid">${list.map(card).join('')}</div>` : `<div class="tb-empty">${query ? tr('ვერაფერი მოიძებნა. სცადე სხვა სიტყვა, ქართულად ან ლათინურად.', 'Nothing found. Try another word, in Georgian or Latin.') : ''}</div>`}`;
  }

  /* ---------- fields ---------- */
  function fieldHTML(f, i) {
    const id = `tbf-${i}`, lab = f.l ? esc(tr(f.l)) : '', v = f.v ?? '';
    const ph = f.ph ? ` placeholder="${esc(tr(f.ph))}"` : '';
    switch (f.t) {
      case 'a': return `<label class="tb-f">${lab}<textarea id="${id}" data-k="${f.k}"${ph} spellcheck="false" style="${f.h ? `min-height:${f.h}px` : ''}">${esc(v)}</textarea></label>`;
      case 'n': return `<label class="tb-f">${lab}<input id="${id}" data-k="${f.k}" type="number" value="${esc(v)}"${f.min !== undefined ? ` min="${f.min}"` : ''}${f.max !== undefined ? ` max="${f.max}"` : ''} step="${f.step ?? 'any'}"${ph}></label>`;
      case 'sel': return `<label class="tb-f">${lab}<select id="${id}" data-k="${f.k}">${f.o.map(o => { const [val, l] = Array.isArray(o) ? o : [o, o]; return `<option value="${esc(val)}"${String(val) === String(v) ? ' selected' : ''}>${esc(tr(l))}</option>`; }).join('')}</select></label>`;
      case 'chk': return `<label class="tb-f chk"><input id="${id}" data-k="${f.k}" type="checkbox"${v ? ' checked' : ''}>${lab}</label>`;
      case 'range': return `<label class="tb-f">${lab} <span class="rv" data-rv="${f.k}">${esc(v)}</span><input id="${id}" data-k="${f.k}" type="range" min="${f.min ?? 0}" max="${f.max ?? 100}" step="${f.step ?? 1}" value="${esc(v)}"></label>`;
      case 'color': return `<label class="tb-f">${lab}<input id="${id}" data-k="${f.k}" type="color" value="${esc(v || '#c8ff5a')}"></label>`;
      case 'file': return `<label class="tb-f">${lab}<div class="tb-drop" data-drop="${f.k}">${tr('ჩააგდე ფაილი აქ ან დააჭირე არჩევისთვის', 'Drop a file here or click to choose')}<input id="${id}" data-k="${f.k}" type="file" hidden${f.accept ? ` accept="${f.accept}"` : ''}${f.multi ? ' multiple' : ''}></div></label>`;
      case 'row': return `<div class="tb-row2">${f.f.map((x, j) => fieldHTML(x, `${i}-${j}`)).join('')}</div>`;
      case 'date': case 'time': case 'dt': case 'pwd': case 's': default: {
        const type = { date: 'date', time: 'time', dt: 'datetime-local', pwd: 'password' }[f.t] || 'text';
        return `<label class="tb-f">${lab}<input id="${id}" data-k="${f.k}" type="${type}" value="${esc(v)}"${ph} autocomplete="off" spellcheck="false"></label>`;
      }
    }
  }
  const flat = fs => fs.flatMap(f => (f.t === 'row' ? flat(f.f) : [f]));
  function values(box, t) {
    const v = {};
    for (const f of flat(t.f || [])) {
      const e = box.querySelector(`[data-k="${f.k}"]`); if (!e) continue;
      if (f.t === 'chk') v[f.k] = e.checked;
      else if (f.t === 'n' || f.t === 'range') v[f.k] = e.value === '' ? NaN : parseFloat(String(e.value).replace(',', '.'));
      else if (f.t === 'file') v[f.k] = f.multi ? [...(e.files || [])] : (e.files || [])[0] || null;
      else v[f.k] = e.value;
    }
    return v;
  }

  /* ---------- output ---------- */
  function renderOut(out, r) {
    out.innerHTML = '';
    const parts = Array.isArray(r) ? r : [r];
    for (const p of parts) {
      if (p === null || p === undefined || p === '') continue;
      if (typeof p === 'string' || typeof p === 'number') {
        const box = U.el('div'); box.innerHTML = `<pre class="tb-pre"></pre><div class="tb-btns"><button class="tb-btn pri" data-a="copy">${tr('კოპირება', 'Copy')}</button><button class="tb-btn" data-a="dl">${tr('ჩამოტვირთვა .txt', 'Download .txt')}</button></div>`;
        box.querySelector('pre').textContent = String(p);
        box.querySelector('[data-a=copy]').onclick = e => U.copy(String(p), e.target);
        box.querySelector('[data-a=dl]').onclick = () => U.dl('promptcraft-tool.txt', String(p));
        out.append(box); continue;
      }
      if (p instanceof Node) { out.append(p); continue; }
      if (p.err) { out.append(U.el('div', { class: 'tb-err' }, esc(p.err))); continue; }
      if (p.big !== undefined) { out.append(U.el('div', { class: 'tb-big' }, esc(p.big))); continue; }
      if (p.kv) {
        const tb = U.el('table', { class: 'tb-kv' });
        tb.innerHTML = p.kv.filter(Boolean).map(([k, v, big]) => `<tr${big ? ' class="big"' : ''}><td>${esc(tr(k))}</td><td>${p.raw ? v : esc(v)}</td></tr>`).join('');
        tb.onclick = e => { const td = e.target.closest('td:last-child'); if (td) U.copy(td.textContent); };
        tb.title = tr('დააჭირე მნიშვნელობას კოპირებისთვის', 'Click a value to copy'); out.append(tb); continue;
      }
      if (p.table) {
        const { head, rows } = p.table; const w = U.el('div', { class: 'tb-scroll' });
        w.innerHTML = `<table class="tb-tbl">${head ? `<tr>${head.map(x => `<th>${esc(tr(x))}</th>`).join('')}</tr>` : ''}${rows.map(r => `<tr>${r.map(x => `<td>${p.raw ? x : esc(x)}</td>`).join('')}</tr>`).join('')}</table>`;
        out.append(w);
        if (p.csv !== false) { const b = U.el('div', { class: 'tb-btns' }, `<button class="tb-btn">${tr('ჩამოტვირთვა CSV', 'Download CSV')}</button>`); b.firstChild.onclick = () => U.dl('table.csv', '\ufeff' + [head || [], ...rows].map(r => r.map(x => `"${String(tr(x)).replace(/<[^>]+>/g, '').replace(/"/g, '""')}"`).join(',')).join('\n'), 'text/csv'); out.append(b); }
        continue;
      }
      if (p.html !== undefined) { const d = U.el('div'); d.innerHTML = p.html; out.append(d); continue; }
      if (p.img) {
        const im = U.el('img', { class: 'tb-imgout', src: p.img, alt: '' }); out.append(im);
        const b = U.el('div', { class: 'tb-btns' }, `<button class="tb-btn pri">${tr('ჩამოტვირთვა', 'Download')}</button>`);
        b.firstChild.onclick = () => { const a = document.createElement('a'); a.href = p.img; a.download = p.name || 'image.png'; a.click(); }; out.append(b); continue;
      }
      if (p.file) { const b = U.el('div', { class: 'tb-btns' }, `<button class="tb-btn pri">⬇ ${esc(p.file.name)}</button>`); b.firstChild.onclick = () => U.dl(p.file.name, p.file.data, p.file.mime); out.append(b); continue; }
      if (p.note) { out.append(U.el('div', { class: 'tb-hint' }, esc(tr(p.note)))); continue; }
    }
  }

  /* ---------- open a tool ---------- */
  function open(id, push = true) {
    const t = BYID[id]; if (!t) return;
    if (cleanup) { try { cleanup(); } catch { } cleanup = null; }
    curTool = id;
    const rec = getL(LS.rec).filter(x => x !== id); rec.unshift(id); setL(LS.rec, rec.slice(0, 24));
    if (push && location.hash !== '#tool=' + id) history.replaceState(null, '', '#tool=' + id);
    const c = CATS[t.c]; const main = ROOT.querySelector('.tb-main');
    const fav = getL(LS.fav).includes(id);
    main.innerHTML = `<div class="tb-tool"><div class="tb-tool-h"><span class="i">${t.i || '•'}</span><div><div class="crumb" data-cat="${t.c}">← ${c.ic} ${esc(tr(c.n))}</div><h2>${esc(tr(t.n))}</h2></div><span class="sp"></span><button class="tb-btn" data-fav="${id}" aria-pressed="${fav}">${fav ? '★' : '☆'} ${tr('რჩეული', 'Favourite')}</button><button class="tb-btn" data-a="link">🔗</button></div>
      ${t.d ? `<p class="tb-desc">${esc(tr(t.d))}</p>` : ''}<div class="tb-body${t.wide || t.ui ? ' wide' : ''}"><div class="tb-in"></div><div class="tb-out"></div></div>
      <div class="tb-rel"><h4>${tr('მსგავსი ხელსაწყოები', 'Related tools')}</h4><div class="tb-chips">${c.list.filter(x => x.id !== id).slice(0, 14).map(x => `<button class="tb-chip" data-open="${x.id}">${x.i || ''} ${esc(tr(x.n))}</button>`).join('')}</div></div></div>`;
    main.querySelector('[data-a=link]').onclick = e => U.copy(location.href.split('#')[0] + '#tool=' + id, e.target);
    const inn = main.querySelector('.tb-in'), out = main.querySelector('.tb-out');
    ROOT.querySelector('.tb-side').innerHTML = sideHTML();
    ROOT.querySelectorAll('.tb-cat').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.cat === t.c)));
    window.scrollTo({ top: Math.max(0, ROOT.getBoundingClientRect().top + scrollY - 90), behavior: 'smooth' });
    if (t.ui) { const r = t.ui(inn, U, out); if (typeof r === 'function') cleanup = r; return; }
    inn.innerHTML = (t.f || []).map(fieldHTML).join('') + (t.live === false ? `<div class="tb-btns"><button class="tb-btn pri" data-a="run">${esc(tr(t.btn || ['გაშვება', 'Run']))}</button></div>` : '');
    if (t.ex) for (const [k, v] of Object.entries(t.ex)) { const e = inn.querySelector(`[data-k="${k}"]`); if (e && !e.value) e.value = v; }
    let tm = 0, seq = 0;
    const go = async () => {
      const my = ++seq;
      try { const r = await t.run(values(inn, t), U, out); if (my === seq && r !== undefined) renderOut(out, r); }
      catch (e) { if (my === seq) renderOut(out, { err: (e && e.message) || String(e) }); }
    };
    const sched = () => { clearTimeout(tm); tm = setTimeout(go, 180); };
    inn.addEventListener('input', e => { const rv = e.target.dataset && inn.querySelector(`[data-rv="${e.target.dataset.k}"]`); if (rv) rv.textContent = e.target.value; if (t.live !== false) sched(); });
    inn.addEventListener('change', e => { if (e.target.type === 'file') { const d = e.target.closest('.tb-drop'); if (d && e.target.files.length) d.firstChild.textContent = [...e.target.files].map(f => f.name).join(', '); } if (t.live !== false) sched(); });
    inn.querySelectorAll('.tb-drop').forEach(d => {
      const inp = d.querySelector('input'); d.onclick = e => { if (e.target !== inp) inp.click(); };
      d.ondragover = e => { e.preventDefault(); d.classList.add('on'); }; d.ondragleave = () => d.classList.remove('on');
      d.ondrop = e => { e.preventDefault(); d.classList.remove('on'); inp.files = e.dataTransfer.files; inp.dispatchEvent(new Event('change', { bubbles: true })); };
    });
    inn.querySelector('[data-a=run]')?.addEventListener('click', go);
    if (t.live !== false) go();
  }

  function fromHash() { const m = /#tool=([\w-]+)/.exec(location.hash); if (m && BYID[m[1]]) { open(m[1], false); return true; } return false; }

  function mount(el, api) {
    API = api || API; ROOT = el;
    if (!document.getElementById('tb-css')) { const s = document.createElement('style'); s.id = 'tb-css'; s.textContent = CSS; document.head.append(s); }
    el.innerHTML = `<div class="tb-top"><div class="tb-search"><input type="search" placeholder="${tr('მოძებნე ხელსაწყო… (მაგ. qr, დღგ, sityva, json)', 'Search tools… (e.g. qr, vat, json)')}" aria-label="search"></div><span class="tb-count">${TOOLS.length} ${tr('ხელსაწყო', 'tools')}</span></div><div class="tb"><nav class="tb-side"></nav><div class="tb-main"></div></div>`;
    const inp = el.querySelector('.tb-search input');
    inp.addEventListener('input', () => { query = inp.value; curTool = null; renderList(); });
    el.addEventListener('click', e => {
      const f = e.target.closest('[data-fav]');
      if (f) { e.stopPropagation(); const id = f.dataset.fav; let fav = getL(LS.fav); fav = fav.includes(id) ? fav.filter(x => x !== id) : [id, ...fav]; setL(LS.fav, fav); if (curTool === id) open(id, false); else renderList(); return; }
      const o = e.target.closest('[data-open]'); if (o) { open(o.dataset.open); return; }
      const c = e.target.closest('[data-cat]'); if (c) { curCat = c.dataset.cat; localStorage.setItem(LS.cat, curCat); query = ''; inp.value = ''; curTool = null; if (location.hash.startsWith('#tool=')) history.replaceState(null, '', location.pathname + location.search); if (cleanup) { try { cleanup(); } catch { } cleanup = null; } renderList(); }
    });
    el.addEventListener('keydown', e => { if (e.key === 'Enter') { const o = e.target.closest('[data-open]'); if (o) open(o.dataset.open); } });
    window.addEventListener('hashchange', () => { if (ROOT && document.body.contains(ROOT)) fromHash(); });
    if (!fromHash()) renderList();
  }

  window.TBX = { cat, add, open, mount, U, CATS, TOOLS, BYID, search, lib, catalog: () => TOOLS.map(t => ({ id: t.id, cat: t.c, icon: t.i, name_ka: t.n[0], name_en: t.n[1], desc_ka: t.d ? t.d[0] : '', desc_en: t.d ? t.d[1] : '', keywords: t.k || '', fields: (flat(t.f || [])).map(f => ({ k: f.k, type: f.t || 's', label: f.l ? (Array.isArray(f.l) ? f.l[1] : f.l) : '', options: f.o ? f.o.map(o => (Array.isArray(o) ? o[0] : o)) : undefined, default: f.v })), ui: !!t.ui })) };
})();
