/**
 * Property-Based Tests for File Modification Restrictions
 * Feature: supabase-backend-integration
 * 
 * These tests verify that RLS policies properly enforce file modification restrictions,
 * ensuring users can only update or delete files they own OR if they have admin role.
 * 
 * Prerequisites:
 * - Install vitest: npm install --save-dev vitest @vitest/ui
 * - Install fast-check: npm install --save-dev fast-check @types/fast-check
 * - Configure vitest in vite.config.ts
 * - Supabase test project configured with RLS policies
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

/**
 * Cleanup function to delete test resources
 */
async function cleanupTestResources() {
  try {
    // Delete files first
    if (createdFileIds.length > 0) {
      await supabase.from('files').delete().in('id', createdFileIds);
    }
    
    // Delete users
    if (createdUserIds.length > 0) {
      await supabase.from('users').delete().in('id', createdUserIds);
    }
  } catch (error) {
    console.error('Cleanup failed:', error);
  }
  
  // Clear arrays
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

describe('Supabase Backend Integration - File Modification Restrictions Property Tests', () => {
  /**
   * Feature: supabase-backend-integration, Property 8: File Modification Restricted to Owner
   * 
   * **Validates: Requirement 3.4**
   * 
   * Property: For any file update or delete operation, the operation should succeed 
   * only if the authenticated user is the file owner OR has admin role.
   * 
   * This test verifies that:
   * 1. File owners can successfully update their own files
   * 2. Non-owners CANNOT update files they don't own (RLS policy blocks it)
   * 3. The RLS policy "Users can update own files" is properly enforced
   * 4. This property holds across 100 iterations with randomized data
   * 
   * Test Strategy:
   * - Create two test users (owner and non-owner)
   * - Sign in as owner and create a file
   * - Attempt to update the file as owner (should succeed)
   * - Sign in as non-owner and attempt to update the file (should fail)
   * - Verify the correct updates were applied and incorrect ones were blocked
   */
  it('should allow file update only by the file owner', async () => {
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
        fc.integer({ min: 1000, max: 20000000 }), // New file size for update
        async (
          ownerEmail, ownerPassword, ownerName,
          nonOwnerEmail, nonOwnerPassword, nonOwnerName,
          fileName, fileSize, mimeType, newFileSize
        ) => {
          if (
            ownerEmail.length < 5 || nonOwnerEmail.length < 5 ||
            ownerEmail === nonOwnerEmail
          ) {
            return;
          }

          try {
            // Step 1: Create owner user
            const { data: ownerData, error: ownerError } = await supabase.auth.signUp({
              email: ownerEmail,
              password: ownerPassword,
              options: { data: { full_name: ownerName } },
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

            // Step 2: Create non-owner user
            await supabase.auth.signOut();
            const { data: nonOwnerData, error: nonOwnerError } = await supabase.auth.signUp({
              email: nonOwnerEmail,
              password: nonOwnerPassword,
              options: { data: { full_name: nonOwnerName } },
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

            // Step 3: Sign in as owner and create a file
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

            if (fileError) throw fileError;
            if (!fileData) return;
            createdFileIds.push(fileData.id);

            // Step 4: Owner attempts to update the file (should SUCCEED)
            const { data: ownerUpdateData, error: ownerUpdateError } = await supabase
              .from('files')
              .update({ size: newFileSize })
              .eq('id', fileData.id)
              .select()
              .single();

            // Verify that the owner's update succeeded
            expect(ownerUpdateError).toBeNull();
            expect(ownerUpdateData).toBeDefined();
            expect(ownerUpdateData).not.toBeNull();
            expect(ownerUpdateData.size).toBe(newFileSize);

            // Step 5: Sign in as non-owner and attempt to update the file (should FAIL)
            await supabase.auth.signOut();
            const { error: nonOwnerSignInError } = await supabase.auth.signInWithPassword({
              email: nonOwnerEmail,
              password: nonOwnerPassword,
            });

            if (nonOwnerSignInError) throw nonOwnerSignInError;

            const anotherNewSize = newFileSize + 1000;
            const { data: nonOwnerUpdateData, error: nonOwnerUpdateError } = await supabase
              .from('files')
              .update({ size: anotherNewSize })
              .eq('id', fileData.id)
              .select()
              .single();

            // Verify that the non-owner's update was blocked
            // RLS will return no rows, so data will be null
            expect(nonOwnerUpdateData).toBeNull();

            // Verify the file still has the owner's updated size
            await supabase.auth.signOut();
            await supabase.auth.signInWithPassword({
              email: ownerEmail,
              password: ownerPassword,
            });

            const { data: verifyData } = await supabase
              .from('files')
              .select('size')
              .eq('id', fileData.id)
              .single();

            expect(verifyData?.size).toBe(newFileSize); // Should still be owner's update

            await supabase.auth.signOut();
          } catch (error) {
            console.error('File update restriction test failed:', {
              ownerEmail, nonOwnerEmail, fileName,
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
   * Feature: supabase-backend-integration, Property 8: File Modification Restricted to Owner
   * 
   * **Validates: Requirement 3.4**
   * 
   * Property: For any file delete operation, the operation should succeed 
   * only if the authenticated user is the file owner OR has admin role.
   * 
   * This test verifies that:
   * 1. File owners can successfully delete their own files
   * 2. Non-owners CANNOT delete files they don't own (RLS policy blocks it)
   * 3. The RLS policy "Users can delete own files" is properly enforced
   * 4. This property holds across 100 iterations with randomized data
   * 
   * Test Strategy:
   * - Create two test users (owner and non-owner)
   * - Sign in as owner and create a file
   * - Sign in as non-owner and attempt to delete the file (should fail)
   * - Verify the file still exists
   * - Sign in as owner and delete the file (should succeed)
   * - Verify the file no longer exists
   */
  it('should allow file delete only by the file owner', async () => {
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
          ownerEmail, ownerPassword, ownerName,
          nonOwnerEmail, nonOwnerPassword, nonOwnerName,
          fileName, fileSize, mimeType
        ) => {
          if (
            ownerEmail.length < 5 || nonOwnerEmail.length < 5 ||
            ownerEmail === nonOwnerEmail
          ) {
            return;
          }

          try {
            // Step 1: Create owner user
            const { data: ownerData, error: ownerError } = await supabase.auth.signUp({
              email: ownerEmail,
              password: ownerPassword,
              options: { data: { full_name: ownerName } },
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

            // Step 2: Create non-owner user
            await supabase.auth.signOut();
            const { data: nonOwnerData, error: nonOwnerError } = await supabase.auth.signUp({
              email: nonOwnerEmail,
              password: nonOwnerPassword,
              options: { data: { full_name: nonOwnerName } },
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

            // Step 3: Sign in as owner and create a file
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

            if (fileError) throw fileError;
            if (!fileData) return;
            createdFileIds.push(fileData.id);

            // Step 4: Sign in as non-owner and attempt to delete the file (should FAIL)
            await supabase.auth.signOut();
            const { error: nonOwnerSignInError } = await supabase.auth.signInWithPassword({
              email: nonOwnerEmail,
              password: nonOwnerPassword,
            });

            if (nonOwnerSignInError) throw nonOwnerSignInError;

            const { error: nonOwnerDeleteError } = await supabase
              .from('files')
              .delete()
              .eq('id', fileData.id);

            // RLS will prevent the delete, but won't return an error
            // The delete will just affect 0 rows
            // We verify by checking if the file still exists

            // Step 5: Verify the file still exists (non-owner delete failed)
            await supabase.auth.signOut();
            await supabase.auth.signInWithPassword({
              email: ownerEmail,
              password: ownerPassword,
            });

            const { data: verifyData, error: verifyError } = await supabase
              .from('files')
              .select('id')
              .eq('id', fileData.id)
              .single();

            // File should still exist
            expect(verifyError).toBeNull();
            expect(verifyData).toBeDefined();
            expect(verifyData).not.toBeNull();
            expect(verifyData.id).toBe(fileData.id);

            // Step 6: Owner deletes the file (should SUCCEED)
            const { error: ownerDeleteError } = await supabase
              .from('files')
              .delete()
              .eq('id', fileData.id);

            expect(ownerDeleteError).toBeNull();

            // Step 7: Verify the file no longer exists
            const { data: deletedData, error: deletedError } = await supabase
              .from('files')
              .select('id')
              .eq('id', fileData.id)
              .single();

            // File should not exist
            expect(deletedData).toBeNull();

            // Remove from cleanup array since it's already deleted
            const index = createdFileIds.indexOf(fileData.id);
            if (index > -1) {
              createdFileIds.splice(index, 1);
            }

            await supabase.auth.signOut();
          } catch (error) {
            console.error('File delete restriction test failed:', {
              ownerEmail, nonOwnerEmail, fileName,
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
   * Feature: supabase-backend-integration, Property 8: File Modification Restricted to Owner
   * 
   * **Validates: Requirement 3.4**
   * 
   * Property: Admin users should be able to update and delete any file regardless of ownership.
   * 
   * This test verifies that:
   * 1. Admin users can update files they don't own
   * 2. Admin users can delete files they don't own
   * 3. The RLS policy "Admins can delete all files" is properly enforced
   * 4. This property holds across 100 iterations with randomized data
   * 
   * Test Strategy:
   * - Create a regular user (file owner)
   * - Create an admin user
   * - Sign in as owner and create a file
   * - Sign in as admin and attempt to update the file (should succeed)
   * - Sign in as admin and attempt to delete the file (should succeed)
   * - Verify the operations succeeded
   */
  it('should allow admin users to update and delete any file', async () => {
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
        fc.integer({ min: 1000, max: 20000000 }), // New file size for update
        async (
          ownerEmail, ownerPassword, ownerName,
          adminEmail, adminPassword, adminName,
          fileName, fileSize, mimeType, newFileSize
        ) => {
          if (
            ownerEmail.length < 5 || adminEmail.length < 5 ||
            ownerEmail === adminEmail
          ) {
            return;
          }

          try {
            // Step 1: Create owner user (regular user)
            const { data: ownerData, error: ownerError } = await supabase.auth.signUp({
              email: ownerEmail,
              password: ownerPassword,
              options: { data: { full_name: ownerName } },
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

            // Step 2: Create admin user
            await supabase.auth.signOut();
            const { data: adminData, error: adminError } = await supabase.auth.signUp({
              email: adminEmail,
              password: adminPassword,
              options: { data: { full_name: adminName } },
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

            // Update admin user role to 'admin' in the users table
            await supabase.auth.signOut();
            await supabase.auth.signInWithPassword({
              email: adminEmail,
              password: adminPassword,
            });

            const { error: roleUpdateError } = await supabase
              .from('users')
              .update({ role: 'admin' })
              .eq('id', adminData.user.id);

            if (roleUpdateError) {
              console.log('Could not set admin role, skipping test iteration');
              return;
            }

            await new Promise((resolve) => setTimeout(resolve, 500));

            // Step 3: Sign in as owner and create a file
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

            if (fileError) throw fileError;
            if (!fileData) return;
            createdFileIds.push(fileData.id);

            // Step 4: Sign in as admin and update the file (should SUCCEED)
            await supabase.auth.signOut();
            const { error: adminSignInError } = await supabase.auth.signInWithPassword({
              email: adminEmail,
              password: adminPassword,
            });

            if (adminSignInError) throw adminSignInError;

            const { data: adminUpdateData, error: adminUpdateError } = await supabase
              .from('files')
              .update({ size: newFileSize })
              .eq('id', fileData.id)
              .select()
              .single();

            // Verify that the admin's update succeeded
            expect(adminUpdateError).toBeNull();
            expect(adminUpdateData).toBeDefined();
            expect(adminUpdateData).not.toBeNull();
            expect(adminUpdateData.size).toBe(newFileSize);

            // Step 5: Admin deletes the file (should SUCCEED)
            const { error: adminDeleteError } = await supabase
              .from('files')
              .delete()
              .eq('id', fileData.id);

            expect(adminDeleteError).toBeNull();

            // Step 6: Verify the file no longer exists
            const { data: deletedData } = await supabase
              .from('files')
              .select('id')
              .eq('id', fileData.id)
              .single();

            expect(deletedData).toBeNull();

            // Remove from cleanup array since it's already deleted
            const index = createdFileIds.indexOf(fileData.id);
            if (index > -1) {
              createdFileIds.splice(index, 1);
            }

            await supabase.auth.signOut();
          } catch (error) {
            console.error('Admin file modification test failed:', {
              ownerEmail, adminEmail, fileName,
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
   * Feature: supabase-backend-integration, Property 8: File Modification Restricted to Owner
   * 
   * **Validates: Requirement 3.4**
   * 
   * Additional test: Verify that unauthenticated users cannot update or delete files
   * 
   * This test verifies that:
   * 1. Without authentication, file update operations fail
   * 2. Without authentication, file delete operations fail
   * 3. RLS policies require authentication for any file modification operations
   */
  it('should block file update and delete when user is not authenticated', async () => {
    await fc.assert(
      fc.asyncProperty(
        emailArbitrary,
        passwordArbitrary,
        fullNameArbitrary,
        fileNameArbitrary,
        fileSizeArbitrary,
        mimeTypeArbitrary,
        fc.integer({ min: 1000, max: 20000000 }),
        async (
          ownerEmail, ownerPassword, ownerName,
          fileName, fileSize, mimeType, newFileSize
        ) => {
          if (ownerEmail.length < 5) {
            return;
          }

          try {
            // Step 1: Create owner user and file
            const { data: ownerData, error: ownerError } = await supabase.auth.signUp({
              email: ownerEmail,
              password: ownerPassword,
              options: { data: { full_name: ownerName } },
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
            if (!fileData) return;
            createdFileIds.push(fileData.id);

            // Step 2: Sign out and attempt to update the file (should FAIL)
            await supabase.auth.signOut();

            const { data: updateData, error: updateError } = await supabase
              .from('files')
              .update({ size: newFileSize })
              .eq('id', fileData.id)
              .select()
              .single();

            // Verify that the update was blocked (no rows affected)
            expect(updateData).toBeNull();

            // Step 3: Attempt to delete the file (should FAIL)
            const { error: deleteError } = await supabase
              .from('files')
              .delete()
              .eq('id', fileData.id);

            // RLS will prevent the delete (no rows affected)

            // Step 4: Verify the file still exists
            await supabase.auth.signInWithPassword({
              email: ownerEmail,
              password: ownerPassword,
            });

            const { data: verifyData, error: verifyError } = await supabase
              .from('files')
              .select('*')
              .eq('id', fileData.id)
              .single();

            expect(verifyError).toBeNull();
            expect(verifyData).toBeDefined();
            expect(verifyData).not.toBeNull();
            expect(verifyData.size).toBe(fileSize); // Original size, not updated

            await supabase.auth.signOut();
          } catch (error) {
            console.error('Unauthenticated modification test failed:', {
              ownerEmail, fileName,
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
  }, 600000);
});
