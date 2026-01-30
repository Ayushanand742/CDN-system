# Script to run the file ownership enforcement property test
# This script kills any running vitest processes and runs the test

Write-Host "Stopping any running vitest processes..." -ForegroundColor Yellow
Get-Process | Where-Object {$_.ProcessName -like "*node*"} | Stop-Process -Force -ErrorAction SilentlyContinue
Start-Sleep -Seconds 2

Write-Host "Running file ownership enforcement property test..." -ForegroundColor Green
npx vitest run src/test/fileOwnershipEnforcement.property.test.ts --reporter=verbose

Write-Host "Test execution complete!" -ForegroundColor Green

