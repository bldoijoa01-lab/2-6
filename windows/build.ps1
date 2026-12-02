$ErrorActionPreference = "Stop"
$csc = "C:\Windows\Microsoft.NET\Framework64\v4.0.30319\csc.exe"
if (-not (Test-Path $csc)) { throw "csc.exe not found at $csc" }
Push-Location $PSScriptRoot
try {
    & $csc /nologo /target:winexe /optimize+ /utf8output /out:Class26Remote.exe `
        /r:System.Windows.Forms.dll `
        /r:System.Drawing.dll `
        /r:System.Net.Http.dll `
        /r:System.Web.Extensions.dll `
        /r:System.IO.Compression.FileSystem.dll `
        Class26Remote.cs
    if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }
    Get-Item Class26Remote.exe | Select-Object Name, Length, LastWriteTime
} finally {
    Pop-Location
}
