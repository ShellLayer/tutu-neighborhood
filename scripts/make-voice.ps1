$ErrorActionPreference = 'Stop'
$root = Split-Path -Parent $PSScriptRoot
$lines = Get-Content -Raw -Encoding UTF8 -LiteralPath (Join-Path $root 'src/words.json') | ConvertFrom-Json
$folder = Join-Path $root 'public/voice'
[IO.Directory]::CreateDirectory($folder) | Out-Null
$speaker = New-Object -ComObject SAPI.SpVoice
$voice = @($speaker.GetVoices() | Where-Object { $_.GetAttribute('Language') -match '(?i)(^|;)0?804(;|$)' }) | Select-Object -First 1
if (-not $voice) { throw 'A local Mandarin SAPI voice is required.' }
$speaker.Voice = $voice
$speaker.Rate = -1
$speaker.Volume = 95
foreach ($line in $lines.PSObject.Properties) {
  $stream = New-Object -ComObject SAPI.SpFileStream
  $stream.Format.Type = 18
  $stream.Open((Join-Path $folder ($line.Name + '.wav')), 3, $false)
  try {
    $speaker.AudioOutputStream = $stream
    [void]$speaker.Speak([string]$line.Value, 0)
  } finally {
    $stream.Close()
  }
}
Write-Output ('Generated ' + $lines.PSObject.Properties.Name.Count + ' voice clips.')
