param(
  [string]$Repo = "AranDevX/farsi-kurdi-literacy-bridge",
  [int]$PollSeconds = 4,
  [int]$TimeoutMinutes = 25,
  [switch]$Once
)

# Live deployment monitor for GitHub Pages.
# Shows completed vs remaining workflow steps, then verifies the live bundle.
# Usage:
#   powershell -ExecutionPolicy Bypass -File scripts/watch-deploy.ps1
#   npm run deploy:watch
#   npm run deploy:watch -- -Once

$ErrorActionPreference = "Stop"
$liveUrl = "https://arandevx.github.io/farsi-kurdi-literacy-bridge/"

function Write-Line([string]$Text, [string]$Color = "Gray") {
  Write-Host $Text -ForegroundColor $Color
}

function Get-ShortSha([string]$Sha) {
  if ([string]::IsNullOrWhiteSpace($Sha)) { return "unknown" }
  if ($Sha.Length -le 7) { return $Sha }
  return $Sha.Substring(0, 7)
}

function Format-Bar([int]$Done, [int]$Total, [int]$Width = 24) {
  if ($Total -le 0) { return ("[" + ("." * $Width) + "]") }
  $filled = [int][Math]::Round(($Done / [double]$Total) * $Width)
  if ($filled -lt 0) { $filled = 0 }
  if ($filled -gt $Width) { $filled = $Width }
  return ("[" + ("#" * $filled) + ("." * ($Width - $filled)) + "]")
}

function Get-LatestRun([string]$Sha) {
  $json = gh run list --repo $Repo --limit 15 --json databaseId,headSha,status,conclusion,displayTitle,createdAt,url
  if ($LASTEXITCODE -ne 0) { throw "gh run list failed. Is GitHub CLI installed and authenticated?" }
  $runs = $json | ConvertFrom-Json
  return $runs | Where-Object { $_.headSha -eq $Sha } | Select-Object -First 1
}

function Get-RunDetail([long]$RunId) {
  $json = gh run view $RunId --repo $Repo --json status,conclusion,displayTitle,url,jobs,headSha
  if ($LASTEXITCODE -ne 0) { throw "gh run view failed for run $RunId." }
  return $json | ConvertFrom-Json
}

function Test-LiveBundle([string]$MarkerA, [string]$MarkerB) {
  $cb = [DateTimeOffset]::UtcNow.ToUnixTimeMilliseconds()
  $html = (Invoke-WebRequest -Uri ($liveUrl + "?cb=" + $cb) -UseBasicParsing -Headers @{ "Cache-Control" = "no-cache" }).Content
  $match = [regex]::Match($html, 'assets/index-[A-Za-z0-9_-]+\.js')
  if (-not $match.Success) { return @{ Ok = $false; Why = "no JS bundle referenced by index.html" } }
  $jsUrl = $liveUrl + $match.Value
  $js = (Invoke-WebRequest -Uri $jsUrl -UseBasicParsing).Content
  $hasA = $js.Contains($MarkerA)
  $hasB = $js.Contains($MarkerB)
  return @{
    Ok = ($hasA -and $hasB)
    Why = ("bundle " + $match.Value + " markers " + $MarkerA + "=" + $hasA + ", " + $MarkerB + "=" + $hasB)
  }
}

# ---------------------------------------------------------------------------

if (-not (Get-Command gh -ErrorAction SilentlyContinue)) {
  Write-Line "GitHub CLI (gh) was not found. Install it first: https://cli.github.com/" "Red"
  exit 1
}

$root = Split-Path -Parent $PSScriptRoot
Push-Location $root
try {
  $sha = (git rev-parse HEAD).Trim()
  $short = Get-ShortSha $sha
  $branch = (git rev-parse --abbrev-ref HEAD).Trim()
  $dirty = (git status --porcelain)
  $deadline = (Get-Date).AddMinutes($TimeoutMinutes)

  Write-Host ""
  Write-Line ("Deploy monitor  |  " + $Repo) "Cyan"
  Write-Line ("Commit " + $short + " on " + $branch + "  |  live: " + $liveUrl) "DarkGray"
  if ($dirty) {
    Write-Line "Note: working tree has uncommitted changes; only pushed commits deploy." "Yellow"
  }
  Write-Host ""

  $lastSignature = ""
  $run = $null

  while ((Get-Date) -lt $deadline) {
    if (-not $run) {
      $run = Get-LatestRun $sha
      if (-not $run) {
        Write-Line ("Waiting for a GitHub Actions run for " + $short + "... (push it first)") "Yellow"
        if ($Once) { exit 2 }
        Start-Sleep -Seconds $PollSeconds
        continue
      }
    }

    $detail = Get-RunDetail $run.databaseId
    $steps = @()
    foreach ($job in @($detail.jobs)) {
      foreach ($step in @($job.steps)) { $steps += $step }
    }
    $total = $steps.Count
    $done = @($steps | Where-Object { $_.status -eq "completed" }).Count
    $remainingSteps = @($steps | Where-Object { $_.status -ne "completed" })
    $signature = "$($detail.status)|$($detail.conclusion)|$done|$total"
    $elapsed = [int](((Get-Date) - $deadline.AddMinutes(-$TimeoutMinutes)).TotalSeconds)

    if ($signature -ne $lastSignature) {
      $lastSignature = $signature
      if ($total -eq 0) {
        Write-Line ("[queued] " + $detail.status + " - waiting for a runner and first steps...  (" + $elapsed + "s)") "Yellow"
      } else {
        $bar = Format-Bar $done $total
        $left = $total - $done
        Write-Host ($bar + "  " + $done + "/" + $total + " steps  |  remaining: " + $left) -NoNewline -ForegroundColor Green
        Write-Line ("  (" + $detail.status + ", " + $elapsed + "s)") "DarkGray"
        if ($remainingSteps.Count -gt 0) {
          $names = ($remainingSteps | ForEach-Object { $_.name }) -join " > "
          Write-Line ("          next: " + $names) "DarkGray"
        }
      }
    }

    if ($detail.status -eq "completed") {
      Write-Host ""
      if ($detail.conclusion -eq "success") {
        Write-Line "Deploy workflow succeeded - 0 steps remaining." "Green"
        Write-Line "Verifying the live site bundle (CDN may need a few minutes)..." "Gray"

        $verified = $false
        $lastWhy = ""
        $verifyDeadline = (Get-Date).AddMinutes(4)
        while ((Get-Date) -lt $verifyDeadline) {
          try {
            $check = Test-LiveBundle "wrongCount" "quizResults"
            $lastWhy = $check.Why
            if ($check.Ok) { $verified = $true; break }
          } catch {
            $lastWhy = $_.Exception.Message
          }
          Start-Sleep -Seconds 10
        }

        Write-Host ""
        if ($verified) {
          Write-Line "LIVE: https://arandevx.github.io/farsi-kurdi-literacy-bridge/" "Cyan"
          Write-Line ("      " + $lastWhy) "DarkGray"
          Write-Line "Status: DONE - nothing remaining." "Green"
        } else {
          Write-Line "Deploy succeeded, but the CDN still serves the previous bundle." "Yellow"
          Write-Line ("Last check: " + $lastWhy) "DarkGray"
          Write-Line "Re-run this monitor in a minute, or hard-refresh the live page." "Yellow"
        }
        exit 0
      } else {
        Write-Line ("Deploy finished with conclusion: " + $detail.conclusion) "Red"
        Write-Line ("Run details: " + $detail.url) "Red"
        exit 1
      }
    }

    if ($Once) { exit 0 }
    Start-Sleep -Seconds $PollSeconds
  }

  Write-Line ("Timed out after " + $TimeoutMinutes + " minutes while the run was still active.") "Red"
  if ($run) { Write-Line ("Run details: " + $run.url) "Red" }
  exit 3
}
finally {
  Pop-Location
}
