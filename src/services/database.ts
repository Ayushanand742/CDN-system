import { supabase } from '../lib/supabase';
import type { User, UserUpdate } from '../types/database';
import { handleSupabaseError, getCurrentUserId } from '../utils/errorHandler';

/**
 * Database service layer for user operations
 * Provides typed functions for interacting with the users table
 */

/**
 * Get a single user by ID
 * @param id - User ID
 * @returns User object or null if not found
 */
export async function getUser(id: string): Promise<User | null> {
  try {
    const { data, error } = await supabase
      .from('users')
      .select('*')
      .eq('id', id)
      .single();

    if (error) {
      const userId = await getCurrentUserId();
      const userError = handleSupabaseError(error, {
        userId,
        operation: 'getUser',
        resource: `user:${id}`,
      });
      throw new Error(userError.message);
    }

    return data;
  } catch (error) {
    if (error instanceof Error) {
      throw error;
    }
    throw new Error('Failed to fetch user');
  }
}

/**
 * Update a user's information
 * @param id - User ID
 * @param updates - Partial user object with fields to update
 * @returns Updated user object
 */
export async function updateUser(id: string, updates: UserUpdate): Promise<User> {
  try {
    const updateData = {
      ...updates,
      updated_at: new Date().toISOString(),
    };

    const { data, error } = await supabase
      .from('users')
      .update(updateData)
      .eq('id', id)
      .select()
      .single();

    if (error) {
      const userId = await getCurrentUserId();
      const userError = handleSupabaseError(error, {
        userId,
        operation: 'updateUser',
        resource: `user:${id}`,
      });
      throw new Error(userError.message);
    }

    return data;
  } catch (error) {
    if (error instanceof Error) {
      throw error;
    }
    throw new Error('Failed to update user');
  }
}

/**
 * List users with pagination
 * @param page - Page number (0-indexed)
 * @param pageSize - Number of records per page (default: 50)
 * @returns Array of users
 */
export async function listUsers(page: number = 0, pageSize: number = 50): Promise<User[]> {
  try {
    const from = page * pageSize;
    const to = from + pageSize - 1;

    const { data, error } = await supabase
      .from('users')
      .select('*')
      .order('created_at', { ascending: false })
      .range(from, to);

    if (error) {
      const userId = await getCurrentUserId();
      const userError = handleSupabaseError(error, {
        userId,
        operation: 'listUsers',
        resource: 'users',
      });
      throw new Error(userError.message);
    }

    return data || [];
  } catch (error) {
    if (error instanceof Error) {
      throw error;
    }
    throw new Error('Failed to list users');
  }
}

/**
 * Database service layer for file operations
 * Provides typed functions for interacting with the files table
 */

/**
 * Get a single file by ID
 * @param id - File ID
 * @returns File object or null if not found
 */
export async function getFile(id: string): Promise<import('../types/database').File | null> {
  try {
    const { data, error } = await supabase
      .from('files')
      .select('*')
      .eq('id', id)
      .single();

    if (error) {
      const userId = await getCurrentUserId();
      const userError = handleSupabaseError(error, {
        userId,
        operation: 'getFile',
        resource: `file:${id}`,
      });
      throw new Error(userError.message);
    }

    return data;
  } catch (error) {
    if (error instanceof Error) {
      throw error;
    }
    throw new Error('Failed to fetch file');
  }
}

/**
 * List files for a user with pagination
 * @param userId - User ID to filter files by owner
 * @param page - Page number (0-indexed)
 * @param pageSize - Number of records per page (default: 50)
 * @returns Array of files
 */
export async function listFiles(
  userId: string,
  page: number = 0,
  pageSize: number = 50
): Promise<import('../types/database').File[]> {
  try {
    const from = page * pageSize;
    const to = from + pageSize - 1;

    const { data, error } = await supabase
      .from('files')
      .select('*')
      .eq('owner_id', userId)
      .order('upload_date', { ascending: false })
      .range(from, to);

    if (error) {
      const currentUserId = await getCurrentUserId();
      const userError = handleSupabaseError(error, {
        userId: currentUserId,
        operation: 'listFiles',
        resource: `files:owner:${userId}`,
      });
      throw new Error(userError.message);
    }

    return data || [];
  } catch (error) {
    if (error instanceof Error) {
      throw error;
    }
    throw new Error('Failed to list files');
  }
}

/**
 * List all files (admin only) with pagination
 * @param page - Page number (0-indexed)
 * @param pageSize - Number of records per page (default: 50)
 * @returns Array of files
 */
export async function listAllFiles(
  page: number = 0,
  pageSize: number = 50
): Promise<import('../types/database').File[]> {
  try {
    const from = page * pageSize;
    const to = from + pageSize - 1;

    const { data, error } = await supabase
      .from('files')
      .select('*')
      .order('upload_date', { ascending: false })
      .range(from, to);

    if (error) {
      const userId = await getCurrentUserId();
      const userError = handleSupabaseError(error, {
        userId,
        operation: 'listAllFiles',
        resource: 'files',
      });
      throw new Error(userError.message);
    }

    return data || [];
  } catch (error) {
    if (error instanceof Error) {
      throw error;
    }
    throw new Error('Failed to list all files');
  }
}

/**
 * Create a new file record
 * @param file - File data to insert
 * @returns Created file object
 */
export async function createFile(
  file: import('../types/database').FileInsert
): Promise<import('../types/database').File> {
  try {
    const { data, error } = await supabase
      .from('files')
      .insert(file)
      .select()
      .single();

    if (error) {
      const userId = await getCurrentUserId();
      const userError = handleSupabaseError(error, {
        userId,
        operation: 'createFile',
        resource: 'files',
      });
      throw new Error(userError.message);
    }

    return data;
  } catch (error) {
    if (error instanceof Error) {
      throw error;
    }
    throw new Error('Failed to create file');
  }
}

/**
 * Delete a file record and its storage file
 * @param id - File ID to delete
 */
export async function deleteFile(id: string): Promise<void> {
  try {
    // First, get the file to retrieve its storage path
    const { data: file, error: fetchError } = await supabase
      .from('files')
      .select('storage_path')
      .eq('id', id)
      .single();

    if (fetchError) {
      const userId = await getCurrentUserId();
      const userError = handleSupabaseError(fetchError, {
        userId,
        operation: 'deleteFile:fetch',
        resource: `file:${id}`,
      });
      throw new Error(userError.message);
    }

    // Delete from storage bucket
    if (file?.storage_path) {
      const { error: storageError } = await supabase.storage
        .from('user-files')
        .remove([file.storage_path]);

      if (storageError) {
        const userId = await getCurrentUserId();
        const userError = handleSupabaseError(storageError, {
          userId,
          operation: 'deleteFile:storage',
          resource: `file:${id}`,
        });
        // Log but continue with database deletion
        console.warn('Storage deletion failed:', userError.message);
      }
    }

    // Delete from database
    const { error } = await supabase
      .from('files')
      .delete()
      .eq('id', id);

    if (error) {
      const userId = await getCurrentUserId();
      const userError = handleSupabaseError(error, {
        userId,
        operation: 'deleteFile:database',
        resource: `file:${id}`,
      });
      throw new Error(userError.message);
    }
  } catch (error) {
    if (error instanceof Error) {
      throw error;
    }
    throw new Error('Failed to delete file');
  }
}

/**
 * Update file access tracking
 * @param id - File ID
 */
export async function updateFileAccess(id: string): Promise<void> {
  try {
    const { error } = await supabase.rpc('increment_file_access', {
      file_id: id,
    });

    if (error) {
      // If RPC doesn't exist, fall back to manual update
      const { data: file, error: fetchError } = await supabase
        .from('files')
        .select('access_count')
        .eq('id', id)
        .single();

      if (fetchError) {
        const userId = await getCurrentUserId();
        const userError = handleSupabaseError(fetchError, {
          userId,
          operation: 'updateFileAccess:fetch',
          resource: `file:${id}`,
        });
        throw new Error(userError.message);
      }

      if (file) {
        const { error: updateError } = await supabase
          .from('files')
          .update({
            access_count: file.access_count + 1,
            last_accessed: new Date().toISOString(),
          })
          .eq('id', id);

        if (updateError) {
          const userId = await getCurrentUserId();
          const userError = handleSupabaseError(updateError, {
            userId,
            operation: 'updateFileAccess:update',
            resource: `file:${id}`,
          });
          throw new Error(userError.message);
        }
      }
    }
  } catch (error) {
    if (error instanceof Error) {
      throw error;
    }
    throw new Error('Failed to update file access');
  }
}

/**
 * Database service layer for chat message operations
 * Provides typed functions for interacting with the chat_messages table
 */

/**
 * Get chat messages with optional limit
 * @param limit - Maximum number of messages to fetch (default: 100)
 * @returns Array of chat messages ordered by sent_at descending
 */
export async function getChatMessages(
  limit: number = 100
): Promise<import('../types/database').ChatMessage[]> {
  try {
    const { data, error } = await supabase
      .from('chat_messages')
      .select('*')
      .order('sent_at', { ascending: false })
      .limit(limit);

    if (error) {
      const userId = await getCurrentUserId();
      const userError = handleSupabaseError(error, {
        userId,
        operation: 'getChatMessages',
        resource: 'chat_messages',
      });
      throw new Error(userError.message);
    }

    return data || [];
  } catch (error) {
    if (error instanceof Error) {
      throw error;
    }
    throw new Error('Failed to fetch chat messages');
  }
}

/**
 * Send a new chat message
 * @param senderId - ID of the user sending the message
 * @param text - Message text content
 * @returns Created chat message object
 */
export async function sendChatMessage(
  senderId: string,
  text: string
): Promise<import('../types/database').ChatMessage> {
  try {
    const messageData: import('../types/database').ChatMessageInsert = {
      sender_id: senderId,
      message_text: text,
    };

    const { data, error } = await supabase
      .from('chat_messages')
      .insert(messageData)
      .select()
      .single();

    if (error) {
      const userId = await getCurrentUserId();
      const userError = handleSupabaseError(error, {
        userId,
        operation: 'sendChatMessage',
        resource: 'chat_messages',
      });
      throw new Error(userError.message);
    }

    return data;
  } catch (error) {
    if (error instanceof Error) {
      throw error;
    }
    throw new Error('Failed to send chat message');
  }
}

/**
 * Mark a chat message as read
 * @param id - Message ID to mark as read
 */
export async function markMessageRead(id: string): Promise<void> {
  try {
    const { error } = await supabase
      .from('chat_messages')
      .update({ is_read: true })
      .eq('id', id);

    if (error) {
      const userId = await getCurrentUserId();
      const userError = handleSupabaseError(error, {
        userId,
        operation: 'markMessageRead',
        resource: `chat_message:${id}`,
      });
      throw new Error(userError.message);
    }
  } catch (error) {
    if (error instanceof Error) {
      throw error;
    }
    throw new Error('Failed to mark message as read');
  }
}

/**
 * Database service layer for security log operations
 * Provides typed functions for interacting with the security_logs table
 */

/**
 * Log a security event
 * @param userId - ID of the user performing the action (optional)
 * @param action - Type of action being logged
 * @param details - Additional details about the event
 */
export async function logSecurityEvent(
  userId: string | null,
  action: string,
  details: Record<string, any> = {}
): Promise<void> {
  try {
    const logData: import('../types/database').SecurityLogInsert = {
      user_id: userId,
      action_type: action,
      ip_address: null, // Could be populated from request headers in a real app
      details,
    };

    const { error } = await supabase
      .from('security_logs')
      .insert(logData);

    if (error) {
      // Don't use handleSupabaseError here to avoid infinite recursion
      // since handleSupabaseError calls logSecurityEvent
      console.error('Error logging security event:', error);
      throw error;
    }
  } catch (error) {
    // Silently fail for logging errors to prevent breaking the application
    console.error('Failed to log security event:', error);
  }
}

/**
 * Get security logs with pagination
 * @param page - Page number (0-indexed)
 * @param pageSize - Number of records per page (default: 50)
 * @returns Array of security logs ordered by timestamp descending
 */
export async function getSecurityLogs(
  page: number = 0,
  pageSize: number = 50
): Promise<import('../types/database').SecurityLog[]> {
  try {
    const from = page * pageSize;
    const to = from + pageSize - 1;

    const { data, error } = await supabase
      .from('security_logs')
      .select('*')
      .order('timestamp', { ascending: false })
      .range(from, to);

    if (error) {
      const userId = await getCurrentUserId();
      const userError = handleSupabaseError(error, {
        userId,
        operation: 'getSecurityLogs',
        resource: 'security_logs',
      });
      throw new Error(userError.message);
    }

    return data || [];
  } catch (error) {
    if (error instanceof Error) {
      throw error;
    }
    throw new Error('Failed to fetch security logs');
  }
}
