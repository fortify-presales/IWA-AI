param(
    [string]$AppName = 'iwa-ai'
)

$ErrorActionPreference = 'Stop'

$BuildId = "$AppName-$(Get-Date -Format 'yyyyMMddHHmmss')"
$RepoRoot = (Resolve-Path (Join-Path $PSScriptRoot '..')).Path
Push-Location $RepoRoot
try {
    Write-Host "Running Fortify SCA SAST scan for $AppName..."

    & sourceanalyzer -b $BuildId -clean
    if ($LASTEXITCODE -ne 0) { throw "Fortify clean failed with exit code $LASTEXITCODE." }

    & npm run clean
    if ($LASTEXITCODE -ne 0) { throw "npm run clean failed with exit code $LASTEXITCODE." }

    & npm run build
    if ($LASTEXITCODE -ne 0) { throw "npm run build failed with exit code $LASTEXITCODE." }

    $translationArguments = @(
        '-b', $BuildId,
        '-exclude', '.fortify/**/*',
        '-exclude', 'data/**/*',
        '-exclude', 'packages/agent/dist/**/*',
        '-exclude', 'packages/api/dist/**/*',
        '-exclude', 'packages/web/dist/**/*',
        '-exclude', 'packages/shared/dist/**/*',
        '-exclude', 'Src/**/*',
        '-exclude', 'packages/api/tests/**/*.*',
        '.'
    )
    & sourceanalyzer @translationArguments
    if ($LASTEXITCODE -ne 0) { throw "Fortify translation failed with exit code $LASTEXITCODE." }

    & sourceanalyzer -b $BuildId -scan -f "$BuildId.fpr"
    if ($LASTEXITCODE -ne 0) { throw "Fortify scan failed with exit code $LASTEXITCODE." }

    Write-Host "Scan complete: $BuildId.fpr"
}
finally {
    Pop-Location
}
