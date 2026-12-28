param(
    [string]$RepoName = "lam-studio-hub",
    [string]$CustomDomain = ""
)

$ErrorActionPreference = "Stop"
$owner = "lamdhs-coder"
$fullRepo = "$owner/$RepoName"
$hubRoot = Split-Path -Parent $PSScriptRoot

Push-Location $hubRoot
try {
    # Validate hub before publishing
    python tests\verify_hub.py
    if ($LASTEXITCODE -ne 0) { throw "Hub verification failed!" }

    if (-not [string]::IsNullOrWhiteSpace($CustomDomain)) {
        Set-Content -Path (Join-Path $hubRoot "CNAME") -Value $CustomDomain.Trim() -NoNewline
    }

    if (-not (Test-Path (Join-Path $hubRoot ".git"))) {
        git init -b main | Out-Null
        git config user.name $owner
        git config user.email "$owner@users.noreply.github.com"
    }

    $ErrorActionPreference = "Continue"
    $repoExists = $false
    gh repo view $fullRepo --json name 2>$null | Out-Null
    if ($LASTEXITCODE -eq 0) { $repoExists = $true }
    $ErrorActionPreference = "Stop"

    if (-not $repoExists) {
        gh repo create $fullRepo --public --description "Lam Studio Hub - Lightweight portal for Vibe Coded games and web apps"
        if ($LASTEXITCODE -ne 0) { throw "Failed to create repo $fullRepo" }
    }

    $ErrorActionPreference = "Continue"
    $hasOrigin = (git remote) -contains "origin"
    $ErrorActionPreference = "Stop"
    if (-not $hasOrigin) {
        git remote add origin "https://github.com/$fullRepo.git"
    }

    git add -A
    $ErrorActionPreference = "Continue"
    git diff --cached --quiet
    $hasChanges = ($LASTEXITCODE -ne 0)
    $ErrorActionPreference = "Stop"
    if ($hasChanges) {
        git commit -m "deploy: update Lam Studio Hub catalog" | Out-Null
    }
    git push -u origin main
    if ($LASTEXITCODE -ne 0) { throw "Failed to push to $fullRepo" }

    $ErrorActionPreference = "Continue"
    gh api "repos/$fullRepo/pages" 2>$null | Out-Null
    if ($LASTEXITCODE -ne 0) {
        gh api -X POST "repos/$fullRepo/pages" -f "source[branch]=main" -f "source[path]=/" 2>$null | Out-Null
    }
    $ErrorActionPreference = "Stop"

    $liveUrl = if ([string]::IsNullOrWhiteSpace($CustomDomain)) { "https://$owner.github.io/$RepoName/" } else { "https://$CustomDomain/" }
    Write-Host "HUB_PUBLISHED: $liveUrl"
} finally {
    Pop-Location
}
