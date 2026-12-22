$ErrorActionPreference = "Stop"
$csc = "C:\Windows\Microsoft.NET\Framework64\v4.0.30319\csc.exe"
if (-not (Test-Path $csc)) {
    Write-Error "未找到系统内置 C# 编译器: $csc"
    exit 1
}

$outDir = Join-Path $PSScriptRoot "bin"
New-Item -ItemType Directory -Force -Path $outDir | Out-Null
$outExe = Join-Path $outDir "QingyunLauncher.exe"
$srcFile = Join-Path $PSScriptRoot "src\Program.cs"

Write-Host "正在编译 QingyunLauncher.exe ..."
& $csc /target:winexe /out:$outExe /optimize+ /r:System.Windows.Forms.dll /r:System.Drawing.dll /r:System.dll $srcFile
if ($LASTEXITCODE -ne 0) {
    exit $LASTEXITCODE
}
Write-Host "[编译成功] 输出文件: $outExe ($((Get-Item $outExe).Length) 字节)"
