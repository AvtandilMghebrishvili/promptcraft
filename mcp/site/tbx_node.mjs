// Loads the site toolbox (toolbox.js + tbx-*.js) in Node with a tiny DOM shim.
// Usage: node tbx_node.mjs <SITE_DIR> catalog <out.json> | smoke [file-filter]
import fs from 'fs'; import path from 'path'; import vm from 'vm';
const [site, mode = 'smoke', arg] = process.argv.slice(2);
const files = (() => { const s = fs.readFileSync(path.join(site, 'tools.js'), 'utf8'); const m = /const TBX_FILES = \[([^\]]*)\]/.exec(s); const base = eval('[' + m[1] + ']'); const extra = fs.readdirSync(site).filter(f => /^tbx-.*\.js$/.test(f) && !base.includes(f)).sort(); return [...base, ...(process.env.TBX_ALL ? extra : [])]; })();
const el = () => ({ style: {}, setAttribute() {}, append() {}, appendChild() {}, querySelector: () => null, querySelectorAll: () => [], addEventListener() {}, classList: { add() {}, remove() {}, toggle() {} }, getContext: () => null });
const store = {};
const win = { console, setTimeout, clearTimeout, setInterval, clearInterval, URL, Blob: globalThis.Blob, TextEncoder, TextDecoder, crypto: globalThis.crypto, atob, btoa, Intl, Math, Date, JSON, navigator: { language: 'ka' }, location: { href: 'http://127.0.0.1/x/index.html', hash: '', pathname: '/x/index.html', search: '' },
  localStorage: { getItem: k => store[k] ?? null, setItem: (k, v) => (store[k] = String(v)), removeItem: k => delete store[k] },
  document: { createElement: el, getElementById: () => null, head: el(), body: el(), addEventListener() {}, querySelector: () => null },
  addEventListener() {}, history: { replaceState() {} }, matchMedia: () => ({ matches: false, addEventListener() {} }), performance };
win.window = win; win.self = win; win.globalThis = win;
const ctx = vm.createContext(win);
const loadErr = [];
for (const f of files) { try { vm.runInContext(fs.readFileSync(path.join(site, f), 'utf8'), ctx, { filename: f }); } catch (e) { loadErr.push(f + ': ' + e.message); } }
if (loadErr.length) { console.error('LOAD ERRORS\n' + loadErr.join('\n')); process.exit(1); }
const T = win.TBX;
if (mode === 'catalog') {
  const cats = Object.fromEntries(Object.values(T.CATS).filter(c => c.list.length).sort((a, b) => a.order - b.order).map(c => [c.id, c.n[1] + ' / ' + c.n[0]]));
  const old = fs.existsSync(arg) ? JSON.parse(fs.readFileSync(arg, 'utf8')) : {};
  fs.writeFileSync(arg, JSON.stringify({ version: +(process.env.TBX_VER || (old.version || 26) + 1), tools: T.catalog(), categories: cats }, null, 1));
  console.log('catalog', T.TOOLS.length, 'tools,', Object.keys(cats).length, 'categories ->', arg);
} else {
  // smoke: run every field-based tool with its default values; ui tools are only counted
  const flat = fs => fs.flatMap(f => (f.t === 'row' ? flat(f.f) : [f]));
  let ok = 0, ui = 0, skip = 0; const bad = [];
  const out = el();
  for (const t of T.TOOLS) {
    if (arg && !(t._file || '').includes(arg) && !t.c.includes(arg)) {}
    if (t.ui) { ui++; continue; }
    const v = {}; let hasFile = false;
    for (const f of flat(t.f || [])) { if (f.t === 'file') { hasFile = true; v[f.k] = f.multi ? [] : null; } else if (f.t === 'chk') v[f.k] = !!f.v; else if (f.t === 'n' || f.t === 'range') v[f.k] = f.v === undefined || f.v === '' ? NaN : +f.v; else if (f.t === 'sel') v[f.k] = f.v ?? (Array.isArray(f.o[0]) ? f.o[0][0] : f.o[0]); else v[f.k] = (t.ex && t.ex[f.k]) ?? f.v ?? ''; }
    try { const r = await Promise.race([Promise.resolve(t.run(v, T.U, out)), new Promise((_, rej) => setTimeout(() => rej(new Error('timeout')), 3000))]); if (r && r.err && !hasFile) bad.push(`${t.id}: returned err ${JSON.stringify(r.err)}`); ok++; }
    catch (e) { if (hasFile) skip++; else bad.push(`${t.id}: ${e.message}`); }
  }
  console.log(`tools ${T.TOOLS.length} | ran ${ok} | ui ${ui} | file-tools threw w/o file ${skip} | problems ${bad.length}`);
  if (bad.length) console.log(bad.join('\n'));
  const ids = T.TOOLS.map(t => t.id); console.log('cats:', Object.values(T.CATS).filter(c => c.list.length).map(c => c.id + ':' + c.list.length).join(' '));
}
