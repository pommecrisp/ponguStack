[CmdletBinding()]
param([switch]$SkipBrowserDownload)
$ErrorActionPreference = 'Stop'
Push-Location -LiteralPath $PSScriptRoot
try {
    foreach ($taskCommand in @('node', 'npm', 'git', 'codex')) {
        if (-not (Get-Command $taskCommand -ErrorAction SilentlyContinue)) {
            throw "Missing $taskCommand. Install it before running ponguStack setup."
        }
    }
    $taskBun = Join-Path $PSScriptRoot '.tools\node_modules\bun\bin\bun.exe'
    if (-not (Test-Path -LiteralPath $taskBun)) {
        & npm install --prefix .tools --no-audit --no-fund bun@1.4.0
        if ($LASTEXITCODE -ne 0) { throw 'Local Bun installation failed.' }
    }
    & $taskBun install --frozen-lockfile
    if ($LASTEXITCODE -ne 0) { throw 'Locked dependency installation failed.' }
    & $taskBun run scripts/pongustack-build.ts
    if ($LASTEXITCODE -ne 0) { throw 'ponguStack build failed.' }
    if (-not $SkipBrowserDownload) {
        & node node_modules/playwright/cli.js install chromium
        if ($LASTEXITCODE -ne 0) { throw 'Chromium installation failed. Non-browser skills remain available.' }
    }
    & node bin/pongustack.mjs doctor
    if ($LASTEXITCODE -ne 0) { throw 'Readiness check reported missing capabilities.' }
} finally { Pop-Location }
