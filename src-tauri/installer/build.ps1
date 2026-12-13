param([switch]$Test, [ValidateSet('All','Payload','SignedSetup')] [string]$Stage = 'All')
$ErrorActionPreference = 'Stop'
Push-Location (Join-Path $PSScriptRoot '..')
try {
    $version = (Get-Content tauri.conf.json -Raw | ConvertFrom-Json).version
    $framework = "$env:WINDIR\Microsoft.NET\Framework64\v4.0.30319"
    $out = 'target\release\bundle\setup'
    New-Item -ItemType Directory -Force $out | Out-Null
    if ((Get-Item target\release\cadennce.exe).VersionInfo.ProductVersion -ne $version) { throw 'Rebuild the matching Windows app first' }
    @"
using System.Reflection;
[assembly: AssemblyVersion("$version.0")]
[assembly: AssemblyProduct("Cadennce")]
[assembly: AssemblyCompany("Cadennce Contributors")]
[assembly: AssemblyTitle("Cadennce Setup")]
"@ | Set-Content -Encoding ASCII "$out\Version.cs"
    $common = @('/nologo','/platform:x64','/optimize+','/win32icon:icons\icon.ico',
        "/lib:$framework\WPF",'/reference:WindowsBase.dll,PresentationCore.dll,PresentationFramework.dll,System.Xaml.dll,Microsoft.CSharp.dll',
        '/resource:installer\Setup.xaml,Setup.xaml','installer\Setup.cs',"$out\Version.cs")
    if ($Stage -eq 'SignedSetup') {
        foreach ($file in @('target\release\cadennce.exe', "$out\Uninstall.exe")) {
            $signature = Get-AuthenticodeSignature -LiteralPath $file
            if ($signature.Status -ne 'Valid' -or !$signature.TimeStamperCertificate) {
                throw "Missing trusted timestamped signature on $file"
            }
            if ((Get-Item $file).VersionInfo.ProductVersion -notin @($version, "$version.0")) {
                throw "Mismatched payload version on $file"
            }
        }
    } else {
        & "$framework\csc.exe" /target:winexe /define:REMOVE "/out:$out\Uninstall.exe" @common
        if ($LASTEXITCODE) { throw 'Uninstaller compilation failed' }
        if ($Stage -eq 'Payload') { return }
    }
    $common += @('/resource:target\release\cadennce.exe,cadennce.exe',"/resource:$out\Uninstall.exe,Uninstall.exe")
    & "$framework\csc.exe" /target:winexe "/out:$out\Cadennce-Setup.exe" @common
    if ($LASTEXITCODE) { throw 'Setup compilation failed' }
    if ($Test) {
        $setup = [Reflection.Assembly]::Load([IO.File]::ReadAllBytes((Resolve-Path "$out\Cadennce-Setup.exe").Path))
        foreach ($file in @('target\release\cadennce.exe', "$out\Uninstall.exe")) {
            $stream = $setup.GetManifestResourceStream([IO.Path]::GetFileName($file))
            try {
                if ((Get-FileHash -InputStream $stream).Hash -ne (Get-FileHash $file).Hash) {
                    throw "Embedded file mismatch for $file"
                }
            } finally { $stream.Dispose() }
        }
        Write-Output 'Verified embedded application and uninstaller SHA-256'
        & "$framework\csc.exe" /target:exe /define:TEST "/out:$out\SetupTest.exe" @common
        if ($LASTEXITCODE) { throw 'Test compilation failed' }
        & "$out\SetupTest.exe"
        if ($LASTEXITCODE) { throw 'Setup smoke test failed' }
    }
    Write-Output (Resolve-Path "$out\Cadennce-Setup.exe").Path
} finally { Pop-Location }
