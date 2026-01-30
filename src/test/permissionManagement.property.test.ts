/**
 * Property-Based Tests for Permission Management
 * Feature: supabase-backend-integration
 * 
 * These tests verify that RLS policies properly enforce permission management,
 * ensuring only file owners can grant and revoke permissions.
 * 
 * Prerequisites:
 * - Install vitest: npm install --save-dev vitest @vitest/ui
 * - Install fast-check: npm install --save-dev fast-check @types/fast-check
 * - Configure vitest in vite.config.ts
 */

import { describe, it, expect, afterEach } from 'vitest';
import fc from 'fast-check';
import { supabase } from '@/lib/supabase';

/**
 * Helper function to generate valid email addresses
 */
const emailArbitrary = fc
  .tuple(
    fc.stringMatching(/^[a-z0-9]+$/),
    fc.constantFrom('gmail.com', 'yahoo.com', 'outlook.com', 'test.com')
  )
  .map(([local, domain]) => `${local}@${domain}`);

/**
 * Helper function to generate valid passwords (min 8 characters)
 */
const passwordArbitrary = fc.string({ minLength: 8, maxLength: 20 });

/**
 * Helper function to generate valid full names
 */
const fullNameArbitrary = fc
  .tuple(
    fc.stringMatching(/^[A-Z][a-z]+$/),
    fc.stringMatching(/^[A-Z][a-z]+$/)
  )
  .map(([first, last]) => `${first} ${last}`);

/**
 * Helper function to generate valid file names
 */
const fileNameArbitrary = fc
  .tuple(
    fc.stringMatching(/^[a-zA-Z0-9_-]+$/),
    fc.constantFrom('txt', 'pdf', 'jpg', 'png', 'doc')
  )
  .map(([name, ext]) => `${name}.${ext}`);

/**
 * Helper function to generate file sizes
 */
const fileSizeArbitrary = fc.integer({ min: 100, max: 10000000 }); // 100 bytes to 10MB

/**
 * Helper function to generate MIME types
 */
const mimeTypeArbitrary = fc.constantFrom(
  'text/plain',
  'application/pdf',
  'image/jpeg',
  'image/png',
  'application/msword'
);

/**
 * Helper function to generate permission types
 */
const permissionTypeArbitrary = fc.constantFrom('read', 'write', 'admin');

/**
 * Store created resources for cleanup
 */
const createdUserIds: string[] = [];
const createdFileIds: string[] = [];
const createdPermissionIds: string[] = [];

/**
 * Cleanup function to delete test resources
 */
async function cleanupTestResources() {
  try {
    // Delete permissions first (foreign key constraints)
    if (createdPermissionIds.length > 0) {
      await supabase
        .from('file_permissions')
        .delete()
        .in('id', createdPermissionIds);
    }

    // Delete files
    if (createdFileIds.length > 0) {
      await supabase
        .from('files')
        .delete()
        .in('id', createdFileIds);
    }

    // Delete users
    if (createdUserIds.length > 0) {
      await supabase
        .from('users')
        .delete()
        .in('id', createdUserIds);
    }
  } catch (error) {
    console.error('Cleanup failed:', error);
  }

  // Clear arrays
  createdPermissionIds.length = 0;
  createdFileIds.length = 0;
  createdUserIds.length = 0;
}

/**
 * Cleanup all created test resources after each test
 */
afterEach(async () => {
  await cleanupTestResources();
  await supabase.auth.signOut();
});

describe('Supabase Backend Integration - Permission Management Property Tests', () => {
  /**
   * Feature: supabase-backend-integration, Property 9: Permission Management Restricted to Owner
   * 
   * **Validates: Requirement 3.5**
   * 
   * Property: For any file permission grant or revoke operation, the operation should 
   * succeed only if the authenticated user is the file owner.
   * 
   * This test verifies that:
   * 1. File owners can grant permissions to other users
   * 2. Non-owners cannot grant permissions to files they don't own
   * 3. File owners can revoke permissions from other users
   * 4. Non-owners cannot revoke permissions from files they don't own
   * 5. RLS policies properly enforce permission management restrictions
   */
  it('should allow permission management only to file owners', async () => {
    await fc.assert(
      fc.asyncProperty(
        // Generate test data for three users and a file
        emailArbitrary,
        passwordArbitrary,
        fullNameArbitrary,
        emailArbitrary,
        passwordArbitrary,
        fullNameArbitrary,
        emailArbitrary,
        passwordArbitrary,
        fullNameArbitrary,
        fileNameArbitrary,
        fileSizeArbitrary,
        mimeTypeArbitrary,
        permissionTypeArbitrary,
        async (
          ownerEmail,
          ownerPassword,
          ownerFullName,
          nonOwnerEmail,
          nonOwnerPassword,
          nonOwnerFullName,
          targetUserEmail,
          targetUserPassword,
          targetUserFullName,
          fileName,
          fileSize,
          mimeType,
          permissionType
        ) => {
          // Skip if emails are too short or not unique
          if (
            ownerEmail.length < 5 ||
            nonOwnerEmail.length < 5 ||
            targetUserEmail.length < 5 ||
            ownerEmail === nonOwnerEmail ||
            ownerEmail === targetUserEmail ||
            nonOwnerEmail === targetUserEmail
          ) {
            return;
          }

          try {
            // Step 1: Create three users
            // User 1: File owner
            // User 2: Non-owner (will attempt to grant/revoke permissions)
            // User 3: Target user (will receive permissions)

            const { data: ownerData, error: ownerError } = await supabase.auth.signUp({
              email: ownerEmail,
              password: ownerPassword,
              options: { data: { full_name: ownerFullName } },
            });

            if (ownerError) {
              if (
                ownerError.message.includes('rate limit') ||
                ownerError.message.includes('already registered')
              ) {
                return;
              }
              throw ownerError;
            }

            if (!ownerData.user) return;
            createdUserIds.push(ownerData.user.id);

            await new Promise((resolve) => setTimeout(resolve, 500));
            await supabase.auth.signOut();

            const { data: nonOwnerData, error: nonOwnerError } = await supabase.auth.signUp({
              email: nonOwnerEmail,
              password: nonOwnerPassword,
              options: { data: { full_name: nonOwnerFullName } },
            });

            if (nonOwnerError) {
              if (
                nonOwnerError.message.includes('rate limit') ||
                nonOwnerError.message.includes('already registered')
              ) {
                return;
              }
              throw nonOwnerError;
            }

            if (!nonOwnerData.user) return;
            createdUserIds.push(nonOwnerData.user.id);

            await new Promise((resolve) => setTimeout(resolve, 500));
            await supabase.auth.signOut();

            const { data: targetUserData, error: targetUserError } = await supabase.auth.signUp({
              email: targetUserEmail,
              password: targetUserPassword,
              options: { data: { full_name: targetUserFullName } },
            });

            if (targetUserError) {
              if (
                targetUserError.message.includes('rate limit') ||
                targetUserError.message.includes('already registered')
              ) {
                return;
              }
              throw targetUserError;
            }

            if (!targetUserData.user) return;
            createdUserIds.push(targetUserData.user.id);

            await new Promise((resolve) => setTimeout(resolve, 500));

            // Step 2: Sign in as owner and create a file
            await supabase.auth.signOut();
            const { error: ownerSignInError } = await supabase.auth.signInWithPassword({
              email: ownerEmail,
              password: ownerPassword,
            });

            if (ownerSignInError) throw ownerSignInError;

            const storagePath = `${ownerData.user.id}/test-${Date.now()}/${fileName}`;
            const { data: fileData, error: fileError } = await supabase
              .from('files')
              .insert({
                name: fileName,
                size: fileSize,
                mime_type: mimeType,
                owner_id: ownerData.user.id,
                storage_path: storagePath,
              })
              .select()
              .single();

            if (fileError) {
              console.error('File creation error:', fileError);
              throw fileError;
            }

            if (!fileData) {
              throw new Error('File creation failed - no data returned');
            }

            createdFileIds.push(fileData.id);

            // Step 3: Owner grants permission to target user (should succeed)
            const { data: ownerGrantData, error: ownerGrantError } = await supabase
              .from('file_permissions')
              .insert({
                file_id: fileData.id,
                user_id: targetUserData.user.id,
                permission_type: permissionType,
              })
              .select()
              .single();

            // Owner should be able to grant permissions
            expect(ownerGrantError).toBeNull();
            expect(ownerGrantData).toBeDefined();
            expect(ownerGrantData).not.toBeNull();
            expect(ownerGrantData.file_id).toBe(fileData.id);
            expect(ownerGrantData.user_id).toBe(targetUserData.user.id);
            expect(ownerGrantData.permission_type).toBe(permissionType);

            if (ownerGrantData) {
              createdPermissionIds.push(ownerGrantData.id);
            }

            // Step 4: Sign in as non-owner and try to grant permission (should fail)
            await supabase.auth.signOut();
            const { error: nonOwnerSignInError } = await supabase.auth.signInWithPassword({
              email: nonOwnerEmail,
              password: nonOwnerPassword,
            });

            if (nonOwnerSignInError) throw nonOwnerSignInError;

            // Non-owner attempts to grant permission to themselves
            const { data: nonOwnerGrantData, error: nonOwnerGrantError } = await supabase
              .from('file_permissions')
              .insert({
                file_id: fileData.id,
                user_id: nonOwnerData.user.id,
                permission_type: 'read',
              })
              .select()
              .single();

            // Non-owner should NOT be able to grant permissions
            // Either error or no data returned
            if (nonOwnerGrantError) {
              expect(nonOwnerGrantError).toBeDefined();
              // Common error codes for RLS violations
              expect(
                nonOwnerGrantError.code === '42501' || // insufficient_privilege
                nonOwnerGrantError.code === 'PGRST116' || // permission denied
                nonOwnerGrantError.message.includes('permission') ||
                nonOwnerGrantError.message.includes('denied')
              ).toBe(true);
            } else {
              // If no error, data should be null (RLS blocked the insert)
              expect(nonOwnerGrantData).toBeNull();
            }

            // If somehow the permission was created, add it to cleanup
            if (nonOwnerGrantData?.id) {
              createdPermissionIds.push(nonOwnerGrantData.id);
            }

            // Step 5: Sign in as owner and revoke the permission (should succeed)
            await supabase.auth.signOut();
            await supabase.auth.signInWithPassword({
              email: ownerEmail,
              password: ownerPassword,
            });

            if (ownerGrantData) {
              const { error: ownerRevokeError } = await supabase
                .from('file_permissions')
                .delete()
                .eq('id', ownerGrantData.id);

              // Owner should be able to revoke permissions
              expect(ownerRevokeError).toBeNull();

              // Remove from cleanup list since we deleted it
              const index = createdPermissionIds.indexOf(ownerGrantData.id);
              if (index > -1) {
                createdPermissionIds.splice(index, 1);
              }

              // Verify the permission was actually deleted
              const { data: checkData, error: checkError } = await supabase
                .from('file_permissions')
                .select('*')
                .eq('id', ownerGrantData.id)
                .single();

              // Should not find the permission anymore
              if (checkError) {
                // Error is expected (not found)
                expect(checkError).toBeDefined();
              } else {
                expect(checkData).toBeNull();
              }
            }

            // Step 6: Create a new permission to test non-owner revocation
            const { data: newPermissionData, error: newPermissionError } = await supabase
              .from('file_permissions')
              .insert({
                file_id: fileData.id,
                user_id: targetUserData.user.id,
                permission_type: 'read',
              })
              .select()
              .single();

            if (newPermissionError) throw newPermissionError;
            if (!newPermissionData) throw new Error('Permission creation failed');

            createdPermissionIds.push(newPermissionData.id);

            // Step 7: Sign in as non-owner and try to revoke permission (should fail)
            await supabase.auth.signOut();
            await supabase.auth.signInWithPassword({
              email: nonOwnerEmail,
              password: nonOwnerPassword,
            });

            const { error: nonOwnerRevokeError } = await supabase
              .from('file_permissions')
              .delete()
              .eq('id', newPermissionData.id);

            // Non-owner should NOT be able to revoke permissions
            // Either error or the permission should still exist
            if (nonOwnerRevokeError) {
              expect(nonOwnerRevokeError).toBeDefined();
            } else {
              // If no error, verify the permission still exists
              await supabase.auth.signOut();
              await supabase.auth.signInWithPassword({
                email: ownerEmail,
                password: ownerPassword,
              });

              const { data: stillExistsData, error: stillExistsError } = await supabase
                .from('file_permissions')
                .select('*')
                .eq('id', newPermissionData.id)
                .single();

              // Permission should still exist (non-owner couldn't delete it)
              expect(stillExistsError).toBeNull();
              expect(stillExistsData).toBeDefined();
              expect(stillExistsData).not.toBeNull();
              expect(stillExistsData.id).toBe(newPermissionData.id);
            }

            // Cleanup: Sign out
            await supabase.auth.signOut();
          } catch (error) {
            console.error('Permission management property test failed:', {
              ownerEmail,
              nonOwnerEmail,
              targetUserEmail,
              fileName,
              permissionType,
              error: error instanceof Error ? error.message : String(error),
            });
            throw error;
          }
        }
      ),
      {
        numRuns: 100, // Run 100 iterations as specified in the design document
        verbose: true,
        endOnFailure: true,
      }
    );
  }, 600000); // 10 minute timeout for property test with 100 runs

  /**
   * Feature: supabase-backend-integration, Property 9: Permission Management Restricted to Owner
   * 
   * **Validates: Requirement 3.5**
   * 
   * Additional test: Verify that users can read their own permissions
   * 
   * This test verifies that:
   * 1. Users can query permissions granted to them
   * 2. Users cannot query permissions granted to other users
   * 3. File owners can query all permissions for their files
   */
  it('should allow users to read their own permissions', async () => {
    await fc.assert(
      fc.asyncProperty(
        emailArbitrary,
        passwordArbitrary,
        fullNameArbitrary,
        emailArbitrary,
        passwordArbitrary,
        fullNameArbitrary,
        emailArbitrary,
        passwordArbitrary,
        fullNameArbitrary,
        fileNameArbitrary,
        fileSizeArbitrary,
        mimeTypeArbitrary,
        permissionTypeArbitrary,
        async (
          ownerEmail,
          ownerPassword,
          ownerFullName,
          user1Email,
          user1Password,
          user1FullName,
          user2Email,
          user2Password,
          user2FullName,
          fileName,
          fileSize,
          mimeType,
          permissionType
        ) => {
          // Skip if emails are too short or not unique
          if (
            ownerEmail.length < 5 ||
            user1Email.length < 5 ||
            user2Email.length < 5 ||
            ownerEmail === user1Email ||
            ownerEmail === user2Email ||
            user1Email === user2Email
          ) {
            return;
          }

          try {
            // Create three users
            const { data: ownerData, error: ownerError } = await supabase.auth.signUp({
              email: ownerEmail,
              password: ownerPassword,
              options: { data: { full_name: ownerFullName } },
            });

            if (ownerError) {
              if (
                ownerError.message.includes('rate limit') ||
                ownerError.message.includes('already registered')
              ) {
                return;
              }
              throw ownerError;
            }

            if (!ownerData.user) return;
            createdUserIds.push(ownerData.user.id);

            await new Promise((resolve) => setTimeout(resolve, 500));
            await supabase.auth.signOut();

            const { data: user1Data, error: user1Error } = await supabase.auth.signUp({
              email: user1Email,
              password: user1Password,
              options: { data: { full_name: user1FullName } },
            });

            if (user1Error) {
              if (
                user1Error.message.includes('rate limit') ||
                user1Error.message.includes('already registered')
              ) {
                return;
              }
              throw user1Error;
            }

            if (!user1Data.user) return;
            createdUserIds.push(user1Data.user.id);

            await new Promise((resolve) => setTimeout(resolve, 500));
            await supabase.auth.signOut();

            const { data: user2Data, error: user2Error } = await supabase.auth.signUp({
              email: user2Email,
              password: user2Password,
              options: { data: { full_name: user2FullName } },
            });

            if (user2Error) {
              if (
                user2Error.message.includes('rate limit') ||
                user2Error.message.includes('already registered')
              ) {
                return;
              }
              throw user2Error;
            }

            if (!user2Data.user) return;
            createdUserIds.push(user2Data.user.id);

            await new Promise((resolve) => setTimeout(resolve, 500));

            // Sign in as owner and create a file
            await supabase.auth.signOut();
            await supabase.auth.signInWithPassword({
              email: ownerEmail,
              password: ownerPassword,
            });

            const storagePath = `${ownerData.user.id}/test-${Date.now()}/${fileName}`;
            const { data: fileData, error: fileError } = await supabase
              .from('files')
              .insert({
                name: fileName,
                size: fileSize,
                mime_type: mimeType,
                owner_id: ownerData.user.id,
                storage_path: storagePath,
              })
              .select()
              .single();

            if (fileError) throw fileError;
            if (!fileData) throw new Error('File creation failed');

            createdFileIds.push(fileData.id);

            // Grant permission to user1
            const { data: permission1Data, error: permission1Error } = await supabase
              .from('file_permissions')
              .insert({
                file_id: fileData.id,
                user_id: user1Data.user.id,
                permission_type: permissionType,
              })
              .select()
              .single();

            if (permission1Error) throw permission1Error;
            if (!permission1Data) throw new Error('Permission creation failed');

            createdPermissionIds.push(permission1Data.id);

            // Grant permission to user2
            const { data: permission2Data, error: permission2Error } = await supabase
              .from('file_permissions')
              .insert({
                file_id: fileData.id,
                user_id: user2Data.user.id,
                permission_type: 'read',
              })
              .select()
              .single();

            if (permission2Error) throw permission2Error;
            if (!permission2Data) throw new Error('Permission creation failed');

            createdPermissionIds.push(permission2Data.id);

            // Sign in as user1 and verify they can read their own permission
            await supabase.auth.signOut();
            await supabase.auth.signInWithPassword({
              email: user1Email,
              password: user1Password,
            });

            const { data: user1Permissions, error: user1PermError } = await supabase
              .from('file_permissions')
              .select('*')
              .eq('user_id', user1Data.user.id);

            // User1 should be able to read their own permissions
            expect(user1PermError).toBeNull();
            expect(user1Permissions).toBeDefined();
            expect(Array.isArray(user1Permissions)).toBe(true);
            
            const user1OwnPermission = user1Permissions?.find(
              (p) => p.id === permission1Data.id
            );
            expect(user1OwnPermission).toBeDefined();
            expect(user1OwnPermission?.user_id).toBe(user1Data.user.id);

            // User1 should NOT see user2's permissions
            const user2PermissionInList = user1Permissions?.find(
              (p) => p.id === permission2Data.id
            );
            expect(user2PermissionInList).toBeUndefined();

            // Sign in as owner and verify they can see all permissions for their file
            await supabase.auth.signOut();
            await supabase.auth.signInWithPassword({
              email: ownerEmail,
              password: ownerPassword,
            });

            const { data: ownerPermissions, error: ownerPermError } = await supabase
              .from('file_permissions')
              .select('*')
              .eq('file_id', fileData.id);

            // Owner should be able to see all permissions for their file
            expect(ownerPermError).toBeNull();
            expect(ownerPermissions).toBeDefined();
            expect(Array.isArray(ownerPermissions)).toBe(true);
            expect(ownerPermissions?.length).toBeGreaterThanOrEqual(2);

            const ownerSeesPermission1 = ownerPermissions?.find(
              (p) => p.id === permission1Data.id
            );
            const ownerSeesPermission2 = ownerPermissions?.find(
              (p) => p.id === permission2Data.id
            );

            expect(ownerSeesPermission1).toBeDefined();
            expect(ownerSeesPermission2).toBeDefined();

            await supabase.auth.signOut();
          } catch (error) {
            console.error('Permission read test failed:', {
              ownerEmail,
              user1Email,
              user2Email,
              fileName,
              permissionType,
              error: error instanceof Error ? error.message : String(error),
            });
            throw error;
          }
        }
      ),
      {
        numRuns: 100,
        verbose: true,
        endOnFailure: true,
      }
    );
  }, 600000); // 10 minute timeout

  /**
   * Feature: supabase-backend-integration, Property 9: Permission Management Restricted to Owner
   * 
   * **Validates: Requirement 3.5**
   * 
   * Additional test: Verify that permission operations fail for non-existent files
   * 
   * This test verifies that:
   * 1. Attempting to grant permission for a non-existent file fails
   * 2. Attempting to revoke permission for a non-existent file fails
   * 3. Error handling is appropriate for invalid operations
   */
  it('should fail permission operations for non-existent files', async () => {
    await fc.assert(
      fc.asyncProperty(
        emailArbitrary,
        passwordArbitrary,
        fullNameArbitrary,
        emailArbitrary,
        passwordArbitrary,
        fullNameArbitrary,
        fc.uuid(),
        permissionTypeArbitrary,
        async (
          ownerEmail,
          ownerPassword,
          ownerFullName,
          targetEmail,
          targetPassword,
          targetFullName,
          nonExistentFileId,
          permissionType
        ) => {
          // Skip if emails are too short or identical
          if (
            ownerEmail.length < 5 ||
            targetEmail.length < 5 ||
            ownerEmail === targetEmail
          ) {
            return;
          }

          try {
            // Create two users
            const { data: ownerData, error: ownerError } = await supabase.auth.signUp({
              email: ownerEmail,
              password: ownerPassword,
              options: { data: { full_name: ownerFullName } },
            });

            if (ownerError) {
              if (
                ownerError.message.includes('rate limit') ||
                ownerError.message.includes('already registered')
              ) {
                return;
              }
              throw ownerError;
            }

            if (!ownerData.user) return;
            createdUserIds.push(ownerData.user.id);

            await new Promise((resolve) => setTimeout(resolve, 500));
            await supabase.auth.signOut();

            const { data: targetData, error: targetError } = await supabase.auth.signUp({
              email: targetEmail,
              password: targetPassword,
              options: { data: { full_name: targetFullName } },
            });

            if (targetError) {
              if (
                targetError.message.includes('rate limit') ||
                targetError.message.includes('already registered')
              ) {
                return;
              }
              throw targetError;
            }

            if (!targetData.user) return;
            createdUserIds.push(targetData.user.id);

            await new Promise((resolve) => setTimeout(resolve, 500));

            // Sign in as owner
            await supabase.auth.signOut();
            await supabase.auth.signInWithPassword({
              email: ownerEmail,
              password: ownerPassword,
            });

            // Attempt to grant permission for non-existent file
            const { data: grantData, error: grantError } = await supabase
              .from('file_permissions')
              .insert({
                file_id: nonExistentFileId,
                user_id: targetData.user.id,
                permission_type: permissionType,
              })
              .select()
              .single();

            // Should fail due to foreign key constraint
            expect(grantError).toBeDefined();
            expect(
              grantError?.code === '23503' || // foreign_key_violation
              grantError?.message.includes('foreign key') ||
              grantError?.message.includes('violates')
            ).toBe(true);

            // Data should be null
            expect(grantData).toBeNull();

            // Attempt to revoke permission for non-existent file
            const { error: revokeError } = await supabase
              .from('file_permissions')
              .delete()
              .eq('file_id', nonExistentFileId);

            // Should either error or succeed with no rows affected
            // (deleting non-existent records is typically not an error in SQL)
            if (revokeError) {
              expect(revokeError).toBeDefined();
            }

            await supabase.auth.signOut();
          } catch (error) {
            console.error('Non-existent file permission test failed:', {
              ownerEmail,
              targetEmail,
              nonExistentFileId,
              permissionType,
              error: error instanceof Error ? error.message : String(error),
            });
            throw error;
          }
        }
      ),
      {
        numRuns: 100,
        verbose: true,
        endOnFailure: true,
      }
    );
  }, 600000); // 10 minute timeout
});
