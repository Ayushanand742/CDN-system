#!/usr/bin/env node

/**
 * Simple validation script to check if the database schema test file is valid
 */

import { readFileSync } from 'fs';
import { join } from 'path';

try {
  const testFile = readFileSync(join(process.cwd(), 'src/test/database.schema.unit.test.ts'), 'utf-8');
  
  // Check for required imports
  const hasVitest = testFile.includes("from 'vitest'");
  const hasSupabase = testFile.includes("from '@/lib/supabase'");
  
  // Check for test structure
  const hasDescribe = testFile.includes('describe(');
  const hasIt = testFile.includes('it(');
  const hasExpect = testFile.includes('expect(');
  
  // Check for required test suites
  const hasTableExistence = testFile.includes('Table Existence');
  const hasUsersSchema = testFile.includes('Users Table Schema');
  const hasFilesSchema = testFile.includes('Files Table Schema');
  const hasPermissionsSchema = testFile.includes('File Permissions Table Schema');
  const hasChatSchema = testFile.includes('Chat Messages Table Schema');
  const hasLogsSchema = testFile.includes('Security Logs Table Schema');
  const hasForeignKeys = testFile.includes('Foreign Key Constraints');
  const hasIndexes = testFile.includes('Index Effectiveness');
  
  console.log('✓ Test file validation:');
  console.log(`  - Has vitest imports: ${hasVitest ? '✓' : '✗'}`);
  console.log(`  - Has supabase imports: ${hasSupabase ? '✓' : '✗'}`);
  console.log(`  - Has test structure: ${hasDescribe && hasIt && hasExpect ? '✓' : '✗'}`);
  console.log(`  - Has table existence tests: ${hasTableExistence ? '✓' : '✗'}`);
  console.log(`  - Has users schema tests: ${hasUsersSchema ? '✓' : '✗'}`);
  console.log(`  - Has files schema tests: ${hasFilesSchema ? '✓' : '✗'}`);
  console.log(`  - Has permissions schema tests: ${hasPermissionsSchema ? '✓' : '✗'}`);
  console.log(`  - Has chat schema tests: ${hasChatSchema ? '✓' : '✗'}`);
  console.log(`  - Has logs schema tests: ${hasLogsSchema ? '✓' : '✗'}`);
  console.log(`  - Has foreign key tests: ${hasForeignKeys ? '✓' : '✗'}`);
  console.log(`  - Has index tests: ${hasIndexes ? '✓' : '✗'}`);
  
  const allChecks = hasVitest && hasSupabase && hasDescribe && hasIt && hasExpect &&
                    hasTableExistence && hasUsersSchema && hasFilesSchema &&
                    hasPermissionsSchema && hasChatSchema && hasLogsSchema &&
                    hasForeignKeys && hasIndexes;
  
  if (allChecks) {
    console.log('\n✓ All validation checks passed!');
    console.log('\nTest file structure:');
    
    // Count test cases
    const testCases = (testFile.match(/it\(/g) || []).length;
    const testSuites = (testFile.match(/describe\(/g) || []).length;
    
    console.log(`  - Test suites: ${testSuites}`);
    console.log(`  - Test cases: ${testCases}`);
    
    process.exit(0);
  } else {
    console.log('\n✗ Some validation checks failed');
    process.exit(1);
  }
} catch (error) {
  console.error('✗ Error validating test file:', error.message);
  process.exit(1);
}
