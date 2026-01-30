/**
 * Property-Based Tests for File Deletion Consistency
 * Feature: supabase-backend-integration
 * 
 * These tests verify that file deletion is consistent across both the database
 * and storage bucket. When a file is deleted (by owner or admin), both the
 * database record in the files table AND the corresponding file in the
 * Storage_Bucket should be removed.
 * 
 * Prerequisites:
 * - Install vitest: npm install --save-dev vitest @vitest/ui
 * - Install fast-check: npm install --save-dev fast-check @types/fast-check
 * - Configure vitest in vite.config.ts
 * - Supabase test project configured with storage bucket 'user-files'
 */

import { describe, it, expect, afterEach } from 'vitest';
import fc from 'fast-check';
import { supabase } from '@/lib/supabase';
import { uploadFile } from '@/services/storage';
import { deleteFile } from '@/services/database';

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
 * Helper function to generate file content
 */
const fileContentArbitrary = fc.string({ minLength: 10, maxLength: 1000 });

/**
 * Helper function to create a File object from arbitrary data
 */
function createTestFile(fileName: string, content: string): File {
  const blob = new Blob([content], { type: 'text/plain' });
  return new File([blob], fileName, { type: 'text/plain' });
}

/**
 * Store created resources for cleanup
 */
const createdUserIds: string[] = [];
const createdFileIds: string[] = [];
const createdStoragePaths: string[] = [];

/**
 * Cleanup function to delete test resources
 */
async function cleanupTestResources() {
  try {
    // Delete files from storage
    if (createdStoragePaths.length > 0) {
      await supabase.storage.from('user-files').remove(createdStoragePaths);
    }
    
    // Delete files from database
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
  createdStoragePaths.length = 0;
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

describe('Supabase Backend Integration - File Deletion Consistency Property Tests', () => {
  /**
   * Feature: supabase-backend-integration, Property 15: File Deletion Consistency
   * 
   * **Validates: Requirements 4.7, 7.4**
   * 
   * Property: For any file deletion (whether by owner or admin), both the database 
   * record in the files table AND the corresponding file in the Storage_Bucket 
   * should be removed.
   * 
   * This test verifies that:
   * 1. When a file owner deletes their file, both database and storage are cleaned up
   * 2. The database record is removed from the files table
   * 3. The file is removed from the Storage_Bucket
   * 4. Subsequent attempts to access the file fail (both database and storage)
   * 5. This property holds across 100 iterations with randomized data
   * 
   * Test Strategy:
   * - Create a test user and sign in
   * - Upload a file to create both database record and storage file
   * - Delete the file using the deleteFile service
   * - Verify the database record no longer exists
   * - Verify the storage file no longer exists
   * - Verify attempts to download the file fail
   */
  it('should delete both database record and storage file when owner deletes file', async () => {
    await fc.assert(
      fc.asyncProperty(
        emailArbitrary,
        passwordArbitrary,
        fullNameArbitrary,
        fileNameArbitrary,
        fileContentArbitrary,
        async (email, password, fullName, fileName, fileContent) => {
          if (email.length < 5) {
            return;
          }

          try {
            // Step 1: Create a test user
            const { data: userData, error: userError } = await supabase.auth.signUp({
              email,
              password,
              options: { data: { full_name: fullName } },
            });

            if (userError) {
              if (
                userError.message.includes('rate limit') ||
                userError.message.includes('already registered')
              ) {
                return; // Skip this iteration if rate limited or duplicate
              }
              throw userError;
            }

            if (!userData.user) return;
            createdUserIds.push(userData.user.id);

            await new Promise((resolve) => setTimeout(resolve, 500));

            // Step 2: Sign in as the user
            await supabase.auth.signOut();
            const { error: signInError } = await supabase.auth.signInWithPassword({
              email,
              password,
            });

            if (signInError) throw signInError;

            // Step 3: Upload a file
            const testFile = createTestFile(fileName, fileContent);
            const { file: uploadedFile, storagePath } = await uploadFile(
              testFile,
              userData.user.id
            );

            createdFileIds.push(uploadedFile.id);
            createdStoragePaths.push(storagePath);

            // Step 4: Verify file exists in database
            const { data: fileBeforeDelete, error: fetchError } = await supabase
              .from('files')
              .select('*')
              .eq('id', uploadedFile.id)
              .single();

            expect(fetchError).toBeNull();
            expect(fileBeforeDelete).toBeDefined();
            expect(fileBeforeDelete.id).toBe(uploadedFile.id);

            // Step 5: Verify file exists in storage
            const { data: storageBeforeDelete, error: downloadBeforeError } = await supabase.storage
              .from('user-files')
              .download(storagePath);

            expect(downloadBeforeError).toBeNull();
            expect(storageBeforeDelete).toBeDefined();

            // Step 6: Delete the file using deleteFile service
            await deleteFile(uploadedFile.id);

            // Remove from tracking arrays since we've deleted them
            const fileIndex = createdFileIds.indexOf(uploadedFile.id);
            if (fileIndex > -1) createdFileIds.splice(fileIndex, 1);
            
            const pathIndex = createdStoragePaths.indexOf(storagePath);
            if (pathIndex > -1) createdStoragePaths.splice(pathIndex, 1);

            // Step 7: Verify database record no longer exists
            const { data: fileAfterDelete, error: fetchAfterError } = await supabase
              .from('files')
              .select('*')
              .eq('id', uploadedFile.id)
              .single();

            // Should return error because file doesn't exist
            expect(fetchAfterError).toBeDefined();
            expect(fileAfterDelete).toBeNull();

            // Step 8: Verify storage file no longer exists
            const { data: storageAfterDelete, error: downloadAfterError } = await supabase.storage
              .from('user-files')
              .download(storagePath);

            // Should return error because file doesn't exist in storage
            expect(downloadAfterError).toBeDefined();
            expect(storageAfterDelete).toBeNull();

            // Step 9: Verify file is not in storage list
            const pathParts = storagePath.split('/');
            const userId = pathParts[0];
            const fileId = pathParts[1];
            
            const { data: storageList } = await supabase.storage
              .from('user-files')
              .list(`${userId}/${fileId}`);

            // The folder might not exist or be empty
            if (storageList) {
              const fileExists = storageList.some((f) => f.name === fileName);
              expect(fileExists).toBe(false);
            }

            await supabase.auth.signOut();
          } catch (error) {
            console.error('File deletion consistency test failed:', {
              email,
              fileName,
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
   * Feature: supabase-backend-integration, Property 15: File Deletion Consistency
   * 
   * **Validates: Requirements 4.7, 7.4**
   * 
   * Additional test: Verify admin can delete files and both database and storage are cleaned up
   * 
   * This test verifies that:
   * 1. When an admin deletes a file owned by another user, both database and storage are cleaned up
   * 2. The admin has permission to delete files they don't own
   * 3. The deletion is consistent regardless of who performs it (owner vs admin)
   */
  it('should delete both database record and storage file when admin deletes file', async () => {
    await fc.assert(
      fc.asyncProperty(
        emailArbitrary,
        passwordArbitrary,
        fullNameArbitrary,
        emailArbitrary,
        passwordArbitrary,
        fullNameArbitrary,
        fileNameArbitrary,
        fileContentArbitrary,
        async (
          ownerEmail, ownerPassword, ownerFullName,
          adminEmail, adminPassword, adminFullName,
          fileName, fileContent
        ) => {
          if (
            ownerEmail.length < 5 || adminEmail.length < 5 ||
            ownerEmail === adminEmail
          ) {
            return;
          }

          try {
            // Step 1: Create a regular user (file owner)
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

            // Step 2: Create an admin user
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

            // Update admin user role to 'admin'
            const { error: updateError } = await supabase
              .from('users')
              .update({ role: 'admin' })
              .eq('id', adminData.user.id);

            if (updateError) throw updateError;

            await new Promise((resolve) => setTimeout(resolve, 500));

            // Step 3: Sign in as owner and upload a file
            await supabase.auth.signOut();
            const { error: ownerSignInError } = await supabase.auth.signInWithPassword({
              email: ownerEmail,
              password: ownerPassword,
            });

            if (ownerSignInError) throw ownerSignInError;

            const testFile = createTestFile(fileName, fileContent);
            const { file: uploadedFile, storagePath } = await uploadFile(
              testFile,
              ownerData.user.id
            );

            createdFileIds.push(uploadedFile.id);
            createdStoragePaths.push(storagePath);

            // Step 4: Verify file exists in database and storage
            const { data: fileBeforeDelete, error: fetchError } = await supabase
              .from('files')
              .select('*')
              .eq('id', uploadedFile.id)
              .single();

            expect(fetchError).toBeNull();
            expect(fileBeforeDelete).toBeDefined();

            const { data: storageBeforeDelete, error: downloadBeforeError } = await supabase.storage
              .from('user-files')
              .download(storagePath);

            expect(downloadBeforeError).toBeNull();
            expect(storageBeforeDelete).toBeDefined();

            await supabase.auth.signOut();

            // Step 5: Sign in as admin
            const { error: adminSignInError } = await supabase.auth.signInWithPassword({
              email: adminEmail,
              password: adminPassword,
            });

            if (adminSignInError) throw adminSignInError;

            // Step 6: Admin deletes the file
            await deleteFile(uploadedFile.id);

            // Remove from tracking arrays since we've deleted them
            const fileIndex = createdFileIds.indexOf(uploadedFile.id);
            if (fileIndex > -1) createdFileIds.splice(fileIndex, 1);
            
            const pathIndex = createdStoragePaths.indexOf(storagePath);
            if (pathIndex > -1) createdStoragePaths.splice(pathIndex, 1);

            // Step 7: Verify database record no longer exists
            const { data: fileAfterDelete, error: fetchAfterError } = await supabase
              .from('files')
              .select('*')
              .eq('id', uploadedFile.id)
              .single();

            expect(fetchAfterError).toBeDefined();
            expect(fileAfterDelete).toBeNull();

            // Step 8: Verify storage file no longer exists
            const { data: storageAfterDelete, error: downloadAfterError } = await supabase.storage
              .from('user-files')
              .download(storagePath);

            expect(downloadAfterError).toBeDefined();
            expect(storageAfterDelete).toBeNull();

            await supabase.auth.signOut();
          } catch (error) {
            console.error('Admin file deletion consistency test failed:', {
              ownerEmail,
              adminEmail,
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
  }, 600000);

  /**
   * Feature: supabase-backend-integration, Property 15: File Deletion Consistency
   * 
   * **Validates: Requirements 4.7, 7.4**
   * 
   * Additional test: Verify multiple file deletions maintain consistency
   * 
   * This test verifies that:
   * 1. Multiple files can be deleted in sequence
   * 2. Each deletion maintains consistency between database and storage
   * 3. Deletions don't interfere with each other
   */
  it('should maintain consistency when deleting multiple files', async () => {
    await fc.assert(
      fc.asyncProperty(
        emailArbitrary,
        passwordArbitrary,
        fullNameArbitrary,
        fc.array(
          fc.tuple(fileNameArbitrary, fileContentArbitrary),
          { minLength: 2, maxLength: 5 }
        ),
        async (email, password, fullName, fileDataArray) => {
          if (email.length < 5) {
            return;
          }

          try {
            // Step 1: Create a test user
            const { data: userData, error: userError } = await supabase.auth.signUp({
              email,
              password,
              options: { data: { full_name: fullName } },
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

            // Step 2: Sign in as the user
            await supabase.auth.signOut();
            const { error: signInError } = await supabase.auth.signInWithPassword({
              email,
              password,
            });

            if (signInError) throw signInError;

            // Step 3: Upload multiple files
            const uploadedFiles: Array<{ id: string; path: string; name: string }> = [];

            for (const [fileName, fileContent] of fileDataArray) {
              const testFile = createTestFile(fileName, fileContent);
              const { file: uploadedFile, storagePath } = await uploadFile(
                testFile,
                userData.user.id
              );

              createdFileIds.push(uploadedFile.id);
              createdStoragePaths.push(storagePath);
              uploadedFiles.push({
                id: uploadedFile.id,
                path: storagePath,
                name: fileName,
              });

              await new Promise((resolve) => setTimeout(resolve, 100));
            }

            // Step 4: Verify all files exist in database and storage
            for (const file of uploadedFiles) {
              const { data: dbFile, error: fetchError } = await supabase
                .from('files')
                .select('*')
                .eq('id', file.id)
                .single();

              expect(fetchError).toBeNull();
              expect(dbFile).toBeDefined();

              const { data: storageFile, error: downloadError } = await supabase.storage
                .from('user-files')
                .download(file.path);

              expect(downloadError).toBeNull();
              expect(storageFile).toBeDefined();
            }

            // Step 5: Delete all files one by one
            for (const file of uploadedFiles) {
              await deleteFile(file.id);

              // Remove from tracking arrays
              const fileIndex = createdFileIds.indexOf(file.id);
              if (fileIndex > -1) createdFileIds.splice(fileIndex, 1);
              
              const pathIndex = createdStoragePaths.indexOf(file.path);
              if (pathIndex > -1) createdStoragePaths.splice(pathIndex, 1);

              await new Promise((resolve) => setTimeout(resolve, 100));
            }

            // Step 6: Verify all files are deleted from database and storage
            for (const file of uploadedFiles) {
              // Check database
              const { data: dbFile, error: fetchError } = await supabase
                .from('files')
                .select('*')
                .eq('id', file.id)
                .single();

              expect(fetchError).toBeDefined();
              expect(dbFile).toBeNull();

              // Check storage
              const { data: storageFile, error: downloadError } = await supabase.storage
                .from('user-files')
                .download(file.path);

              expect(downloadError).toBeDefined();
              expect(storageFile).toBeNull();
            }

            await supabase.auth.signOut();
          } catch (error) {
            console.error('Multiple file deletion consistency test failed:', {
              email,
              fileCount: fileDataArray.length,
              error: error instanceof Error ? error.message : String(error),
            });
            throw error;
          }
        }
      ),
      {
        numRuns: 50, // Fewer runs since we're deleting multiple files per run
        verbose: true,
        endOnFailure: true,
      }
    );
  }, 600000);
});
