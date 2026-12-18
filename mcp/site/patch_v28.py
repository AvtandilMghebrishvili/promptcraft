"""PromptCraft site v28: adds the wave-4 toolbox files (business/files, image+PDF extras,
calculator extras, text/dev/design/misc extras) to the loader and sets the Tools tab badge. Idempotent.
Usage: python patch_v28.py <SITE_DIR> <TOOL_COUNT>   (backs up changed files to _backup_v27/)"""
import os, re, shutil, sys
site = sys.argv[1] if len(sys.argv) > 1 else '.'
count = sys.argv[2] if len(sys.argv) > 2 else None
base = ['toolbox.js', 'tbx-text.js', 'tbx-calc.js', 'tbx-dev.js', 'tbx-design.js', 'tbx-image.js', 'tbx-pdf.js', 'tbx-media.js']
new = ['tbx-business.js', 'tbx-imgpdf2.js', 'tbx-calc2.js', 'tbx-text2.js']
files = base + [f for f in new if os.path.exists(os.path.join(site, f))]
miss = [f for f in base + ['tools.js', 'index.html'] if not os.path.exists(os.path.join(site, f))]
if miss: sys.exit('missing: ' + ', '.join(miss))
bk = os.path.join(site, '_backup_v27'); os.makedirs(bk, exist_ok=True)
def save(name, text):
    q = os.path.join(site, name)
    if not os.path.exists(os.path.join(bk, name)): shutil.copy2(q, bk)
    open(q, 'w', encoding='utf-8', newline='').write(text)
p = os.path.join(site, 'tools.js'); s = open(p, encoding='utf-8').read()
s2 = re.sub(r"const TBX_FILES = \[[^\]]*\];", "const TBX_FILES = [" + ", ".join(f"'{f}'" for f in files) + "];", s)
s2 = re.sub(r"f \+ '\?v=\d+'", "f + '?v=28'", s2)
if s2 != s: save('tools.js', s2)
for f in ['all.js', 'index.html']:
    q = os.path.join(site, f); t = open(q, encoding='utf-8').read()
    t2 = re.sub(r'tools\.js\?v=\d+', 'tools.js?v=28', t)
    if f == 'index.html' and count: t2 = re.sub(r'(class="x-tooltab"><b data-i18n="tabTools">[^<]*</b><span>)[^<]*(</span>)', r'\g<1>' + count + r'\g<2>', t2)
    if t2 != t: save(f, t2)
print('patched v28; loader files:', len(files), files[len(base):], '| badge:', count)
