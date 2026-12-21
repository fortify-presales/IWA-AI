param(
    [string]$Repository = 'iwa-ai',
    [string]$Branch = $(if ([string]::IsNullOrWhiteSpace($env:BRANCH_NAME)) { 'main' } else { $env:BRANCH_NAME })
)

$ErrorActionPreference = 'Stop'

if (-not $env:DEBRICKED_TOKEN) {
    throw 'DEBRICKED_TOKEN environment variable is not set.'
}

$RepoRoot = (Resolve-Path (Join-Path $PSScriptRoot '..')).Path
Push-Location $RepoRoot
try {
    Write-Host "Running Debricked SCA scan for ${Repository}:$Branch..."
    & debricked scan -t $env:DEBRICKED_TOKEN -r $Repository -c $Branch .
    if ($LASTEXITCODE -ne 0) {
        throw "Debricked scan failed with exit code $LASTEXITCODE."
    }
    Write-Host 'Debricked scan complete.'
}
finally {
    Pop-Location
}
