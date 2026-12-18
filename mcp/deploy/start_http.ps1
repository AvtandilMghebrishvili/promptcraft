# Windows: run the internet MCP from this PC behind a Cloudflare quick tunnel (for a test).
# Needs data\public.db (build\make_public_db.py) and cloudflared (winget install Cloudflare.cloudflared).
$root = Split-Path $PSScriptRoot -Parent
if (-not $env:PROMPTCRAFT_TOKEN) { $env:PROMPTCRAFT_TOKEN = python -c "import secrets;print(secrets.token_urlsafe(32))"; Write-Host "New token: $env:PROMPTCRAFT_TOKEN (save it)" }
$env:PYTHONIOENCODING = "utf-8"
Start-Process python -ArgumentList "`"$root\server\http_server.py`" --db `"$root\data\public.db`" --port 8080" -NoNewWindow
Start-Sleep 3
Write-Host "ChatGPT URL will be: https://<the trycloudflare address below>/mcp/$env:PROMPTCRAFT_TOKEN"
cloudflared tunnel --url http://127.0.0.1:8080
