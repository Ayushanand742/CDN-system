#!/usr/bin/env node

/**
 * Simple test runner for RLS policy tests
 * This script runs the RLS policy unit tests independently
 */

import { spawn } from 'child_process';

console.log('Running RLS Policy Unit Tests...\n');

const vitest = spawn('npx', ['vitest', 'run', '--reporter=verbose', '--no-watch', 'src/test/rls.policies.unit.test.ts'], {
  stdio: 'inherit',
  shell: true
});

vitest.on('close', (code) => {
  console.log(`\nTest process exited with code ${code}`);
  process.exit(code);
});

vitest.on('error', (err) => {
  console.error('Failed to start test process:', err);
  process.exit(1);
});
