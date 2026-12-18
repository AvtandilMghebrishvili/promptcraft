# Downloads the AI background-removal model for the PromptCraft toolbox (U-2-Net "silueta", Apache-2.0, via rembg).
$ErrorActionPreference = 'Stop'
$dst = Join-Path $PSScriptRoot 'silueta.onnx'
$url = 'https://github.com/danielgatis/rembg/releases/download/v0.0.0/silueta.onnx'
$sha = '75da6c8d2f8096ec743d071951be73b4a8bc7b3e51d9a6625d63644f90ffeedb'
if (-not (Test-Path $dst)) { Write-Host "Downloading $url"; Invoke-WebRequest -Uri $url -OutFile $dst -UseBasicParsing }
$h = (Get-FileHash $dst -Algorithm SHA256).Hash.ToLower()
if ($h -ne $sha) { Remove-Item $dst; throw "sha256 mismatch: $h" }
Write-Host "OK silueta.onnx $((Get-Item $dst).Length) bytes"
