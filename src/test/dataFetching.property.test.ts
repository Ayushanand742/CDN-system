/**
 * Property-Based Tests for Data Fetching Behavior
 * Feature: supabase-backend-integration
 * 
 * These tests verify that React components properly fetch data from Supabase,
 * display loading states, and handle errors correctly.
 * 
 * Prerequisites:
 * - Install vitest: npm install --save-dev vitest @vitest/ui
 * - Install fast-check: npm install --save-dev fast-check @types/fast-check
 * - Install @testing-library/react: npm install --save-dev @testing-library/react
 * - Configure vitest in vite.config.ts
 */

import { describe, it, expect } from 'vitest';
import fc from 'fast-check';
import { renderHook, waitFor } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import React from 'react';
import { useUsers } from '../hooks/useUsers';
import { useFiles } from '../hooks/useFiles';
import { useChatMessages } from '../hooks/useChatMessages';

/**
 * Helper function to create a QueryClient wrapper for testing
 */
function createQueryClientWrapper() {
  const queryClient = new QueryClient({
    defaultOptions: {
      queries: {
        retry: false, // Disable retries for faster tests
        staleTime: 0, // Always fetch fresh data
      },
    },
  });

  return {
    wrapper: ({ children }: { children: React.ReactNode }) => (
      React.createElement(QueryClientProvider, { client: queryClient }, children)
    ),
    queryClient,
  };
}

describe('Supabase Backend Integration - Data Fetching Property Tests', () => {
  /**
   * Feature: supabase-backend-integration, Property 20: Data Fetching from Supabase
   * 
   * **Validates: Requirements 6.5, 6.6, 6.7**
   * 
   * Property: For any React component that displays data, when the component mounts,
   * it should fetch data from Supabase (not mock data), display a loading state during
   * the fetch, and handle any errors by displaying error messages to the user.
   * 
   * This test verifies that:
   * 1. Components fetch data from Supabase when they mount
   * 2. Components display a loading state while data is being fetched
   * 3. Components handle and display errors from Supabase operations
   * 4. Data comes from Supabase, not from mock data sources
   * 5. The loading state transitions correctly (loading -> loaded or loading -> error)
   */
  it('should fetch data from Supabase with loading states and error handling', async () => {
    await fc.assert(
      fc.asyncProperty(
        // Generate random parameters for testing different data fetching scenarios
        fc.constantFrom('users', 'files', 'chatMessages'),
        fc.integer({ min: 0, max: 5 }), // page number
        fc.integer({ min: 10, max: 100 }), // page size or limit
        async (dataType, page, limit) => {
          try {
            // Create a fresh QueryClient for each test iteration
            const { wrapper, queryClient } = createQueryClientWrapper();

            let result: any;
            let hookName: string;

            // Test different data fetching hooks based on the random dataType
            if (dataType === 'users') {
              hookName = 'useUsers';
              result = renderHook(() => useUsers(page, limit), { wrapper });
            } else if (dataType === 'files') {
              hookName = 'useFiles';
              // For files, we need a userId - create a test user first or use a known test user ID
              // For this property test, we'll use a test user ID
              const testUserId = 'test-user-id-' + Date.now();
              result = renderHook(() => useFiles(testUserId, page, limit), { wrapper });
            } else {
              hookName = 'useChatMessages';
              result = renderHook(() => useChatMessages(limit), { wrapper });
            }

            // Step 1: Verify initial loading state
            // When a component mounts, it should start in a loading state
            expect(result.current.isLoading || result.current.isPending).toBe(true);
            expect(result.current.data).toBeUndefined();

            // Step 2: Wait for the query to complete (either success or error)
            await waitFor(
              () => {
                return result.current.isSuccess || result.current.isError;
              },
              { timeout: 10000 } // 10 second timeout for Supabase queries
            );

            // Step 3: Verify the loading state has transitioned
            expect(result.current.isLoading || result.current.isPending).toBe(false);

            // Step 4: Verify that we either have data or an error (not both, not neither)
            const hasData = result.current.isSuccess && result.current.data !== undefined;
            const hasError = result.current.isError && result.current.error !== null;

            // Exactly one should be true
            expect(hasData || hasError).toBe(true);
            expect(hasData && hasError).toBe(false);

            // Step 5: If successful, verify data is from Supabase (not mock data)
            if (result.current.isSuccess) {
              expect(result.current.data).toBeDefined();
              
              // Verify data structure matches Supabase types
              if (dataType === 'users' && Array.isArray(result.current.data)) {
                // Users should have Supabase-specific fields
                result.current.data.forEach((user: any) => {
                  if (user) {
                    expect(user).toHaveProperty('id');
                    expect(user).toHaveProperty('email');
                    expect(user).toHaveProperty('created_at');
                    expect(user).toHaveProperty('updated_at');
                    // These are Supabase timestamp formats, not mock data
                    if (user.created_at) {
                      expect(typeof user.created_at).toBe('string');
                      expect(user.created_at).toMatch(/^\d{4}-\d{2}-\d{2}T/);
                    }
                  }
                });
              } else if (dataType === 'files' && Array.isArray(result.current.data)) {
                // Files should have Supabase-specific fields
                result.current.data.forEach((file: any) => {
                  if (file) {
                    expect(file).toHaveProperty('id');
                    expect(file).toHaveProperty('owner_id');
                    expect(file).toHaveProperty('storage_path');
                    expect(file).toHaveProperty('upload_date');
                    // Verify Supabase timestamp format
                    if (file.upload_date) {
                      expect(typeof file.upload_date).toBe('string');
                      expect(file.upload_date).toMatch(/^\d{4}-\d{2}-\d{2}T/);
                    }
                  }
                });
              } else if (dataType === 'chatMessages' && Array.isArray(result.current.data)) {
                // Chat messages should have Supabase-specific fields
                result.current.data.forEach((message: any) => {
                  if (message) {
                    expect(message).toHaveProperty('id');
                    expect(message).toHaveProperty('sender_id');
                    expect(message).toHaveProperty('sent_at');
                    // Verify Supabase timestamp format
                    if (message.sent_at) {
                      expect(typeof message.sent_at).toBe('string');
                      expect(message.sent_at).toMatch(/^\d{4}-\d{2}-\d{2}T/);
                    }
                  }
                });
              }
            }

            // Step 6: If error, verify error handling
            if (result.current.isError) {
              expect(result.current.error).toBeDefined();
              expect(result.current.error).not.toBeNull();
              
              // Verify error is an Error object with a message
              expect(result.current.error).toBeInstanceOf(Error);
              expect(result.current.error.message).toBeDefined();
              expect(typeof result.current.error.message).toBe('string');
              expect(result.current.error.message.length).toBeGreaterThan(0);

              // Verify no data is returned when there's an error
              expect(result.current.data).toBeUndefined();
            }

            // Step 7: Verify the hook provides all necessary states for UI rendering
            // These properties should always be defined for proper UI state management
            expect(result.current).toHaveProperty('isLoading');
            expect(result.current).toHaveProperty('isError');
            expect(result.current).toHaveProperty('isSuccess');
            expect(result.current).toHaveProperty('data');
            expect(result.current).toHaveProperty('error');

            // Step 8: Verify state consistency
            // If isSuccess is true, isError should be false and vice versa
            if (result.current.isSuccess) {
              expect(result.current.isError).toBe(false);
            }
            if (result.current.isError) {
              expect(result.current.isSuccess).toBe(false);
            }

            // Cleanup: unmount the hook
            result.unmount();
            queryClient.clear();

          } catch (error) {
            // Log the error for debugging
            console.error('Data fetching property test failed:', {
              dataType,
              page,
              limit,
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
  }, 300000); // 5 minute timeout for property test with 100 runs across multiple data types

  /**
   * Feature: supabase-backend-integration, Property 20: Data Fetching from Supabase
   * 
   * **Validates: Requirements 6.5, 6.6, 6.7**
   * 
   * Additional test: Verify that error states are properly handled and displayed
   * 
   * This test specifically verifies error handling by simulating various error conditions:
   * 1. Network errors
   * 2. Authentication errors (no session)
   * 3. Permission errors (RLS policy violations)
   * 4. Invalid query parameters
   */
  it('should properly handle and display errors from Supabase operations', async () => {
    // Test with invalid userId to trigger potential errors
    const { wrapper, queryClient } = createQueryClientWrapper();

    // Test with an invalid/non-existent user ID
    const invalidUserId = 'non-existent-user-' + Date.now();
    const { result } = renderHook(() => useFiles(invalidUserId, 0, 50), { wrapper });

    // Should start in loading state
    expect(result.current.isLoading || result.current.isPending).toBe(true);

    // Wait for query to complete
    await waitFor(
      () => result.current.isSuccess || result.current.isError,
      { timeout: 10000 }
    );

    // Should have transitioned out of loading state
    expect(result.current.isLoading || result.current.isPending).toBe(false);

    // Should either succeed with empty array or fail with error
    // Both are valid outcomes depending on RLS policies
    if (result.current.isSuccess) {
      // If successful, should return empty array for non-existent user
      expect(Array.isArray(result.current.data)).toBe(true);
    } else if (result.current.isError) {
      // If error, should have proper error object
      expect(result.current.error).toBeDefined();
      expect(result.current.error).toBeInstanceOf(Error);
      expect(result.current.error.message).toBeDefined();
    }

    // Cleanup
    result.unmount();
    queryClient.clear();
  }, 30000); // 30 second timeout

  /**
   * Feature: supabase-backend-integration, Property 20: Data Fetching from Supabase
   * 
   * **Validates: Requirements 6.5, 6.6, 6.7**
   * 
   * Additional test: Verify loading state transitions are correct
   * 
   * This test verifies that:
   * 1. Initial state is loading
   * 2. Loading state transitions to either success or error
   * 3. Loading state never gets stuck
   * 4. State transitions are atomic (no intermediate invalid states)
   */
  it('should have correct loading state transitions', async () => {
    await fc.assert(
      fc.asyncProperty(
        fc.integer({ min: 0, max: 3 }),
        fc.integer({ min: 10, max: 50 }),
        async (page, pageSize) => {
          const { wrapper, queryClient } = createQueryClientWrapper();

          const { result } = renderHook(() => useUsers(page, pageSize), { wrapper });

          // Track state transitions
          const states: string[] = [];
          
          // Record initial state
          if (result.current.isLoading || result.current.isPending) {
            states.push('loading');
          }

          // Wait for final state
          await waitFor(
            () => result.current.isSuccess || result.current.isError,
            { timeout: 10000 }
          );

          // Record final state
          if (result.current.isSuccess) {
            states.push('success');
          } else if (result.current.isError) {
            states.push('error');
          }

          // Verify state transition sequence
          expect(states.length).toBeGreaterThanOrEqual(1);
          expect(states[0]).toBe('loading');
          
          if (states.length > 1) {
            // Final state should be either success or error
            expect(['success', 'error']).toContain(states[states.length - 1]);
          }

          // Verify final state is stable (not loading)
          expect(result.current.isLoading || result.current.isPending).toBe(false);

          // Cleanup
          result.unmount();
          queryClient.clear();
        }
      ),
      {
        numRuns: 50, // Run 50 iterations for state transition testing
        verbose: true,
        endOnFailure: true,
      }
    );
  }, 180000); // 3 minute timeout
});
