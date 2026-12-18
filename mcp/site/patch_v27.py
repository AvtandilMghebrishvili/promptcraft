"""PromptCraft site v27: adds the audio + video toolbox file (wave 3) to the loader. Idempotent.
Usage: python patch_v27.py <SITE_DIR>   (backs up tools.js to _backup_v26/)"""
import os, re, shutil, sys
site = sys.argv[1] if len(sys.argv) > 1 else '.'
need = ['toolbox.js', 'tbx-image.js', 'tbx-pdf.js', 'tools.js', 'vendor/tbx/pdf-lib.min.js', 'vendor/tbx/pdfjs/pdf.min.mjs', 'vendor/tbx/tess/tesseract.min.js', 'vendor/tbx/ort/ort.wasm.min.js', 'tbx-media.js', 'vendor/tbx/mediabunny.min.mjs', 'vendor/tbx/mediabunny-mp3.min.mjs']
miss = [f for f in need if not os.path.exists(os.path.join(site, f))]
if miss: sys.exit('missing: ' + ', '.join(miss))
bk = os.path.join(site, '_backup_v26'); os.makedirs(bk, exist_ok=True)
p = os.path.join(site, 'tools.js')
if not os.path.exists(os.path.join(bk, 'tools.js')): shutil.copy2(p, bk)
s = open(p, encoding='utf-8').read()
s = re.sub(r"const TBX_FILES = \[[^\]]*\];", "const TBX_FILES = ['toolbox.js', 'tbx-text.js', 'tbx-calc.js', 'tbx-dev.js', 'tbx-design.js', 'tbx-image.js', 'tbx-pdf.js', 'tbx-media.js'];", s)
s = re.sub(r"f \+ '\?v=\d+'", "f + '?v=26'", s)
open(p, 'w', encoding='utf-8').write(s)
for f in ['all.js', 'index.html']:
    q = os.path.join(site, f)
    if os.path.exists(q):
        t = open(q, encoding='utf-8').read(); t2 = re.sub(r'tools\.js\?v=\d+', 'tools.js?v=26', t)
        if t2 != t:
            if not os.path.exists(os.path.join(bk, f)): shutil.copy2(q, bk)
            open(q, 'w', encoding='utf-8').write(t2)
print('patched v27; loader:', re.search(r"const TBX_FILES = \[[^\]]*\]", s).group(0))
