# PromptCraft MCP installer for Windows (PowerShell 5+). Safe to run again: it rebuilds the base and keeps your own prompts and ratings.
param(
  [string]$Root = "C:\Users\User\Downloads\PROMT CRAFter",
  [string]$Target = "",
  [switch]$NoConfig
)
$ErrorActionPreference = "Stop"
if (-not $Target) { $Target = Join-Path $Root "06_PROMPTCRAFT_MCP" }
$Src = Split-Path -Parent $MyInvocation.MyCommand.Path
Write-Host "PromptCraft MCP -> $Target"

# 1. Python
$py = (Get-Command python -ErrorAction SilentlyContinue).Source
if (-not $py) { $py = (Get-Command py -ErrorAction SilentlyContinue).Source }
if (-not $py) { throw "Python 3 not found. Install it from python.org and run again." }
$py = (& $py -c "import sys;print(sys.executable)").Trim()
Write-Host "python: $py"

# 2. Copy code
New-Item -ItemType Directory -Force -Path $Target, "$Target\data" | Out-Null
foreach ($d in "server","build","skill","agents","tests","config") { if (Test-Path "$Src\$d") { Copy-Item "$Src\$d" $Target -Recurse -Force } }
Copy-Item "$Src\README.md" $Target -Force

# 3. Find data sources on this PC
$site = Join-Path $Root "01_IMAGE\GitHub-Prompt-DB\promptcraft"
if (-not (Test-Path "$site\library.js")) { throw "Local site not found at $site" }
$skills = Join-Path $site "skills"
$seed = Get-ChildItem -Path (Join-Path $Root "02_VIDEO") -Directory -Recurse -Depth 3 -Filter "awesome-seedance-prompts" -ErrorAction SilentlyContinue | Select-Object -First 1
$nb = @()
foreach ($n in "NanoBanana-Prompt-DB","YouMind-NanoBananaPro-DB") { $p = Join-Path $Root "01_IMAGE\$n"; if (Test-Path "$p\db.json") { $nb += $p } }
$db = Join-Path $Target "data\promptcraft.db"
$bargs = @("-I", "$Target\build\build_db.py", "build", "--site", $site, "--out", $db)
if (Test-Path "$skills\index.js") { $bargs += @("--skills", $skills) } else { Write-Warning "skills not found: $skills" }
if ($seed) { $bargs += @("--seedance", $seed.FullName) } else { Write-Warning "awesome-seedance-prompts clone not found under 02_VIDEO" }
if ($nb.Count) { $bargs += @("--nbdb") + $nb }
if (Test-Path $db) { Copy-Item $db "$db.prev" -Force; $bargs += @("--mine", "$db.prev") }
Write-Host "building the base (1-3 minutes)..."
& $py @bargs
if ($LASTEXITCODE) { throw "build failed" }

# 4. Image prompts of the local image site (db_v4.js), if present
$img = Join-Path $Root "01_IMAGE\GitHub-Prompt-DB\db_v4.js"
if (Test-Path $img) {
  & $py -I "$Target\build\build_db.py" ingest $db $img --domain image --source github-images --prefix "IMG-" --quality 0.6 --replace-source
}

# 5. Self-test
& $py "$Target\server\promptcraft_mcp.py" --db $db --selftest
if ($LASTEXITCODE) { throw "self-test failed" }

# 6. Claude Desktop config (backup first)
if (-not $NoConfig) {
  $cands = @("$env:APPDATA\Claude\claude_desktop_config.json")
  $cands += Get-ChildItem "$env:LOCALAPPDATA\Packages" -Directory -Filter "Claude_*" -ErrorAction SilentlyContinue | ForEach-Object { "$($_.FullName)\LocalCache\Roaming\Claude\claude_desktop_config.json" }
  foreach ($cfg in $cands) {
    $dir = Split-Path $cfg
    if (-not (Test-Path $dir)) { continue }
    $j = if (Test-Path $cfg) { Copy-Item $cfg "$cfg.bak-promptcraft" -Force; Get-Content $cfg -Raw -Encoding UTF8 | ConvertFrom-Json } else { [pscustomobject]@{} }
    if (-not $j.mcpServers) { $j | Add-Member -NotePropertyName mcpServers -NotePropertyValue ([pscustomobject]@{}) -Force }
    $entry = [pscustomobject]@{ command = $py; args = @("$Target\server\promptcraft_mcp.py", "--db", $db) }
    $j.mcpServers | Add-Member -NotePropertyName promptcraft -NotePropertyValue $entry -Force
    [IO.File]::WriteAllText($cfg, ($j | ConvertTo-Json -Depth 20), (New-Object Text.UTF8Encoding $false))
    Write-Host "Claude Desktop config updated: $cfg (backup .bak-promptcraft)"
  }
  # Claude Code: user-level skill + agent
  $cc = Join-Path $env:USERPROFILE ".claude"
  New-Item -ItemType Directory -Force -Path "$cc\skills", "$cc\agents" | Out-Null
  Copy-Item "$Target\skill\promptcraft-studio" "$cc\skills" -Recurse -Force
  Copy-Item "$Target\agents\promptcraft-architect.md" "$cc\agents" -Force
  if (Get-Command claude -ErrorAction SilentlyContinue) {
    & claude mcp remove promptcraft -s user 2>$null | Out-Null
    & claude mcp add promptcraft -s user -- $py "$Target\server\promptcraft_mcp.py" --db $db
  }
}
Write-Host "Done. Restart Claude Desktop; the tools appear as 'promptcraft'."
