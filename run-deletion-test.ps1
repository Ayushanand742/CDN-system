# Script to run file deletion consistency property test
Write-Host "Running file deletion consistency property test..." -ForegroundColor Green
npx vitest run fileDeletionConsistency --reporter=verbose
