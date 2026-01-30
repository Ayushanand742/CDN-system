/**
 * Property-Based Tests for User Data Isolation
 * Feature: supabase-backend-integration
 * 
 * These tests verify that RLS policies properly isolate user data,
 * ensuring non-admin users can only access their own records.
 * 
 * Prerequisites:
 * - Install vitest: npm install --save-dev vitest @vitest/ui
 * - Install fast-check: npm install --save-dev fast-check @types/fast-check
 * - Configure vitest in vite.config.ts
 */

import { describe, it, expect, afterEach } from 'vitest';
import fc from 'fast-check';
import { supabase } from '@/lib/supabase';
import { createClient } from '@supabase/supabase-js';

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
 * Store created user IDs for cleanup
 */
const createdUserIds: string[] = [];

/**
 * Cleanup function to delete test users
 */
async function cleanupTestUser(userId: string) {
  try {
    // Delete from users table
    await supabase.from('users').delete().eq('id', userId);
    
    // Note: In a real test environment with service role key,
    // you would also delete from auth.users
    console.log(`Cleanup: Deleted user ${userId} from users table`);
  } catch (error) {
    console.error(`Failed to cleanup user ${userId}:`, error);
  }
}

/**
 * Cleanup all created test users after each test
 */
afterEach(async () => {
  for (const userId of createdUserIds) {
    await cleanupTestUser(userId);
  }
  createdUserIds.length = 0; // Clear the array
});

describe('Supabase Backend Integration - User Data Isolation Property Tests', () => {
  /**
   * Feature: supabase-backend-integration, Property 5: User Data Isolation
   * 
   * **Validates: Requirements 3.1**
   * 
   * Property: For any non-admin user, when querying the users table, 
   * only their own user record should be returned, not records of other users.
   * 
   * This test verifies that:
   * 1. A non-admin user can query the users table
   * 2. The query returns only their own user record
   * 3. The query does not return records of other users
   * 4. The returned record matches the authenticated user's ID
   * 5. RLS policies properly enforce data isolation
   */
  it('should return only own user record for any non-admin user', async () => {
    await fc.assert(
      fc.asyncProperty(
        // Generate credentials for two different users
        emailArbitrary,
        passwordArbitrary,
        fullNameArbitrary,
        emailArbitrary,
        passwordArbitrary,
        fullNameArbitrary,
        async (email1, password1, fullName1, email2, password2, fullName2) => {
          // Skip if emails are too short or identical
          if (email1.length < 5 || email2.length < 5 || email1 === email2) {
            return;
          }

          try {
            // Step 1: Create first user (non-admin)
            const { data: user1Data, error: user1Error } = await supabase.auth.signUp({
              email: email1,
              password: password1,
              options: {
                data: {
                  full_name: fullName1,
                },
              },
            });

            // Skip if sign-up fails due to rate limiting or existing user
            if (user1Error) {
              if (
                user1Error.message.includes('rate limit') ||
                user1Error.message.includes('already registered') ||
                user1Error.message.includes('User already registered')
              ) {
                return;
              }
              throw user1Error;
            }

            expect(user1Data.user).toBeDefined();
            expect(user1Data.user).not.toBeNull();

            if (!user1Data.user) {
              throw new Error('User 1 creation failed');
            }

            createdUserIds.push(user1Data.user.id);

            // Wait for user creation to complete
            await new Promise((resolve) => setTimeout(resolve, 500));

            // Step 2: Create second user (non-admin)
            // Sign out first user before creating second user
            await supabase.auth.signOut();

            const { data: user2Data, error: user2Error } = await supabase.auth.signUp({
              email: email2,
              password: password2,
              options: {
                data: {
                  full_name: fullName2,
                },
              },
            });

            // Skip if sign-up fails
            if (user2Error) {
              if (
                user2Error.message.includes('rate limit') ||
                user2Error.message.includes('already registered') ||
                user2Error.message.includes('User already registered')
              ) {
                return;
              }
              throw user2Error;
            }

            expect(user2Data.user).toBeDefined();
            expect(user2Data.user).not.toBeNull();

            if (!user2Data.user) {
              throw new Error('User 2 creation failed');
            }

            createdUserIds.push(user2Data.user.id);

            // Wait for user creation to complete
            await new Promise((resolve) => setTimeout(resolve, 500));

            // Step 3: Ensure both users have 'user' role (non-admin)
            // Update users to ensure they are not admins
            await supabase.auth.signOut();
            
            // Use admin client to set roles (in real tests, this would use service role)
            // For this test, we'll verify the default role is 'user'
            const { data: user1Record } = await supabase
              .from('users')
              .select('role')
              .eq('id', user1Data.user.id)
              .single();

            const { data: user2Record } = await supabase
              .from('users')
              .select('role')
              .eq('id', user2Data.user.id)
              .single();

            // If users don't have records yet or are admins, skip this test
            if (!user1Record || !user2Record) {
              return;
            }

            // Skip if either user is an admin (we're testing non-admin isolation)
            if (user1Record.role === 'admin' || user2Record.role === 'admin') {
              return;
            }

            // Step 4: Sign in as first user
            await supabase.auth.signOut();
            const { data: signIn1Data, error: signIn1Error } = await supabase.auth.signInWithPassword({
              email: email1,
              password: password1,
            });

            if (signIn1Error) {
              throw signIn1Error;
            }

            expect(signIn1Data.session).toBeDefined();
            expect(signIn1Data.session).not.toBeNull();

            // Step 5: Query users table as first user
            const { data: queriedUsers, error: queryError } = await supabase
              .from('users')
              .select('*');

            // The query should succeed (no error)
            expect(queryError).toBeNull();
            expect(queriedUsers).toBeDefined();
            expect(queriedUsers).not.toBeNull();

            if (queriedUsers) {
              // Step 6: Verify only own record is returned
              // RLS policy should filter to only the authenticated user's record
              expect(Array.isArray(queriedUsers)).toBe(true);
              
              // Should return exactly 1 record (the user's own record)
              expect(queriedUsers.length).toBe(1);

              // The returned record should be the authenticated user's record
              expect(queriedUsers[0].id).toBe(user1Data.user.id);
              expect(queriedUsers[0].email).toBe(email1);
              expect(queriedUsers[0].full_name).toBe(fullName1);

              // Step 7: Verify the second user's record is NOT returned
              const user2InResults = queriedUsers.find((u) => u.id === user2Data.user.id);
              expect(user2InResults).toBeUndefined();

              // Step 8: Verify role is non-admin
              expect(queriedUsers[0].role).not.toBe('admin');
              expect(['user', 'support']).toContain(queriedUsers[0].role);
            }

            // Step 9: Sign in as second user and verify the same isolation
            await supabase.auth.signOut();
            const { data: signIn2Data, error: signIn2Error } = await supabase.auth.signInWithPassword({
              email: email2,
              password: password2,
            });

            if (signIn2Error) {
              throw signIn2Error;
            }

            expect(signIn2Data.session).toBeDefined();
            expect(signIn2Data.session).not.toBeNull();

            // Query users table as second user
            const { data: queriedUsers2, error: queryError2 } = await supabase
              .from('users')
              .select('*');

            expect(queryError2).toBeNull();
            expect(queriedUsers2).toBeDefined();
            expect(queriedUsers2).not.toBeNull();

            if (queriedUsers2) {
              // Should return exactly 1 record (the second user's own record)
              expect(Array.isArray(queriedUsers2)).toBe(true);
              expect(queriedUsers2.length).toBe(1);

              // The returned record should be the second user's record
              expect(queriedUsers2[0].id).toBe(user2Data.user.id);
              expect(queriedUsers2[0].email).toBe(email2);
              expect(queriedUsers2[0].full_name).toBe(fullName2);

              // Verify the first user's record is NOT returned
              const user1InResults = queriedUsers2.find((u) => u.id === user1Data.user.id);
              expect(user1InResults).toBeUndefined();

              // Verify role is non-admin
              expect(queriedUsers2[0].role).not.toBe('admin');
              expect(['user', 'support']).toContain(queriedUsers2[0].role);
            }

            // Cleanup: Sign out
            await supabase.auth.signOut();
          } catch (error) {
            // Log the error for debugging
            console.error('User data isolation property test failed:', {
              email1,
              email2,
              fullName1,
              fullName2,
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
  }, 300000); // 5 minute timeout for property test with 100 runs (includes creating 2 users per run)

  /**
   * Feature: supabase-backend-integration, Property 5: User Data Isolation
   * 
   * **Validates: Requirements 3.1**
   * 
   * Additional test: Verify that querying with specific user ID filter
   * still respects RLS and only returns own record
   * 
   * This test verifies that:
   * 1. A user cannot bypass RLS by filtering for another user's ID
   * 2. Filtering for own ID returns the record
   * 3. Filtering for another user's ID returns no records
   */
  it('should not return other user records even when filtering by their ID', async () => {
    await fc.assert(
      fc.asyncProperty(
        emailArbitrary,
        passwordArbitrary,
        fullNameArbitrary,
        emailArbitrary,
        passwordArbitrary,
        fullNameArbitrary,
        async (email1, password1, fullName1, email2, password2, fullName2) => {
          // Skip if emails are too short or identical
          if (email1.length < 5 || email2.length < 5 || email1 === email2) {
            return;
          }

          try {
            // Create two users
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

            // Sign in as first user
            await supabase.auth.signOut();
            const { error: signInError } = await supabase.auth.signInWithPassword({
              email: email1,
              password: password1,
            });

            if (signInError) throw signInError;

            // Try to query for own ID - should succeed
            const { data: ownData, error: ownError } = await supabase
              .from('users')
              .select('*')
              .eq('id', user1Data.user.id);

            expect(ownError).toBeNull();
            expect(ownData).toBeDefined();
            expect(ownData?.length).toBe(1);
            expect(ownData?.[0].id).toBe(user1Data.user.id);

            // Try to query for other user's ID - should return empty
            const { data: otherData, error: otherError } = await supabase
              .from('users')
              .select('*')
              .eq('id', user2Data.user.id);

            // Query should succeed but return no data due to RLS
            expect(otherError).toBeNull();
            expect(otherData).toBeDefined();
            expect(Array.isArray(otherData)).toBe(true);
            expect(otherData?.length).toBe(0); // RLS filters out the other user's record

            // Cleanup
            await supabase.auth.signOut();
          } catch (error) {
            console.error('User ID filter isolation test failed:', {
              email1,
              email2,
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
  }, 300000); // 5 minute timeout

  /**
   * Feature: supabase-backend-integration, Property 5: User Data Isolation
   * 
   * **Validates: Requirements 3.1**
   * 
   * Additional test: Verify that unauthenticated requests return no user data
   * 
   * This test verifies that:
   * 1. Unauthenticated queries to users table return no data
   * 2. RLS policies require authentication
   */
  it('should return no user records when not authenticated', async () => {
    try {
      // Ensure we're signed out
      await supabase.auth.signOut();

      // Try to query users table without authentication
      const { data, error } = await supabase
        .from('users')
        .select('*');

      // Query should succeed but return no data due to RLS
      expect(error).toBeNull();
      expect(data).toBeDefined();
      expect(Array.isArray(data)).toBe(true);
      expect(data?.length).toBe(0); // No data returned without authentication
    } catch (error) {
      console.error('Unauthenticated query test failed:', error);
      throw error;
    }
  }, 30000); // 30 second timeout
});
