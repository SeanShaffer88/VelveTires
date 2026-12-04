#requires -Version 7.0
<#
.SYNOPSIS
Builds and verifies a debug APK using explicitly selected installed tools. No downloads, Gradle, ADB or installation.
#>
[CmdletBinding()]
param(
 [Parameter(Mandatory)][string]$SdkRoot,
 [Parameter(Mandatory)][string]$JavaHome,
 [Parameter(Mandatory)][ValidatePattern('^\d+\.\d+\.\d+$')][string]$BuildToolsVersion,
 [Parameter(Mandatory)][string]$OutputDirectory
)
$ErrorActionPreference='Stop'
$repository=[IO.Path]::GetFullPath((Join-Path $PSScriptRoot '..'))
$commands=[Collections.Generic.List[object]]::new()
function Assert-NoLink([string]$Path) {
 $part=[IO.Path]::GetFullPath($Path)
 while($part){if(Test-Path -LiteralPath $part){if((Get-Item -LiteralPath $part -Force).Attributes -band [IO.FileAttributes]::ReparsePoint){throw "Linked build path refused: $part"}};$parent=[IO.Path]::GetDirectoryName($part);if($parent -eq $part){break};$part=$parent}
}
function Invoke-Tool([string]$Executable,[string[]]$Arguments) {
 $start=[Diagnostics.ProcessStartInfo]::new($Executable);$start.WorkingDirectory=$repository;$start.UseShellExecute=$false;$start.CreateNoWindow=$true;$start.RedirectStandardOutput=$true;$start.RedirectStandardError=$true
 foreach($argument in $Arguments){$start.ArgumentList.Add($argument)}
 $process=[Diagnostics.Process]::new();$process.StartInfo=$start
 try {
  if(-not $process.Start()){throw "Cannot start $Executable"};$stdout=$process.StandardOutput.ReadToEndAsync();$stderr=$process.StandardError.ReadToEndAsync()
  if(-not $process.WaitForExit(120000)){$process.Kill($true);$process.WaitForExit();throw "Owned build tool timed out: $Executable"}
  $number=$commands.Count;$out=Join-Path $work "$number.stdout.log";$err=Join-Path $work "$number.stderr.log"
  [IO.File]::WriteAllText($out,$stdout.GetAwaiter().GetResult());[IO.File]::WriteAllText($err,$stderr.GetAwaiter().GetResult())
  $commands.Add(@{tool=$Executable;exitCode=$process.ExitCode;stdout=$out;stderr=$err})
  if($process.ExitCode -ne 0){throw "Tool exited $($process.ExitCode): $Executable; see $err"}
 } finally {$process.Dispose()}
}
try {
 foreach($path in @($PSScriptRoot,$SdkRoot,$JavaHome,$OutputDirectory)){Assert-NoLink $path}
 $sdk=[IO.Path]::GetFullPath($SdkRoot);$jdk=[IO.Path]::GetFullPath($JavaHome);$output=[IO.Path]::GetFullPath($OutputDirectory)
 if($output -eq $repository -or $output -eq $PSScriptRoot){throw 'Select a dedicated output directory'}
 $tools=Join-Path $sdk "build-tools/$BuildToolsVersion";$platform=Join-Path $sdk 'platforms/android-36/android.jar'
 $java=Join-Path $jdk 'bin/java.exe';$javac=Join-Path $jdk 'bin/javac.exe';$jar=Join-Path $jdk 'bin/jar.exe';$keytool=Join-Path $jdk 'bin/keytool.exe'
 $aapt=Join-Path $tools 'aapt2.exe';$align=Join-Path $tools 'zipalign.exe';$d8=Join-Path $tools 'lib/d8.jar';$signer=Join-Path $tools 'lib/apksigner.jar'
 foreach($file in @($platform,$java,$javac,$jar,$keytool,$aapt,$align,$d8,$signer)){if(-not(Test-Path -LiteralPath $file -PathType Leaf)){throw "Installed prerequisite missing: $file"}}
 $dist=Join-Path $repository 'dist';Assert-NoLink $dist
 $assets=@(Get-ChildItem -LiteralPath $dist -Recurse -File)
 if($assets.Count -ne 3 -or -not(Test-Path -LiteralPath (Join-Path $dist 'index.html'))){throw 'Expected the qualified three-file production dist; build it separately first'}
 $qualified=[Collections.Generic.Dictionary[string,string]]::new([StringComparer]::Ordinal)
 $qualified['index.html']='B61F3BEFB54460EC1E62B1BFECA762206610CC51A5292E27E689358C3837FB73'
 $qualified['assets/index-CAwjM1rS.js']='22c2a7e100e42dc45735ea4b96df64b2fcb6a31b4953bff80ed7ee576ea55d04'
 $qualified['assets/index-BPHOt9Y0.css']='950a333c74ccca6d25cdd2131719879e3cc1f91bd4b2cfa401e2efc5c1a1a875'
 foreach($asset in $assets){
  $relative=[IO.Path]::GetRelativePath($dist,$asset.FullName).Replace('\','/')
  if(-not $qualified.ContainsKey($relative) -or (Get-FileHash -LiteralPath $asset.FullName -Algorithm SHA256).Hash -ine $qualified[$relative]){throw "Asset path/hash differs from qualified beta payload: $relative"}
 }
 foreach($asset in $assets){Assert-NoLink $asset.FullName}
 $null=[IO.Directory]::CreateDirectory($output);$work=Join-Path $output ('build-'+[Guid]::NewGuid().ToString('N'));$null=[IO.Directory]::CreateDirectory($work)
 $classes=Join-Path $work 'classes';$dex=Join-Path $work 'dex';$staging=Join-Path $work 'assets';$game=Join-Path $staging 'game'
 foreach($path in @($classes,$dex,$game,(Join-Path $staging 'licenses'))){$null=[IO.Directory]::CreateDirectory($path)}
 Copy-Item -LiteralPath (Join-Path $dist 'index.html') -Destination $game
 Copy-Item -LiteralPath (Join-Path $dist 'assets') -Destination $game -Recurse
 foreach($name in @('LICENSE','THIRD_PARTY_NOTICES.md')){Copy-Item -LiteralPath (Join-Path $repository $name) -Destination $staging}
 Copy-Item -LiteralPath (Join-Path $repository 'node_modules/three/LICENSE') -Destination (Join-Path $staging 'licenses/three-MIT.txt')
 $provenance=@{schema=1;version='0.5.0-beta.1';package='com.seanshaffer.velvetires.debug';minSdk=26;targetSdk=36;buildTools=$BuildToolsVersion;files=@($assets|ForEach-Object{@{path=[IO.Path]::GetRelativePath($dist,$_.FullName).Replace('\','/');sha256=(Get-FileHash -LiteralPath $_.FullName -Algorithm SHA256).Hash.ToLowerInvariant()}})}
 $provenance|ConvertTo-Json -Depth 8|Set-Content -LiteralPath (Join-Path $staging 'provenance.json') -Encoding utf8NoBOM
 $allowlist=@($assets|ForEach-Object{'"/'+[IO.Path]::GetRelativePath($dist,$_.FullName).Replace('\','/')+'"'})
 if(@($allowlist|Where-Object{$_ -notmatch '^"/(index\.html|assets/[A-Za-z0-9_-][A-Za-z0-9_.-]*\.(js|css))"$'}).Count){throw 'Unexpected production asset name'}
 $generated=Join-Path $work 'PackagedAssets.java'
 [IO.File]::WriteAllText($generated,('package com.seanshaffer.velvetires.debug; final class PackagedAssets { static final String[] PATHS = new String[] {'+($allowlist -join ',')+'}; }'))
 $sources=@(Get-ChildItem -LiteralPath (Join-Path $PSScriptRoot 'src') -Recurse -File -Filter '*.java'|Select-Object -ExpandProperty FullName)
 if($sources.Count -lt 1 -or $sources.Count -gt 10){throw 'Unexpected source inventory'}
 $sources+=@($generated)
 Invoke-Tool $javac (@('--release','8','-encoding','UTF-8','-classpath',$platform,'-d',$classes)+$sources)
 $classesJar=Join-Path $work 'classes.jar';Invoke-Tool $jar @('--create','--file',$classesJar,'-C',$classes,'.')
 Invoke-Tool $java @('-cp',$d8,'com.android.tools.r8.D8','--min-api','26','--lib',$platform,'--output',$dex,$classesJar)
 $unsigned=Join-Path $work 'unsigned.apk';Invoke-Tool $aapt @('link','-I',$platform,'--manifest',(Join-Path $PSScriptRoot 'AndroidManifest.xml'),'-o',$unsigned)
 $archive=[IO.Compression.ZipFile]::Open($unsigned,[IO.Compression.ZipArchiveMode]::Update)
 $assetEntries=[Collections.Generic.HashSet[string]]::new([StringComparer]::Ordinal)
 try {
  foreach($file in Get-ChildItem -LiteralPath $staging -File -Recurse){
   $entry='assets/'+[IO.Path]::GetRelativePath($staging,$file.FullName).Replace('\','/')
   if(-not $assetEntries.Add($entry)){throw "Duplicate staged asset: $entry"}
   $null=[IO.Compression.ZipFileExtensions]::CreateEntryFromFile($archive,$file.FullName,$entry,[IO.Compression.CompressionLevel]::Optimal)
  }
  $null=[IO.Compression.ZipFileExtensions]::CreateEntryFromFile($archive,(Join-Path $dex 'classes.dex'),'classes.dex',[IO.Compression.CompressionLevel]::Optimal)
 } finally {$archive.Dispose()}
 $archive=[IO.Compression.ZipFile]::OpenRead($unsigned)
 try {
  $seen=[Collections.Generic.HashSet[string]]::new([StringComparer]::Ordinal)
  foreach($entry in $archive.Entries){
   $name=$entry.FullName
   if($name.Contains('\') -or $name.StartsWith('/') -or $name.Contains(':') -or ($name.Split('/') -contains '..') -or -not $seen.Add($name)){throw "Unsafe or duplicate raw APK entry: $name"}
   if($name.StartsWith('assets/') -and -not $assetEntries.Contains($name)){throw "Unexpected APK asset: $name"}
  }
  foreach($name in $assetEntries){if(-not $seen.Contains($name)){throw "Missing raw APK asset: $name"}}
  if($assetEntries.Count -ne 7){throw 'Unexpected staged APK asset inventory'}
  foreach($name in @('assets/game/index.html','assets/game/assets/index-CAwjM1rS.js','assets/game/assets/index-BPHOt9Y0.css','assets/LICENSE','assets/THIRD_PARTY_NOTICES.md','assets/licenses/three-MIT.txt','assets/provenance.json','classes.dex')){if(-not $seen.Contains($name)){throw "Required canonical APK entry missing: $name"}}
 } finally {$archive.Dispose()}
 $aligned=Join-Path $work 'aligned.apk';Invoke-Tool $align @('-f','-p','4',$unsigned,$aligned)
 $private=Join-Path $PSScriptRoot '.local';Assert-NoLink $private;$null=[IO.Directory]::CreateDirectory($private);$keystore=Join-Path $private 'debug.keystore';Assert-NoLink $keystore
 if(-not(Test-Path -LiteralPath $keystore)){Invoke-Tool $keytool @('-genkeypair','-keystore',$keystore,'-storepass','android','-keypass','android','-alias','androiddebugkey','-keyalg','RSA','-keysize','2048','-validity','10000','-dname','CN=Android Debug,O=VelveTires,C=US','-noprompt')}
 $apk=Join-Path $work 'VelveTires-0.5.0-beta.1-debug.apk'
 Invoke-Tool $java @('-jar',$signer,'sign','--ks',$keystore,'--ks-key-alias','androiddebugkey','--ks-pass','pass:android','--key-pass','pass:android','--out',$apk,$aligned)
 Invoke-Tool $align @('-c','-p','4',$apk)
 Invoke-Tool $java @('-jar',$signer,'verify','--verbose','--print-certs',$apk)
 @{apk=$apk;sha256=(Get-FileHash -LiteralPath $apk -Algorithm SHA256).Hash;commands=$commands;provenance=$provenance}|ConvertTo-Json -Depth 10|Set-Content -LiteralPath (Join-Path $work 'build-result.json') -Encoding utf8NoBOM
 Write-Output "Debug APK: $apk";Write-Output "Evidence: $(Join-Path $work 'build-result.json')"
 exit 0
} catch {Write-Error $_;exit 1}
