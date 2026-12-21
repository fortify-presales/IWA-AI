param(
    [string]$AppName = 'iwa-ai',
    [string]$PackagePath = 'package.zip',
    [string]$SensorVersion = '26.2'
)

$ErrorActionPreference = 'Stop'
$RepoRoot = (Resolve-Path (Join-Path $PSScriptRoot '..')).Path
Push-Location $RepoRoot
try {
    Write-Host "Packaging and uploading for ScanCentral SAST scan..."
    & scancentral package -bt none -o $PackagePath
    if ($LASTEXITCODE -ne 0) {
        throw "ScanCentral packaging failed with exit code $LASTEXITCODE."
    }

    & scancentral start -bt none -upload -f $PackagePath -n $AppName -sensor-version $SensorVersion
    if ($LASTEXITCODE -ne 0) {
        throw "ScanCentral scan failed with exit code $LASTEXITCODE."
    }

    Write-Host 'ScanCentral SAST scan started.'
}
finally {
    Pop-Location
}
