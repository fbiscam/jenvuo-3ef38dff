param([string]$MetaEditorPath = "")
$ErrorActionPreference = "Stop"
$source = Join-Path $PSScriptRoot "Jenvu EA.mq5"
$output = Join-Path $PSScriptRoot "Jenvu EA.ex5"
$log = Join-Path $PSScriptRoot "MetaEditor-compile.log"
if (-not $MetaEditorPath) {
  $candidates = @(
    (Join-Path $env:ProgramFiles "MetaTrader 5\metaeditor64.exe"),
    (Join-Path ${env:ProgramFiles(x86)} "MetaTrader 5\metaeditor.exe")
  )
  $MetaEditorPath = $candidates | Where-Object { Test-Path $_ } | Select-Object -First 1
}
if (-not $MetaEditorPath) {
  Add-Type -AssemblyName System.Windows.Forms
  $picker = New-Object System.Windows.Forms.OpenFileDialog
  $picker.Title = "Apne MT5 ka MetaEditor select karein"
  $picker.Filter = "MetaEditor|metaeditor64.exe;metaeditor.exe"
  if ($picker.ShowDialog() -ne "OK") { throw "MetaEditor select nahi hua; compilation nahi hui." }
  $MetaEditorPath = $picker.FileName
}
if (-not (Test-Path $MetaEditorPath)) { throw "MetaEditor nahi mila." }
if (-not (Test-Path $source)) { throw "EA source nahi mila." }
# A stale EX5 must never be mistaken for the result of this compilation.
if (Test-Path $output) { Remove-Item $output }
if (Test-Path $log) { Remove-Item $log }
Start-Process -FilePath $MetaEditorPath -ArgumentList @("/compile:`"$source`"", "/log:`"$log`"") -Wait
if (-not (Test-Path $log)) { throw "Compilation log nahi bani; MetaEditor mein F7 se check karein." }
$result = Get-Content $log -Raw
Write-Host $result
if ($result -notmatch "(?im)\b0 errors?," -or -not (Test-Path $output)) {
  throw "Compilation verify nahi hui. Log ke errors theek karein; purana EX5 use na karein."
}
Write-Host "EX5 ban gaya. Demo par license, Ultra plan aur Bot Usage reports verify karein."
Write-Host "Yeh compilation trading performance ya safe live execution certify nahi karti."