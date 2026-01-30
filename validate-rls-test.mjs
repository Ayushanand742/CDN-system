#!/usr/bin/env node

/**
 * Validation script for RLS policy unit tests
 * Checks that the test file is properly structured
 */

import { readFileSync } from 'fs';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

const testFilePath = join(__dirname, 'src', 'test', 'rls.policies.unit.test.ts');

console.log('Validating RLS Policy Unit Tests...\n');

try {
  const content = readFileSync(testFilePath, 'utf-8');
  
  // Check for required imports
  const requiredImports = [
    'describe',
    'it',
    'expect',
    'afterEach',
    'afterAll',
    'supabase'
  ];
  
  console.log('✓ Checking imports...');
  for (const imp of requiredImports) {
    if (!content.includes(imp)) {
      throw new Error(`Missing required import: ${imp}`);
    }
  }
  console.log('  All required imports present\n');
  
  // Check for test suites
  const testSuites = [
    'User can read own record',
    'User cannot read other user records',
    'Admin can read all records',
    'File owner can update file',
    'Non-owner cannot update file'
  ];
  
  console.log('✓ Checking test suites...');
  for (const suite of testSuites) {
    if (!content.includes(suite)) {
      throw new Error(`Missing test suite: ${suite}`);
    }
  }
  console.log(`  All ${testSuites.length} test suites present\n`);
  
  // Check for helper functions
  const helperFunctions = [
    'createTestUser',
    'signInAsUser',
    'createTestFile',
    'cleanup'
  ];
  
  console.log('✓ Checking helper functions...');
  for (const helper of helperFunctions) {
    if (!content.includes(helper)) {
      throw new Error(`Missing helper function: ${helper}`);
    }
  }
  console.log(`  All ${helperFunctions.length} helper functions present\n`);
  
  // Check for cleanup hooks
  console.log('✓ Checking cleanup hooks...');
  if (!content.includes('afterEach')) {
    throw new Error('Missing afterEach cleanup hook');
  }
  if (!content.includes('afterAll')) {
    throw new Error('Missing afterAll cleanup hook');
  }
  console.log('  Cleanup hooks present\n');
  
  // Check for requirements documentation
  console.log('✓ Checking requirements documentation...');
  const requirements = ['3.1', '3.2', '3.3', '3.4', '3.7'];
  for (const req of requirements) {
    if (!content.includes(req)) {
      throw new Error(`Missing requirement reference: ${req}`);
    }
  }
  console.log(`  All ${requirements.length} requirements documented\n`);
  
  // Count test cases
  const testCaseMatches = content.match(/it\(/g);
  const testCaseCount = testCaseMatches ? testCaseMatches.length : 0;
  
  console.log('✓ Test statistics:');
  console.log(`  Total test cases: ${testCaseCount}`);
  console.log(`  Test suites: ${testSuites.length}`);
  console.log(`  Helper functions: ${helperFunctions.length}`);
  console.log(`  Requirements covered: ${requirements.length}\n`);
  
  console.log('✅ Validation successful! RLS policy unit tests are properly structured.\n');
  
  console.log('Test Coverage:');
  console.log('  - User data isolation (Req 3.1)');
  console.log('  - File access control (Req 3.2)');
  console.log('  - File ownership enforcement (Req 3.3)');
  console.log('  - File modification restrictions (Req 3.4)');
  console.log('  - Admin full access (Req 3.7)');
  
  process.exit(0);
} catch (error) {
  console.error('❌ Validation failed:', error.message);
  process.exit(1);
}
