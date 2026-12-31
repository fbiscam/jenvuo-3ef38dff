param([Parameter(Mandatory=$true)][string]$MetaEditorPath)
$ErrorActionPreference = "Stop"
$source = Join-Path $PSScriptRoot "Jenvu Terminal Copier.mq5"
$output = Join-Path $PSScriptRoot "Jenvu Terminal Copier.ex5"
$log = Join-Path $PSScriptRoot "Copier-compile.log"
if (!(Test-Path $MetaEditorPath)) { throw "Select the installed MT5 MetaEditor executable." }
if (Test-Path $output) { Remove-Item $output }
if (Test-Path $log) { Remove-Item $log }
Start-Process -FilePath $MetaEditorPath -ArgumentList @("/compile:`"$source`"", "/log:`"$log`"") -Wait
if (!(Test-Path $log)) { throw "No compilation log. Compile manually with F7." }
$result = Get-Content $log -Raw
Write-Host $result
if ($result -notmatch "(?im)\b0 errors?," -or !(Test-Path $output)) { throw "Compilation not verified. Do not distribute." }
Write-Host "Compilation complete. Demo-test entries, partial closes, SL, restarts and Usage before releasing EX5."
