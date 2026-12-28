param(
    [string]$Id = "",
    [string]$Title = "",
    [ValidateSet("game", "app", "tool")]
    [string]$Category = "app",
    [string]$Tagline = "",
    [string]$Url = "",
    [string]$LocalFolder = "",
    [string]$ThumbSource = "",
    [string]$Tags = "Web",
    [switch]$Featured
)

$ErrorActionPreference = "Stop"
$hubRoot = Split-Path -Parent $PSScriptRoot
$jsonPath = Join-Path $hubRoot "apps.json"

if ([string]::IsNullOrWhiteSpace($Id)) {
    $Id = (Read-Host "Ma du an (slug khong dau, vi du: my-tool)").Trim().ToLower()
}
if ($Id -notmatch '^[a-z0-9-]+$') {
    throw "Id chi duoc chua chu thuong a-z, so 0-9 va dau gach ngang (-)."
}
if ([string]::IsNullOrWhiteSpace($Title)) {
    $Title = (Read-Host "Ten hien thi").Trim()
}
if ([string]::IsNullOrWhiteSpace($Tagline)) {
    $Tagline = (Read-Host "Mo ta ngan 1 dong").Trim()
}

# Micro-App Guard: local folder allowed ONLY if <= 5 MB; heavy games MUST use their own repo/URL!
if (-not [string]::IsNullOrWhiteSpace($LocalFolder)) {
    if (-not (Test-Path $LocalFolder)) { throw "Khong tim thay thu muc: $LocalFolder" }
    $bytes = (Get-ChildItem -Path $LocalFolder -Recurse -File | Measure-Object -Property Length -Sum).Sum
    $mb = [math]::Round($bytes / 1MB, 2)
    if ($mb -gt 5.0) {
        throw "Thu muc nang $mb MB (> 5 MB). De Hub khong bi nang/lag, hay deploy du an nay o repo/URL rieng roi truyen -Url vao Hub!"
    }
    $targetDir = Join-Path $hubRoot ("apps\" + $Id)
    if (Test-Path $targetDir) { Remove-Item -Recurse -Force $targetDir }
    New-Item -ItemType Directory -Force -Path $targetDir | Out-Null
    Copy-Item -Recurse -Force (Join-Path $LocalFolder "*") $targetDir
    $Url = "./apps/$Id/"
    Write-Host "Copied lightweight app ($mb MB) -> apps/$Id/"
}

if ([string]::IsNullOrWhiteSpace($Url)) {
    $Url = (Read-Host "Link URL du an (vi du https://lamdhs-coder.github.io/ten-game/)").Trim()
}

$thumbRel = ""
if (-not [string]::IsNullOrWhiteSpace($ThumbSource) -and (Test-Path $ThumbSource)) {
    $thumbOut = Join-Path $hubRoot ("thumbs\" + $Id + ".webp")
    python -c "from PIL import Image; im=Image.open(r'$ThumbSource').convert('RGB'); im.thumbnail((640,360)); im.save(r'$thumbOut','WEBP',quality=80,method=6)"
    if ($LASTEXITCODE -eq 0 -and (Test-Path $thumbOut)) {
        $thumbRel = "./thumbs/$Id.webp"
        Write-Host "Optimized thumbnail -> $thumbRel"
    }
}

$raw = Get-Content -Path $jsonPath -Raw -Encoding UTF8 | ConvertFrom-Json
$list = @($raw.apps | Where-Object { $_.id -ne $Id })

if ($Featured) {
    foreach ($item in $list) { $item.featured = $false }
}

$tagArr = @($Tags.Split(",") | ForEach-Object { $_.Trim() } | Where-Object { $_ -ne "" })
$entry = [ordered]@{
    id = $Id
    title = $Title
    category = $Category
    featured = [bool]$Featured
    status = "Dang hoat dong"
    tagline = $Tagline
    description = $Tagline
    url = $Url
    thumb = $thumbRel
    platforms = @("Web")
    tags = $tagArr
}

$newList = @($entry) + $list
$raw.updated = (Get-Date -Format "yyyy-MM-dd")
$raw.apps = $newList

$jsonOut = $raw | ConvertTo-Json -Depth 6
[System.IO.File]::WriteAllText($jsonPath, $jsonOut, [System.Text.UTF8Encoding]::new($false))
Write-Host "ADDED_APP: $Id ($Title) -> $Url"
