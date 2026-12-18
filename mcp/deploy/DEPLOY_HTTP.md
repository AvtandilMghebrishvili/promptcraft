# PromptCraft MCP on the internet (ChatGPT, Claude.ai, any remote MCP client)

`server/http_server.py` is the same PromptCraft MCP as the local stdio server, over the MCP
**Streamable HTTP** transport (JSON responses). Stdlib only, Python 3.10+.

## 1. Make the public database (open licences only)

    python build/make_public_db.py data/promptcraft.db data/public.db

Keeps only open-licence items (open=1). Drops closed reference items, non-commercial items,
your own saved prompts (`--keep-mine` keeps them), every source matching `--deny` (default
`jermic`) and all ratings. The server refuses to start on a db that still has closed items.

## 2. Make a secret token

    python -c "import secrets;print(secrets.token_urlsafe(32))"

Keep it private. Anyone with the token (or the URL that contains it) can use the server.

## 3. Run it

    set PROMPTCRAFT_TOKEN=<token>          (PowerShell: $env:PROMPTCRAFT_TOKEN="<token>")
    python server/http_server.py --db data/public.db --port 8080

Check: `http://127.0.0.1:8080/health` -> `{"ok": true}`.
Defaults: read-only (pc_save / pc_feedback hidden; `--allow-writes` shows them), 120 requests
per minute per IP (`--rate`), 1 MB max request, browser Origins limited to chatgpt.com,
chat.openai.com and claude.ai (`--origins`). Logs never contain the token or request bodies.

## 4. Give it an HTTPS address

The server speaks plain HTTP on 127.0.0.1. Put HTTPS in front with one of:

- **Cloudflare Tunnel** (no open ports, works from the home PC):
  `cloudflared tunnel --url http://127.0.0.1:8080` gives a temporary `https://….trycloudflare.com`
  address for a test. For a fixed address use a named tunnel on your own domain
  (`cloudflared tunnel create promptcraft`, route a hostname, `cloudflared tunnel run promptcraft`).
- **A VPS** (Hostinger VPS, Hetzner, etc.) with Caddy: `Caddyfile`
  `mcp.example.ge { reverse_proxy 127.0.0.1:8080 }` and run the server as a service
  (see `promptcraft-mcp.service`). Or use the `Dockerfile` here.

## 5. Connect a client

The MCP URL is `https://<your-host>/mcp`.

- **ChatGPT** (developer mode; Plus/Pro/Business/Enterprise/Edu, web): Settings -> Apps/Plugins ->
  Advanced -> turn on Developer mode, then Plugins (chatgpt.com/plugins) -> **+** -> *Add custom
  MCP server*. ChatGPT supports OAuth or **No authentication**, not a custom header, so use
  **No authentication** with the token in the URL: `https://<your-host>/mcp/<token>`.
  Tick the risk notice, create, install, then pick it in a chat (+ -> Developer mode).
  Tools: `search` / `fetch` (ChatGPT's convention), `pc_blueprint`, `pc_search`, `pc_get`,
  `pc_analyze`, `pc_brainstorm`, `pc_tools`, `pc_tool_run` and the rest.
- **Claude.ai / Claude Desktop custom connector**: Settings -> Connectors -> Add custom connector,
  URL `https://<your-host>/mcp/<token>`.
- **Codex, Cursor, VS Code, other clients with header support**: URL `https://<your-host>/mcp`
  and header `Authorization: Bearer <token>`.

## Per-person links

    python server/manage_keys.py /etc/promptcraft.keys add nino --base https://<your-host>   # prints nino's link
    python server/manage_keys.py /etc/promptcraft.keys off nino    # switch off (line kept, commented)
    python server/manage_keys.py /etc/promptcraft.keys list

Start the server with `--keys-file /etc/promptcraft.keys` (or env PROMPTCRAFT_KEYS_FILE). The file is
re-read when it changes: no restart. Logs show the person's name, never the token.

## Tests

    python tests/test_http.py data/public.db     # 24 checks: auth, origin, notifications, tools, search/fetch, batch
    PROMPTCRAFT_FULL_DB=data/promptcraft.db python tests/test_http.py data/public.db   # + refuses a closed db

## Not included yet

OAuth sign-in (needed only if many separate people should log in with their own accounts).
With one shared secret URL, change the token and restart to cut everyone off.
