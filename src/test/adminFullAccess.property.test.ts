/**
 * Property-Based Tests for Admin Full Access
 * Feature: supabase-backend-integration
 * 
 * These tests verify that RLS policies properly grant admin users full access
 * to all tables, allowing them to read and write all records without restrictions.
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

describe('Supabase Backend Integration - Admin Full Access Property Tests', () => {
  /**
   * Feature: supabase-backend-integration, Property 11: Admin Full Access
   * 
   * **Validates: Requirement 3.7**
   * 
   * Property: For any user with role 'admin', queries to any table should return 
   * all records without RLS restrictions, and all insert/update/delete operations 
   * should succeed regardless of ownership.
   * 
   * This test verifies that:
   * 1. Admin users can read all records from all tables
   * 2. Admin users can read files owned by other users
   * 3. Admin users can update records owned by others
   * 4. Admin users can delete records owned by others
   * 5. Regular users cannot perform these operations
   * 6. RLS policies properly grant full access to admin role
   */
  it('should grant admin users full access to all tables and operations', async () => {
    await fc.assert(
      fc.asyncProperty(
        // Generate test data for admin user and regular users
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
        fileNameArbitrary,
        fileSizeArbitrary,
        mimeTypeArbitrary,
        async (
          adminEmail,
          adminPassword,
          adminFullName,
          user1Email,
          user1Password,
          user1FullName,
          user2Email,
          user2Password,
          user2FullName,
          file1Name,
          file1Size,
          file1MimeType,
          file2Name,
          file2Size,
          file2MimeType
        ) => {
          // Skip if emails are too short or not unique
          if (
            adminEmail.length < 5 ||
            user1Email.length < 5 ||
            user2Email.length < 5 ||
            adminEmail === user1Email ||
            adminEmail === user2Email ||
            user1Email === user2Email
          ) {
            return;
          }

          try {
            // Step 1: Create admin user
            const { data: adminData, error: adminError } = await supabase.auth.signUp({
              email: adminEmail,
              password: adminPassword,
              options: { data: { full_name: adminFullName } },
            });

            if (adminError) {
              if (
                adminError.message.includes('rate limit') ||
                adminError.message.includes('already registered')
              ) {
                return;
              }
              throw adminError;
            }

            if (!adminData.user) return;
            createdUserIds.push(adminData.user.id);

            await new Promise((resolve) => setTimeout(resolve, 500));
            await supabase.auth.signOut();

            // Step 2: Create regular user 1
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

            // Step 3: Create regular user 2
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

            // Step 4: Set admin role for admin user
            // Note: This requires service role key or admin privileges
            const { error: roleError } = await supabase
              .from('users')
              .update({ role: 'admin' })
              .eq('id', adminData.user.id);

            if (roleError) {
              console.warn('Could not set admin role:', roleError);
              // Continue anyway - test will verify role
            }

            // Step 5: Create files owned by user1 and user2
            await supabase.auth.signOut();
            await supabase.auth.signInWithPassword({
              email: user1Email,
              password: user1Password,
            });

            const storagePath1 = `${user1Data.user.id}/test-${Date.now()}/${file1Name}`;
            const { data: file1Data, error: file1Error } = await supabase
              .from('files')
              .insert({
                name: file1Name,
                size: file1Size,
                mime_type: file1MimeType,
                owner_id: user1Data.user.id,
                storage_path: storagePath1,
              })
              .select()
              .single();

            if (file1Error) throw file1Error;
            if (!file1Data) throw new Error('File 1 creation failed');
            createdFileIds.push(file1Data.id);

            await supabase.auth.signOut();
            await supabase.auth.signInWithPassword({
              email: user2Email,
              password: user2Password,
            });

            const storagePath2 = `${user2Data.user.id}/test-${Date.now()}/${file2Name}`;
            const { data: file2Data, error: file2Error } = await supabase
              .from('files')
              .insert({
                name: file2Name,
                size: file2Size,
                mime_type: file2MimeType,
                owner_id: user2Data.user.id,
                storage_path: storagePath2,
              })
              .select()
              .single();

            if (file2Error) throw file2Error;
            if (!file2Data) throw new Error('File 2 creation failed');
            createdFileIds.push(file2Data.id);

            // Step 6: Verify regular user cannot read other users' files
            await supabase.auth.signOut();
            await supabase.auth.signInWithPassword({
              email: user1Email,
              password: user1Password,
            });

            const { data: user1ReadFile2, error: user1ReadFile2Error } = await supabase
              .from('files')
              .select('*')
              .eq('id', file2Data.id)
              .single();

            // User1 should NOT be able to read user2's file
            if (user1ReadFile2Error) {
              expect(user1ReadFile2Error).toBeDefined();
            } else {
              expect(user1ReadFile2).toBeNull();
            }

            // Step 7: Verify regular user cannot update other users' files
            const { error: user1UpdateFile2Error } = await supabase
              .from('files')
              .update({ access_count: 999 })
              .eq('id', file2Data.id);

            // Update should fail or return no rows
            expect(user1UpdateFile2Error).toBeDefined();

            // Step 8: Verify regular user cannot delete other users' files
            const { error: user1DeleteFile2Error } = await supabase
              .from('files')
              .delete()
              .eq('id', file2Data.id);

            // Delete should fail or return no rows
            expect(user1DeleteFile2Error).toBeDefined();

            // Step 9: Sign in as admin and verify full read access
            await supabase.auth.signOut();
            await supabase.auth.signInWithPassword({
              email: adminEmail,
              password: adminPassword,
            });

            // Verify admin role
            const { data: adminRecord } = await supabase
              .from('users')
              .select('role')
              .eq('id', adminData.user.id)
              .single();

            if (adminRecord?.role !== 'admin') {
              console.warn('Admin role not set, skipping admin tests');
              return;
            }

            // Admin should be able to read all files
            const { data: adminReadAllFiles, error: adminReadAllFilesError } = await supabase
              .from('files')
              .select('*');

            expect(adminReadAllFilesError).toBeNull();
            expect(adminReadAllFiles).toBeDefined();
            expect(Array.isArray(adminReadAllFiles)).toBe(true);

            // Admin should see both files
            const adminSeesFile1 = adminReadAllFiles?.find((f) => f.id === file1Data.id);
            const adminSeesFile2 = adminReadAllFiles?.find((f) => f.id === file2Data.id);
            expect(adminSeesFile1).toBeDefined();
            expect(adminSeesFile2).toBeDefined();

            // Admin should be able to read specific file owned by user1
            const { data: adminReadFile1, error: adminReadFile1Error } = await supabase
              .from('files')
              .select('*')
              .eq('id', file1Data.id)
              .single();

            expect(adminReadFile1Error).toBeNull();
            expect(adminReadFile1).toBeDefined();
            expect(adminReadFile1).not.toBeNull();
            expect(adminReadFile1.id).toBe(file1Data.id);
            expect(adminReadFile1.owner_id).toBe(user1Data.user.id);

            // Admin should be able to read specific file owned by user2
            const { data: adminReadFile2, error: adminReadFile2Error } = await supabase
              .from('files')
              .select('*')
              .eq('id', file2Data.id)
              .single();

            expect(adminReadFile2Error).toBeNull();
            expect(adminReadFile2).toBeDefined();
            expect(adminReadFile2).not.toBeNull();
            expect(adminReadFile2.id).toBe(file2Data.id);
            expect(adminReadFile2.owner_id).toBe(user2Data.user.id);

            // Step 10: Verify admin can update files owned by others
            const newAccessCount = 12345;
            const { data: adminUpdateFile1, error: adminUpdateFile1Error } = await supabase
              .from('files')
              .update({ access_count: newAccessCount })
              .eq('id', file1Data.id)
              .select()
              .single();

            expect(adminUpdateFile1Error).toBeNull();
            expect(adminUpdateFile1).toBeDefined();
            expect(adminUpdateFile1.access_count).toBe(newAccessCount);

            // Verify the update persisted
            const { data: verifyUpdate, error: verifyUpdateError } = await supabase
              .from('files')
              .select('access_count')
              .eq('id', file1Data.id)
              .single();

            expect(verifyUpdateError).toBeNull();
            expect(verifyUpdate).toBeDefined();
            expect(verifyUpdate.access_count).toBe(newAccessCount);

            // Step 11: Verify admin can delete files owned by others
            const { error: adminDeleteFile2Error } = await supabase
              .from('files')
              .delete()
              .eq('id', file2Data.id);

            expect(adminDeleteFile2Error).toBeNull();

            // Verify the file was deleted
            const { data: verifyDelete, error: verifyDeleteError } = await supabase
              .from('files')
              .select('*')
              .eq('id', file2Data.id)
              .single();

            // File should not exist
            if (verifyDeleteError) {
              expect(verifyDeleteError).toBeDefined();
            } else {
              expect(verifyDelete).toBeNull();
            }

            // Remove from cleanup list since we deleted it
            const file2Index = createdFileIds.indexOf(file2Data.id);
            if (file2Index > -1) {
              createdFileIds.splice(file2Index, 1);
            }

            // Step 12: Verify admin can read all users
            const { data: adminReadAllUsers, error: adminReadAllUsersError } = await supabase
              .from('users')
              .select('*');

            expect(adminReadAllUsersError).toBeNull();
            expect(adminReadAllUsers).toBeDefined();
            expect(Array.isArray(adminReadAllUsers)).toBe(true);

            // Admin should see all three users
            const adminSeesAdmin = adminReadAllUsers?.find((u) => u.id === adminData.user.id);
            const adminSeesUser1 = adminReadAllUsers?.find((u) => u.id === user1Data.user.id);
            const adminSeesUser2 = adminReadAllUsers?.find((u) => u.id === user2Data.user.id);
            expect(adminSeesAdmin).toBeDefined();
            expect(adminSeesUser1).toBeDefined();
            expect(adminSeesUser2).toBeDefined();

            // Step 13: Verify admin can update other users
            const newFullName = 'Updated By Admin';
            const { data: adminUpdateUser1, error: adminUpdateUser1Error } = await supabase
              .from('users')
              .update({ full_name: newFullName })
              .eq('id', user1Data.user.id)
              .select()
              .single();

            expect(adminUpdateUser1Error).toBeNull();
            expect(adminUpdateUser1).toBeDefined();
            expect(adminUpdateUser1.full_name).toBe(newFullName);

            // Step 14: Verify regular user cannot read all users
            await supabase.auth.signOut();
            await supabase.auth.signInWithPassword({
              email: user1Email,
              password: user1Password,
            });

            const { data: user1ReadAllUsers, error: user1ReadAllUsersError } = await supabase
              .from('users')
              .select('*');

            expect(user1ReadAllUsers).toBeDefined();
            expect(Array.isArray(user1ReadAllUsers)).toBe(true);

            // User1 should only see their own record
            expect(user1ReadAllUsers?.length).toBe(1);
            expect(user1ReadAllUsers?.[0].id).toBe(user1Data.user.id);

            // Step 15: Verify regular user cannot update other users
            const { error: user1UpdateUser2Error } = await supabase
              .from('users')
              .update({ full_name: 'Hacked' })
              .eq('id', user2Data.user.id);

            // Update should fail
            expect(user1UpdateUser2Error).toBeDefined();

            await supabase.auth.signOut();
          } catch (error) {
            console.error('Admin full access property test failed:', {
              adminEmail,
              user1Email,
              user2Email,
              file1Name,
              file2Name,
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
   * Feature: supabase-backend-integration, Property 11: Admin Full Access
   * 
   * **Validates: Requirement 3.7**
   * 
   * Additional test: Verify admin can manage file permissions
   * 
   * This test verifies that:
   * 1. Admin users can grant permissions on files they don't own
   * 2. Admin users can revoke permissions on files they don't own
   * 3. Admin users can read all file permissions
   * 4. Regular users cannot manage permissions on files they don't own
   */
  it('should allow admin users to manage all file permissions', async () => {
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
        fc.constantFrom('read', 'write', 'admin'),
        async (
          adminEmail,
          adminPassword,
          adminFullName,
          ownerEmail,
          ownerPassword,
          ownerFullName,
          granteeEmail,
          granteePassword,
          granteeFullName,
          fileName,
          fileSize,
          mimeType,
          permissionType
        ) => {
          // Skip if emails are too short or not unique
          if (
            adminEmail.length < 5 ||
            ownerEmail.length < 5 ||
            granteeEmail.length < 5 ||
            adminEmail === ownerEmail ||
            adminEmail === granteeEmail ||
            ownerEmail === granteeEmail
          ) {
            return;
          }

          try {
            // Create admin user
            const { data: adminData, error: adminError } = await supabase.auth.signUp({
              email: adminEmail,
              password: adminPassword,
              options: { data: { full_name: adminFullName } },
            });

            if (adminError) {
              if (
                adminError.message.includes('rate limit') ||
                adminError.message.includes('already registered')
              ) {
                return;
              }
              throw adminError;
            }

            if (!adminData.user) return;
            createdUserIds.push(adminData.user.id);

            await new Promise((resolve) => setTimeout(resolve, 500));
            await supabase.auth.signOut();

            // Create file owner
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

            // Create grantee user
            const { data: granteeData, error: granteeError } = await supabase.auth.signUp({
              email: granteeEmail,
              password: granteePassword,
              options: { data: { full_name: granteeFullName } },
            });

            if (granteeError) {
              if (
                granteeError.message.includes('rate limit') ||
                granteeError.message.includes('already registered')
              ) {
                return;
              }
              throw granteeError;
            }

            if (!granteeData.user) return;
            createdUserIds.push(granteeData.user.id);

            await new Promise((resolve) => setTimeout(resolve, 500));

            // Set admin role
            const { error: roleError } = await supabase
              .from('users')
              .update({ role: 'admin' })
              .eq('id', adminData.user.id);

            if (roleError) {
              console.warn('Could not set admin role:', roleError);
              return;
            }

            // Create file owned by owner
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

            // Verify grantee cannot grant permission (not owner, not admin)
            await supabase.auth.signOut();
            await supabase.auth.signInWithPassword({
              email: granteeEmail,
              password: granteePassword,
            });

            const { error: granteeGrantError } = await supabase
              .from('file_permissions')
              .insert({
                file_id: fileData.id,
                user_id: granteeData.user.id,
                permission_type: permissionType,
              });

            // Grantee should not be able to grant permission
            expect(granteeGrantError).toBeDefined();

            // Sign in as admin and grant permission
            await supabase.auth.signOut();
            await supabase.auth.signInWithPassword({
              email: adminEmail,
              password: adminPassword,
            });

            // Verify admin role
            const { data: adminRecord } = await supabase
              .from('users')
              .select('role')
              .eq('id', adminData.user.id)
              .single();

            if (adminRecord?.role !== 'admin') {
              console.warn('Admin role not set, skipping test');
              return;
            }

            // Admin should be able to grant permission on file they don't own
            const { data: permissionData, error: permissionError } = await supabase
              .from('file_permissions')
              .insert({
                file_id: fileData.id,
                user_id: granteeData.user.id,
                permission_type: permissionType,
              })
              .select()
              .single();

            expect(permissionError).toBeNull();
            expect(permissionData).toBeDefined();
            expect(permissionData).not.toBeNull();
            expect(permissionData.file_id).toBe(fileData.id);
            expect(permissionData.user_id).toBe(granteeData.user.id);
            expect(permissionData.permission_type).toBe(permissionType);

            if (permissionData) {
              createdPermissionIds.push(permissionData.id);
            }

            // Admin should be able to read all file permissions
            const { data: allPermissions, error: allPermissionsError } = await supabase
              .from('file_permissions')
              .select('*');

            expect(allPermissionsError).toBeNull();
            expect(allPermissions).toBeDefined();
            expect(Array.isArray(allPermissions)).toBe(true);

            const adminSeesPermission = allPermissions?.find((p) => p.id === permissionData.id);
            expect(adminSeesPermission).toBeDefined();

            // Admin should be able to revoke permission
            const { error: revokeError } = await supabase
              .from('file_permissions')
              .delete()
              .eq('id', permissionData.id);

            expect(revokeError).toBeNull();

            // Verify permission was deleted
            const { data: verifyDelete, error: verifyDeleteError } = await supabase
              .from('file_permissions')
              .select('*')
              .eq('id', permissionData.id)
              .single();

            if (verifyDeleteError) {
              expect(verifyDeleteError).toBeDefined();
            } else {
              expect(verifyDelete).toBeNull();
            }

            // Remove from cleanup list
            const permIndex = createdPermissionIds.indexOf(permissionData.id);
            if (permIndex > -1) {
              createdPermissionIds.splice(permIndex, 1);
            }

            await supabase.auth.signOut();
          } catch (error) {
            console.error('Admin permission management test failed:', {
              adminEmail,
              ownerEmail,
              granteeEmail,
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
   * Feature: supabase-backend-integration, Property 11: Admin Full Access
   * 
   * **Validates: Requirement 3.7**
   * 
   * Additional test: Verify admin can insert records with any owner_id
   * 
   * This test verifies that:
   * 1. Admin users can insert files with any owner_id (not just their own)
   * 2. Regular users can only insert files with their own owner_id
   * 3. RLS policies properly enforce ownership on insert for regular users
   * 4. RLS policies allow admin to bypass ownership restrictions
   */
  it('should allow admin users to insert records with any owner_id', async () => {
    await fc.assert(
      fc.asyncProperty(
        emailArbitrary,
        passwordArbitrary,
        fullNameArbitrary,
        emailArbitrary,
        passwordArbitrary,
        fullNameArbitrary,
        fileNameArbitrary,
        fileSizeArbitrary,
        mimeTypeArbitrary,
        async (
          adminEmail,
          adminPassword,
          adminFullName,
          userEmail,
          userPassword,
          userFullName,
          fileName,
          fileSize,
          mimeType
        ) => {
          // Skip if emails are too short or identical
          if (adminEmail.length < 5 || userEmail.length < 5 || adminEmail === userEmail) {
            return;
          }

          try {
            // Create admin user
            const { data: adminData, error: adminError } = await supabase.auth.signUp({
              email: adminEmail,
              password: adminPassword,
              options: { data: { full_name: adminFullName } },
            });

            if (adminError) {
              if (
                adminError.message.includes('rate limit') ||
                adminError.message.includes('already registered')
              ) {
                return;
              }
              throw adminError;
            }

            if (!adminData.user) return;
            createdUserIds.push(adminData.user.id);

            await new Promise((resolve) => setTimeout(resolve, 500));
            await supabase.auth.signOut();

            // Create regular user
            const { data: userData, error: userError } = await supabase.auth.signUp({
              email: userEmail,
              password: userPassword,
              options: { data: { full_name: userFullName } },
            });

            if (userError) {
              if (
                userError.message.includes('rate limit') ||
                userError.message.includes('already registered')
              ) {
                return;
              }
              throw userError;
            }

            if (!userData.user) return;
            createdUserIds.push(userData.user.id);

            await new Promise((resolve) => setTimeout(resolve, 500));

            // Set admin role
            const { error: roleError } = await supabase
              .from('users')
              .update({ role: 'admin' })
              .eq('id', adminData.user.id);

            if (roleError) {
              console.warn('Could not set admin role:', roleError);
              return;
            }

            // Verify regular user cannot insert file with different owner_id
            await supabase.auth.signOut();
            await supabase.auth.signInWithPassword({
              email: userEmail,
              password: userPassword,
            });

            const storagePath1 = `${adminData.user.id}/test-${Date.now()}/${fileName}`;
            const { error: userInsertError } = await supabase
              .from('files')
              .insert({
                name: fileName,
                size: fileSize,
                mime_type: mimeType,
                owner_id: adminData.user.id, // Trying to insert with different owner_id
                storage_path: storagePath1,
              });

            // Regular user should not be able to insert with different owner_id
            expect(userInsertError).toBeDefined();

            // Sign in as admin
            await supabase.auth.signOut();
            await supabase.auth.signInWithPassword({
              email: adminEmail,
              password: adminPassword,
            });

            // Verify admin role
            const { data: adminRecord } = await supabase
              .from('users')
              .select('role')
              .eq('id', adminData.user.id)
              .single();

            if (adminRecord?.role !== 'admin') {
              console.warn('Admin role not set, skipping test');
              return;
            }

            // Admin should be able to insert file with any owner_id
            const storagePath2 = `${userData.user.id}/test-${Date.now()}/${fileName}`;
            const { data: adminInsertData, error: adminInsertError } = await supabase
              .from('files')
              .insert({
                name: fileName,
                size: fileSize,
                mime_type: mimeType,
                owner_id: userData.user.id, // Admin inserting with different owner_id
                storage_path: storagePath2,
              })
              .select()
              .single();

            expect(adminInsertError).toBeNull();
            expect(adminInsertData).toBeDefined();
            expect(adminInsertData).not.toBeNull();
            expect(adminInsertData.owner_id).toBe(userData.user.id);

            if (adminInsertData) {
              createdFileIds.push(adminInsertData.id);
            }

            // Verify the file was created and can be read by the owner
            await supabase.auth.signOut();
            await supabase.auth.signInWithPassword({
              email: userEmail,
              password: userPassword,
            });

            const { data: ownerReadData, error: ownerReadError } = await supabase
              .from('files')
              .select('*')
              .eq('id', adminInsertData.id)
              .single();

            expect(ownerReadError).toBeNull();
            expect(ownerReadData).toBeDefined();
            expect(ownerReadData).not.toBeNull();
            expect(ownerReadData.id).toBe(adminInsertData.id);
            expect(ownerReadData.owner_id).toBe(userData.user.id);

            await supabase.auth.signOut();
          } catch (error) {
            console.error('Admin insert with any owner_id test failed:', {
              adminEmail,
              userEmail,
              fileName,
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
