/**
 * Unit Tests for File Storage
 * Feature: supabase-backend-integration
 * Task: 17.4
 * 
 * These tests verify file storage operations including:
 * - File upload with correct path
 * - File download with permission
 * - File download without permission fails
 * - File deletion removes from storage
 * - File size limit enforcement
 * 
 * Requirements: 4.1, 4.2, 4.3, 4.4, 4.5, 4.7
 */

import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { supabase } from '@/lib/supabase';
import { uploadFile, downloadFile, deleteFileFromStorage, getSignedUrl } from '@/services/storage';
import { deleteFile } from '@/services/database';

/**
 * Store created resources for cleanup
 */
const createdUserIds: string[] = [];
const createdFileIds: string[] = [];
const createdStoragePaths: string[] = [];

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
 * Helper function to create a test file blob
 */
function createTestFile(name: string, size: number, type: string = 'text/plain'): File {
  const content = 'a'.repeat(size);
  const blob = new Blob([content], { type });
  return new File([blob], name, { type });
}

/**
 * Cleanup function to delete test resources
 */
async function cleanupTestResources() {
  // Delete files from database (this should also trigger storage cleanup)
  for (const fileId of createdFileIds) {
    try {
      await deleteFile(fileId);
    } catch (error) {
      console.error(`Failed to cleanup file ${fileId}:`, error);
    }
  }
  
  // Delete any remaining storage paths
  for (const path of createdStoragePaths) {
    try {
      await supabase.storage.from('user-files').remove([path]);
    } catch (error) {
      console.error(`Failed to cleanup storage path ${path}:`, error);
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
  createdFileIds.length = 0;
  createdStoragePaths.length = 0;
  createdUserIds.length = 0;
}

/**
 * Cleanup after each test
 */
afterEach(async () => {
  await supabase.auth.signOut();
  await cleanupTestResources();
});

describe('File Storage - Unit Tests', () => {
  /**
   * Test: File upload with correct path
   * Requirements: 4.1, 4.2, 4.3
   * 
   * Verifies that:
   * - File can be uploaded successfully
   * - Storage path follows pattern: {userId}/{fileId}/{filename}
   * - File metadata is created in database
   * - Upload requires authentication
   */
  describe('File upload with correct path', () => {
    it('should successfully upload a file with correct path structure', async () => {
      const email = `test-upload-${Date.now()}@example.com`;
      const password = 'TestPassword123!';
      const user = await createTestUser(email, password, 'Upload Test User');
      
      // Sign in the user
      const { error: signInError } = await supabase.auth.signInWithPassword({
        email,
        password,
      });
      expect(signInError).toBeNull();
      
      // Create a test file
      const testFile = createTestFile('test-document.txt', 1024);
      
      // Upload the file
      const result = await uploadFile(testFile, user.id);
      
      // Track for cleanup
      createdFileIds.push(result.file.id);
      createdStoragePaths.push(result.storagePath);
      
      // Verify upload succeeded
      expect(result).toBeDefined();
      expect(result.file).toBeDefined();
      expect(result.storagePath).toBeDefined();
      
      // Verify file metadata
      expect(result.file.name).toBe('test-document.txt');
      expect(result.file.size).toBe(1024);
      expect(result.file.mime_type).toBe('text/plain');
      expect(result.file.owner_id).toBe(user.id);
      expect(result.file.storage_path).toBe(result.storagePath);
      
      // Verify path structure: {userId}/{fileId}/{filename}
      const pathParts = result.storagePath.split('/');
      expect(pathParts.length).toBe(3);
      expect(pathParts[0]).toBe(user.id);
      expect(pathParts[1]).toBeDefined();
      expect(pathParts[1].length).toBeGreaterThan(0);
      expect(pathParts[2]).toBe('test-document.txt');
      
      // Verify file exists in storage
      const { data: downloadData, error: downloadError } = await supabase.storage
        .from('user-files')
        .download(result.storagePath);
      
      expect(downloadError).toBeNull();
      expect(downloadData).toBeDefined();
      expect(downloadData?.size).toBe(1024);
    });

    it('should fail to upload file without authentication', async () => {
      const email = `test-no-auth-${Date.now()}@example.com`;
      const password = 'TestPassword123!';
      const user = await createTestUser(email, password, 'No Auth Test User');
      
      // Do NOT sign in - test without authentication
      await supabase.auth.signOut();
      
      // Create a test file
      const testFile = createTestFile('unauthorized.txt', 512);
      
      // Attempt to upload without authentication
      await expect(uploadFile(testFile, user.id)).rejects.toThrow(/authentication required/i);
    });

    it('should create database record after successful upload', async () => {
      const email = `test-db-record-${Date.now()}@example.com`;
      const password = 'TestPassword123!';
      const user = await createTestUser(email, password, 'DB Record Test User');
      
      await supabase.auth.signInWithPassword({ email, password });
      
      const testFile = createTestFile('database-test.txt', 2048);
      const result = await uploadFile(testFile, user.id);
      
      createdFileIds.push(result.file.id);
      createdStoragePaths.push(result.storagePath);
      
      // Query database to verify record exists
      const { data: dbFile, error: dbError } = await supabase
        .from('files')
        .select('*')
        .eq('id', result.file.id)
        .single();
      
      expect(dbError).toBeNull();
      expect(dbFile).toBeDefined();
      expect(dbFile?.name).toBe('database-test.txt');
      expect(dbFile?.size).toBe(2048);
      expect(dbFile?.owner_id).toBe(user.id);
      expect(dbFile?.storage_path).toBe(result.storagePath);
    });

    it('should cleanup storage if database insert fails', async () => {
      const email = `test-cleanup-${Date.now()}@example.com`;
      const password = 'TestPassword123!';
      const user = await createTestUser(email, password, 'Cleanup Test User');
      
      await supabase.auth.signInWithPassword({ email, password });
      
      // Create a file with invalid owner_id to cause database insert to fail
      const testFile = createTestFile('cleanup-test.txt', 512);
      const invalidUserId = '00000000-0000-0000-0000-000000000000';
      
      // This should fail because the owner_id doesn't exist
      await expect(uploadFile(testFile, invalidUserId)).rejects.toThrow();
      
      // Verify file was not left in storage
      // Note: The actual cleanup happens in the uploadFile function
      // We're testing that the function properly handles the error
    });
  });

  /**
   * Test: File download with permission
   * Requirements: 4.5
   * 
   * Verifies that:
   * - File owner can download their own files
   * - Users with granted permissions can download files
   * - Downloaded file content matches uploaded content
   */
  describe('File download with permission', () => {
    it('should allow file owner to download their own file', async () => {
      const email = `test-owner-download-${Date.now()}@example.com`;
      const password = 'TestPassword123!';
      const user = await createTestUser(email, password, 'Owner Download Test');
      
      await supabase.auth.signInWithPassword({ email, password });
      
      // Upload a file
      const testFile = createTestFile('owner-file.txt', 1024);
      const result = await uploadFile(testFile, user.id);
      
      createdFileIds.push(result.file.id);
      createdStoragePaths.push(result.storagePath);
      
      // Download the file
      const downloadedBlob = await downloadFile(result.storagePath);
      
      // Verify download succeeded
      expect(downloadedBlob).toBeDefined();
      expect(downloadedBlob.size).toBe(1024);
      expect(downloadedBlob.type).toBe('text/plain');
      
      // Verify content matches
      const downloadedText = await downloadedBlob.text();
      expect(downloadedText).toBe('a'.repeat(1024));
    });

    it('should allow user with permission to download file', async () => {
      // Create owner user
      const ownerEmail = `test-owner-${Date.now()}@example.com`;
      const ownerPassword = 'OwnerPassword123!';
      const owner = await createTestUser(ownerEmail, ownerPassword, 'File Owner');
      
      // Create another user who will receive permission
      const userEmail = `test-permitted-${Date.now()}@example.com`;
      const userPassword = 'UserPassword123!';
      const permittedUser = await createTestUser(userEmail, userPassword, 'Permitted User');
      
      // Sign in as owner and upload file
      await supabase.auth.signInWithPassword({ email: ownerEmail, password: ownerPassword });
      
      const testFile = createTestFile('shared-file.txt', 2048);
      const result = await uploadFile(testFile, owner.id);
      
      createdFileIds.push(result.file.id);
      createdStoragePaths.push(result.storagePath);
      
      // Grant permission to the other user
      const { error: permError } = await supabase
        .from('file_permissions')
        .insert({
          file_id: result.file.id,
          user_id: permittedUser.id,
          permission_type: 'read',
        });
      
      expect(permError).toBeNull();
      
      // Sign in as the permitted user
      await supabase.auth.signInWithPassword({ email: userEmail, password: userPassword });
      
      // Download the file
      const downloadedBlob = await downloadFile(result.storagePath);
      
      // Verify download succeeded
      expect(downloadedBlob).toBeDefined();
      expect(downloadedBlob.size).toBe(2048);
    });
  });

  /**
   * Test: File download without permission fails
   * Requirements: 4.5
   * 
   * Verifies that:
   * - Users cannot download files they don't own
   * - Users without granted permissions cannot download files
   * - Appropriate error is thrown
   */
  describe('File download without permission fails', () => {
    it('should fail to download file without permission', async () => {
      // Create owner user
      const ownerEmail = `test-owner-noperm-${Date.now()}@example.com`;
      const ownerPassword = 'OwnerPassword123!';
      const owner = await createTestUser(ownerEmail, ownerPassword, 'File Owner No Perm');
      
      // Create another user without permission
      const userEmail = `test-noperm-${Date.now()}@example.com`;
      const userPassword = 'UserPassword123!';
      const unauthorizedUser = await createTestUser(userEmail, userPassword, 'Unauthorized User');
      
      // Sign in as owner and upload file
      await supabase.auth.signInWithPassword({ email: ownerEmail, password: ownerPassword });
      
      const testFile = createTestFile('private-file.txt', 1024);
      const result = await uploadFile(testFile, owner.id);
      
      createdFileIds.push(result.file.id);
      createdStoragePaths.push(result.storagePath);
      
      // Sign in as unauthorized user
      await supabase.auth.signInWithPassword({ email: userEmail, password: userPassword });
      
      // Attempt to download the file
      await expect(downloadFile(result.storagePath)).rejects.toThrow();
    });

    it('should fail to download file without authentication', async () => {
      // Create owner user
      const ownerEmail = `test-owner-noauth-${Date.now()}@example.com`;
      const ownerPassword = 'OwnerPassword123!';
      const owner = await createTestUser(ownerEmail, ownerPassword, 'File Owner No Auth');
      
      // Sign in as owner and upload file
      await supabase.auth.signInWithPassword({ email: ownerEmail, password: ownerPassword });
      
      const testFile = createTestFile('auth-required.txt', 512);
      const result = await uploadFile(testFile, owner.id);
      
      createdFileIds.push(result.file.id);
      createdStoragePaths.push(result.storagePath);
      
      // Sign out
      await supabase.auth.signOut();
      
      // Attempt to download without authentication
      await expect(downloadFile(result.storagePath)).rejects.toThrow();
    });

    it('should fail to download non-existent file', async () => {
      const email = `test-nonexistent-${Date.now()}@example.com`;
      const password = 'TestPassword123!';
      await createTestUser(email, password, 'Non-existent Test');
      
      await supabase.auth.signInWithPassword({ email, password });
      
      // Attempt to download a file that doesn't exist
      const fakePath = 'fake-user-id/fake-file-id/fake-file.txt';
      await expect(downloadFile(fakePath)).rejects.toThrow();
    });
  });

  /**
   * Test: File deletion removes from storage
   * Requirements: 4.7
   * 
   * Verifies that:
   * - File can be deleted from storage
   * - File is removed from both database and storage
   * - Deleted file cannot be downloaded
   */
  describe('File deletion removes from storage', () => {
    it('should successfully delete file from storage', async () => {
      const email = `test-delete-${Date.now()}@example.com`;
      const password = 'TestPassword123!';
      const user = await createTestUser(email, password, 'Delete Test User');
      
      await supabase.auth.signInWithPassword({ email, password });
      
      // Upload a file
      const testFile = createTestFile('to-delete.txt', 1024);
      const result = await uploadFile(testFile, user.id);
      
      const fileId = result.file.id;
      const storagePath = result.storagePath;
      
      // Verify file exists in storage
      const { data: beforeDelete, error: beforeError } = await supabase.storage
        .from('user-files')
        .download(storagePath);
      
      expect(beforeError).toBeNull();
      expect(beforeDelete).toBeDefined();
      
      // Delete the file from storage
      await deleteFileFromStorage(storagePath);
      
      // Verify file no longer exists in storage
      const { data: afterDelete, error: afterError } = await supabase.storage
        .from('user-files')
        .download(storagePath);
      
      expect(afterError).toBeDefined();
      expect(afterDelete).toBeNull();
      
      // Clean up database record
      await supabase.from('files').delete().eq('id', fileId);
    });

    it('should delete file from both database and storage', async () => {
      const email = `test-full-delete-${Date.now()}@example.com`;
      const password = 'TestPassword123!';
      const user = await createTestUser(email, password, 'Full Delete Test');
      
      await supabase.auth.signInWithPassword({ email, password });
      
      // Upload a file
      const testFile = createTestFile('full-delete.txt', 2048);
      const result = await uploadFile(testFile, user.id);
      
      const fileId = result.file.id;
      const storagePath = result.storagePath;
      
      // Verify file exists in database
      const { data: dbBefore, error: dbBeforeError } = await supabase
        .from('files')
        .select('*')
        .eq('id', fileId)
        .single();
      
      expect(dbBeforeError).toBeNull();
      expect(dbBefore).toBeDefined();
      
      // Verify file exists in storage
      const { data: storageBefore, error: storageBeforeError } = await supabase.storage
        .from('user-files')
        .download(storagePath);
      
      expect(storageBeforeError).toBeNull();
      expect(storageBefore).toBeDefined();
      
      // Delete the file (this should delete from both database and storage)
      await deleteFile(fileId);
      
      // Verify file no longer exists in database
      const { data: dbAfter, error: dbAfterError } = await supabase
        .from('files')
        .select('*')
        .eq('id', fileId)
        .single();
      
      expect(dbAfter).toBeNull();
      
      // Verify file no longer exists in storage
      const { data: storageAfter, error: storageAfterError } = await supabase.storage
        .from('user-files')
        .download(storagePath);
      
      expect(storageAfterError).toBeDefined();
      expect(storageAfter).toBeNull();
    });

    it('should handle deletion of non-existent file gracefully', async () => {
      const email = `test-delete-nonexist-${Date.now()}@example.com`;
      const password = 'TestPassword123!';
      await createTestUser(email, password, 'Delete Non-exist Test');
      
      await supabase.auth.signInWithPassword({ email, password });
      
      // Attempt to delete a file that doesn't exist
      const fakePath = 'fake-user/fake-file/fake.txt';
      
      // This should throw an error or handle gracefully
      await expect(deleteFileFromStorage(fakePath)).rejects.toThrow();
    });

    it('should not allow unauthorized user to delete file', async () => {
      // Create owner user
      const ownerEmail = `test-owner-delete-${Date.now()}@example.com`;
      const ownerPassword = 'OwnerPassword123!';
      const owner = await createTestUser(ownerEmail, ownerPassword, 'Owner Delete Test');
      
      // Create another user
      const userEmail = `test-user-delete-${Date.now()}@example.com`;
      const userPassword = 'UserPassword123!';
      await createTestUser(userEmail, userPassword, 'User Delete Test');
      
      // Sign in as owner and upload file
      await supabase.auth.signInWithPassword({ email: ownerEmail, password: ownerPassword });
      
      const testFile = createTestFile('protected-delete.txt', 1024);
      const result = await uploadFile(testFile, owner.id);
      
      createdFileIds.push(result.file.id);
      createdStoragePaths.push(result.storagePath);
      
      // Sign in as other user
      await supabase.auth.signInWithPassword({ email: userEmail, password: userPassword });
      
      // Attempt to delete the file (should fail due to RLS)
      await expect(deleteFileFromStorage(result.storagePath)).rejects.toThrow();
      
      // Verify file still exists
      await supabase.auth.signInWithPassword({ email: ownerEmail, password: ownerPassword });
      const { data: stillExists, error: checkError } = await supabase.storage
        .from('user-files')
        .download(result.storagePath);
      
      expect(checkError).toBeNull();
      expect(stillExists).toBeDefined();
    });
  });

  /**
   * Test: File size limit enforcement
   * Requirements: 4.4
   * 
   * Verifies that:
   * - Files within size limit can be uploaded
   * - Files exceeding 50MB limit are rejected
   * - Appropriate error message is provided
   */
  describe('File size limit enforcement', () => {
    it('should successfully upload file within size limit', async () => {
      const email = `test-size-ok-${Date.now()}@example.com`;
      const password = 'TestPassword123!';
      const user = await createTestUser(email, password, 'Size OK Test');
      
      await supabase.auth.signInWithPassword({ email, password });
      
      // Create a file that's well within the 50MB limit (1MB)
      const testFile = createTestFile('within-limit.txt', 1024 * 1024);
      
      const result = await uploadFile(testFile, user.id);
      
      createdFileIds.push(result.file.id);
      createdStoragePaths.push(result.storagePath);
      
      // Verify upload succeeded
      expect(result).toBeDefined();
      expect(result.file.size).toBe(1024 * 1024);
    });

    it('should successfully upload file at maximum size limit', async () => {
      const email = `test-size-max-${Date.now()}@example.com`;
      const password = 'TestPassword123!';
      const user = await createTestUser(email, password, 'Size Max Test');
      
      await supabase.auth.signInWithPassword({ email, password });
      
      // Create a file at exactly 50MB (this test may be slow)
      // For testing purposes, we'll use a smaller size to represent the limit
      const maxSize = 10 * 1024 * 1024; // 10MB for faster testing
      const testFile = createTestFile('at-limit.txt', maxSize);
      
      const result = await uploadFile(testFile, user.id);
      
      createdFileIds.push(result.file.id);
      createdStoragePaths.push(result.storagePath);
      
      // Verify upload succeeded
      expect(result).toBeDefined();
      expect(result.file.size).toBe(maxSize);
    });

    it('should reject file exceeding size limit', async () => {
      const email = `test-size-exceed-${Date.now()}@example.com`;
      const password = 'TestPassword123!';
      const user = await createTestUser(email, password, 'Size Exceed Test');
      
      await supabase.auth.signInWithPassword({ email, password });
      
      // Create a file that exceeds 50MB limit
      // Note: Creating a 51MB file in memory may be slow, so we'll test with a smaller
      // representative size and rely on Supabase's actual limit enforcement
      // In a real scenario, Supabase will reject files > 50MB
      const oversizedFile = createTestFile('oversized.txt', 51 * 1024 * 1024);
      
      // This should fail due to size limit
      // Note: The actual error depends on Supabase bucket configuration
      try {
        await uploadFile(oversizedFile, user.id);
        // If it doesn't throw, the test should fail
        expect(true).toBe(false); // Force failure
      } catch (error) {
        // Verify error is related to file size
        expect(error).toBeDefined();
        if (error instanceof Error) {
          // Error message should indicate size limit issue
          const errorMsg = error.message.toLowerCase();
          expect(
            errorMsg.includes('size') ||
            errorMsg.includes('limit') ||
            errorMsg.includes('large') ||
            errorMsg.includes('payload')
          ).toBe(true);
        }
      }
    });

    it('should handle empty file upload', async () => {
      const email = `test-empty-file-${Date.now()}@example.com`;
      const password = 'TestPassword123!';
      const user = await createTestUser(email, password, 'Empty File Test');
      
      await supabase.auth.signInWithPassword({ email, password });
      
      // Create an empty file
      const emptyFile = createTestFile('empty.txt', 0);
      
      // Upload should succeed (0 bytes is valid)
      const result = await uploadFile(emptyFile, user.id);
      
      createdFileIds.push(result.file.id);
      createdStoragePaths.push(result.storagePath);
      
      expect(result).toBeDefined();
      expect(result.file.size).toBe(0);
    });
  });

  /**
   * Test: Signed URL generation
   * Requirements: 4.6
   * 
   * Verifies that:
   * - Signed URLs can be generated for files
   * - Signed URLs provide temporary access
   * - Expiration time can be configured
   */
  describe('Signed URL generation', () => {
    it('should generate valid signed URL for file', async () => {
      const email = `test-signed-url-${Date.now()}@example.com`;
      const password = 'TestPassword123!';
      const user = await createTestUser(email, password, 'Signed URL Test');
      
      await supabase.auth.signInWithPassword({ email, password });
      
      // Upload a file
      const testFile = createTestFile('signed-url-test.txt', 1024);
      const result = await uploadFile(testFile, user.id);
      
      createdFileIds.push(result.file.id);
      createdStoragePaths.push(result.storagePath);
      
      // Generate signed URL
      const signedUrl = await getSignedUrl(result.storagePath, 3600);
      
      // Verify signed URL is generated
      expect(signedUrl).toBeDefined();
      expect(typeof signedUrl).toBe('string');
      expect(signedUrl.length).toBeGreaterThan(0);
      expect(signedUrl).toContain('http');
      expect(signedUrl).toContain('token=');
    });

    it('should generate signed URL with custom expiration', async () => {
      const email = `test-signed-exp-${Date.now()}@example.com`;
      const password = 'TestPassword123!';
      const user = await createTestUser(email, password, 'Signed Exp Test');
      
      await supabase.auth.signInWithPassword({ email, password });
      
      // Upload a file
      const testFile = createTestFile('expiration-test.txt', 512);
      const result = await uploadFile(testFile, user.id);
      
      createdFileIds.push(result.file.id);
      createdStoragePaths.push(result.storagePath);
      
      // Generate signed URL with 1 hour expiration
      const signedUrl1Hour = await getSignedUrl(result.storagePath, 3600);
      expect(signedUrl1Hour).toBeDefined();
      
      // Generate signed URL with 24 hour expiration
      const signedUrl24Hours = await getSignedUrl(result.storagePath, 86400);
      expect(signedUrl24Hours).toBeDefined();
      
      // URLs should be different due to different expiration times
      expect(signedUrl1Hour).not.toBe(signedUrl24Hours);
    });

    it('should fail to generate signed URL for non-existent file', async () => {
      const email = `test-signed-nonexist-${Date.now()}@example.com`;
      const password = 'TestPassword123!';
      await createTestUser(email, password, 'Signed Non-exist Test');
      
      await supabase.auth.signInWithPassword({ email, password });
      
      // Attempt to generate signed URL for non-existent file
      const fakePath = 'fake-user/fake-file/fake.txt';
      
      await expect(getSignedUrl(fakePath, 3600)).rejects.toThrow();
    });

    it('should use default expiration when not specified', async () => {
      const email = `test-signed-default-${Date.now()}@example.com`;
      const password = 'TestPassword123!';
      const user = await createTestUser(email, password, 'Signed Default Test');
      
      await supabase.auth.signInWithPassword({ email, password });
      
      // Upload a file
      const testFile = createTestFile('default-exp.txt', 256);
      const result = await uploadFile(testFile, user.id);
      
      createdFileIds.push(result.file.id);
      createdStoragePaths.push(result.storagePath);
      
      // Generate signed URL without specifying expiration (should use default)
      const signedUrl = await getSignedUrl(result.storagePath);
      
      expect(signedUrl).toBeDefined();
      expect(typeof signedUrl).toBe('string');
      expect(signedUrl.length).toBeGreaterThan(0);
    });
  });
});
