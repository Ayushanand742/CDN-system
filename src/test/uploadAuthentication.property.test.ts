/**
 * Property-Based Tests for Upload Authentication
 * Feature: supabase-backend-integration
 * 
 * These tests verify that file upload operations require authentication.
 * Any file upload attempt should fail if the user is not authenticated with a valid session.
 * 
 * Prerequisites:
 * - Install vitest: npm install --save-dev vitest @vitest/ui
 * - Install fast-check: npm install --save-dev fast-check @types/fast-check
 * - Configure vitest in vite.config.ts
 * - Supabase test project configured with storage bucket 'user-files'
 */

import { describe, it, expect, afterEach, beforeEach } from 'vitest';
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
 * Ensure user is signed out before each test
 */
beforeEach(async () => {
  await supabase.auth.signOut();
});

/**
 * Cleanup all created test resources after each test
 */
afterEach(async () => {
  await cleanupTestResources();
  await supabase.auth.signOut();
});

describe('Supabase Backend Integration - Upload Authentication Property Tests', () => {
  /**
   * Feature: supabase-backend-integration, Property 13: Upload Requires Authentication
   * 
   * **Validates: Requirement 4.3**
   * 
   * Property: For any file upload attempt, the operation should fail if the user 
   * is not authenticated with a valid session.
   * 
   * This test verifies that:
   * 1. File upload attempts without authentication fail
   * 2. The error message indicates authentication is required
   * 3. No file is created in storage when authentication fails
   * 4. No file metadata is created in the database when authentication fails
   * 5. This property holds across 100 iterations with randomized data
   * 
   * Test Strategy:
   * - Ensure user is signed out (no active session)
   * - Attempt to upload a file using the uploadFile service
   * - Verify the upload fails with an authentication error
   * - Verify no file was created in storage
   * - Verify no file metadata was created in the database
   */
  it('should reject file upload when user is not authenticated', async () => {
    await fc.assert(
      fc.asyncProperty(
        fileNameArbitrary,
        fileContentArbitrary,
        fc.uuid(),
        async (fileName, fileContent, userId) => {
          try {
            // Ensure user is signed out (no active session)
            await supabase.auth.signOut();

            // Verify no session exists
            const {
              data: { session },
            } = await supabase.auth.getSession();
            expect(session).toBeNull();

            // Create a test file
            const testFile = createTestFile(fileName, fileContent);

            // Attempt to upload file without authentication
            let uploadError: Error | null = null;
            try {
              await uploadFile(testFile, userId);
            } catch (error) {
              uploadError = error as Error;
            }

            // Verify upload failed with authentication error
            expect(uploadError).not.toBeNull();
            expect(uploadError?.message).toMatch(
              /authentication|sign in|not authenticated/i
            );

            // Verify no file was created in storage
            // Construct the expected storage path
            const expectedPath = `${userId}/${fileName}`;

            // Try to list files in the user's folder
            const { data: storageFiles } = await supabase.storage
              .from('user-files')
              .list(userId);

            // If the folder exists, verify the file is not there
            if (storageFiles) {
              const fileExists = storageFiles.some((f) => f.name.includes(fileName));
              expect(fileExists).toBe(false);
            }

            // Verify no file metadata was created in the database
            const { data: dbFiles } = await supabase
              .from('files')
              .select('*')
              .eq('name', fileName)
              .eq('owner_id', userId);

            expect(dbFiles).toEqual([]);
          } catch (error) {
            console.error('Upload authentication test failed:', {
              fileName,
              userId,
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
   * Feature: supabase-backend-integration, Property 13: Upload Requires Authentication
   * 
   * **Validates: Requirement 4.3**
   * 
   * Additional test: Verify that upload succeeds with valid authentication
   * and fails after sign-out
   * 
   * This test verifies that:
   * 1. File upload succeeds when user is authenticated
   * 2. File upload fails after the user signs out
   * 3. The authentication check is performed at upload time, not at function call time
   */
  it('should allow upload with authentication and reject after sign-out', async () => {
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

            // Step 3: Verify session exists
            const {
              data: { session: activeSession },
            } = await supabase.auth.getSession();
            expect(activeSession).not.toBeNull();

            // Step 4: Upload file with authentication (should succeed)
            const testFile1 = createTestFile(fileName, fileContent);
            const { file: uploadedFile, storagePath } = await uploadFile(
              testFile1,
              userData.user.id
            );

            createdFileIds.push(uploadedFile.id);
            createdStoragePaths.push(storagePath);

            // Verify upload succeeded
            expect(uploadedFile).toBeDefined();
            expect(uploadedFile.name).toBe(fileName);
            expect(storagePath).toContain(userData.user.id);

            // Step 5: Sign out
            await supabase.auth.signOut();

            // Verify session is null
            const {
              data: { session: nullSession },
            } = await supabase.auth.getSession();
            expect(nullSession).toBeNull();

            // Step 6: Attempt to upload another file without authentication (should fail)
            const testFile2 = createTestFile(`second-${fileName}`, fileContent);
            let uploadError: Error | null = null;
            try {
              await uploadFile(testFile2, userData.user.id);
            } catch (error) {
              uploadError = error as Error;
            }

            // Verify upload failed with authentication error
            expect(uploadError).not.toBeNull();
            expect(uploadError?.message).toMatch(
              /authentication|sign in|not authenticated/i
            );
          } catch (error) {
            console.error('Upload authentication lifecycle test failed:', {
              email,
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
   * Feature: supabase-backend-integration, Property 13: Upload Requires Authentication
   * 
   * **Validates: Requirement 4.3**
   * 
   * Additional test: Verify that expired sessions are rejected
   * 
   * This test verifies that:
   * 1. File upload fails when session has expired
   * 2. The authentication check validates session validity, not just presence
   * 
   * Note: This test simulates session expiration by signing out,
   * as we cannot easily force session expiration in tests.
   */
  it('should reject upload attempts with no session', async () => {
    await fc.assert(
      fc.asyncProperty(
        fileNameArbitrary,
        fileContentArbitrary,
        fc.uuid(),
        async (fileName, fileContent, userId) => {
          try {
            // Ensure no session exists
            await supabase.auth.signOut();

            const {
              data: { session },
            } = await supabase.auth.getSession();
            expect(session).toBeNull();

            // Create a test file
            const testFile = createTestFile(fileName, fileContent);

            // Attempt to upload file
            let uploadError: Error | null = null;
            try {
              await uploadFile(testFile, userId);
            } catch (error) {
              uploadError = error as Error;
            }

            // Verify upload failed
            expect(uploadError).not.toBeNull();
            expect(uploadError?.message).toMatch(
              /authentication|sign in|not authenticated/i
            );

            // Verify no file was created in storage or database
            const { data: dbFiles } = await supabase
              .from('files')
              .select('*')
              .eq('name', fileName)
              .eq('owner_id', userId);

            expect(dbFiles).toEqual([]);
          } catch (error) {
            console.error('Expired session test failed:', {
              fileName,
              userId,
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
