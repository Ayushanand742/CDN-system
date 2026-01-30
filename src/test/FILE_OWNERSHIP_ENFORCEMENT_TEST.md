# File Ownership Enforcement Property Test

## Overview

This document describes the property-based test for **Property 7: File Ownership Enforcement on Insert**, which validates **Requirement 3.3** of the Supabase Backend Integration specification.

## Property Definition

**Property 7**: For any file insert operation, the operation should succeed only if the owner_id field matches the authenticated user's ID.

**Validates**: Requirement 3.3 - "WHEN RLS is enabled on the files table, THE Database_Schema SHALL allow users to insert files only with themselves as the owner"

## Test File

`src/test/fileOwnershipEnforcement.property.test.ts`

## Test Coverage

The test suite includes three comprehensive property-based tests:

### Test 1: Basic Ownership Enforcement
**Test Name**: `should allow file insert only with correct owner_id matching authenticated user`

**What it tests**:
1. Users can successfully insert files with themselves as the owner
2. Users CANNOT insert files with another user as the owner (RLS policy blocks it)
3. The RLS policy "Users can insert own files" is properly enforced
4. This property holds across 100 iterations with randomized data

**Test Strategy**:
- Create two test users (user1 and user2)
- Sign in as user1
- Attempt to insert a file with user1 as owner (should succeed)
- Attempt to insert a file with user2 as owner (should fail)
- Verify the correct file was created and the incorrect one was blocked

**Iterations**: 100 runs with randomized:
- Email addresses
- Passwords
- Full names
- File names
- File sizes
- MIME types

### Test 2: Unauthenticated Access Prevention
**Test Name**: `should block file insert when user is not authenticated`

**What it tests**:
1. Without authentication, file insert operations fail
2. RLS policies require authentication for any file operations

**Test Strategy**:
- Ensure user is signed out
- Attempt to insert a file with a fake owner_id
- Verify the insert is blocked

**Iterations**: 100 runs with randomized file data

### Test 3: Multiple File Inserts
**Test Name**: `should allow multiple file inserts with correct owner_id`

**What it tests**:
1. A user can insert multiple files with themselves as owner
2. All inserts succeed when owner_id matches authenticated user
3. The RLS policy doesn't have any unexpected limitations

**Test Strategy**:
- Create a user and sign in
- Insert 2-5 files with correct owner_id
- Verify all inserts succeed

**Iterations**: 50 runs (fewer because each run inserts multiple files)

## Running the Tests

### Run all property tests:
```bash
npm test -- fileOwnershipEnforcement
```

### Run with UI:
```bash
npm run test:ui
```

### Run in CI/CD:
```bash
npm run test:run -- fileOwnershipEnforcement
```

## Test Configuration

- **Test Framework**: Vitest
- **Property Testing Library**: fast-check
- **Test Timeout**: 600 seconds (10 minutes) per test
- **Total Iterations**: 250 (100 + 100 + 50)
- **Environment**: jsdom with Supabase test project

## Prerequisites

1. Supabase test project configured with:
   - RLS enabled on files table
   - Policy: "Users can insert own files" with `WITH CHECK (owner_id = auth.uid())`
   - Users table with proper schema
   - Files table with proper schema

2. Environment variables:
   - `VITE_SUPABASE_URL`: Supabase project URL
   - `VITE_SUPABASE_ANON_KEY`: Supabase anonymous key

3. Dependencies installed:
   - `vitest`
   - `fast-check`
   - `@supabase/supabase-js`

## Test Data Generators

The test uses smart generators (arbitraries) to create realistic test data:

- **emailArbitrary**: Generates valid email addresses with common domains
- **passwordArbitrary**: Generates passwords 8-20 characters long
- **fullNameArbitrary**: Generates realistic full names (First Last)
- **fileNameArbitrary**: Generates valid file names with common extensions
- **fileSizeArbitrary**: Generates file sizes from 100 bytes to 10MB
- **mimeTypeArbitrary**: Generates common MIME types (text, PDF, images, documents)

## Cleanup Strategy

After each test:
1. Delete all created files from the files table
2. Delete all created users from the users table
3. Sign out from Supabase
4. Clear cleanup tracking arrays

This ensures test isolation and prevents data accumulation.

## Expected Behavior

### Successful Insert (Correct Owner)
```typescript
// User1 is authenticated
const result = await supabase.from('files').insert({
  owner_id: user1.id, // Matches authenticated user
  // ... other fields
});
// Result: Success, file created
```

### Failed Insert (Wrong Owner)
```typescript
// User1 is authenticated
const result = await supabase.from('files').insert({
  owner_id: user2.id, // Does NOT match authenticated user
  // ... other fields
});
// Result: Error, RLS policy blocks insert
```

### Failed Insert (No Authentication)
```typescript
// No user authenticated
const result = await supabase.from('files').insert({
  owner_id: someUserId,
  // ... other fields
});
// Result: Error, RLS requires authentication
```

## RLS Policy Verification

The test verifies the following RLS policy is working correctly:

```sql
CREATE POLICY "Users can insert own files"
  ON files FOR INSERT
  WITH CHECK (owner_id = auth.uid());
```

This policy ensures that:
- Only authenticated users can insert files
- The `owner_id` must match the authenticated user's ID
- Attempts to insert files with a different `owner_id` are blocked

## Troubleshooting

### Rate Limiting
If you encounter rate limiting errors, the test automatically skips those iterations. Consider:
- Using a dedicated test Supabase project
- Reducing the number of iterations
- Adding delays between test runs

### Cleanup Failures
If cleanup fails, manually clean the test database:
```sql
DELETE FROM files WHERE storage_path LIKE '%/test-%';
DELETE FROM users WHERE email LIKE '%@test.com';
```

### Test Timeouts
If tests timeout:
- Check Supabase project connectivity
- Verify RLS policies are configured correctly
- Increase timeout in vite.config.ts

## Success Criteria

The test passes when:
1. All 100 iterations of the basic ownership test pass
2. All 100 iterations of the unauthenticated test pass
3. All 50 iterations of the multiple insert test pass
4. No false positives (correct inserts blocked)
5. No false negatives (incorrect inserts allowed)
6. All cleanup operations succeed

## Related Files

- **Spec**: `.kiro/specs/supabase-backend-integration/requirements.md`
- **Design**: `.kiro/specs/supabase-backend-integration/design.md`
- **Tasks**: `.kiro/specs/supabase-backend-integration/tasks.md`
- **RLS Policies**: `supabase/migrations/003_rls_policies.sql`

## Task Reference

This test implements **Task 16.3** from the implementation plan:
- Write property test for file ownership enforcement
- Property 7: File Ownership Enforcement on Insert
- Validates: Requirement 3.3
