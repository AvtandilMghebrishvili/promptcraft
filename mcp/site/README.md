# PromptCraft toolbox (site v25)

Our own catalogue of ~200 browser tools for the local PromptCraft site ("ინსტრუმენტები" tab → "🧰 ყველა ხელსაწყო").
Everything runs client-side; files never leave the browser.

- `toolbox.js` — engine: registry, search (Georgian + Latin transliteration), favourites/recent, field rendering, outputs.
- `tbx-text.js` text + Georgian, `tbx-calc.js` calculators/finance/health/date, `tbx-dev.js` converters/data/developer/security,
  `tbx-design.js` design/social/QR/misc + links to the 5 studio tools.
- `vendor/tbx/` — third-party libraries loaded on demand (licences in `LICENSES.txt`): qrcode-generator (MIT), jsQR (Apache-2.0),
  JsBarcode (MIT), js-yaml (MIT), marked (MIT).
- `patch_v25.py SITE_DIR` — wires the toolbox into `tools.js`, bumps cache versions, applies v24 layout fixes. Backs up to `_backup_v24/`.

The MCP server reads `../server/toolbox_catalog.json` (exported from `TBX.catalog()` in the browser) and runs the pure tools in
Python (`../server/toolbox.py`) via `pc_tools` / `pc_tool_run`.
Design references: the jev.ge tool list (no licence, so no code was copied; every tool here is written from scratch).

## v26 (wave 2: image + PDF tools)
`tbx-image.js` (21 tools: resize, compress, convert, crop, rotate, filters, watermark, meme text, collage, SVG trace, AI background removal, upscale, EXIF, censor, frame, ICO, GIF, split, compare, OCR, signature) and `tbx-pdf.js` (14 tools). Apply with `python patch_v26.py SITE`.
Large runtime files are not committed; get them from npm at these versions and place under `vendor/tbx/`: `pdfjs-dist@4.10.38` (legacy/build/pdf.min.mjs, pdf.worker.min.mjs -> pdfjs/), `tesseract.js@6.0.1` (dist/tesseract.min.js, worker.min.js -> tess/), `tesseract.js-core@6.0.0` (tesseract-core-lstm.wasm.js, tesseract-core-simd-lstm.wasm.js -> tess/core/), tessdata_fast kat/eng/rus gzipped -> tess/lang/, `onnxruntime-web@1.20.1` (ort.wasm.min.js, ort-wasm-simd-threaded.wasm/.mjs -> ort/). The AI model is fetched by `vendor/tbx/models/get_models.ps1` (sha256 checked).

## v27 (wave 3: audio + video + recording)
`tbx-media.js`: 12 audio tools (convert, video→MP3, trim/ringtone, volume/normalise, effects, join, voice recorder, analysis/waveform, BPM, noise, TTS, dictation) and 12 video tools (convert, compress, trim, GIF, mute, add music, frames, rotate/flip/crop, info, screen recorder, webcam recorder, slideshow). Uses Mediabunny 1.66.8 + @mediabunny/mp3-encoder (MPL-2.0, unmodified, not committed: `vendor/tbx/mediabunny.min.mjs`, `mediabunny-mp3.min.mjs` from npm `dist/bundles/*.min.mjs`). Apply with `python patch_v27.py SITE`.

## v29 (PDF security)
`tbx-pdfsec.js`: 4 PDF tools on QPDF compiled to WASM: password-protect (AES-256, optional print/copy/edit blocks with an owner password), remove a password (needs the password), repair/optimise (linearize, recompress), and check (structure + encryption). Uses `@neslinesli93/qpdf-wasm@0.3.1` (ISC; qpdf itself Apache-2.0), not committed: `dist/qpdf.js` and `dist/qpdf.wasm` -> `vendor/tbx/qpdf/`. Apply with `python patch_v29.py SITE [count]` (backup `_backup_v28/`). Total: 476 tools.
