$ErrorActionPreference = "Stop"

$RootDir = Split-Path -Parent $PSScriptRoot
$FrontendDir = Join-Path $RootDir "frontend"

Write-Host "Starting Vite dev server on http://localhost:5173 (proxying /api -> http://localhost:8080)..."
Push-Location $FrontendDir
npm run dev
Pop-Location
