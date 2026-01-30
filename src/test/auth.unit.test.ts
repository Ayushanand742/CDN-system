/**
 * Unit Tests for Supabase Authentication Flows
 * Feature: supabase-backend-integration
 * Task: 17.1
 * 
 * These tests verify specific authentication scenarios including:
 * - Sign-up with valid credentials
 * - Sign-in with valid credentials
 * - Sign-in with invalid credentials
 * - Sign-out
 * - Password reset
 * 
 * Requirements: 2.1, 2.2, 2.3, 2.4, 2.7
 */

import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { supabase } from '@/lib/supabase';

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
    
    // Note: Deleting from auth requires service role key
    // In production tests, use supabase.auth.admin.deleteUser(userId)
    console.log(`Cleanup: Deleted user ${userId} from users table`);
  } catch (error) {
    console.error(`Failed to cleanup user ${userId}:`, error);
  }
}

/**
 * Cleanup all created test users after each test
 */
afterEach(async () => {
  // Sign out to clear any active sessions
  await supabase.auth.signOut();
  
  // Clean up created users
  for (const userId of createdUserIds) {
    await cleanupTestUser(userId);
  }
  createdUserIds.length = 0;
});

describe('Authentication Flows - Unit Tests', () => {
  /**
   * Test: Sign-up with valid credentials
   * Requirement: 2.1, 2.2
   * 
   * Verifies that:
   * - User can sign up with valid email and password
   * - Auth user is created
   * - Database record is created in users table
   * - User data matches provided credentials
   */
  describe('Sign-up with valid credentials', () => {
    it('should successfully sign up a new user with valid credentials', async () => {
      const email = `test-signup-${Date.now()}@example.com`;
      const password = 'ValidPassword123!';
      const fullName = 'Test User';

      // Attempt to sign up
      const { data, error } = await supabase.auth.signUp({
        email,
        password,
        options: {
          data: {
            full_name: fullName,
          },
        },
      });

      // Verify sign-up succeeded
      expect(error).toBeNull();
      expect(data).toBeDefined();
      expect(data.user).toBeDefined();
      expect(data.user).not.toBeNull();

      if (data.user) {
        // Track for cleanup
        createdUserIds.push(data.user.id);

        // Verify user properties
        expect(data.user.email).toBe(email);
        expect(data.user.id).toBeDefined();
        expect(data.user.id.length).toBeGreaterThan(0);

        // Wait for database trigger to create user record
        await new Promise((resolve) => setTimeout(resolve, 500));

        // Verify database record was created
        const { data: userData, error: dbError } = await supabase
          .from('users')
          .select('*')
          .eq('id', data.user.id)
          .single();

        expect(dbError).toBeNull();
        expect(userData).toBeDefined();
        expect(userData).not.toBeNull();

        if (userData) {
          expect(userData.email).toBe(email);
          expect(userData.full_name).toBe(fullName);
          expect(userData.id).toBe(data.user.id);
          expect(userData.role).toBeDefined();
          expect(['admin', 'user', 'support']).toContain(userData.role);
        }
      }
    });

    it('should fail to sign up with invalid email format', async () => {
      const invalidEmail = 'not-an-email';
      const password = 'ValidPassword123!';

      const { data, error } = await supabase.auth.signUp({
        email: invalidEmail,
        password,
      });

      // Verify sign-up failed
      expect(error).toBeDefined();
      expect(error?.message).toBeDefined();
      expect(data.user).toBeNull();
    });

    it('should fail to sign up with weak password', async () => {
      const email = `test-weak-password-${Date.now()}@example.com`;
      const weakPassword = '123'; // Too short

      const { data, error } = await supabase.auth.signUp({
        email,
        password: weakPassword,
      });

      // Verify sign-up failed due to weak password
      expect(error).toBeDefined();
      expect(error?.message).toBeDefined();
      expect(data.user).toBeNull();
    });

    it('should fail to sign up with duplicate email', async () => {
      const email = `test-duplicate-${Date.now()}@example.com`;
      const password = 'ValidPassword123!';

      // First sign-up should succeed
      const { data: firstData, error: firstError } = await supabase.auth.signUp({
        email,
        password,
      });

      expect(firstError).toBeNull();
      expect(firstData.user).toBeDefined();

      if (firstData.user) {
        createdUserIds.push(firstData.user.id);
      }

      // Wait a moment
      await new Promise((resolve) => setTimeout(resolve, 500));

      // Sign out
      await supabase.auth.signOut();

      // Second sign-up with same email should fail
      const { data: secondData, error: secondError } = await supabase.auth.signUp({
        email,
        password,
      });

      // Verify second sign-up failed or returned existing user
      if (secondError) {
        expect(secondError.message).toMatch(/already registered|already exists|User already registered/i);
      } else {
        // Some Supabase configurations may return the existing user
        expect(secondData.user).toBeDefined();
      }
    });
  });

  /**
   * Test: Sign-in with valid credentials
   * Requirement: 2.3
   * 
   * Verifies that:
   * - User can sign in with correct credentials
   * - Session is established
   * - Access token is returned
   * - User information is correct
   */
  describe('Sign-in with valid credentials', () => {
    it('should successfully sign in with valid credentials', async () => {
      const email = `test-signin-valid-${Date.now()}@example.com`;
      const password = 'ValidPassword123!';
      const fullName = 'Sign In Test User';

      // First, create a user
      const { data: signUpData, error: signUpError } = await supabase.auth.signUp({
        email,
        password,
        options: {
          data: {
            full_name: fullName,
          },
        },
      });

      expect(signUpError).toBeNull();
      expect(signUpData.user).toBeDefined();

      if (signUpData.user) {
        createdUserIds.push(signUpData.user.id);
      }

      // Wait for user creation
      await new Promise((resolve) => setTimeout(resolve, 500));

      // Sign out from sign-up session
      await supabase.auth.signOut();

      // Now sign in with the credentials
      const { data: signInData, error: signInError } = await supabase.auth.signInWithPassword({
        email,
        password,
      });

      // Verify sign-in succeeded
      expect(signInError).toBeNull();
      expect(signInData).toBeDefined();
      expect(signInData.user).toBeDefined();
      expect(signInData.user).not.toBeNull();
      expect(signInData.session).toBeDefined();
      expect(signInData.session).not.toBeNull();

      if (signInData.session) {
        // Verify session properties
        expect(signInData.session.access_token).toBeDefined();
        expect(signInData.session.access_token).not.toBeNull();
        expect(typeof signInData.session.access_token).toBe('string');
        expect(signInData.session.access_token.length).toBeGreaterThan(0);

        // Verify access token is JWT format (three parts separated by dots)
        const tokenParts = signInData.session.access_token.split('.');
        expect(tokenParts.length).toBe(3);

        // Verify refresh token
        expect(signInData.session.refresh_token).toBeDefined();
        expect(signInData.session.refresh_token).not.toBeNull();

        // Verify expiration
        expect(signInData.session.expires_at).toBeDefined();
        expect(signInData.session.expires_at).toBeGreaterThan(Date.now() / 1000);
        expect(signInData.session.expires_in).toBeDefined();
        expect(signInData.session.expires_in).toBeGreaterThan(0);
      }

      if (signInData.user) {
        // Verify user properties
        expect(signInData.user.email).toBe(email);
        expect(signInData.user.id).toBe(signUpData.user?.id);
      }
    });

    it('should establish an active session after sign-in', async () => {
      const email = `test-session-${Date.now()}@example.com`;
      const password = 'ValidPassword123!';

      // Create user
      const { data: signUpData, error: signUpError } = await supabase.auth.signUp({
        email,
        password,
      });

      expect(signUpError).toBeNull();
      if (signUpData.user) {
        createdUserIds.push(signUpData.user.id);
      }

      await new Promise((resolve) => setTimeout(resolve, 500));
      await supabase.auth.signOut();

      // Sign in
      const { error: signInError } = await supabase.auth.signInWithPassword({
        email,
        password,
      });

      expect(signInError).toBeNull();

      // Verify session is active
      const { data: sessionData, error: sessionError } = await supabase.auth.getSession();

      expect(sessionError).toBeNull();
      expect(sessionData.session).toBeDefined();
      expect(sessionData.session).not.toBeNull();

      if (sessionData.session) {
        expect(sessionData.session.access_token).toBeDefined();
        expect(sessionData.session.user).toBeDefined();
        expect(sessionData.session.user.email).toBe(email);
      }
    });
  });

  /**
   * Test: Sign-in with invalid credentials
   * Requirement: 2.3
   * 
   * Verifies that:
   * - Sign-in fails with incorrect password
   * - Sign-in fails with non-existent email
   * - No session is established
   * - Appropriate error messages are returned
   */
  describe('Sign-in with invalid credentials', () => {
    it('should fail to sign in with incorrect password', async () => {
      const email = `test-wrong-password-${Date.now()}@example.com`;
      const correctPassword = 'CorrectPassword123!';
      const wrongPassword = 'WrongPassword456!';

      // Create user
      const { data: signUpData, error: signUpError } = await supabase.auth.signUp({
        email,
        password: correctPassword,
      });

      expect(signUpError).toBeNull();
      if (signUpData.user) {
        createdUserIds.push(signUpData.user.id);
      }

      await new Promise((resolve) => setTimeout(resolve, 500));
      await supabase.auth.signOut();

      // Try to sign in with wrong password
      const { data: signInData, error: signInError } = await supabase.auth.signInWithPassword({
        email,
        password: wrongPassword,
      });

      // Verify sign-in failed
      expect(signInError).toBeDefined();
      expect(signInError).not.toBeNull();

      if (signInError) {
        expect(
          signInError.message.toLowerCase().includes('invalid') ||
          signInError.message.toLowerCase().includes('credentials') ||
          signInError.message.toLowerCase().includes('password')
        ).toBe(true);
      }

      // Verify no session was established
      expect(signInData.session).toBeNull();
      expect(signInData.user).toBeNull();
    });

    it('should fail to sign in with non-existent email', async () => {
      const nonExistentEmail = `nonexistent-${Date.now()}-${Math.random().toString(36).substring(7)}@example.com`;
      const password = 'SomePassword123!';

      // Try to sign in with non-existent email
      const { data: signInData, error: signInError } = await supabase.auth.signInWithPassword({
        email: nonExistentEmail,
        password,
      });

      // Verify sign-in failed
      expect(signInError).toBeDefined();
      expect(signInError).not.toBeNull();

      if (signInError) {
        expect(
          signInError.message.toLowerCase().includes('invalid') ||
          signInError.message.toLowerCase().includes('credentials') ||
          signInError.message.toLowerCase().includes('not found')
        ).toBe(true);
      }

      // Verify no session was established
      expect(signInData.session).toBeNull();
      expect(signInData.user).toBeNull();
    });

    it('should fail to sign in with empty credentials', async () => {
      // Try to sign in with empty email
      const { data: data1, error: error1 } = await supabase.auth.signInWithPassword({
        email: '',
        password: 'SomePassword123!',
      });

      expect(error1).toBeDefined();
      expect(data1.session).toBeNull();

      // Try to sign in with empty password
      const { data: data2, error: error2 } = await supabase.auth.signInWithPassword({
        email: 'test@example.com',
        password: '',
      });

      expect(error2).toBeDefined();
      expect(data2.session).toBeNull();
    });

    it('should not expose whether email exists in error messages', async () => {
      const nonExistentEmail = `nonexistent-${Date.now()}@example.com`;
      const existingEmail = `existing-${Date.now()}@example.com`;
      const password = 'TestPassword123!';

      // Create a user
      const { data: signUpData, error: signUpError } = await supabase.auth.signUp({
        email: existingEmail,
        password,
      });

      expect(signUpError).toBeNull();
      if (signUpData.user) {
        createdUserIds.push(signUpData.user.id);
      }

      await new Promise((resolve) => setTimeout(resolve, 500));
      await supabase.auth.signOut();

      // Try to sign in with non-existent email
      const { error: error1 } = await supabase.auth.signInWithPassword({
        email: nonExistentEmail,
        password,
      });

      // Try to sign in with existing email but wrong password
      const { error: error2 } = await supabase.auth.signInWithPassword({
        email: existingEmail,
        password: 'WrongPassword123!',
      });

      // Both errors should be similar (not revealing if email exists)
      expect(error1).toBeDefined();
      expect(error2).toBeDefined();

      // Both should contain generic "invalid credentials" type message
      if (error1 && error2) {
        const message1 = error1.message.toLowerCase();
        const message2 = error2.message.toLowerCase();

        // Both should be generic
        expect(message1.includes('invalid') || message1.includes('credentials')).toBe(true);
        expect(message2.includes('invalid') || message2.includes('credentials')).toBe(true);
      }
    });
  });

  /**
   * Test: Sign-out
   * Requirement: 2.4
   * 
   * Verifies that:
   * - User can sign out successfully
   * - Session is invalidated after sign-out
   * - Subsequent requests fail without session
   */
  describe('Sign-out', () => {
    it('should successfully sign out an authenticated user', async () => {
      const email = `test-signout-${Date.now()}@example.com`;
      const password = 'ValidPassword123!';

      // Create and sign in user
      const { data: signUpData, error: signUpError } = await supabase.auth.signUp({
        email,
        password,
      });

      expect(signUpError).toBeNull();
      if (signUpData.user) {
        createdUserIds.push(signUpData.user.id);
      }

      await new Promise((resolve) => setTimeout(resolve, 500));
      await supabase.auth.signOut();

      const { error: signInError } = await supabase.auth.signInWithPassword({
        email,
        password,
      });

      expect(signInError).toBeNull();

      // Verify session exists before sign-out
      const { data: sessionBefore } = await supabase.auth.getSession();
      expect(sessionBefore.session).not.toBeNull();

      // Sign out
      const { error: signOutError } = await supabase.auth.signOut();

      // Verify sign-out succeeded
      expect(signOutError).toBeNull();

      // Verify session is null after sign-out
      const { data: sessionAfter } = await supabase.auth.getSession();
      expect(sessionAfter.session).toBeNull();
    });

    it('should invalidate session after sign-out', async () => {
      const email = `test-invalidate-${Date.now()}@example.com`;
      const password = 'ValidPassword123!';

      // Create user
      const { data: signUpData, error: signUpError } = await supabase.auth.signUp({
        email,
        password,
      });

      expect(signUpError).toBeNull();
      if (signUpData.user) {
        createdUserIds.push(signUpData.user.id);
      }

      await new Promise((resolve) => setTimeout(resolve, 500));
      await supabase.auth.signOut();

      // Sign in
      const { error: signInError } = await supabase.auth.signInWithPassword({
        email,
        password,
      });

      expect(signInError).toBeNull();

      // Verify can access protected resource before sign-out
      const { data: userBefore, error: errorBefore } = await supabase
        .from('users')
        .select('*')
        .eq('id', signUpData.user?.id)
        .single();

      expect(errorBefore).toBeNull();
      expect(userBefore).toBeDefined();

      // Sign out
      await supabase.auth.signOut();

      // Verify cannot access protected resource after sign-out
      const { data: userAfter, error: errorAfter } = await supabase
        .from('users')
        .select('*')
        .eq('id', signUpData.user?.id)
        .single();

      // Should either get an error or no data due to RLS
      if (errorAfter) {
        expect(errorAfter).toBeDefined();
      } else {
        expect(userAfter).toBeNull();
      }
    });

    it('should handle sign-out when no user is signed in', async () => {
      // Ensure no user is signed in
      await supabase.auth.signOut();

      // Verify no session
      const { data: sessionBefore } = await supabase.auth.getSession();
      expect(sessionBefore.session).toBeNull();

      // Try to sign out again
      const { error } = await supabase.auth.signOut();

      // Should not error
      expect(error).toBeNull();

      // Session should still be null
      const { data: sessionAfter } = await supabase.auth.getSession();
      expect(sessionAfter.session).toBeNull();
    });

    it('should clear user data after sign-out', async () => {
      const email = `test-clear-data-${Date.now()}@example.com`;
      const password = 'ValidPassword123!';

      // Create and sign in user
      const { data: signUpData, error: signUpError } = await supabase.auth.signUp({
        email,
        password,
      });

      expect(signUpError).toBeNull();
      if (signUpData.user) {
        createdUserIds.push(signUpData.user.id);
      }

      await new Promise((resolve) => setTimeout(resolve, 500));
      await supabase.auth.signOut();

      const { error: signInError } = await supabase.auth.signInWithPassword({
        email,
        password,
      });

      expect(signInError).toBeNull();

      // Verify user data exists before sign-out
      const { data: userBefore } = await supabase.auth.getUser();
      expect(userBefore.user).not.toBeNull();

      // Sign out
      await supabase.auth.signOut();

      // Verify user data is cleared after sign-out
      const { data: userAfter } = await supabase.auth.getUser();
      expect(userAfter.user).toBeNull();
    });
  });

  /**
   * Test: Password reset
   * Requirement: 2.7
   * 
   * Verifies that:
   * - Password reset email can be requested
   * - Request succeeds for valid email
   * - Request succeeds even for non-existent email (security)
   * - Appropriate response is returned
   */
  describe('Password reset', () => {
    it('should successfully request password reset for existing user', async () => {
      const email = `test-reset-${Date.now()}@example.com`;
      const password = 'ValidPassword123!';

      // Create user
      const { data: signUpData, error: signUpError } = await supabase.auth.signUp({
        email,
        password,
      });

      expect(signUpError).toBeNull();
      if (signUpData.user) {
        createdUserIds.push(signUpData.user.id);
      }

      await new Promise((resolve) => setTimeout(resolve, 500));

      // Request password reset
      const { data, error } = await supabase.auth.resetPasswordForEmail(email, {
        redirectTo: 'http://localhost:5173/reset-password',
      });

      // Verify request succeeded
      expect(error).toBeNull();
      expect(data).toBeDefined();
    });

    it('should handle password reset request for non-existent email', async () => {
      const nonExistentEmail = `nonexistent-reset-${Date.now()}@example.com`;

      // Request password reset for non-existent email
      const { data, error } = await supabase.auth.resetPasswordForEmail(nonExistentEmail, {
        redirectTo: 'http://localhost:5173/reset-password',
      });

      // For security reasons, Supabase should not reveal if email exists
      // The request should succeed regardless
      expect(error).toBeNull();
      expect(data).toBeDefined();
    });

    it('should fail password reset with invalid email format', async () => {
      const invalidEmail = 'not-an-email';

      // Request password reset with invalid email
      const { error } = await supabase.auth.resetPasswordForEmail(invalidEmail);

      // Should fail due to invalid email format
      expect(error).toBeDefined();
      if (error) {
        expect(error.message).toBeDefined();
      }
    });

    it('should fail password reset with empty email', async () => {
      // Request password reset with empty email
      const { error } = await supabase.auth.resetPasswordForEmail('');

      // Should fail due to empty email
      expect(error).toBeDefined();
      if (error) {
        expect(error.message).toBeDefined();
      }
    });

    it('should accept redirect URL in password reset request', async () => {
      const email = `test-reset-redirect-${Date.now()}@example.com`;
      const password = 'ValidPassword123!';
      const redirectUrl = 'http://localhost:5173/custom-reset-page';

      // Create user
      const { data: signUpData, error: signUpError } = await supabase.auth.signUp({
        email,
        password,
      });

      expect(signUpError).toBeNull();
      if (signUpData.user) {
        createdUserIds.push(signUpData.user.id);
      }

      await new Promise((resolve) => setTimeout(resolve, 500));

      // Request password reset with custom redirect URL
      const { data, error } = await supabase.auth.resetPasswordForEmail(email, {
        redirectTo: redirectUrl,
      });

      // Verify request succeeded
      expect(error).toBeNull();
      expect(data).toBeDefined();
    });
  });

  /**
   * Test: Session persistence
   * Requirement: 2.5
   * 
   * Verifies that:
   * - Session persists across page refreshes
   * - Session can be retrieved after initialization
   */
  describe('Session persistence', () => {
    it('should retrieve existing session after sign-in', async () => {
      const email = `test-persistence-${Date.now()}@example.com`;
      const password = 'ValidPassword123!';

      // Create and sign in user
      const { data: signUpData, error: signUpError } = await supabase.auth.signUp({
        email,
        password,
      });

      expect(signUpError).toBeNull();
      if (signUpData.user) {
        createdUserIds.push(signUpData.user.id);
      }

      await new Promise((resolve) => setTimeout(resolve, 500));
      await supabase.auth.signOut();

      const { data: signInData, error: signInError } = await supabase.auth.signInWithPassword({
        email,
        password,
      });

      expect(signInError).toBeNull();
      expect(signInData.session).not.toBeNull();

      // Retrieve session
      const { data: sessionData, error: sessionError } = await supabase.auth.getSession();

      expect(sessionError).toBeNull();
      expect(sessionData.session).not.toBeNull();

      if (sessionData.session && signInData.session) {
        expect(sessionData.session.access_token).toBe(signInData.session.access_token);
        expect(sessionData.session.user.id).toBe(signInData.session.user.id);
      }
    });

    it('should return null session when no user is signed in', async () => {
      // Ensure no user is signed in
      await supabase.auth.signOut();

      // Try to retrieve session
      const { data, error } = await supabase.auth.getSession();

      expect(error).toBeNull();
      expect(data.session).toBeNull();
    });
  });
});
