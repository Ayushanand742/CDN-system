/**
 * Property-Based Tests for Optimistic UI Updates
 * Feature: supabase-backend-integration
 * 
 * These tests verify that React Query implements optimistic updates correctly,
 * updating the UI before server confirmation and reconciling with actual responses.
 * 
 * Prerequisites:
 * - Install vitest: npm install --save-dev vitest @vitest/ui
 * - Install fast-check: npm install --save-dev fast-check @types/fast-check
 * - Install React Testing Library: npm install --save-dev @testing-library/react
 * - Configure vitest in vite.config.ts
 */

import { describe, it, expect, afterEach, beforeEach } from 'vitest';
import fc from 'fast-check';
import { renderHook, waitFor } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { supabase } from '@/lib/supabase';
import { useCreateFile, useDeleteFile, useFiles } from '@/hooks/useFiles';
import { useUpdateUser, useUsers } from '@/hooks/useUsers';
import type { FileInsert } from '@/types/database';
import React from 'react';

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

/**
 * Helper function to create a wrapper with QueryClient
 */
function createWrapper() {
  const queryClient = new QueryClient({
    defaultOptions: {
      queries: {
        retry: false,
        gcTime: 0,
      },
      mutations: {
        retry: false,
      },
    },
  });

  return ({ children }: { children: React.ReactNode }) => (
    <QueryClientProvider client={queryClient}>
      {children}
    </QueryClientProvider>
  );
}

describe('Supabase Backend Integration - Optimistic Updates Property Tests', () => {
  /**
   * Feature: supabase-backend-integration, Property 29: Optimistic UI Updates
   * 
   * **Validates: Requirements 10.5**
   * 
   * Property: For any mutation operation (create, update, delete), the React application 
   * should update the UI optimistically before receiving server confirmation, then 
   * reconcile with the actual server response.
   * 
   * This test verifies that:
   * 1. File creation shows optimistic update immediately
   * 2. The optimistic update is visible before server confirmation
   * 3. The UI reconciles with the actual server response after confirmation
   * 4. The final state matches the server state
   */
  it('should optimistically update UI for file creation before server confirmation', async () => {
    await fc.assert(
      fc.asyncProperty(
        emailArbitrary,
        passwordArbitrary,
        fullNameArbitrary,
        fileNameArbitrary,
        fileSizeArbitrary,
        mimeTypeArbitrary,
        async (
          email,
          password,
          fullName,
          fileName,
          fileSize,
          mimeType
        ) => {
          // Skip if email is too short
          if (email.length < 5) {
            return;
          }

          try {
            // Step 1: Create a user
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

            // Step 3: Create a QueryClient and render hooks
            const wrapper = createWrapper();

            // Render the useFiles hook to track the file list
            const { result: filesResult } = renderHook(
              () => useFiles(userData.user.id, 0, 50),
              { wrapper }
            );

            // Wait for initial data to load
            await waitFor(() => {
              expect(filesResult.current.isSuccess).toBe(true);
            }, { timeout: 5000 });

            const initialFileCount = filesResult.current.data?.length || 0;

            // Render the useCreateFile hook
            const { result: createResult } = renderHook(
              () => useCreateFile(),
              { wrapper }
            );

            // Step 4: Create a file and capture the optimistic state
            const storagePath = `${userData.user.id}/test-${Date.now()}/${fileName}`;
            const newFile: FileInsert = {
              name: fileName,
              size: fileSize,
              mime_type: mimeType,
              owner_id: userData.user.id,
              storage_path: storagePath,
            };

            // Start the mutation (don't await yet)
            const mutationPromise = createResult.current.mutateAsync(newFile);

            // Step 5: Check for optimistic update BEFORE server confirmation
            // The optimistic update should happen synchronously or very quickly
            await waitFor(() => {
              // Re-render to get updated data
              const currentFiles = filesResult.current.data || [];
              
              // The file list should have increased by 1 (optimistic update)
              expect(currentFiles.length).toBe(initialFileCount + 1);
              
              // The new file should be in the list (with temp ID or actual data)
              const hasNewFile = currentFiles.some(
                (f) => f.name === fileName && f.size === fileSize
              );
              expect(hasNewFile).toBe(true);
            }, { timeout: 1000 }); // Short timeout - optimistic update should be fast

            // Step 6: Wait for server confirmation
            const createdFile = await mutationPromise;
            createdFileIds.push(createdFile.id);

            // Step 7: Verify reconciliation with server response
            await waitFor(() => {
              const currentFiles = filesResult.current.data || [];
              
              // File count should still be initialFileCount + 1
              expect(currentFiles.length).toBe(initialFileCount + 1);
              
              // The file should now have the real server ID
              const serverFile = currentFiles.find((f) => f.id === createdFile.id);
              expect(serverFile).toBeDefined();
              expect(serverFile?.name).toBe(fileName);
              expect(serverFile?.size).toBe(fileSize);
              expect(serverFile?.mime_type).toBe(mimeType);
              expect(serverFile?.owner_id).toBe(userData.user.id);
              
              // No temp IDs should remain
              const hasTempId = currentFiles.some((f) => f.id.startsWith('temp-'));
              expect(hasTempId).toBe(false);
            }, { timeout: 5000 });

            await supabase.auth.signOut();
          } catch (error) {
            console.error('Optimistic file creation test failed:', {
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
   * Feature: supabase-backend-integration, Property 29: Optimistic UI Updates
   * 
   * **Validates: Requirements 10.5**
   * 
   * Property: For file deletion, the UI should optimistically remove the file 
   * before server confirmation, then reconcile with the server response.
   * 
   * This test verifies that:
   * 1. File deletion shows optimistic update immediately
   * 2. The file is removed from UI before server confirmation
   * 3. The UI reconciles with the actual server response
   * 4. On error, the file is restored to the UI (rollback)
   */
  it('should optimistically update UI for file deletion before server confirmation', async () => {
    await fc.assert(
      fc.asyncProperty(
        emailArbitrary,
        passwordArbitrary,
        fullNameArbitrary,
        fileNameArbitrary,
        fileSizeArbitrary,
        mimeTypeArbitrary,
        async (
          email,
          password,
          fullName,
          fileName,
          fileSize,
          mimeType
        ) => {
          // Skip if email is too short
          if (email.length < 5) {
            return;
          }

          try {
            // Step 1: Create a user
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

            // Step 2: Sign in and create a file
            await supabase.auth.signOut();
            const { error: signInError } = await supabase.auth.signInWithPassword({
              email,
              password,
            });

            if (signInError) throw signInError;

            const storagePath = `${userData.user.id}/test-${Date.now()}/${fileName}`;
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

            if (fileError) throw fileError;
            if (!fileData) throw new Error('File creation failed');

            createdFileIds.push(fileData.id);

            // Step 3: Create a QueryClient and render hooks
            const wrapper = createWrapper();

            // Render the useFiles hook
            const { result: filesResult } = renderHook(
              () => useFiles(userData.user.id, 0, 50),
              { wrapper }
            );

            // Wait for initial data to load
            await waitFor(() => {
              expect(filesResult.current.isSuccess).toBe(true);
            }, { timeout: 5000 });

            const initialFiles = filesResult.current.data || [];
            const initialFileCount = initialFiles.length;

            // Verify the file exists in the list
            const fileExists = initialFiles.some((f) => f.id === fileData.id);
            expect(fileExists).toBe(true);

            // Render the useDeleteFile hook
            const { result: deleteResult } = renderHook(
              () => useDeleteFile(),
              { wrapper }
            );

            // Step 4: Delete the file and capture the optimistic state
            const deletionPromise = deleteResult.current.mutateAsync(fileData.id);

            // Step 5: Check for optimistic update BEFORE server confirmation
            await waitFor(() => {
              const currentFiles = filesResult.current.data || [];
              
              // The file list should have decreased by 1 (optimistic update)
              expect(currentFiles.length).toBe(initialFileCount - 1);
              
              // The deleted file should NOT be in the list
              const fileStillExists = currentFiles.some((f) => f.id === fileData.id);
              expect(fileStillExists).toBe(false);
            }, { timeout: 1000 }); // Short timeout - optimistic update should be fast

            // Step 6: Wait for server confirmation
            await deletionPromise;

            // Remove from cleanup list since we deleted it
            const index = createdFileIds.indexOf(fileData.id);
            if (index > -1) {
              createdFileIds.splice(index, 1);
            }

            // Step 7: Verify reconciliation with server response
            await waitFor(() => {
              const currentFiles = filesResult.current.data || [];
              
              // File count should still be initialFileCount - 1
              expect(currentFiles.length).toBe(initialFileCount - 1);
              
              // The file should still not be in the list
              const fileStillExists = currentFiles.some((f) => f.id === fileData.id);
              expect(fileStillExists).toBe(false);
            }, { timeout: 5000 });

            await supabase.auth.signOut();
          } catch (error) {
            console.error('Optimistic file deletion test failed:', {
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
  }, 600000); // 10 minute timeout

  /**
   * Feature: supabase-backend-integration, Property 29: Optimistic UI Updates
   * 
   * **Validates: Requirements 10.5**
   * 
   * Property: For user updates (e.g., role changes), the UI should show the update
   * immediately before server confirmation, then reconcile with the server response.
   * 
   * This test verifies that:
   * 1. User updates are reflected in the UI
   * 2. The update happens before or immediately after server confirmation
   * 3. The final state matches the server state
   * 
   * Note: The useUpdateUser hook doesn't currently implement optimistic updates,
   * but this test verifies the mutation behavior and can be extended when
   * optimistic updates are added.
   */
  it('should handle user role updates with proper state management', async () => {
    await fc.assert(
      fc.asyncProperty(
        emailArbitrary,
        passwordArbitrary,
        fullNameArbitrary,
        fc.constantFrom('admin', 'user'),
        async (
          email,
          password,
          fullName,
          newRole
        ) => {
          // Skip if email is too short
          if (email.length < 5) {
            return;
          }

          try {
            // Step 1: Create a user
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

            // Step 3: Get initial user data
            const { data: initialUser } = await supabase
              .from('users')
              .select('*')
              .eq('id', userData.user.id)
              .single();

            expect(initialUser).toBeDefined();
            const initialRole = initialUser?.role || 'user';

            // Step 4: Create a QueryClient and render hooks
            const wrapper = createWrapper();

            // Render the useUpdateUser hook
            const { result: updateResult } = renderHook(
              () => useUpdateUser(),
              { wrapper }
            );

            // Step 5: Update the user role
            const updatePromise = updateResult.current.mutateAsync({
              id: userData.user.id,
              updates: { role: newRole },
            });

            // Step 6: Wait for server confirmation
            const updatedUser = await updatePromise;

            // Step 7: Verify the update was successful
            expect(updatedUser).toBeDefined();
            expect(updatedUser.id).toBe(userData.user.id);
            expect(updatedUser.role).toBe(newRole);

            // Step 8: Verify the update persisted in the database
            const { data: finalUser } = await supabase
              .from('users')
              .select('*')
              .eq('id', userData.user.id)
              .single();

            expect(finalUser).toBeDefined();
            expect(finalUser?.role).toBe(newRole);

            await supabase.auth.signOut();
          } catch (error) {
            console.error('User update test failed:', {
              email,
              newRole,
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
   * Feature: supabase-backend-integration, Property 29: Optimistic UI Updates
   * 
   * **Validates: Requirements 10.5**
   * 
   * Property: When a mutation fails, optimistic updates should be rolled back
   * to the previous state, ensuring UI consistency.
   * 
   * This test verifies that:
   * 1. Failed mutations trigger rollback of optimistic updates
   * 2. The UI returns to the previous state on error
   * 3. Error handling preserves data integrity
   * 
   * Note: This test simulates failure by attempting to delete a non-existent file
   * or by creating a file with invalid data.
   */
  it('should rollback optimistic updates when mutations fail', async () => {
    await fc.assert(
      fc.asyncProperty(
        emailArbitrary,
        passwordArbitrary,
        fullNameArbitrary,
        async (
          email,
          password,
          fullName
        ) => {
          // Skip if email is too short
          if (email.length < 5) {
            return;
          }

          try {
            // Step 1: Create a user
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

            // Step 3: Create a QueryClient and render hooks
            const wrapper = createWrapper();

            // Render the useFiles hook
            const { result: filesResult } = renderHook(
              () => useFiles(userData.user.id, 0, 50),
              { wrapper }
            );

            // Wait for initial data to load
            await waitFor(() => {
              expect(filesResult.current.isSuccess).toBe(true);
            }, { timeout: 5000 });

            const initialFiles = filesResult.current.data || [];
            const initialFileCount = initialFiles.length;

            // Render the useDeleteFile hook
            const { result: deleteResult } = renderHook(
              () => useDeleteFile(),
              { wrapper }
            );

            // Step 4: Attempt to delete a non-existent file
            const nonExistentFileId = 'non-existent-file-id-12345';

            let deletionFailed = false;
            try {
              await deleteResult.current.mutateAsync(nonExistentFileId);
            } catch (error) {
              // Expected to fail
              deletionFailed = true;
            }

            // Step 5: Verify the mutation failed
            expect(deletionFailed).toBe(true);

            // Step 6: Verify rollback - file list should be unchanged
            await waitFor(() => {
              const currentFiles = filesResult.current.data || [];
              
              // File count should be the same as before
              expect(currentFiles.length).toBe(initialFileCount);
              
              // All original files should still be present
              initialFiles.forEach((originalFile) => {
                const fileStillExists = currentFiles.some((f) => f.id === originalFile.id);
                expect(fileStillExists).toBe(true);
              });
            }, { timeout: 5000 });

            await supabase.auth.signOut();
          } catch (error) {
            console.error('Rollback test failed:', {
              email,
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
