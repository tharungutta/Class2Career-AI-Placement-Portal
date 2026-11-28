$ErrorActionPreference = "Stop"

$RootDir = Split-Path -Parent $PSScriptRoot
$BackendDir = Join-Path $RootDir "backend"

if (-not $env:DB_URL) {
    $env:DB_URL = "jdbc:mysql://127.0.0.1:3306/placement_path?useSSL=false&allowPublicKeyRetrieval=true&serverTimezone=UTC"
}
if (-not $env:DB_USERNAME) { $env:DB_USERNAME = "placement_user" }
if (-not $env:DB_PASSWORD) {
    throw "DB_PASSWORD environment variable is required. Copy .env.example or set `$env:DB_PASSWORD."
}
if (-not $env:JWT_SECRET) {
    $env:JWT_SECRET = "local-dev-placementpath-signing-key-with-at-least-64-characters-2026"
}
if (-not $env:SPRING_PROFILES_ACTIVE) { $env:SPRING_PROFILES_ACTIVE = "demo" }

$JarPath = Get-ChildItem (Join-Path $BackendDir "target\*.jar") | Where-Object { $_.Name -notlike "*.original" } | Select-Object -First 1
if (-not $JarPath) {
    throw "Packaged JAR not found. Run .\scripts\build.ps1 first."
}

Write-Host "Starting PlacementPath on http://localhost:$($env:PORT ?? 8080)"
java -jar $JarPath.FullName
