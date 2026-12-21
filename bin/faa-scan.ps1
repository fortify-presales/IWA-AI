param(
    [ValidateSet('both', 'ssc', 'fod')]
    [string]$Target = 'both',
    [string]$FodRelease = 'fortify-presales/IWA-AI:main',
    [string]$SscAppVersion = 'fortify-presales/IWA-AI:main',
    [string]$FodOutput = 'iwa-ai.faa-fod.sarif',
    [string]$SscOutput = 'iwa-ai.faa-ssc.sarif'
)

$ErrorActionPreference = 'Stop'
$RepoRoot = (Resolve-Path (Join-Path $PSScriptRoot '..')).Path
$ScopePath = (Resolve-Path (Join-Path $RepoRoot 'packages')).Path
Push-Location $RepoRoot
try {
    if ($Target -in @('both', 'ssc')) {
        $arguments = @(
            'ssc', 'action', 'run', '.github\custom-actions\ssc\faa-scan.yaml',
            '--source-dir', $RepoRoot,
            '--scope', $ScopePath,
            '--av', $SscAppVersion,
            '--output', $SscOutput
        )
        & fcli @arguments
        if ($LASTEXITCODE -ne 0) {
            throw "SSC FAA scan failed with exit code $LASTEXITCODE."
        }
    }

    if ($Target -in @('both', 'fod')) {
        $arguments = @(
            'fod', 'action', 'run', '.github\custom-actions\fod\faa-scan.yaml',
            '--source-dir', $RepoRoot,
            '--scope', $ScopePath,
            '--rel', $FodRelease,
            '--output', $FodOutput
        )
        & fcli @arguments
        if ($LASTEXITCODE -ne 0) {
            throw "FoD FAA scan failed with exit code $LASTEXITCODE."
        }
    }
}
finally {
    Pop-Location
}

