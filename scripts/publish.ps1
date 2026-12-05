# Publish this project to GitHub and enable GitHub Pages.
#
# Usage (from the project root, in PowerShell):
#   powershell -ExecutionPolicy Bypass -File .\scripts\publish.ps1
#
# It will:
#   1. Log you in with the GitHub CLI (one-time browser code).
#   2. Create the public repo if it does not exist.
#   3. Push the `main` branch.
#   4. Enable GitHub Pages with the GitHub Actions source.

$ErrorActionPreference = 'Stop'

$owner = 'AranDevX'
$repo = 'farsi-kurdi-literacy-bridge'
$gh = 'C:\Program Files\GitHub CLI\gh.exe'
if (-not (Test-Path $gh)) { $gh = 'gh' }

# Move to the project root (parent of this script's folder).
$root = Split-Path -Parent $PSScriptRoot
Set-Location $root

Write-Host "Checking GitHub CLI login..." -ForegroundColor Cyan
& $gh auth status *> $null
if ($LASTEXITCODE -ne 0) {
  Write-Host "Logging in to GitHub (approve the code in your browser)..." -ForegroundColor Yellow
  & $gh auth login --hostname github.com --git-protocol https --web --scopes "workflow"
}

Write-Host "Checking whether $owner/$repo exists..." -ForegroundColor Cyan
& $gh repo view "$owner/$repo" *> $null
if ($LASTEXITCODE -ne 0) {
  Write-Host "Creating public repo and pushing..." -ForegroundColor Cyan
  & $gh repo create "$owner/$repo" --public --source . --remote origin --push
} else {
  Write-Host "Repo exists; wiring the remote and pushing..." -ForegroundColor Cyan
  git remote remove origin 2>$null
  git remote add origin "https://github.com/$owner/$repo.git"
  git push -u origin main
}

Write-Host "Enabling GitHub Pages (GitHub Actions source)..." -ForegroundColor Cyan
& $gh api -X POST "repos/$owner/$repo/pages" -f "build_type=workflow" 2>$null
if ($LASTEXITCODE -ne 0) {
  & $gh api -X PUT "repos/$owner/$repo/pages" -f "build_type=workflow" 2>$null
}

Write-Host ""
Write-Host "Done. Watch the deploy here:" -ForegroundColor Green
Write-Host "  https://github.com/$owner/$repo/actions"
Write-Host "Live site (after the first run):" -ForegroundColor Green
Write-Host "  https://$($owner.ToLower()).github.io/$repo/"
