$ErrorActionPreference = "Stop"

$RootDir = Split-Path -Parent $PSScriptRoot
$FrontendDir = Join-Path $RootDir "frontend"
$BackendDir = Join-Path $RootDir "backend"
$StaticDir = Join-Path $BackendDir "src\main\resources\static"

Write-Host "1. Building frontend..."
Push-Location $FrontendDir
npm run typecheck
npm run build
Pop-Location

Write-Host "2. Packaging frontend dist into Spring Boot static resources..."
if (Test-Path $StaticDir) {
    Remove-Item -Recurse -Force $StaticDir
}
New-Item -ItemType Directory -Force -Path $StaticDir | Out-Null
Copy-Item -Recurse -Force (Join-Path $FrontendDir "dist\*") $StaticDir

Write-Host "3. Building Spring Boot jar..."
Push-Location $BackendDir
.\mvnw.cmd clean package -DskipTests
Pop-Location

Write-Host "Build complete."
