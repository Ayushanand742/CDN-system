# Script to run the upload authentication property test
# This script kills any existing node processes and runs the test

Write-Host "Stopping any existing node processes..."
Get-Process | Where-Object {$_.ProcessName -like "*node*"} | Stop-Process -Force -ErrorAction SilentlyContinue

Write-Host "Waiting for processes to terminate..."
Start-Sleep -Seconds 3

Write-Host "Running upload authentication property test..."
npm run test:run -- uploadAuthentication

Write-Host "Test execution complete."
