import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { handleSupabaseError, getCurrentUserId } from '../utils/errorHandler';
import type { PostgrestError, AuthError, StorageError } from '@supabase/supabase-js';
import * as databaseService from '../services/database';

// Mock the database service
vi.mock('../services/database', () => ({
  logSecurityEvent: vi.fn(),
}));

// Mock the supabase client for getCurrentUserId
vi.mock('../lib/supabase', () => ({
  supabase: {
    auth: {
      getSession: vi.fn(),
    },
  },
}));

describe('Error Handler', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  describe('handleSupabaseError - PostgrestError', () => {
    it('should handle RLS policy violation (PGRST116)', () => {
      const error: Partial<PostgrestError> = {
        message: 'Permission denied',
        code: 'PGRST116',
        details: 'RLS policy violation',
        hint: null,
      };

      const result = handleSupabaseError(error as PostgrestError);

      expect(result.message).toBe('You do not have permission to access this resource.');
      expect(result.redirect).toBeUndefined();
    });

    it('should handle foreign key violation (23503)', () => {
      const error: Partial<PostgrestError> = {
        message: 'Foreign key violation',
        code: '23503',
        details: 'Key is not present in table',
        hint: null,
      };

      const result = handleSupabaseError(error as PostgrestError);

      expect(result.message).toBe('Cannot complete operation: referenced resource does not exist.');
    });

    it('should handle unique constraint violation (23505)', () => {
      const error: Partial<PostgrestError> = {
        message: 'Unique constraint violation',
        code: '23505',
        details: 'Key already exists',
        hint: null,
      };

      const result = handleSupabaseError(error as PostgrestError);

      expect(result.message).toBe('This record already exists. Please use a different value.');
    });

    it('should handle check constraint violation (23514)', () => {
      const error: Partial<PostgrestError> = {
        message: 'Check constraint violation',
        code: '23514',
        details: 'Invalid value',
        hint: null,
      };

      const result = handleSupabaseError(error as PostgrestError);

      expect(result.message).toBe('Invalid data provided. Please check your input and try again.');
    });

    it('should handle connection errors', () => {
      const error: Partial<PostgrestError> = {
        message: 'Failed to fetch',
        code: 'ECONNREFUSED',
        details: null,
        hint: null,
      };

      const result = handleSupabaseError(error as PostgrestError);

      expect(result.message).toBe('Unable to connect to the server. Please check your internet connection and try again.');
    });

    it('should handle generic database errors', () => {
      const error: Partial<PostgrestError> = {
        message: 'Unknown database error',
        code: 'UNKNOWN',
        details: null,
        hint: null,
      };

      const result = handleSupabaseError(error as PostgrestError);

      expect(result.message).toBe('A database error occurred. Please try again later.');
    });
  });

  describe('handleSupabaseError - AuthError', () => {
    it('should handle invalid credentials', () => {
      const error = new Error('Invalid login credentials') as AuthError;
      error.name = 'AuthError';
      (error as any).status = 400;

      const result = handleSupabaseError(error);

      expect(result.message).toBe('Invalid email or password. Please try again.');
    });

    it('should handle user already registered', () => {
      const error = new Error('User already registered') as AuthError;
      error.name = 'AuthError';
      (error as any).status = 400;

      const result = handleSupabaseError(error);

      expect(result.message).toBe('An account with this email already exists. Please sign in or use a different email.');
    });

    it('should handle JWT expired with redirect', () => {
      const error = new Error('JWT expired') as AuthError;
      error.name = 'AuthError';
      (error as any).status = 401;

      const result = handleSupabaseError(error);

      expect(result.message).toBe('Your session has expired. Please sign in again.');
      expect(result.redirect).toBe('/signin');
    });

    it('should handle invalid JWT with redirect', () => {
      const error = new Error('Invalid JWT') as AuthError;
      error.name = 'AuthError';
      (error as any).status = 401;

      const result = handleSupabaseError(error);

      expect(result.message).toBe('Your session is invalid. Please sign in again.');
      expect(result.redirect).toBe('/signin');
    });

    it('should handle email not confirmed', () => {
      const error = new Error('Email not confirmed') as AuthError;
      error.name = 'AuthError';
      (error as any).status = 400;

      const result = handleSupabaseError(error);

      expect(result.message).toBe('Please confirm your email address before signing in.');
    });

    it('should handle weak password', () => {
      const error = new Error('Password is too weak') as AuthError;
      error.name = 'AuthError';
      (error as any).status = 400;

      const result = handleSupabaseError(error);

      expect(result.message).toBe('Password is too weak. Please use a stronger password with at least 8 characters.');
    });

    it('should handle rate limit exceeded', () => {
      const error = new Error('Rate limit exceeded') as AuthError;
      error.name = 'AuthError';
      (error as any).status = 429;

      const result = handleSupabaseError(error);

      expect(result.message).toBe('Too many attempts. Please wait a few minutes and try again.');
    });

    it('should handle generic auth errors', () => {
      const error = new Error('Unknown auth error') as AuthError;
      error.name = 'AuthError';
      (error as any).status = 500;

      const result = handleSupabaseError(error);

      expect(result.message).toBe('Authentication failed. Please try again.');
    });
  });

  describe('handleSupabaseError - StorageError', () => {
    it('should handle file size limit exceeded', () => {
      const error = {
        message: 'File size exceeds limit',
        statusCode: '413',
        error: 'Payload too large',
      } as StorageError;

      const result = handleSupabaseError(error);

      expect(result.message).toBe('File size exceeds the maximum limit of 50MB. Please choose a smaller file.');
    });

    it('should handle invalid file type', () => {
      const error = {
        message: 'Invalid file type',
        statusCode: '400',
        error: 'Bad request',
      } as StorageError;

      const result = handleSupabaseError(error);

      expect(result.message).toBe('This file type is not supported. Please upload a valid file.');
    });

    it('should handle file not found', () => {
      const error = {
        message: 'File not found',
        statusCode: '404',
        error: 'Not found',
      } as StorageError;

      const result = handleSupabaseError(error);

      expect(result.message).toBe('The requested file was not found.');
    });

    it('should handle permission denied', () => {
      const error = {
        message: 'Permission denied',
        statusCode: '401',
        error: 'Unauthorized',
      } as StorageError;

      const result = handleSupabaseError(error);

      expect(result.message).toBe('You do not have permission to access this file.');
    });

    it('should handle storage quota exceeded', () => {
      const error = {
        message: 'Storage quota exceeded',
        statusCode: '507',
        error: 'Insufficient storage',
      } as StorageError;

      const result = handleSupabaseError(error);

      expect(result.message).toBe('Storage quota exceeded. Please delete some files and try again.');
    });

    it('should handle upload failed', () => {
      const error = {
        message: 'Upload failed',
        statusCode: '500',
        error: 'Internal server error',
      } as StorageError;

      const result = handleSupabaseError(error);

      expect(result.message).toBe('File upload failed. Please try again.');
    });

    it('should handle generic storage errors', () => {
      const error = {
        message: 'Unknown storage error',
        statusCode: '500',
        error: 'Internal server error',
      } as StorageError;

      const result = handleSupabaseError(error);

      expect(result.message).toBe('A storage error occurred. Please try again later.');
    });
  });

  describe('handleSupabaseError - Generic Errors', () => {
    it('should handle network errors', () => {
      const error = new Error('Network error occurred');

      const result = handleSupabaseError(error);

      expect(result.message).toBe('Network error. Please check your connection and try again.');
    });

    it('should handle timeout errors', () => {
      const error = new Error('Request timeout');

      const result = handleSupabaseError(error);

      expect(result.message).toBe('Request timed out. Please try again.');
    });

    it('should handle unknown errors', () => {
      const error = new Error('Something went wrong');

      const result = handleSupabaseError(error);

      expect(result.message).toBe('An unexpected error occurred. Please try again later.');
    });
  });

  describe('Error Logging', () => {
    it('should log error to security_logs with context', async () => {
      const error: Partial<PostgrestError> = {
        message: 'Test error',
        code: 'TEST',
        details: 'Test details',
        hint: null,
      };

      const context = {
        userId: 'user-123',
        operation: 'test_operation',
        resource: 'test_resource',
        ipAddress: '127.0.0.1',
      };

      handleSupabaseError(error as PostgrestError, context);

      // Wait for async logging to complete
      await new Promise(resolve => setTimeout(resolve, 100));

      expect(databaseService.logSecurityEvent).toHaveBeenCalledWith(
        'user-123',
        'error',
        expect.objectContaining({
          error_message: 'Test error',
          error_code: 'TEST',
          operation: 'test_operation',
          resource: 'test_resource',
        })
      );
    });

    it('should handle logging errors gracefully', async () => {
      const error: Partial<PostgrestError> = {
        message: 'Test error',
        code: 'TEST',
        details: null,
        hint: null,
      };

      // Mock logSecurityEvent to throw an error
      vi.mocked(databaseService.logSecurityEvent).mockRejectedValueOnce(
        new Error('Logging failed')
      );

      // Should not throw even if logging fails
      expect(() => handleSupabaseError(error as PostgrestError)).not.toThrow();
    });

    it('should log error without userId when not provided', async () => {
      const error: Partial<PostgrestError> = {
        message: 'Test error',
        code: 'TEST',
        details: null,
        hint: null,
      };

      handleSupabaseError(error as PostgrestError);

      // Wait for async logging to complete
      await new Promise(resolve => setTimeout(resolve, 100));

      expect(databaseService.logSecurityEvent).toHaveBeenCalledWith(
        null,
        'error',
        expect.objectContaining({
          error_message: 'Test error',
        })
      );
    });
  });

  describe('getCurrentUserId', () => {
    it('should return user ID from session', async () => {
      const { supabase } = await import('../lib/supabase');
      vi.mocked(supabase.auth.getSession).mockResolvedValueOnce({
        data: {
          session: {
            user: { id: 'user-123' },
          } as any,
        },
        error: null,
      });

      const userId = await getCurrentUserId();

      expect(userId).toBe('user-123');
    });

    it('should return null when no session exists', async () => {
      const { supabase } = await import('../lib/supabase');
      vi.mocked(supabase.auth.getSession).mockResolvedValueOnce({
        data: { session: null },
        error: null,
      });

      const userId = await getCurrentUserId();

      expect(userId).toBeNull();
    });

    it('should return null when getSession fails', async () => {
      const { supabase } = await import('../lib/supabase');
      vi.mocked(supabase.auth.getSession).mockRejectedValueOnce(
        new Error('Session error')
      );

      const userId = await getCurrentUserId();

      expect(userId).toBeNull();
    });
  });
});
