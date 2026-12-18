$ErrorActionPreference = "Stop"

function Require-Command([string]$Name, [string]$InstallHint) {
  if (-not (Get-Command $Name -ErrorAction SilentlyContinue)) {
    throw "$Name is required. $InstallHint"
  }
}

Require-Command "node" "Install Node.js 20.11 or later."
Require-Command "npm" "Install Node.js 20.11 or later."
Require-Command "cargo" "Install Rust stable with the MSVC build tools."

$nodeVersion = [version]((node --version).TrimStart("v"))
if ($nodeVersion -lt [version]"20.11.0") {
  throw "Node.js 20.11 or later is required. Found $nodeVersion"
}

Write-Host "[1/3] Installing JavaScript workspace dependencies..."
npm install
if ($LASTEXITCODE -ne 0) { throw "npm install failed" }

Write-Host "[2/3] Building MCP server and shared packages..."
npm run build
if ($LASTEXITCODE -ne 0) { throw "TypeScript build failed" }

Write-Host "[3/3] Building the native Windows adapter..."
Push-Location (Join-Path $PSScriptRoot "../adapters/windows")
try {
  cargo build --release
  if ($LASTEXITCODE -ne 0) { throw "Windows adapter build failed" }
} finally {
  Pop-Location
}

Write-Host ""
Write-Host "AIR Universal MCP build completed."
Write-Host "Native adapter: adapters/windows/target/release/air-windows-adapter.exe"
Write-Host "Start the MCP server with: npm run dev:server"
Write-Host "Live desktop control remains disabled unless explicitly enabled by local policy."
