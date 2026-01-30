import { PostgrestError, AuthError, StorageError } from '@supabase/supabase-js';
import { logSecurityEvent } from '../services/database';

/**
 * User-facing error with optional redirect
 */
export interface UserFacingError {
  message: string;
  redirect?: string;
}

/**
 * Error context for logging
 */
export interface ErrorContext {
  userId?: string | null;
  operation?: string;
  resource?: string;
  ipAddress?: string | null;
  [key: string]: any;
}

/**
 * Centralized error handler for Supabase operations
 * Maps technical errors to user-friendly messages and logs errors to security_logs
 * 
 * @param error - The error from Supabase (PostgrestError, AuthError, or StorageError)
 * @param context - Additional context for error logging
 * @returns User-friendly error object with message and optional redirect
 */
export function handleSupabaseError(
  error: PostgrestError | AuthError | StorageError | Error,
  context: ErrorContext = {}
): UserFacingError {
  // Log error with context
  logError(error, context);

  // Handle PostgrestError (database errors)
  if ('code' in error && 'details' in error) {
    return handlePostgrestError(error as PostgrestError);
  }

  // Handle AuthError
  if ('status' in error && error.constructor.name === 'AuthError') {
    return handleAuthError(error as AuthError);
  }

  // Handle StorageError
  if ('statusCode' in error) {
    return handleStorageError(error as StorageError);
  }

  // Handle generic errors
  return handleGenericError(error);
}

/**
 * Handle PostgrestError (database errors)
 */
function handlePostgrestError(error: PostgrestError): UserFacingError {
  // RLS policy violation - insufficient permissions
  if (error.code === 'PGRST116' || error.code === '42501') {
    return {
      message: 'You do not have permission to access this resource.',
    };
  }

  // Row not found
  if (error.code === 'PGRST116') {
    return {
      message: 'The requested resource was not found.',
    };
  }

  // Foreign key violation
  if (error.code === '23503') {
    return {
      message: 'Cannot complete operation: referenced resource does not exist.',
    };
  }

  // Unique constraint violation
  if (error.code === '23505') {
    return {
      message: 'This record already exists. Please use a different value.',
    };
  }

  // Check constraint violation
  if (error.code === '23514') {
    return {
      message: 'Invalid data provided. Please check your input and try again.',
    };
  }

  // Connection error
  if (error.message.includes('Failed to fetch') || error.message.includes('NetworkError')) {
    return {
      message: 'Unable to connect to the server. Please check your internet connection and try again.',
    };
  }

  // Default database error
  return {
    message: 'A database error occurred. Please try again later.',
  };
}

/**
 * Handle AuthError (authentication errors)
 */
function handleAuthError(error: AuthError): UserFacingError {
  const message = error.message.toLowerCase();

  // Invalid credentials
  if (message.includes('invalid login credentials') || message.includes('invalid email or password')) {
    return {
      message: 'Invalid email or password. Please try again.',
    };
  }

  // Email already exists
  if (message.includes('user already registered') || message.includes('email already exists')) {
    return {
      message: 'An account with this email already exists. Please sign in or use a different email.',
    };
  }

  // JWT expired
  if (message.includes('jwt expired') || message.includes('token expired')) {
    return {
      message: 'Your session has expired. Please sign in again.',
      redirect: '/signin',
    };
  }

  // Invalid JWT
  if (message.includes('invalid jwt') || message.includes('invalid token')) {
    return {
      message: 'Your session is invalid. Please sign in again.',
      redirect: '/signin',
    };
  }

  // Email not confirmed
  if (message.includes('email not confirmed')) {
    return {
      message: 'Please confirm your email address before signing in.',
    };
  }

  // Weak password
  if (message.includes('password') && message.includes('weak')) {
    return {
      message: 'Password is too weak. Please use a stronger password with at least 8 characters.',
    };
  }

  // Rate limit exceeded
  if (message.includes('rate limit') || message.includes('too many requests')) {
    return {
      message: 'Too many attempts. Please wait a few minutes and try again.',
    };
  }

  // Default auth error
  return {
    message: 'Authentication failed. Please try again.',
  };
}

/**
 * Handle StorageError (file storage errors)
 */
function handleStorageError(error: StorageError): UserFacingError {
  const message = error.message.toLowerCase();

  // File size limit exceeded
  if (message.includes('file size') || message.includes('payload too large')) {
    return {
      message: 'File size exceeds the maximum limit of 50MB. Please choose a smaller file.',
    };
  }

  // Invalid file type
  if (message.includes('invalid file type') || message.includes('mime type')) {
    return {
      message: 'This file type is not supported. Please upload a valid file.',
    };
  }

  // File not found
  if (message.includes('not found') || error.statusCode === '404') {
    return {
      message: 'The requested file was not found.',
    };
  }

  // Permission denied
  if (message.includes('permission') || message.includes('unauthorized') || error.statusCode === '401') {
    return {
      message: 'You do not have permission to access this file.',
    };
  }

  // Storage quota exceeded
  if (message.includes('quota') || message.includes('storage limit')) {
    return {
      message: 'Storage quota exceeded. Please delete some files and try again.',
    };
  }

  // Upload failed
  if (message.includes('upload failed')) {
    return {
      message: 'File upload failed. Please try again.',
    };
  }

  // Default storage error
  return {
    message: 'A storage error occurred. Please try again later.',
  };
}

/**
 * Handle generic errors
 */
function handleGenericError(error: Error): UserFacingError {
  const message = error.message.toLowerCase();

  // Network errors
  if (message.includes('network') || message.includes('fetch')) {
    return {
      message: 'Network error. Please check your connection and try again.',
    };
  }

  // Timeout errors
  if (message.includes('timeout')) {
    return {
      message: 'Request timed out. Please try again.',
    };
  }

  // Default error
  return {
    message: 'An unexpected error occurred. Please try again later.',
  };
}

/**
 * Log error with context to security_logs table
 * Logs errors asynchronously without blocking the error handling flow
 * 
 * @param error - The error to log
 * @param context - Additional context for the error
 */
async function logError(
  error: PostgrestError | AuthError | StorageError | Error,
  context: ErrorContext
): Promise<void> {
  try {
    const errorDetails: Record<string, any> = {
      error_message: error.message,
      error_name: error.constructor.name,
      operation: context.operation,
      resource: context.resource,
      timestamp: new Date().toISOString(),
    };

    // Add error code if available
    if ('code' in error) {
      errorDetails.error_code = error.code;
    }

    // Add status code if available
    if ('status' in error) {
      errorDetails.status = error.status;
    }

    if ('statusCode' in error) {
      errorDetails.status_code = error.statusCode;
    }

    // Add stack trace in development
    if (import.meta.env.DEV && error.stack) {
      errorDetails.stack_trace = error.stack;
    }

    // Add any additional context
    Object.keys(context).forEach((key) => {
      if (!['userId', 'ipAddress', 'operation', 'resource'].includes(key)) {
        errorDetails[key] = context[key];
      }
    });

    // Log to security_logs table
    await logSecurityEvent(
      context.userId || null,
      'error',
      errorDetails
    );
  } catch (loggingError) {
    // If logging fails, log to console but don't throw
    // This prevents logging errors from breaking the application
    console.error('Failed to log error to security_logs:', loggingError);
    console.error('Original error:', error);
  }
}

/**
 * Helper function to extract user ID from Supabase session
 * Can be used to populate context.userId
 */
export async function getCurrentUserId(): Promise<string | null> {
  try {
    const { supabase } = await import('../lib/supabase');
    const { data: { session } } = await supabase.auth.getSession();
    return session?.user?.id || null;
  } catch {
    return null;
  }
}
