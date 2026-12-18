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
