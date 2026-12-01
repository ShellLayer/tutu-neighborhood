$ErrorActionPreference = 'Stop'
$path = Join-Path (Split-Path -Parent $PSScriptRoot) '.env.local'
$content = if (Test-Path -LiteralPath $path) { [IO.File]::ReadAllText($path) } else { '' }
$current = [regex]::Match($content, '(?m)^\s*AMAP_JS_KEY\s*=\s*([a-zA-Z0-9]{16,96})\s*$').Groups[1].Value
if (-not $current) {
    try {
        $reply = Invoke-RestMethod -Uri 'http://127.0.0.1:47321/__local/map-config' -TimeoutSec 2
        if ($reply.app -eq 'tutu-neighborhood' -and $reply.key -match '^[a-zA-Z0-9]{16,96}$') { $current = $reply.key }
    } catch { }
}
function Read-Masked([string]$prompt) {
    $masked = Read-Host -Prompt $prompt -AsSecureString
    $buffer = [Runtime.InteropServices.Marshal]::SecureStringToBSTR($masked)
    try { return [Runtime.InteropServices.Marshal]::PtrToStringBSTR($buffer).Trim() }
    finally { [Runtime.InteropServices.Marshal]::ZeroFreeBSTR($buffer); $masked.Dispose() }
}
if ($current) { $key = Read-Masked '高德 Web 端 Key（直接回车可沿用现有 Key）' }
else { $key = Read-Masked '高德 Web 端（JS API）Key' }
if (-not $key) { $key = $current }
$secret = Read-Masked '与这个 Key 配套的安全密钥'
if ($key -notmatch '^[a-zA-Z0-9]{16,96}$' -or $secret -notmatch '^[a-zA-Z0-9]{16,96}$') { throw '格式不正确。原有设置已保留。' }
$rest = @($content -split '\r?\n' | Where-Object { $_ -notmatch '^\s*(?:export\s+)?AMAP_(?:JS_KEY|SECURITY_CODE)\s*=' })
$updated = (($rest -join "`n").TrimEnd() + "`nAMAP_JS_KEY=$key`nAMAP_SECURITY_CODE=$secret`n").TrimStart("`n")
$temp = Join-Path (Split-Path $path) ('.env.local.' + [Guid]::NewGuid().ToString('N') + '.tmp')
try {
    [IO.File]::WriteAllText($temp, $updated, [Text.UTF8Encoding]::new($false))
    if ([IO.File]::Exists($path)) { [IO.File]::Replace($temp, $path, [System.Management.Automation.Language.NullString]::Value) }
    else { [IO.File]::Move($temp, $path) }
} finally { if ([IO.File]::Exists($temp)) { [IO.File]::Delete($temp) } }
Write-Host '开发者配置已保存。玩家打开游戏只需选地点。'
