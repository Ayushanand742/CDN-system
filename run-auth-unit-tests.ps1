# Script to run authentication unit tests
Write-Host "Running authentication unit tests..." -ForegroundColor Green

# Kill any existing node processes that might be interfering
taskkill /F /IM node.exe 2>$null

# Wait a moment
Start-Sleep -Seconds 2

# Run the tests
npx vitest run auth.unit --reporter=verbose

Write-Host "`nTest run complete!" -ForegroundColor Green
