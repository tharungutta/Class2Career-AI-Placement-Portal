$ErrorActionPreference = "Stop"

$RootDir = Split-Path -Parent $PSScriptRoot
$BackendDir = Join-Path $RootDir "backend"
$EnvFile = Join-Path $RootDir ".env"

if (Test-Path $EnvFile) {
    Get-Content $EnvFile | ForEach-Object {
        $line = $_.Trim()
        if ($line -and -not $line.StartsWith("#") -and $line.Contains("=")) {
            $parts = $line.Split("=", 2)
            $key = $parts[0].Trim()
            $val = $parts[1].Trim()
            if (-not (Test-Path "Env:$key")) {
                Set-Item -Path "Env:$key" -Value $val
            }
        }
    }
}

if (-not $env:JAVA_HOME -and (Test-Path "C:\Program Files\Java\jdk-21.0.12.1")) {
    $env:JAVA_HOME = "C:\Program Files\Java\jdk-21.0.12.1"
    $env:Path = "$env:JAVA_HOME\bin;$env:Path"
}

if (-not $env:DB_PASSWORD) {
    throw "DB_PASSWORD is not set. Create .env from .env.example or set `$env:DB_PASSWORD first."
}
if (-not $env:SPRING_PROFILES_ACTIVE) { $env:SPRING_PROFILES_ACTIVE = "demo" }

Write-Host "Starting Spring Boot API on http://localhost:8080 (profile: $env:SPRING_PROFILES_ACTIVE)..."
Push-Location $BackendDir
.\mvnw.cmd spring-boot:run
Pop-Location
