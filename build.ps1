$ErrorActionPreference = 'Stop'
# Keep the original Windows entry point and the npm commands on the same build path.
& node (Join-Path $PSScriptRoot 'build-target.cjs') @args
if ($LASTEXITCODE) { exit $LASTEXITCODE }
