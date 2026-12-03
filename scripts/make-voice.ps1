param([string[]]$Only)
$ErrorActionPreference = 'Stop'
$generator = Join-Path $PSScriptRoot 'make-voice.py'
$arguments = @($generator)
if ($Only) { $arguments += '--only'; $arguments += $Only }
& python @arguments
exit $LASTEXITCODE
