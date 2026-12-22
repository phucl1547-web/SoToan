$ErrorActionPreference = 'Stop'
Set-Location -LiteralPath $PSScriptRoot
node build.cjs
if ($LASTEXITCODE) { throw "Web build failed" }
& "$env:WINDIR\Microsoft.NET\Framework64\v4.0.30319\csc.exe" /nologo /target:winexe /optimize+ /codepage:65001 /win32icon:src\Logo.ico /out:SoToan.exe /r:System.Windows.Forms.dll src\Launcher.cs
if ($LASTEXITCODE) { throw "Launcher build failed" }
