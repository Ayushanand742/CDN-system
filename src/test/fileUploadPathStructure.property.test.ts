/**
 * Property-Based Tests for File Upload Path Structure
 * Feature: supabase-backend-integration
 * 
 * These tests verify that files uploaded to Storage_Bucket follow the correct
 * path structure: {userId}/{fileId}/{filename} where userId matches the authenticated user.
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

describe('Supabase Backend Integration - File Upload Path Structure Property Tests', () => {
  /**
   * Feature: supabase-backend-integration, Property 12: File Upload Path Structure
   * 
   * **Validates: Requirement 4.2**
   * 
   * Property: For any file uploaded to the Storage_Bucket, the storage path should 
   * follow the pattern `{userId}/{fileId}/{filename}` where userId matches the 
   * authenticated user.
   * 
   * This test verifies that:
   * 1. Files are uploaded with the correct path structure
   * 2. The userId in the path matches the authenticated user
   * 3. The fileId is unique for each upload
   * 4. The filename in the path matches the original filename
   * 5. This property holds across 100 iterations with randomized data
   * 
   * Test Strategy:
   * - Create a test user and sign in
   * - Upload a file using the uploadFile service
   * - Parse the storage path and verify it follows {userId}/{fileId}/{filename}
   * - Verify userId matches the authenticated user
   * - Verify fileId is a valid UUID
   * - Verify filename matches the original file
   */
  it('should create storage path following {userId}/{fileId}/{filename} pattern', async () => {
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

            // Step 3: Create a test file and upload it
            const testFile = createTestFile(fileName, fileContent);
            const { file: uploadedFile, storagePath } = await uploadFile(
              testFile,
              userData.user.id
            );

            createdFileIds.push(uploadedFile.id);
            createdStoragePaths.push(storagePath);

            // Step 4: Parse the storage path
            // Expected format: {userId}/{fileId}/{filename}
            const pathParts = storagePath.split('/');

            // Verify path has exactly 3 parts
            expect(pathParts).toHaveLength(3);

            const [pathUserId, pathFileId, pathFileName] = pathParts;

            // Step 5: Verify userId in path matches authenticated user
            expect(pathUserId).toBe(userData.user.id);

            // Step 6: Verify fileId is a valid UUID
            const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
            expect(pathFileId).toMatch(uuidRegex);

            // Step 7: Verify filename matches the original file
            expect(pathFileName).toBe(fileName);

            // Step 8: Verify the storage path is stored in the database
            expect(uploadedFile.storage_path).toBe(storagePath);

            // Step 9: Verify the file exists in storage
            const { data: fileExists, error: downloadError } = await supabase.storage
              .from('user-files')
              .download(storagePath);

            expect(downloadError).toBeNull();
            expect(fileExists).toBeDefined();

            await supabase.auth.signOut();
          } catch (error) {
            console.error('File upload path structure test failed:', {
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
   * Feature: supabase-backend-integration, Property 12: File Upload Path Structure
   * 
   * **Validates: Requirement 4.2**
   * 
   * Additional test: Verify that multiple file uploads generate unique fileIds
   * 
   * This test verifies that:
   * 1. Each file upload generates a unique fileId
   * 2. Multiple uploads by the same user have different fileIds
   * 3. The path structure remains consistent across multiple uploads
   */
  it('should generate unique fileIds for multiple uploads by the same user', async () => {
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
            // Create a user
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

            // Sign in as the user
            await supabase.auth.signOut();
            const { error: signInError } = await supabase.auth.signInWithPassword({
              email,
              password,
            });

            if (signInError) throw signInError;

            // Upload multiple files and collect fileIds
            const fileIds = new Set<string>();
            const storagePaths: string[] = [];

            for (const [fileName, fileContent] of fileDataArray) {
              const testFile = createTestFile(fileName, fileContent);
              const { file: uploadedFile, storagePath } = await uploadFile(
                testFile,
                userData.user.id
              );

              createdFileIds.push(uploadedFile.id);
              createdStoragePaths.push(storagePath);
              storagePaths.push(storagePath);

              // Extract fileId from path
              const pathParts = storagePath.split('/');
              const fileId = pathParts[1];

              // Add to set (duplicates won't be added)
              fileIds.add(fileId);

              // Verify path structure
              expect(pathParts).toHaveLength(3);
              expect(pathParts[0]).toBe(userData.user.id);
              expect(pathParts[2]).toBe(fileName);

              // Small delay between uploads
              await new Promise((resolve) => setTimeout(resolve, 100));
            }

            // Verify all fileIds are unique
            expect(fileIds.size).toBe(fileDataArray.length);

            await supabase.auth.signOut();
          } catch (error) {
            console.error('Multiple file upload uniqueness test failed:', {
              email,
              fileCount: fileDataArray.length,
              error: error instanceof Error ? error.message : String(error),
            });
            throw error;
          }
        }
      ),
      {
        numRuns: 50, // Fewer runs since we're uploading multiple files per run
        verbose: true,
        endOnFailure: true,
      }
    );
  }, 600000);

  /**
   * Feature: supabase-backend-integration, Property 12: File Upload Path Structure
   * 
   * **Validates: Requirement 4.2**
   * 
   * Additional test: Verify that different users have different userId in paths
   * 
   * This test verifies that:
   * 1. Files uploaded by different users have different userIds in the path
   * 2. Each user's files are isolated in their own folder
   * 3. The path structure correctly identifies the file owner
   */
  it('should use different userIds in paths for different users', async () => {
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
          email1, password1, fullName1,
          email2, password2, fullName2,
          fileName, fileContent
        ) => {
          if (
            email1.length < 5 || email2.length < 5 ||
            email1 === email2
          ) {
            return;
          }

          try {
            // Create two test users
            const { data: user1Data, error: user1Error } = await supabase.auth.signUp({
              email: email1,
              password: password1,
              options: { data: { full_name: fullName1 } },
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
              email: email2,
              password: password2,
              options: { data: { full_name: fullName2 } },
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

            // Upload file as user1
            await supabase.auth.signOut();
            const { error: signIn1Error } = await supabase.auth.signInWithPassword({
              email: email1,
              password: password1,
            });

            if (signIn1Error) throw signIn1Error;

            const testFile1 = createTestFile(fileName, fileContent);
            const { file: file1, storagePath: path1 } = await uploadFile(
              testFile1,
              user1Data.user.id
            );

            createdFileIds.push(file1.id);
            createdStoragePaths.push(path1);

            const path1Parts = path1.split('/');
            const user1PathId = path1Parts[0];

            await supabase.auth.signOut();

            // Upload file as user2
            const { error: signIn2Error } = await supabase.auth.signInWithPassword({
              email: email2,
              password: password2,
            });

            if (signIn2Error) throw signIn2Error;

            const testFile2 = createTestFile(fileName, fileContent);
            const { file: file2, storagePath: path2 } = await uploadFile(
              testFile2,
              user2Data.user.id
            );

            createdFileIds.push(file2.id);
            createdStoragePaths.push(path2);

            const path2Parts = path2.split('/');
            const user2PathId = path2Parts[0];

            // Verify userIds in paths match the respective users
            expect(user1PathId).toBe(user1Data.user.id);
            expect(user2PathId).toBe(user2Data.user.id);

            // Verify userIds are different
            expect(user1PathId).not.toBe(user2PathId);

            // Verify both paths follow the correct structure
            expect(path1Parts).toHaveLength(3);
            expect(path2Parts).toHaveLength(3);

            await supabase.auth.signOut();
          } catch (error) {
            console.error('Different users path test failed:', {
              email1, email2, fileName,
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
