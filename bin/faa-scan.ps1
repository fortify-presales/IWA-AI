#!/usr/bin/env pwsh

# Remove any conflicting environment variables so that FoD/SSC is used for Fortify Agentic Analyzer 
Get-ChildItem Env: | Where-Object Name -like "*SSC*" | ForEach-Object { Remove-Item "Env:$($_.Name)" }
Get-ChildItem Env: | Where-Object Name -like "*FOD*" | ForEach-Object { Remove-Item "Env:$($_.Name)" }

fcli fod session login
fcli ssc session login

#fortifyaa -pilogin
fortifyaa -selftest

# For SSC
fortifyaa -scan . --scope packages --ssc-appversion "fortify-presales/IWA-AI:main" --output iwa-ai.faa.sarif --output-format zip --additional-context docs/faa-additional-context.md
fortifyaa -convert iwa-ai.faa.zip --output-format md-full
fcli ssc artifact upload --appversion "fortify-presales/IWA-AI:main" --file iwa-ai.faa.zip

# For FOD
fortifyaa -scan . --scope packages --fod-release "fortify-presales/IWA-AI:main" --output iwa-ai.faa.sarif --message-format fod -clean --additional-context docs/faa-additional-context.md
fortifyaa -convert iwa-ai.faa.sarif --output-format md-full
fcli fod sast-scan import-sarif --release "fortify-presales/IWA-AI:main" -f iwa-ai.faa.sarif

fcli fod session logout
fcli ssc session logout

