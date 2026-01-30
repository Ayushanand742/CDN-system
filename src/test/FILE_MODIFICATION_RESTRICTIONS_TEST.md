# File Modification Restrictions Property Test

## Overview

This document describes the property-based tests for file modification restrictions (Property 8) in the Supabase backend integration.

## Test File

`src/test/fileModificationRestrictions.property.test.ts`

## Property Being Tested

**Property 8: File Modification Restricted to Owner**

For any file update or delete operation, the operation should succeed only if the authenticated user is the file owner OR has admin role.

**Validates: Requirement 3.4**

## Test Coverage

The test file includes 4 comprehensive property-based tests:

### Test 1: File Update Restrictions
**Test Name:** `should allow file update only by the file owner`

**What it tests:**
- File owners can successfully update their own files
- Non-owners CANNOT update files they don't own (RLS policy blocks it)
- The RLS policy "Users can update own files" is properly enforced
- Runs 100 iterations with randomized data

**Test Strategy:**
1. Create two test users (owner and non-owner)
2. Sign in as owner and create a file
3. Attempt to update the file as owner (should succeed)
4. Sign in as non-owner and attempt to update the file (should fail)
5. Verify the correct updates were applied and incorrect ones were blocked

### Test 2: File Delete Restrictions
**Test Name:** `should allow file delete only by the file owner`

**What it tests:**
- File owners can successfully delete their own files
- Non-owners CANNOT delete files they don't own (RLS policy blocks it)
- The RLS policy "Users can delete own files" is properly enforced
- Runs 100 iterations with randomized data

**Test Strategy:**
1. Create two test users (owner and non-owner)
2. Sign in as owner and create a file
3. Sign in as non-owner and attempt to delete the file (should fail)
4. Verify the file still exists
5. Sign in as owner and delete the file (should succeed)
6. Verify the file no longer exists

### Test 3: Admin File Modification Privileges
**Test Name:** `should allow admin users to update and delete any file`

**What it tests:**
- Admin users can update files they don't own
- Admin users can delete files they don't own
- The RLS policy "Admins can delete all files" is properly enforced
- Runs 100 iterations with randomized data

**Test Strategy:**
1. Create a regular user (file owner)
2. Create an admin user
3. Sign in as owner and create a file
4. Sign in as admin and attempt to update the file (should succeed)
5. Sign in as admin and attempt to delete the file (should succeed)
6. Verify the operations succeeded

### Test 4: Unauthenticated Modification Restrictions
**Test Name:** `should block file update and delete when user is not authenticated`

**What it tests:**
- Without authentication, file update operations fail
- Without authentication, file delete operations fail
- RLS policies require authentication for any file modification operations
- Runs 100 iterations with randomized data

**Test Strategy:**
1. Create owner user and file
2. Sign out and attempt to update the file (should fail)
3. Attempt to delete the file (should fail)
4. Verify the file still exists with original data

## Test Configuration

- **Framework:** Vitest with fast-check
- **Iterations:** 100 runs per test (as specified in design document)
- **Timeout:** 600 seconds (10 minutes) per test
- **Cleanup:** Automatic cleanup of test resources after each test

## Data Generators

The tests use fast-check arbitraries to generate randomized test data:

- `emailArbitrary`: Valid email addresses
- `passwordArbitrary`: Valid passwords (8-20 characters)
- `fullNameArbitrary`: Valid full names (First Last format)
- `fileNameArbitrary`: Valid file names with extensions
- `fileSizeArbitrary`: File sizes (100 bytes to 10MB)
- `mimeTypeArbitrary`: Common MIME types

## Running the Tests

To run these property-based tests:

```bash
# Run all tests
npm run test:run

# Run only file modification restriction tests
npm run test:run fileModificationRestrictions

# Run with UI
npm run test:ui
```

**Note:** These tests require:
1. A configured Supabase test project
2. RLS policies properly set up
3. Environment variables configured (VITE_SUPABASE_URL, VITE_SUPABASE_ANON_KEY)

## Expected Behavior

All tests should pass, demonstrating that:
1. File owners have full control over their files (update and delete)
2. Non-owners cannot modify files they don't own
3. Admin users can modify any file regardless of ownership
4. Unauthenticated users cannot modify any files
5. RLS policies are properly enforced across 100 iterations with randomized data

## Validation

The test file has been validated:
- ✅ No TypeScript compilation errors
- ✅ Follows existing test patterns in the codebase
- ✅ Includes proper cleanup mechanisms
- ✅ Uses appropriate timeouts for property-based testing
- ✅ Includes comprehensive documentation
- ✅ Tests all aspects of Property 8 from the design document
