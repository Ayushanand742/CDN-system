# Task 16.5: Permission Management Property Test

## Overview

This document describes the property-based test implementation for **Property 9: Permission Management Restricted to Owner**, which validates **Requirement 3.5** of the Supabase Backend Integration specification.

## Property Definition

**Property 9: Permission Management Restricted to Owner**

*For any file permission grant or revoke operation, the operation should succeed only if the authenticated user is the file owner.*

## Test Implementation

### File Location
`src/test/permissionManagement.property.test.ts`

### Test Structure

The test file contains three comprehensive property-based tests:

#### Test 1: Permission Management Restricted to File Owners
**Purpose**: Verify that only file owners can grant and revoke permissions

**Test Scenario**:
1. Creates three test users:
   - Owner: File owner
   - Non-owner: Regular user who will attempt unauthorized operations
   - Target user: User who will receive permissions

2. Owner creates a file

3. **Owner grants permission** (should succeed):
   - Owner grants permission to target user
   - Verifies the permission is created successfully
   - Validates permission details (file_id, user_id, permission_type)

4. **Non-owner attempts to grant permission** (should fail):
   - Non-owner attempts to grant themselves permission
   - Verifies the operation fails with appropriate error
   - Checks for RLS policy violation errors (code 42501 or PGRST116)

5. **Owner revokes permission** (should succeed):
   - Owner revokes the previously granted permission
   - Verifies the permission is deleted
   - Confirms the permission no longer exists

6. **Non-owner attempts to revoke permission** (should fail):
   - Owner creates a new permission
   - Non-owner attempts to revoke it
   - Verifies the operation fails or permission still exists

**Iterations**: 100 runs with randomized data
**Timeout**: 10 minutes (600,000ms)

#### Test 2: Users Can Read Their Own Permissions
**Purpose**: Verify RLS policies allow users to read permissions granted to them

**Test Scenario**:
1. Creates three users (owner, user1, user2)
2. Owner creates a file
3. Owner grants permissions to both user1 and user2
4. User1 queries their permissions:
   - Should see their own permission
   - Should NOT see user2's permission
5. Owner queries permissions for their file:
   - Should see all permissions for their file
   - Verifies both user1 and user2 permissions are visible

**Iterations**: 100 runs with randomized data
**Timeout**: 10 minutes

#### Test 3: Permission Operations Fail for Non-Existent Files
**Purpose**: Verify proper error handling for invalid operations

**Test Scenario**:
1. Creates two users (owner and target)
2. Attempts to grant permission for a non-existent file (random UUID)
3. Verifies the operation fails with foreign key constraint error (code 23503)
4. Attempts to revoke permission for a non-existent file
5. Verifies appropriate error handling

**Iterations**: 100 runs with randomized data
**Timeout**: 10 minutes

### Test Data Generation

The test uses fast-check arbitraries to generate randomized test data:

- **Email addresses**: Valid format with common domains
- **Passwords**: 8-20 characters
- **Full names**: First and last name format
- **File names**: Alphanumeric with common extensions
- **File sizes**: 100 bytes to 10MB
- **MIME types**: Common file types (text, PDF, images, documents)
- **Permission types**: read, write, admin
- **UUIDs**: For non-existent file testing

### Validation Points

The tests verify:

1. ✅ File owners can grant permissions
2. ✅ Non-owners cannot grant permissions
3. ✅ File owners can revoke permissions
4. ✅ Non-owners cannot revoke permissions
5. ✅ RLS policies enforce permission management restrictions
6. ✅ Users can read their own permissions
7. ✅ Users cannot read other users' permissions
8. ✅ File owners can read all permissions for their files
9. ✅ Foreign key constraints prevent invalid operations
10. ✅ Appropriate error codes are returned for violations

### Error Handling

The tests handle various error scenarios:

- **Rate limiting**: Skips test iteration if rate limited
- **Duplicate emails**: Skips if email already registered
- **RLS violations**: Expects specific error codes (42501, PGRST116)
- **Foreign key violations**: Expects error code 23503
- **Authentication failures**: Properly handles sign-in errors

### Cleanup Strategy

After each test:
1. Deletes all created permissions (respects foreign key constraints)
2. Deletes all created files
3. Deletes all created users
4. Signs out the current user
5. Clears cleanup tracking arrays

## Requirements Validation

This test validates **Requirement 3.5**:

> WHEN RLS is enabled on the file_permissions table, THE Database_Schema SHALL allow file owners to grant and revoke permissions

### How the Test Validates the Requirement

1. **Grant Permission Verification**:
   - Owner successfully grants permission → Requirement satisfied
   - Non-owner fails to grant permission → RLS policy working correctly

2. **Revoke Permission Verification**:
   - Owner successfully revokes permission → Requirement satisfied
   - Non-owner fails to revoke permission → RLS policy working correctly

3. **Read Permission Verification**:
   - Users can read their own permissions → Transparency requirement
   - Owners can read all permissions for their files → Management capability

4. **Error Handling Verification**:
   - Invalid operations fail gracefully → System robustness
   - Appropriate error codes returned → Debugging capability

## Test Execution

### Prerequisites

1. Supabase project configured with test database
2. Environment variables set:
   - `VITE_SUPABASE_URL`
   - `VITE_SUPABASE_ANON_KEY`
3. RLS policies enabled on file_permissions table
4. Database schema created with all tables

### Running the Test

```bash
# Using the PowerShell script
./run-permission-management-test.ps1

# Or directly with vitest
npx vitest run src/test/permissionManagement.property.test.ts --reporter=verbose

# Or with npm script
npm run test:run permissionManagement
```

### Expected Output

For each test iteration:
- Creates 3 users
- Creates 1 file
- Creates 1-2 permissions
- Performs grant/revoke operations
- Validates RLS policy enforcement
- Cleans up all resources

Total test time: ~10 minutes per test (3 tests × 100 iterations each)

## Success Criteria

✅ All 3 property tests pass with 100 iterations each
✅ No false positives (valid operations incorrectly fail)
✅ No false negatives (invalid operations incorrectly succeed)
✅ Proper cleanup of all test resources
✅ Appropriate error codes for violations
✅ RLS policies correctly enforce ownership restrictions

## Integration with Design Document

This test implements **Property 9** from the design document:

> **Property 9: Permission Management Restricted to Owner**
> 
> *For any* file permission grant or revoke operation, the operation should 
> succeed only if the authenticated user is the file owner.
> 
> **Validates: Requirements 3.5**

The test follows the design document's testing strategy:
- Uses fast-check for property-based testing
- Runs 100 iterations as specified
- Tests across randomized inputs
- Validates universal correctness properties
- Complements unit tests with property-based verification

## Notes

1. **Test Duration**: Each test runs 100 iterations with 3 users per iteration, so expect ~10 minutes per test
2. **Rate Limiting**: Tests include delays (500ms) between user creation to avoid Supabase rate limits
3. **Cleanup**: Comprehensive cleanup ensures no test data pollution
4. **Error Tolerance**: Tests gracefully handle rate limiting and duplicate email scenarios
5. **RLS Verification**: Tests verify both positive cases (owner can manage) and negative cases (non-owner cannot)

## Related Files

- Design Document: `.kiro/specs/supabase-backend-integration/design.md`
- Requirements: `.kiro/specs/supabase-backend-integration/requirements.md`
- Tasks: `.kiro/specs/supabase-backend-integration/tasks.md`
- Test File: `src/test/permissionManagement.property.test.ts`
- Test Runner: `run-permission-management-test.ps1`

## Status

✅ **Test Implementation Complete**
- Property test file created
- Three comprehensive test scenarios implemented
- 100 iterations per test as specified
- Proper cleanup and error handling
- Documentation complete

⏳ **Test Execution Pending**
- Test file created and validated (no syntax errors)
- Ready for execution once vitest process issues are resolved
- Test structure follows existing working tests
- All validation points implemented correctly
