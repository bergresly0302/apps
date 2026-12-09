# GeoCorp Windows installer: download, build, install, add Start Menu shortcut, and run.
$ErrorActionPreference = 'Stop'
$Repository = if ($env:GEOCORP_REPOSITORY) { $env:GEOCORP_REPOSITORY } else { 'bergresly0302/apps' }
$Ref = if ($env:GEOCORP_REF) { $env:GEOCORP_REF } else { 'arena/61fd2934-apps' }
$AppHome = if ($env:GEOCORP_HOME) { $env:GEOCORP_HOME } else { Join-Path $env:LOCALAPPDATA 'GeoCorp' }
$AppDir = Join-Path $AppHome 'app'
$DataRoot = if ($env:GEOCORP_DATA_ROOT) { $env:GEOCORP_DATA_ROOT } else { $AppHome }
$Port = if ($env:PORT) { $env:PORT } else { '5173' }
$TempDir = Join-Path ([System.IO.Path]::GetTempPath()) ("GeoCorp-install-" + [guid]::NewGuid().ToString('N'))

function Stop-Install([string]$Message) {
  throw "GeoCorp installer: $Message"
}
try {
  $Node = Get-Command node -ErrorAction SilentlyContinue
  $Npm = Get-Command npm -ErrorAction SilentlyContinue
  if (-not $Node -or -not $Npm) {
    Write-Host 'Node.js 20 or newer is required. Attempting installation with winget...'
    $Winget = Get-Command winget -ErrorAction SilentlyContinue
    if (-not $Winget) { Stop-Install 'Install Node.js 20 or newer from https://nodejs.org/ (or Microsoft Store), then rerun install.ps1.' }
    winget install --id OpenJS.NodeJS.LTS --exact --accept-source-agreements --accept-package-agreements
    if ($LASTEXITCODE -ne 0) { Stop-Install 'Node.js installation through winget failed. Install it manually from https://nodejs.org/ and rerun this script.' }
    $env:Path = [Environment]::GetEnvironmentVariable('Path', 'Machine') + ';' + [Environment]::GetEnvironmentVariable('Path', 'User')
    $Node = Get-Command node -ErrorAction SilentlyContinue
    $Npm = Get-Command npm -ErrorAction SilentlyContinue
    if (-not $Node -or -not $Npm) { Stop-Install 'Node.js was installed. Close and reopen PowerShell, then rerun install.ps1.' }
  }
  $NodeMajor = [int]((& node -p "process.versions.node.split('.')[0]").Trim())
  if ($NodeMajor -lt 20) { Stop-Install "Node.js 20 or newer is required; found $(& node --version)." }

  New-Item -ItemType Directory -Force -Path $TempDir | Out-Null
  $Archive = Join-Path $TempDir 'geocorp.zip'
  $ExtractDir = Join-Path $TempDir 'source'
  $Url = "https://codeload.github.com/$Repository/zip/refs/heads/$Ref"
  Write-Host "Downloading $Repository ($Ref)..."
  Invoke-WebRequest -Uri $Url -OutFile $Archive
  Expand-Archive -Path $Archive -DestinationPath $ExtractDir
  $Source = Get-ChildItem -Path $ExtractDir -Directory | Select-Object -First 1
  if (-not $Source -or -not (Test-Path (Join-Path $Source.FullName 'package.json'))) { Stop-Install 'The downloaded archive did not contain the GeoCorp project.' }

  Write-Host 'Installing dependencies and building GeoCorp and its embedded server...'
  Push-Location $Source.FullName
  try {
    npm ci
    if ($LASTEXITCODE -ne 0) { Stop-Install 'npm ci failed.' }
    npm run build
    if ($LASTEXITCODE -ne 0) { Stop-Install 'The GeoCorp build failed; your existing installation was left untouched.' }
  } finally { Pop-Location }

  New-Item -ItemType Directory -Force -Path $AppHome, $DataRoot | Out-Null
  $NewDir = Join-Path $AppHome 'app.new'
  $OldDir = Join-Path $AppHome 'app.old'
  Remove-Item -Recurse -Force -ErrorAction SilentlyContinue $NewDir, $OldDir
  New-Item -ItemType Directory -Force -Path $NewDir | Out-Null
  Copy-Item -Path (Join-Path $Source.FullName '*') -Destination $NewDir -Recurse -Force
  if (Test-Path $AppDir) { Move-Item $AppDir $OldDir }
  Move-Item $NewDir $AppDir
  Remove-Item -Recurse -Force -ErrorAction SilentlyContinue $OldDir

  $Launcher = Join-Path $AppHome 'GeoCorp.cmd'
  @"
@echo off
if not defined PORT set "PORT=$Port"
if not defined HOST set "HOST=127.0.0.1"
set "GEOCORP_DATA_ROOT=$DataRoot"
cd /d "$AppDir"
start "" /b powershell -NoProfile -Command "Start-Sleep -Seconds 2; Start-Process 'http://localhost:%PORT%/'"
echo GeoCorp is running at http://localhost:%PORT%. Press Ctrl+C to stop the server.
node dist-server\production-server.mjs
"@ | Set-Content -Encoding ASCII $Launcher

  $Programs = [Environment]::GetFolderPath('Programs')
  $ShortcutPath = Join-Path $Programs 'GeoCorp.lnk'
  $Shell = New-Object -ComObject WScript.Shell
  $Shortcut = $Shell.CreateShortcut($ShortcutPath)
  $Shortcut.TargetPath = $Launcher
  $Shortcut.WorkingDirectory = $AppDir
  $Shortcut.Description = 'Run the GeoCorp mapping and management application'
  $Shortcut.Save()

  Write-Host 'Installation complete. Starting GeoCorp...'
  Start-Process -FilePath $Launcher -WorkingDirectory $AppDir
  Write-Host "GeoCorp is installed. Use the Start Menu shortcut to run it later. Data is stored in $DataRoot\data."
} finally {
  Remove-Item -Recurse -Force -ErrorAction SilentlyContinue $TempDir
}
