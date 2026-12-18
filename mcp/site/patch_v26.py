"""PromptCraft site v26: adds the image + PDF toolbox files (wave 2) to the loader. Idempotent.
Usage: python patch_v26.py <SITE_DIR>   (backs up tools.js to _backup_v25/)"""
import os, re, shutil, sys
site = sys.argv[1] if len(sys.argv) > 1 else '.'
need = ['toolbox.js', 'tbx-image.js', 'tbx-pdf.js', 'tools.js', 'vendor/tbx/pdf-lib.min.js', 'vendor/tbx/pdfjs/pdf.min.mjs', 'vendor/tbx/tess/tesseract.min.js', 'vendor/tbx/ort/ort.wasm.min.js']
miss = [f for f in need if not os.path.exists(os.path.join(site, f))]
if miss: sys.exit('missing: ' + ', '.join(miss))
bk = os.path.join(site, '_backup_v25'); os.makedirs(bk, exist_ok=True)
p = os.path.join(site, 'tools.js')
if not os.path.exists(os.path.join(bk, 'tools.js')): shutil.copy2(p, bk)
s = open(p, encoding='utf-8').read()
s = re.sub(r"const TBX_FILES = \[[^\]]*\];", "const TBX_FILES = ['toolbox.js', 'tbx-text.js', 'tbx-calc.js', 'tbx-dev.js', 'tbx-design.js', 'tbx-image.js', 'tbx-pdf.js'];", s)
s = re.sub(r"f \+ '\?v=\d+'", "f + '?v=26'", s)
open(p, 'w', encoding='utf-8').write(s)
for f in ['all.js', 'index.html']:
    q = os.path.join(site, f)
    if os.path.exists(q):
        t = open(q, encoding='utf-8').read(); t2 = re.sub(r'tools\.js\?v=\d+', 'tools.js?v=26', t)
        if t2 != t:
            if not os.path.exists(os.path.join(bk, f)): shutil.copy2(q, bk)
            open(q, 'w', encoding='utf-8').write(t2)
print('patched v26; loader:', re.search(r"const TBX_FILES = \[[^\]]*\]", s).group(0))
