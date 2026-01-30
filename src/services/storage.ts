import { supabase } from '../lib/supabase';
import { createFile } from './database';
import type { FileInsert } from '../types/database';
import { handleSupabaseError, getCurrentUserId } from '../utils/errorHandler';

/**
 * Storage service layer for file upload/download operations
 * Handles interactions with Supabase Storage bucket 'user-files'
 */

/**
 * Upload a file to Supabase Storage and create metadata record
 * @param file - File object to upload
 * @param userId - ID of the user uploading the file
 * @returns Object containing the created file record and storage path
 * @throws Error if upload fails or user is not authenticated
 */
export async function uploadFile(
  file: File,
  userId: string
): Promise<{ file: import('../types/database').File; storagePath: string }> {
  try {
    // Verify authentication
    const {
      data: { session },
    } = await supabase.auth.getSession();

    if (!session) {
      throw new Error('Authentication required. Please sign in to upload files.');
    }

    // Generate unique file ID
    const fileId = crypto.randomUUID();

    // Construct storage path: {userId}/{fileId}/{filename}
    const storagePath = `${userId}/${fileId}/${file.name}`;

    // Upload file to storage bucket
    const { error: uploadError } = await supabase.storage
      .from('user-files')
      .upload(storagePath, file, {
        cacheControl: '3600',
        upsert: false,
      });

    if (uploadError) {
      const currentUserId = await getCurrentUserId();
      const userError = handleSupabaseError(uploadError, {
        userId: currentUserId,
        operation: 'uploadFile:storage',
        resource: storagePath,
      });
      throw new Error(userError.message);
    }

    // Create file metadata record in database
    const fileInsert: FileInsert = {
      name: file.name,
      size: file.size,
      mime_type: file.type,
      owner_id: userId,
      storage_path: storagePath,
    };

    try {
      const createdFile = await createFile(fileInsert);
      return { file: createdFile, storagePath };
    } catch (error) {
      // If database insert fails, clean up the uploaded file
      await supabase.storage.from('user-files').remove([storagePath]);
      throw error;
    }
  } catch (error) {
    if (error instanceof Error) {
      throw error;
    }
    throw new Error('Failed to upload file');
  }
}

/**
 * Download a file from Supabase Storage
 * @param path - Storage path of the file
 * @returns Blob containing the file data
 * @throws Error if download fails or user doesn't have permission
 */
export async function downloadFile(path: string): Promise<Blob> {
  try {
    const { data, error } = await supabase.storage
      .from('user-files')
      .download(path);

    if (error) {
      const userId = await getCurrentUserId();
      const userError = handleSupabaseError(error, {
        userId,
        operation: 'downloadFile',
        resource: path,
      });
      throw new Error(userError.message);
    }

    return data;
  } catch (error) {
    if (error instanceof Error) {
      throw error;
    }
    throw new Error('Failed to download file');
  }
}

/**
 * Delete a file from Supabase Storage
 * @param path - Storage path of the file to delete
 * @throws Error if deletion fails
 */
export async function deleteFileFromStorage(path: string): Promise<void> {
  try {
    const { error } = await supabase.storage
      .from('user-files')
      .remove([path]);

    if (error) {
      const userId = await getCurrentUserId();
      const userError = handleSupabaseError(error, {
        userId,
        operation: 'deleteFileFromStorage',
        resource: path,
      });
      throw new Error(userError.message);
    }
  } catch (error) {
    if (error instanceof Error) {
      throw error;
    }
    throw new Error('Failed to delete file from storage');
  }
}

/**
 * Generate a signed URL for temporary file access
 * @param path - Storage path of the file
 * @param expiresIn - Expiration time in seconds (default: 3600 = 1 hour)
 * @returns Signed URL string
 * @throws Error if URL generation fails
 */
export async function getSignedUrl(
  path: string,
  expiresIn: number = 3600
): Promise<string> {
  try {
    const { data, error } = await supabase.storage
      .from('user-files')
      .createSignedUrl(path, expiresIn);

    if (error) {
      const userId = await getCurrentUserId();
      const userError = handleSupabaseError(error, {
        userId,
        operation: 'getSignedUrl',
        resource: path,
      });
      throw new Error(userError.message);
    }

    return data.signedUrl;
  } catch (error) {
    if (error instanceof Error) {
      throw error;
    }
    throw new Error('Failed to generate signed URL');
  }
}
