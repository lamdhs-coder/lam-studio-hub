$hubRoot = Split-Path -Parent $PSScriptRoot
Write-Host "Opening Lam Studio Hub locally at http://127.0.0.1:4173"
Push-Location $hubRoot
try {
    python -m http.server 4173 --bind 127.0.0.1
} finally {
    Pop-Location
}
