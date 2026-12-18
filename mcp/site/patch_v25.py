"""PromptCraft site v25: adds the Toolbox ("ყველა ხელსაწყო") to the Tools tab.
Usage: python patch_v25.py SITE_DIR   (SITE_DIR = folder with index.html, all.js, tools.js)
New files (toolbox.js, tbx-*.js, vendor/tbx/*) must already be copied into SITE_DIR.
Backs up tools.js and index.html to SITE_DIR/_backup_v24/ first. Safe to run twice."""
import sys, os, shutil, re
site = sys.argv[1] if len(sys.argv) > 1 else '.'
P = lambda *a: os.path.join(site, *a)
need = ['toolbox.js', 'tbx-text.js', 'tbx-calc.js', 'tbx-dev.js', 'tbx-design.js', 'vendor/tbx/qrcode.js']
miss = [n for n in need if not os.path.exists(P(n))]
if miss: sys.exit('missing files: %s' % miss)
bk = P('_backup_v24'); os.makedirs(bk, exist_ok=True)
for n in ['tools.js', 'index.html', 'all.js', 'all.css']:
    if not os.path.exists(os.path.join(bk, n)): shutil.copy2(P(n), os.path.join(bk, n))
t = open(P('tools.js'), encoding='utf-8').read()
if 'TBX_LOADER' not in t:
    loader = r'''
  /* TBX_LOADER: the toolbox catalogue (v25) lives in toolbox.js + tbx-*.js, loaded on first use */
  const TBX_FILES = ['toolbox.js', 'tbx-text.js', 'tbx-calc.js', 'tbx-dev.js', 'tbx-design.js'];
  let tbxReady = null;
  function loadTbx() {
    if (tbxReady) return tbxReady;
    tbxReady = TBX_FILES.reduce((p, f) => p.then(() => new Promise((res, rej) => { const s = document.createElement('script'); s.src = f + '?v=25'; s.onload = res; s.onerror = () => rej(new Error(f)); document.head.append(s); })), Promise.resolve());
    return tbxReady;
  }
  function allTools(el) {
    el.innerHTML = `<p class="tl-note">${tr('იტვირთება…', 'Loading…')}</p>`;
    loadTbx().then(() => { window.TBX.mount(el, API); const c = document.querySelector('[data-tab="tools"] span'); if (c) c.textContent = window.TBX.TOOLS.length; }).catch(e => { el.innerHTML = `<p class="tl-note">⚠ ${esc(e.message)}</p>`; });
  }
'''
    t = t.replace("  /* ================= shell ================= */", loader + "\n  /* ================= shell ================= */", 1)
    t = t.replace("const TOOLS = [['photo',", "const TOOLS = [['all', '🧰', ['ყველა ხელსაწყო', 'All tools'], allTools], ['photo',", 1)
    t = t.replace("let cur = localStorage.getItem('pc.tools.cur') || 'gen';", "let cur = /#tool=/.test(location.hash) ? 'all' : localStorage.getItem('pc.tools.cur') || 'all';", 1)
    t = t.replace("ROOT.querySelector('#tl-body'); TOOLS.find(t => t[0] === k)[3](body);", "ROOT.querySelector('#tl-body'); (TOOLS.find(t => t[0] === k) || TOOLS[0])[3](body);", 1)
    t = t.replace("    mount(el, api) {\n      API = api; ROOT = el;", "    open(k) { if (ROOT) { show(k); window.scrollTo({ top: ROOT.getBoundingClientRect().top + scrollY - 90, behavior: 'smooth' }); } },\n    mount(el, api) {\n      API = api; ROOT = el;", 1)
    assert t.count('TBX_LOADER') == 1 and "['all', '🧰'" in t and 'open(k)' in t, 'anchor not found in tools.js'
    open(P('tools.js'), 'w', encoding='utf-8').write(t)
h = open(P('index.html'), encoding='utf-8').read()
h2 = re.sub(r'tools\.js\?v=\d+', 'tools.js?v=25', h)
h2 = h2.replace('<b data-i18n="tabTools">ინსტრუმენტები</b><span>5</span>', '<b data-i18n="tabTools">ინსტრუმენტები</b><span>200+</span>')
h2 = re.sub(r'all\.(js|css)\?v=\d+', r'all.\1?v=25', h2)
# v24 follow-up fixes reported by the PC test: full-width sticky bar, mobile header overflow, mobile sticky offset
c = open(P('all.css'), encoding='utf-8').read()
if '/* v25 fixes */' not in c:
    c += '''
/* v25 fixes */
.filters { box-shadow: 0 0 0 100vmax color-mix(in srgb, var(--bg) 86%, transparent); clip-path: inset(0 -100vmax); }
@media (max-width: 640px) {
  .filters { top: 65px; }
  .top-actions .pill-btn { padding-left: 9px; padding-right: 9px; }
}
@media (max-width: 400px) {
  .top-actions .pill-btn .count { display: none; }
  .top-actions { gap: 4px; }
  .logo { font-size: 15px; gap: 6px; }
  .lang button { padding-left: 8px; padding-right: 8px; }
}
html, body { overflow-x: clip; }
'''
    open(P('all.css'), 'w', encoding='utf-8').write(c)
    if not os.path.exists(os.path.join(bk, 'all.css')): pass
a = open(P('all.js'), encoding='utf-8').read()
a2 = re.sub(r"tools\.js\?v=\d+", 'tools.js?v=25', a)
open(P('index.html'), 'w', encoding='utf-8').write(h2); open(P('all.js'), 'w', encoding='utf-8').write(a2)
print('patched v25 (backup in _backup_v24); tools.js refs:', len(re.findall(r'tools\.js\?v=25', h2 + a2)))
