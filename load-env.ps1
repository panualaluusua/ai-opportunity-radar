# Loads .env into this PowerShell session. Usage:  . .\load-env.ps1
# Forge CLI picks up FORGE_EMAIL and FORGE_API_TOKEN from the environment.
Get-Content (Join-Path $PSScriptRoot ".env") | ForEach-Object {
    if ($_ -match '^\s*([A-Za-z_][A-Za-z0-9_]*)\s*=\s*(.*)\s*$') {
        [Environment]::SetEnvironmentVariable($matches[1], $matches[2].Trim('"'), "Process")
    }
}
Write-Host "Loaded .env (FORGE_EMAIL=$env:FORGE_EMAIL)"
