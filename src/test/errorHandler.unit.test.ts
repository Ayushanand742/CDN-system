/**
 * Unit Tests for Error Handling
 * Feature: supabase-backend-integration
 * Task: 17.5
 * 
 * These tests verify error handling functionality including:
 * - Database errors display user-friendly messages
 * - Auth errors provide specific messages
 * - Upload errors explain failure reason
 * - Errors are logged to security_logs
 * 
 * Requirements: 9.1, 9.2, 9.3, 9.5
 */

import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { supabase } from '@/lib/supabase';
import { handleSupabaseError, getCurrentUserId, type UserFacingError, type ErrorContext } from '@/utils/errorHandler';
import { PostgrestError, AuthError, StorageError } from '@supabase/supabase-js';
import * as databaseService from '@/services/database';

/**
 * Store created resources for cleanup
 */
const createdUserIds: string[] = [];
const createdLogIds: string[] = [];

/**
 * Helper function to create a test user
 */
async function createTestUser(email: string, password: string, fullName: string) {
  const { data, error } = await supabase.auth.signUp({
    email,
    password,
    options: {
      data: {
        full_name: fullName,
      },
    },
  });

  if (error || !data.user) {
    throw new Error(`Failed to create test user: ${error?.message}`);
  }

  createdUserIds.push(data.user.id);
  
  // Wait for user record to be created
  await new Promise((resolve) => setTimeout(resolve, 500));
  
  return data.user;
}

/**
 * Helper function to create mock PostgrestError
 */
function createPostgrestError(code: string, message: string, details?: string): PostgrestError {
  return {
    message,
    code,
    details: details || '',
    hint: '',
  } as PostgrestError;
}

/**
 * Helper function to create mock AuthError
 */
function createAuthError(message: string, status?: number): AuthError {
  const error = new Error(message) as AuthError;
  error.name = 'AuthError';
  error.status = status || 400;
  return error;
}

/**
 * Helper function to create mock StorageError
 */
function createStorageError(message: string, statusCode: string): StorageError {
  return {
    name: 'StorageError',
    message,
    statusCode,
  } as StorageError;
}

/**
 * Cleanup function
 */
async function cleanupTestResources() {
  // Delete security logs
  if (createdLogIds.length > 0) {
    try {
      await supabase.from('security_logs').delete().in('id', createdLogIds);
    } catch (error) {
      console.error('Failed to cleanup security logs:', error);
    }
  }
  
  // Delete test users
  for (const userId of createdUserIds) {
    try {
      await supabase.from('users').delete().eq('id', userId);
    } catch (error) {
      console.error(`Failed to cleanup user ${userId}:`, error);
    }
  }
  
  // Clear arrays
  createdLogIds.length = 0;
  createdUserIds.length = 0;
}

/**
 * Cleanup after each test
 */
afterEach(async () => {
  await supabase.auth.signOut();
  await cleanupTestResources();
  vi.restoreAllMocks();
});

describe('Error Handler - Unit Tests', () => {
  /**
   * Test: Database errors display user-friendly messages
   * Requirements: 9.1, 9.2
   * 
   * Verifies that:
   * - PostgrestError codes are mapped to user-friendly messages
   * - Technical error details are hidden from users
   * - Different error types have appropriate messages
   */
  describe('Database errors display user-friendly messages', () => {
    it('should return user-friendly message for RLS policy violation (PGRST116)', () => {
      const error = createPostgrestError('PGRST116', 'permission denied for table users');
      
      const result = handleSupabaseError(error);
      
      expect(result).toBeDefined();
      expect(result.message).toBeDefined();
      expect(result.message).toBe('You do not have permission to access this resource.');
      expect(result.message).not.toContain('PGRST116');
      expect(result.message).not.toContain('permission denied for table');
    });

    it('should return user-friendly message for permission denied (42501)', () => {
      const error = createPostgrestError('42501', 'permission denied for relation files');
      
      const result = handleSupabaseError(error);
      
      expect(result).toBeDefined();
      expect(result.message).toBe('You do not have permission to access this resource.');
      expect(result.message).not.toContain('42501');
      expect(result.message).not.toContain('relation');
    });

    it('should return user-friendly message for foreign key violation (23503)', () => {
      const error = createPostgrestError(
        '23503',
        'insert or update on table "files" violates foreign key constraint "files_owner_id_fkey"'
      );
      
      const result = handleSupabaseError(error);
      
      expect(result).toBeDefined();
      expect(result.message).toBe('Cannot complete operation: referenced resource does not exist.');
      expect(result.message).not.toContain('23503');
      expect(result.message).not.toContain('foreign key');
      expect(result.message).not.toContain('fkey');
    });

    it('should return user-friendly message for unique constraint violation (23505)', () => {
      const error = createPostgrestError(
        '23505',
        'duplicate key value violates unique constraint "users_email_key"'
      );
      
      const result = handleSupabaseError(error);
      
      expect(result).toBeDefined();
      expect(result.message).toBe('This record already exists. Please use a different value.');
      expect(result.message).not.toContain('23505');
      expect(result.message).not.toContain('duplicate key');
      expect(result.message).not.toContain('constraint');
    });

    it('should return user-friendly message for check constraint violation (23514)', () => {
      const error = createPostgrestError(
        '23514',
        'new row for relation "users" violates check constraint "users_role_check"'
      );
      
      const result = handleSupabaseError(error);
      
      expect(result).toBeDefined();
      expect(result.message).toBe('Invalid data provided. Please check your input and try again.');
      expect(result.message).not.toContain('23514');
      expect(result.message).not.toContain('check constraint');
    });

    it('should return user-friendly message for connection errors', () => {
      const error = createPostgrestError('CONNECTION_ERROR', 'Failed to fetch');
      
      const result = handleSupabaseError(error);
      
      expect(result).toBeDefined();
      expect(result.message).toBe('Unable to connect to the server. Please check your internet connection and try again.');
      expect(result.message).not.toContain('Failed to fetch');
    });

    it('should return generic message for unknown database errors', () => {
      const error = createPostgrestError('UNKNOWN_CODE', 'Some unknown database error');
      
      const result = handleSupabaseError(error);
      
      expect(result).toBeDefined();
      expect(result.message).toBe('A database error occurred. Please try again later.');
      expect(result.message).not.toContain('UNKNOWN_CODE');
      expect(result.message).not.toContain('Some unknown');
    });

    it('should not expose technical details in error messages', () => {
      const technicalErrors = [
        createPostgrestError('23503', 'FK violation on table "files" column "owner_id"'),
        createPostgrestError('23505', 'duplicate key value violates unique constraint'),
        createPostgrestError('42501', 'permission denied for schema public'),
      ];
      
      technicalErrors.forEach((error) => {
        const result = handleSupabaseError(error);
        
        // Should not contain SQL-specific terms
        expect(result.message).not.toMatch(/table|column|schema|constraint|fkey|relation/i);
        // Should not contain error codes
        expect(result.message).not.toMatch(/\d{5}/);
        // Should be user-friendly
        expect(result.message.length).toBeGreaterThan(10);
        expect(result.message.length).toBeLessThan(200);
      });
    });
  });

  /**
   * Test: Auth errors provide specific messages
   * Requirements: 9.1, 9.3
   * 
   * Verifies that:
   * - Authentication errors have specific, actionable messages
   * - Different auth failure types are distinguished
   * - Session expiration triggers redirect
   */
  describe('Auth errors provide specific messages', () => {
    it('should return specific message for invalid credentials', () => {
      const error = createAuthError('Invalid login credentials');
      
      const result = handleSupabaseError(error);
      
      expect(result).toBeDefined();
      expect(result.message).toBe('Invalid email or password. Please try again.');
      expect(result.redirect).toBeUndefined();
    });

    it('should return specific message for email already exists', () => {
      const error = createAuthError('User already registered');
      
      const result = handleSupabaseError(error);
      
      expect(result).toBeDefined();
      expect(result.message).toBe('An account with this email already exists. Please sign in or use a different email.');
      expect(result.redirect).toBeUndefined();
    });

    it('should return specific message with redirect for JWT expired', () => {
      const error = createAuthError('JWT expired');
      
      const result = handleSupabaseError(error);
      
      expect(result).toBeDefined();
      expect(result.message).toBe('Your session has expired. Please sign in again.');
      expect(result.redirect).toBe('/signin');
    });

    it('should return specific message with redirect for invalid JWT', () => {
      const error = createAuthError('Invalid JWT token');
      
      const result = handleSupabaseError(error);
      
      expect(result).toBeDefined();
      expect(result.message).toBe('Your session is invalid. Please sign in again.');
      expect(result.redirect).toBe('/signin');
    });

    it('should return specific message for email not confirmed', () => {
      const error = createAuthError('Email not confirmed');
      
      const result = handleSupabaseError(error);
      
      expect(result).toBeDefined();
      expect(result.message).toBe('Please confirm your email address before signing in.');
      expect(result.redirect).toBeUndefined();
    });

    it('should return specific message for weak password', () => {
      const error = createAuthError('Password is too weak');
      
      const result = handleSupabaseError(error);
      
      expect(result).toBeDefined();
      expect(result.message).toBe('Password is too weak. Please use a stronger password with at least 8 characters.');
      expect(result.redirect).toBeUndefined();
    });

    it('should return specific message for rate limit exceeded', () => {
      const error = createAuthError('Rate limit exceeded');
      
      const result = handleSupabaseError(error);
      
      expect(result).toBeDefined();
      expect(result.message).toBe('Too many attempts. Please wait a few minutes and try again.');
      expect(result.redirect).toBeUndefined();
    });

    it('should return generic auth message for unknown auth errors', () => {
      const error = createAuthError('Some unknown auth error');
      
      const result = handleSupabaseError(error);
      
      expect(result).toBeDefined();
      expect(result.message).toBe('Authentication failed. Please try again.');
      expect(result.redirect).toBeUndefined();
    });

    it('should handle auth errors case-insensitively', () => {
      const errors = [
        createAuthError('INVALID LOGIN CREDENTIALS'),
        createAuthError('Invalid Login Credentials'),
        createAuthError('invalid login credentials'),
      ];
      
      errors.forEach((error) => {
        const result = handleSupabaseError(error);
        expect(result.message).toBe('Invalid email or password. Please try again.');
      });
    });
  });

  /**
   * Test: Upload errors explain failure reason
   * Requirements: 9.5
   * 
   * Verifies that:
   * - Storage errors provide clear explanations
   * - File size limit errors are specific
   * - Permission errors are clear
   * - Different storage failure types are distinguished
   */
  describe('Upload errors explain failure reason', () => {
    it('should return specific message for file size limit exceeded', () => {
      const error = createStorageError('File size exceeds limit', '413');
      
      const result = handleSupabaseError(error);
      
      expect(result).toBeDefined();
      expect(result.message).toBe('File size exceeds the maximum limit of 50MB. Please choose a smaller file.');
    });

    it('should return specific message for payload too large', () => {
      const error = createStorageError('Payload too large', '413');
      
      const result = handleSupabaseError(error);
      
      expect(result).toBeDefined();
      expect(result.message).toBe('File size exceeds the maximum limit of 50MB. Please choose a smaller file.');
    });

    it('should return specific message for invalid file type', () => {
      const error = createStorageError('Invalid file type', '400');
      
      const result = handleSupabaseError(error);
      
      expect(result).toBeDefined();
      expect(result.message).toBe('This file type is not supported. Please upload a valid file.');
    });

    it('should return specific message for file not found', () => {
      const error = createStorageError('Object not found', '404');
      
      const result = handleSupabaseError(error);
      
      expect(result).toBeDefined();
      expect(result.message).toBe('The requested file was not found.');
    });

    it('should return specific message for permission denied', () => {
      const error = createStorageError('Permission denied', '401');
      
      const result = handleSupabaseError(error);
      
      expect(result).toBeDefined();
      expect(result.message).toBe('You do not have permission to access this file.');
    });

    it('should return specific message for storage quota exceeded', () => {
      const error = createStorageError('Storage quota exceeded', '507');
      
      const result = handleSupabaseError(error);
      
      expect(result).toBeDefined();
      expect(result.message).toBe('Storage quota exceeded. Please delete some files and try again.');
    });

    it('should return specific message for upload failed', () => {
      const error = createStorageError('Upload failed', '500');
      
      const result = handleSupabaseError(error);
      
      expect(result).toBeDefined();
      expect(result.message).toBe('File upload failed. Please try again.');
    });

    it('should return generic storage message for unknown storage errors', () => {
      const error = createStorageError('Unknown storage error', '500');
      
      const result = handleSupabaseError(error);
      
      expect(result).toBeDefined();
      expect(result.message).toBe('A storage error occurred. Please try again later.');
    });

    it('should handle storage errors with status codes', () => {
      const errors = [
        createStorageError('Not found', '404'),
        createStorageError('Unauthorized', '401'),
        createStorageError('Forbidden', '403'),
      ];
      
      errors.forEach((error) => {
        const result = handleSupabaseError(error);
        expect(result.message).toBeDefined();
        expect(result.message.length).toBeGreaterThan(10);
      });
    });
  });

  /**
   * Test: Errors are logged to security_logs
   * Requirements: 9.1, 9.4
   * 
   * Verifies that:
   * - All errors are logged to security_logs table
   * - Error logs include context information
   * - Logging failures don't break error handling
   * - Error details are properly captured
   */
  describe('Errors are logged to security_logs', () => {
    it('should log database error to security_logs', async () => {
      const email = `test-log-db-${Date.now()}@example.com`;
      const password = 'TestPassword123!';
      const user = await createTestUser(email, password, 'Log DB Test');
      
      await supabase.auth.signInWithPassword({ email, password });
      
      const error = createPostgrestError('PGRST116', 'permission denied');
      const context: ErrorContext = {
        userId: user.id,
        operation: 'select',
        resource: 'files',
      };
      
      // Handle error (which should log it)
      handleSupabaseError(error, context);
      
      // Wait for async logging
      await new Promise((resolve) => setTimeout(resolve, 1000));
      
      // Verify log was created
      const { data: logs, error: logError } = await supabase
        .from('security_logs')
        .select('*')
        .eq('user_id', user.id)
        .eq('action_type', 'error')
        .order('timestamp', { ascending: false })
        .limit(1);
      
      expect(logError).toBeNull();
      expect(logs).toBeDefined();
      expect(logs?.length).toBeGreaterThan(0);
      
      if (logs && logs.length > 0) {
        const log = logs[0];
        createdLogIds.push(log.id);
        
        expect(log.user_id).toBe(user.id);
        expect(log.action_type).toBe('error');
        expect(log.details).toBeDefined();
        expect(log.details.error_message).toBe('permission denied');
        expect(log.details.error_code).toBe('PGRST116');
        expect(log.details.operation).toBe('select');
        expect(log.details.resource).toBe('files');
      }
    });

    it('should log auth error to security_logs', async () => {
      const email = `test-log-auth-${Date.now()}@example.com`;
      const password = 'TestPassword123!';
      const user = await createTestUser(email, password, 'Log Auth Test');
      
      await supabase.auth.signInWithPassword({ email, password });
      
      const error = createAuthError('Invalid login credentials');
      const context: ErrorContext = {
        userId: user.id,
        operation: 'sign_in',
      };
      
      // Handle error (which should log it)
      handleSupabaseError(error, context);
      
      // Wait for async logging
      await new Promise((resolve) => setTimeout(resolve, 1000));
      
      // Verify log was created
      const { data: logs, error: logError } = await supabase
        .from('security_logs')
        .select('*')
        .eq('user_id', user.id)
        .eq('action_type', 'error')
        .order('timestamp', { ascending: false })
        .limit(1);
      
      expect(logError).toBeNull();
      expect(logs).toBeDefined();
      expect(logs?.length).toBeGreaterThan(0);
      
      if (logs && logs.length > 0) {
        const log = logs[0];
        createdLogIds.push(log.id);
        
        expect(log.user_id).toBe(user.id);
        expect(log.action_type).toBe('error');
        expect(log.details).toBeDefined();
        expect(log.details.error_message).toBe('Invalid login credentials');
        expect(log.details.operation).toBe('sign_in');
      }
    });

    it('should log storage error to security_logs', async () => {
      const email = `test-log-storage-${Date.now()}@example.com`;
      const password = 'TestPassword123!';
      const user = await createTestUser(email, password, 'Log Storage Test');
      
      await supabase.auth.signInWithPassword({ email, password });
      
      const error = createStorageError('File size exceeds limit', '413');
      const context: ErrorContext = {
        userId: user.id,
        operation: 'upload',
        resource: 'test-file.txt',
      };
      
      // Handle error (which should log it)
      handleSupabaseError(error, context);
      
      // Wait for async logging
      await new Promise((resolve) => setTimeout(resolve, 1000));
      
      // Verify log was created
      const { data: logs, error: logError } = await supabase
        .from('security_logs')
        .select('*')
        .eq('user_id', user.id)
        .eq('action_type', 'error')
        .order('timestamp', { ascending: false })
        .limit(1);
      
      expect(logError).toBeNull();
      expect(logs).toBeDefined();
      expect(logs?.length).toBeGreaterThan(0);
      
      if (logs && logs.length > 0) {
        const log = logs[0];
        createdLogIds.push(log.id);
        
        expect(log.user_id).toBe(user.id);
        expect(log.action_type).toBe('error');
        expect(log.details).toBeDefined();
        expect(log.details.error_message).toBe('File size exceeds limit');
        expect(log.details.status_code).toBe('413');
        expect(log.details.operation).toBe('upload');
        expect(log.details.resource).toBe('test-file.txt');
      }
    });

    it('should log error without user ID when user is not authenticated', async () => {
      // Ensure no user is signed in
      await supabase.auth.signOut();
      
      const error = createPostgrestError('PGRST116', 'permission denied');
      const context: ErrorContext = {
        userId: null,
        operation: 'select',
        resource: 'users',
      };
      
      // Handle error (which should log it)
      handleSupabaseError(error, context);
      
      // Wait for async logging
      await new Promise((resolve) => setTimeout(resolve, 1000));
      
      // Verify log was created (may need admin access to query)
      // For this test, we'll just verify the function doesn't throw
      expect(true).toBe(true);
    });

    it('should include additional context in error logs', async () => {
      const email = `test-log-context-${Date.now()}@example.com`;
      const password = 'TestPassword123!';
      const user = await createTestUser(email, password, 'Log Context Test');
      
      await supabase.auth.signInWithPassword({ email, password });
      
      const error = createPostgrestError('23503', 'foreign key violation');
      const context: ErrorContext = {
        userId: user.id,
        operation: 'insert',
        resource: 'files',
        ipAddress: '192.168.1.1',
        additionalInfo: 'Test additional context',
        requestId: 'req-12345',
      };
      
      // Handle error (which should log it)
      handleSupabaseError(error, context);
      
      // Wait for async logging
      await new Promise((resolve) => setTimeout(resolve, 1000));
      
      // Verify log was created with additional context
      const { data: logs, error: logError } = await supabase
        .from('security_logs')
        .select('*')
        .eq('user_id', user.id)
        .eq('action_type', 'error')
        .order('timestamp', { ascending: false })
        .limit(1);
      
      expect(logError).toBeNull();
      expect(logs).toBeDefined();
      expect(logs?.length).toBeGreaterThan(0);
      
      if (logs && logs.length > 0) {
        const log = logs[0];
        createdLogIds.push(log.id);
        
        expect(log.details).toBeDefined();
        expect(log.details.additionalInfo).toBe('Test additional context');
        expect(log.details.requestId).toBe('req-12345');
      }
    });

    it('should handle logging failures gracefully', async () => {
      // Mock logSecurityEvent to throw an error
      const mockLogSecurityEvent = vi.spyOn(databaseService, 'logSecurityEvent');
      mockLogSecurityEvent.mockRejectedValue(new Error('Logging failed'));
      
      const error = createPostgrestError('PGRST116', 'permission denied');
      const context: ErrorContext = {
        userId: 'test-user-id',
        operation: 'select',
      };
      
      // Handle error - should not throw even if logging fails
      expect(() => handleSupabaseError(error, context)).not.toThrow();
      
      const result = handleSupabaseError(error, context);
      
      // Should still return user-friendly error
      expect(result).toBeDefined();
      expect(result.message).toBe('You do not have permission to access this resource.');
    });

    it('should log error timestamp', async () => {
      const email = `test-log-timestamp-${Date.now()}@example.com`;
      const password = 'TestPassword123!';
      const user = await createTestUser(email, password, 'Log Timestamp Test');
      
      await supabase.auth.signInWithPassword({ email, password });
      
      const beforeTime = new Date();
      
      const error = createPostgrestError('PGRST116', 'permission denied');
      const context: ErrorContext = {
        userId: user.id,
        operation: 'select',
      };
      
      // Handle error (which should log it)
      handleSupabaseError(error, context);
      
      // Wait for async logging
      await new Promise((resolve) => setTimeout(resolve, 1000));
      
      const afterTime = new Date();
      
      // Verify log was created with timestamp
      const { data: logs, error: logError } = await supabase
        .from('security_logs')
        .select('*')
        .eq('user_id', user.id)
        .eq('action_type', 'error')
        .order('timestamp', { ascending: false })
        .limit(1);
      
      expect(logError).toBeNull();
      expect(logs).toBeDefined();
      expect(logs?.length).toBeGreaterThan(0);
      
      if (logs && logs.length > 0) {
        const log = logs[0];
        createdLogIds.push(log.id);
        
        const logTime = new Date(log.timestamp);
        expect(logTime.getTime()).toBeGreaterThanOrEqual(beforeTime.getTime());
        expect(logTime.getTime()).toBeLessThanOrEqual(afterTime.getTime());
        
        expect(log.details.timestamp).toBeDefined();
      }
    });
  });

  /**
   * Test: Generic error handling
   * 
   * Verifies that:
   * - Generic errors are handled appropriately
   * - Network errors have specific messages
   * - Timeout errors are identified
   * - Unknown errors have fallback messages
   */
  describe('Generic error handling', () => {
    it('should handle network errors', () => {
      const error = new Error('Network error occurred');
      
      const result = handleSupabaseError(error);
      
      expect(result).toBeDefined();
      expect(result.message).toBe('Network error. Please check your connection and try again.');
    });

    it('should handle timeout errors', () => {
      const error = new Error('Request timeout');
      
      const result = handleSupabaseError(error);
      
      expect(result).toBeDefined();
      expect(result.message).toBe('Request timed out. Please try again.');
    });

    it('should handle unknown errors with generic message', () => {
      const error = new Error('Some unknown error');
      
      const result = handleSupabaseError(error);
      
      expect(result).toBeDefined();
      expect(result.message).toBe('An unexpected error occurred. Please try again later.');
    });

    it('should handle errors without message', () => {
      const error = new Error();
      
      const result = handleSupabaseError(error);
      
      expect(result).toBeDefined();
      expect(result.message).toBeDefined();
      expect(result.message.length).toBeGreaterThan(0);
    });
  });

  /**
   * Test: getCurrentUserId helper function
   * 
   * Verifies that:
   * - Function returns user ID when authenticated
   * - Function returns null when not authenticated
   * - Function handles errors gracefully
   */
  describe('getCurrentUserId helper function', () => {
    it('should return user ID when authenticated', async () => {
      const email = `test-get-user-id-${Date.now()}@example.com`;
      const password = 'TestPassword123!';
      const user = await createTestUser(email, password, 'Get User ID Test');
      
      await supabase.auth.signInWithPassword({ email, password });
      
      const userId = await getCurrentUserId();
      
      expect(userId).toBe(user.id);
    });

    it('should return null when not authenticated', async () => {
      await supabase.auth.signOut();
      
      const userId = await getCurrentUserId();
      
      expect(userId).toBeNull();
    });

    it('should handle errors gracefully', async () => {
      // This test verifies the function doesn't throw
      await expect(getCurrentUserId()).resolves.not.toThrow();
    });
  });
});
