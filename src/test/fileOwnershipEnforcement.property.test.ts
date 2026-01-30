/**
 * Property-Based Tests for File Ownership Enforcement on Insert
 * Feature: supabase-backend-integration
 * 
 * These tests verify that RLS policies properly enforce file ownership on insert,
 * ensuring users can only insert files with themselves as the owner.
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

describe('Supabase Backend Integration - File Ownership Enforcement Property Tests', () => {
  /**
   * Feature: supabase-backend-integration, Property 7: File Ownership Enforcement on Insert
   * 
   * **Validates: Requirement 3.3**
   * 
   * Property: For any file insert operation, the operation should succeed only if 
   * the owner_id field matches the authenticated user's ID.
   * 
   * This test verifies that:
   * 1. Users can successfully insert files with themselves as the owner
   * 2. Users CANNOT insert files with another user as the owner (RLS policy blocks it)
   * 3. The RLS policy "Users can insert own files" is properly enforced
   * 4. This property holds across 100 iterations with randomized data
   * 
   * Test Strategy:
   * - Create two test users (user1 and user2)
   * - Sign in as user1
   * - Attempt to insert a file with user1 as owner (should succeed)
   * - Attempt to insert a file with user2 as owner (should fail)
   * - Verify the correct file was created and the incorrect one was blocked
   */
  it('should allow file insert only with correct owner_id matching authenticated user', async () => {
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
          email1, password1, fullName1,
          email2, password2, fullName2,
          fileName, fileSize, mimeType
        ) => {
          if (
            email1.length < 5 || email2.length < 5 ||
            email1 === email2
          ) {
            return;
          }

          try {
            // Step 1: Create two test users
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
                return; // Skip this iteration if rate limited or duplicate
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
                return; // Skip this iteration if rate limited or duplicate
              }
              throw user2Error;
            }

            if (!user2Data.user) return;
            createdUserIds.push(user2Data.user.id);

            await new Promise((resolve) => setTimeout(resolve, 500));

            // Step 2: Sign in as user1
            await supabase.auth.signOut();
            const { error: signIn1Error } = await supabase.auth.signInWithPassword({
              email: email1,
              password: password1,
            });

            if (signIn1Error) throw signIn1Error;

            // Step 3: Attempt to insert a file with user1 as owner (should SUCCEED)
            const storagePath1 = `${user1Data.user.id}/test-${Date.now()}/${fileName}`;
            const { data: correctOwnerFile, error: correctOwnerError } = await supabase
              .from('files')
              .insert({
                name: fileName,
                size: fileSize,
                mime_type: mimeType,
                owner_id: user1Data.user.id, // Correct: owner_id matches authenticated user
                storage_path: storagePath1,
              })
              .select()
              .single();

            // Verify that the insert with correct owner_id succeeded
            expect(correctOwnerError).toBeNull();
            expect(correctOwnerFile).toBeDefined();
            expect(correctOwnerFile).not.toBeNull();
            expect(correctOwnerFile.owner_id).toBe(user1Data.user.id);

            if (correctOwnerFile) {
              createdFileIds.push(correctOwnerFile.id);
            }

            // Step 3: Attempt to insert a file with user2 as owner (should FAIL due to RLS)
            const storagePath2 = `${user2Data.user.id}/test-${Date.now()}-wrong/${fileName}`;
            const { data: wrongOwnerFile, error: wrongOwnerError } = await supabase
              .from('files')
              .insert({
                name: `wrong-${fileName}`,
                size: fileSize,
                mime_type: mimeType,
                owner_id: user2Data.user.id, // Trying to insert with different owner
                storage_path: storagePath2,
              })
              .select()
              .single();

            // Verify that the insert with wrong owner_id was blocked
            expect(wrongOwnerError).toBeDefined();
            expect(wrongOwnerFile).toBeNull();

            await supabase.auth.signOut();
          } catch (error) {
            console.error('File ownership enforcement test failed:', {
              email1, email2, fileName,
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
   * Feature: supabase-backend-integration, Property 7: File Ownership Enforcement on Insert
   * 
   * **Validates: Requirement 3.3**
   * 
   * Additional test: Verify that unauthenticated users cannot insert files at all
   * 
   * This test verifies that:
   * 1. Without authentication, file insert operations fail
   * 2. RLS policies require authentication for any file operations
   */
  it('should block file insert when user is not authenticated', async () => {
    await fc.assert(
      fc.asyncProperty(
        fileNameArbitrary,
        fileSizeArbitrary,
        mimeTypeArbitrary,
        async (fileName, fileSize, mimeType) => {
          try {
            // Ensure we're signed out
            await supabase.auth.signOut();

            // Generate a fake UUID for owner_id
            const fakeOwnerId = '00000000-0000-0000-0000-000000000000';
            const storagePath = `${fakeOwnerId}/test-${Date.now()}/${fileName}`;

            // Attempt to insert a file without authentication
            const { data: fileData, error: fileError } = await supabase
              .from('files')
              .insert({
                name: fileName,
                size: fileSize,
                mime_type: mimeType,
                owner_id: fakeOwnerId,
                storage_path: storagePath,
              })
              .select()
              .single();

            // Verify that the insert was blocked
            expect(fileError).toBeDefined();
            expect(fileData).toBeNull();
          } catch (error) {
            console.error('Unauthenticated insert test failed:', {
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
   * Feature: supabase-backend-integration, Property 7: File Ownership Enforcement on Insert
   * 
   * **Validates: Requirement 3.3**
   * 
   * Additional test: Verify that multiple file inserts with correct owner_id all succeed
   * 
   * This test verifies that:
   * 1. A user can insert multiple files with themselves as owner
   * 2. All inserts succeed when owner_id matches authenticated user
   * 3. The RLS policy doesn't have any unexpected limitations
   */
  it('should allow multiple file inserts with correct owner_id', async () => {
    await fc.assert(
      fc.asyncProperty(
        emailArbitrary,
        passwordArbitrary,
        fullNameArbitrary,
        fc.array(
          fc.tuple(fileNameArbitrary, fileSizeArbitrary, mimeTypeArbitrary),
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

            // Insert multiple files with correct owner_id
            for (const [fileName, fileSize, mimeType] of fileDataArray) {
              const storagePath = `${userData.user.id}/test-${Date.now()}-${Math.random()}/${fileName}`;
              const { data: fileData, error: fileError } = await supabase
                .from('files')
                .insert({
                  name: fileName,
                  size: fileSize,
                  mime_type: mimeType,
                  owner_id: userData.user.id,
                  storage_path: storagePath,
                })
                .select()
                .single();

              // Each insert should succeed
              expect(fileError).toBeNull();
              expect(fileData).toBeDefined();
              expect(fileData).not.toBeNull();
              expect(fileData.owner_id).toBe(userData.user.id);

              if (fileData) {
                createdFileIds.push(fileData.id);
              }

              // Small delay between inserts
              await new Promise((resolve) => setTimeout(resolve, 100));
            }

            await supabase.auth.signOut();
          } catch (error) {
            console.error('Multiple file insert test failed:', {
              email,
              fileCount: fileDataArray.length,
              error: error instanceof Error ? error.message : String(error),
            });
            throw error;
          }
        }
      ),
      {
        numRuns: 50, // Fewer runs since we're inserting multiple files per run
        verbose: true,
        endOnFailure: true,
      }
    );
  }, 600000);
});
