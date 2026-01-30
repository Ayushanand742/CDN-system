/**
 * Unit Tests for Row Level Security (RLS) Policies
 * Feature: supabase-backend-integration
 * Task: 17.3
 * 
 * These tests verify RLS policies are correctly enforced including:
 * - User can read own record
 * - User cannot read other user records
 * - Admin can read all records
 * - File owner can update file
 * - Non-owner cannot update file
 * 
 * Requirements: 3.1, 3.2, 3.3, 3.4, 3.7
 */

import { describe, it, expect, beforeAll, afterAll, afterEach } from 'vitest';
import { supabase } from '@/lib/supabase';
import type { User as SupabaseUser } from '@supabase/supabase-js';

/**
 * Test user data structure
 */
interface TestUser {
  id: string;
  email: string;
  password: string;
  role: 'admin' | 'user';
}

/**
 * Store created test users for cleanup
 */
const testUsers: TestUser[] = [];
const createdFileIds: string[] = [];

/**
 * Helper function to create a test user
 */
async function createTestUser(role: 'admin' | 'user' = 'user'): Promise<TestUser> {
  const timestamp = Date.now();
  const random = Math.random().toString(36).substring(7);
  const email = `rls-test-${role}-${timestamp}-${random}@example.com`;
  const password = 'TestPassword123!';

  // Sign up the user
  const { data, error } = await supabase.auth.signUp({
    email,
    password,
    options: {
      data: {
        full_name: `RLS Test ${role} User`,
      },
    },
  });

  if (error || !data.user) {
    throw new Error(`Failed to create test user: ${error?.message}`);
  }

  // Wait for user record to be created
  await new Promise((resolve) => setTimeout(resolve, 500));

  // Update user role if admin
  if (role === 'admin') {
    // Sign out current user
    await supabase.auth.signOut();
    
    // Note: In a real test environment, you would use a service role key
    // to update the user role. For now, we'll assume the user is created
    // with the correct role or manually set in the database.
    console.log(`Note: User ${email} created. Role should be set to 'admin' in database.`);
  }

  const testUser: TestUser = {
    id: data.user.id,
    email,
    password,
    role,
  };

  testUsers.push(testUser);
  return testUser;
}

/**
 * Helper function to sign in as a specific test user
 */
async function signInAsUser(user: TestUser): Promise<void> {
  await supabase.auth.signOut();
  
  const { error } = await supabase.auth.signInWithPassword({
    email: user.email,
    password: user.password,
  });

  if (error) {
    throw new Error(`Failed to sign in as user ${user.email}: ${error.message}`);
  }

  // Wait for session to be established
  await new Promise((resolve) => setTimeout(resolve, 200));
}

/**
 * Helper function to create a test file
 */
async function createTestFile(ownerId: string): Promise<string> {
  const { data, error } = await supabase
    .from('files')
    .insert({
      name: `test-file-${Date.now()}.txt`,
      size: 1024,
      mime_type: 'text/plain',
      owner_id: ownerId,
      storage_path: `/test/${ownerId}/test-${Date.now()}.txt`,
    })
    .select('id')
    .single();

  if (error || !data) {
    throw new Error(`Failed to create test file: ${error?.message}`);
  }

  createdFileIds.push(data.id);
  return data.id;
}

/**
 * Cleanup function to delete test users and files
 */
async function cleanup() {
  // Sign out
  await supabase.auth.signOut();

  // Clean up files
  for (const fileId of createdFileIds) {
    try {
      await supabase.from('files').delete().eq('id', fileId);
    } catch (error) {
      console.error(`Failed to cleanup file ${fileId}:`, error);
    }
  }
  createdFileIds.length = 0;

  // Clean up users
  for (const user of testUsers) {
    try {
      await supabase.from('users').delete().eq('id', user.id);
      // Note: Deleting from auth.users requires service role key
      console.log(`Cleanup: Deleted user ${user.email} from users table`);
    } catch (error) {
      console.error(`Failed to cleanup user ${user.email}:`, error);
    }
  }
  testUsers.length = 0;
}

/**
 * Cleanup after each test
 */
afterEach(async () => {
  await supabase.auth.signOut();
});

/**
 * Cleanup after all tests
 */
afterAll(async () => {
  await cleanup();
});

describe('RLS Policies - Unit Tests', () => {
  /**
   * Test: User can read own record
   * Requirement: 3.1
   * 
   * Verifies that:
   * - A user can query their own user record
   * - The returned data matches their user information
   * - No error is returned
   */
  describe('User can read own record', () => {
    it('should allow user to read their own user record', async () => {
      // Create a test user
      const user = await createTestUser('user');

      // Sign in as the user
      await signInAsUser(user);

      // Try to read own user record
      const { data, error } = await supabase
        .from('users')
        .select('*')
        .eq('id', user.id)
        .single();

      // Verify the query succeeded
      expect(error).toBeNull();
      expect(data).toBeDefined();
      expect(data).not.toBeNull();

      if (data) {
        expect(data.id).toBe(user.id);
        expect(data.email).toBe(user.email);
      }
    });

    it('should return user data when querying without filters', async () => {
      // Create a test user
      const user = await createTestUser('user');

      // Sign in as the user
      await signInAsUser(user);

      // Try to read users table (should only return own record due to RLS)
      const { data, error } = await supabase
        .from('users')
        .select('*');

      // Verify the query succeeded
      expect(error).toBeNull();
      expect(data).toBeDefined();
      expect(Array.isArray(data)).toBe(true);

      // Should only return the current user's record
      if (data) {
        expect(data.length).toBeGreaterThanOrEqual(1);
        
        // Find the current user in the results
        const currentUserRecord = data.find((u) => u.id === user.id);
        expect(currentUserRecord).toBeDefined();
        expect(currentUserRecord?.email).toBe(user.email);
      }
    });

    it('should allow user to read specific columns from own record', async () => {
      // Create a test user
      const user = await createTestUser('user');

      // Sign in as the user
      await signInAsUser(user);

      // Try to read specific columns from own record
      const { data, error } = await supabase
        .from('users')
        .select('id, email, full_name')
        .eq('id', user.id)
        .single();

      // Verify the query succeeded
      expect(error).toBeNull();
      expect(data).toBeDefined();

      if (data) {
        expect(data.id).toBe(user.id);
        expect(data.email).toBe(user.email);
        expect(data.full_name).toBeDefined();
      }
    });
  });

  /**
   * Test: User cannot read other user records
   * Requirement: 3.1
   * 
   * Verifies that:
   * - A user cannot query another user's record by ID
   * - Queries for other users return null or empty results
   * - RLS policies prevent unauthorized access
   */
  describe('User cannot read other user records', () => {
    it('should prevent user from reading another user record by ID', async () => {
      // Create two test users
      const user1 = await createTestUser('user');
      const user2 = await createTestUser('user');

      // Sign in as user1
      await signInAsUser(user1);

      // Try to read user2's record
      const { data, error } = await supabase
        .from('users')
        .select('*')
        .eq('id', user2.id)
        .single();

      // Verify the query returns no data (RLS blocks it)
      // The error might be null but data should be null
      expect(data).toBeNull();
    });

    it('should not return other users when querying users table', async () => {
      // Create two test users
      const user1 = await createTestUser('user');
      const user2 = await createTestUser('user');

      // Sign in as user1
      await signInAsUser(user1);

      // Query all users (should only return user1 due to RLS)
      const { data, error } = await supabase
        .from('users')
        .select('*');

      // Verify the query succeeded
      expect(error).toBeNull();
      expect(data).toBeDefined();

      if (data) {
        // Should not include user2's record
        const user2Record = data.find((u) => u.id === user2.id);
        expect(user2Record).toBeUndefined();

        // Should include user1's record
        const user1Record = data.find((u) => u.id === user1.id);
        expect(user1Record).toBeDefined();
      }
    });

    it('should return empty result when filtering for another user', async () => {
      // Create two test users
      const user1 = await createTestUser('user');
      const user2 = await createTestUser('user');

      // Sign in as user1
      await signInAsUser(user1);

      // Try to query user2 by email
      const { data, error } = await supabase
        .from('users')
        .select('*')
        .eq('email', user2.email);

      // Verify the query returns empty results
      expect(error).toBeNull();
      expect(data).toBeDefined();
      expect(Array.isArray(data)).toBe(true);

      if (data) {
        expect(data.length).toBe(0);
      }
    });

    it('should not expose other user data through joins', async () => {
      // Create two test users
      const user1 = await createTestUser('user');
      const user2 = await createTestUser('user');

      // Sign in as user2 and create a file
      await signInAsUser(user2);
      const fileId = await createTestFile(user2.id);

      // Sign in as user1
      await signInAsUser(user1);

      // Try to read files with user information (should not see user2's file)
      const { data, error } = await supabase
        .from('files')
        .select('*, owner:users!owner_id(*)')
        .eq('id', fileId);

      // Verify the query returns no data (RLS blocks it)
      expect(error).toBeNull();
      expect(data).toBeDefined();

      if (data) {
        expect(data.length).toBe(0);
      }
    });
  });

  /**
   * Test: Admin can read all records
   * Requirement: 3.7
   * 
   * Verifies that:
   * - An admin user can query all user records
   * - Admin can see records of other users
   * - Admin has full read access to the users table
   */
  describe('Admin can read all records', () => {
    it('should allow admin to read all user records', async () => {
      // Create an admin user and a regular user
      const adminUser = await createTestUser('admin');
      const regularUser = await createTestUser('user');

      // Manually set admin role (in real tests, use service role)
      await supabase.auth.signOut();
      // Update role to admin - this would require service role in production
      await supabase
        .from('users')
        .update({ role: 'admin' })
        .eq('id', adminUser.id);

      // Sign in as admin
      await signInAsUser(adminUser);

      // Query all users
      const { data, error } = await supabase
        .from('users')
        .select('*');

      // Verify the query succeeded
      expect(error).toBeNull();
      expect(data).toBeDefined();
      expect(Array.isArray(data)).toBe(true);

      if (data) {
        // Admin should see multiple users including themselves and the regular user
        expect(data.length).toBeGreaterThanOrEqual(2);

        // Should include admin's own record
        const adminRecord = data.find((u) => u.id === adminUser.id);
        expect(adminRecord).toBeDefined();

        // Should include regular user's record
        const regularUserRecord = data.find((u) => u.id === regularUser.id);
        expect(regularUserRecord).toBeDefined();
      }
    });

    it('should allow admin to read specific user by ID', async () => {
      // Create an admin user and a regular user
      const adminUser = await createTestUser('admin');
      const regularUser = await createTestUser('user');

      // Manually set admin role
      await supabase.auth.signOut();
      await supabase
        .from('users')
        .update({ role: 'admin' })
        .eq('id', adminUser.id);

      // Sign in as admin
      await signInAsUser(adminUser);

      // Query specific user by ID
      const { data, error } = await supabase
        .from('users')
        .select('*')
        .eq('id', regularUser.id)
        .single();

      // Verify the query succeeded
      expect(error).toBeNull();
      expect(data).toBeDefined();

      if (data) {
        expect(data.id).toBe(regularUser.id);
        expect(data.email).toBe(regularUser.email);
      }
    });

    it('should allow admin to read all files regardless of owner', async () => {
      // Create an admin user and a regular user
      const adminUser = await createTestUser('admin');
      const regularUser = await createTestUser('user');

      // Manually set admin role
      await supabase.auth.signOut();
      await supabase
        .from('users')
        .update({ role: 'admin' })
        .eq('id', adminUser.id);

      // Sign in as regular user and create a file
      await signInAsUser(regularUser);
      const fileId = await createTestFile(regularUser.id);

      // Sign in as admin
      await signInAsUser(adminUser);

      // Query the file created by regular user
      const { data, error } = await supabase
        .from('files')
        .select('*')
        .eq('id', fileId)
        .single();

      // Verify the query succeeded
      expect(error).toBeNull();
      expect(data).toBeDefined();

      if (data) {
        expect(data.id).toBe(fileId);
        expect(data.owner_id).toBe(regularUser.id);
      }
    });

    it('should allow admin to query users with filters', async () => {
      // Create an admin user and regular users
      const adminUser = await createTestUser('admin');
      const regularUser1 = await createTestUser('user');
      const regularUser2 = await createTestUser('user');

      // Manually set admin role
      await supabase.auth.signOut();
      await supabase
        .from('users')
        .update({ role: 'admin' })
        .eq('id', adminUser.id);

      // Sign in as admin
      await signInAsUser(adminUser);

      // Query users with role filter
      const { data, error } = await supabase
        .from('users')
        .select('*')
        .eq('role', 'user');

      // Verify the query succeeded
      expect(error).toBeNull();
      expect(data).toBeDefined();
      expect(Array.isArray(data)).toBe(true);

      if (data) {
        // Should include both regular users
        expect(data.length).toBeGreaterThanOrEqual(2);
        
        const user1Record = data.find((u) => u.id === regularUser1.id);
        const user2Record = data.find((u) => u.id === regularUser2.id);
        
        expect(user1Record).toBeDefined();
        expect(user2Record).toBeDefined();
      }
    });
  });

  /**
   * Test: File owner can update file
   * Requirement: 3.4
   * 
   * Verifies that:
   * - A file owner can update their own file
   * - Update operations succeed without errors
   * - Changes are persisted to the database
   */
  describe('File owner can update file', () => {
    it('should allow file owner to update file name', async () => {
      // Create a test user
      const user = await createTestUser('user');

      // Sign in as the user
      await signInAsUser(user);

      // Create a file
      const fileId = await createTestFile(user.id);

      // Update the file name
      const newName = `updated-file-${Date.now()}.txt`;
      const { data, error } = await supabase
        .from('files')
        .update({ name: newName })
        .eq('id', fileId)
        .select()
        .single();

      // Verify the update succeeded
      expect(error).toBeNull();
      expect(data).toBeDefined();

      if (data) {
        expect(data.id).toBe(fileId);
        expect(data.name).toBe(newName);
      }
    });

    it('should allow file owner to update file metadata', async () => {
      // Create a test user
      const user = await createTestUser('user');

      // Sign in as the user
      await signInAsUser(user);

      // Create a file
      const fileId = await createTestFile(user.id);

      // Update multiple fields
      const updates = {
        name: `metadata-update-${Date.now()}.txt`,
        access_count: 5,
      };

      const { data, error } = await supabase
        .from('files')
        .update(updates)
        .eq('id', fileId)
        .select()
        .single();

      // Verify the update succeeded
      expect(error).toBeNull();
      expect(data).toBeDefined();

      if (data) {
        expect(data.id).toBe(fileId);
        expect(data.name).toBe(updates.name);
        expect(data.access_count).toBe(updates.access_count);
      }
    });

    it('should allow file owner to update last_accessed timestamp', async () => {
      // Create a test user
      const user = await createTestUser('user');

      // Sign in as the user
      await signInAsUser(user);

      // Create a file
      const fileId = await createTestFile(user.id);

      // Get original timestamp
      const { data: originalData } = await supabase
        .from('files')
        .select('last_accessed')
        .eq('id', fileId)
        .single();

      // Wait a moment
      await new Promise((resolve) => setTimeout(resolve, 100));

      // Update last_accessed
      const newTimestamp = new Date().toISOString();
      const { data, error } = await supabase
        .from('files')
        .update({ last_accessed: newTimestamp })
        .eq('id', fileId)
        .select()
        .single();

      // Verify the update succeeded
      expect(error).toBeNull();
      expect(data).toBeDefined();

      if (data && originalData) {
        expect(data.id).toBe(fileId);
        expect(data.last_accessed).not.toBe(originalData.last_accessed);
      }
    });

    it('should allow file owner to delete their file', async () => {
      // Create a test user
      const user = await createTestUser('user');

      // Sign in as the user
      await signInAsUser(user);

      // Create a file
      const fileId = await createTestFile(user.id);

      // Delete the file
      const { error } = await supabase
        .from('files')
        .delete()
        .eq('id', fileId);

      // Verify the delete succeeded
      expect(error).toBeNull();

      // Verify the file is gone
      const { data, error: selectError } = await supabase
        .from('files')
        .select('*')
        .eq('id', fileId)
        .single();

      expect(data).toBeNull();

      // Remove from cleanup list since it's already deleted
      const index = createdFileIds.indexOf(fileId);
      if (index > -1) {
        createdFileIds.splice(index, 1);
      }
    });
  });

  /**
   * Test: Non-owner cannot update file
   * Requirement: 3.4
   * 
   * Verifies that:
   * - A user cannot update files they don't own
   * - Update operations fail or return no results
   * - RLS policies prevent unauthorized modifications
   */
  describe('Non-owner cannot update file', () => {
    it('should prevent non-owner from updating file name', async () => {
      // Create two test users
      const owner = await createTestUser('user');
      const nonOwner = await createTestUser('user');

      // Sign in as owner and create a file
      await signInAsUser(owner);
      const fileId = await createTestFile(owner.id);

      // Sign in as non-owner
      await signInAsUser(nonOwner);

      // Try to update the file
      const newName = `unauthorized-update-${Date.now()}.txt`;
      const { data, error } = await supabase
        .from('files')
        .update({ name: newName })
        .eq('id', fileId)
        .select();

      // Verify the update failed or returned no data
      // RLS should prevent the update
      if (error) {
        // Error is acceptable
        expect(error).toBeDefined();
      } else {
        // If no error, data should be empty (no rows updated)
        expect(data).toBeDefined();
        expect(Array.isArray(data)).toBe(true);
        if (data) {
          expect(data.length).toBe(0);
        }
      }

      // Verify the file was not actually updated
      await signInAsUser(owner);
      const { data: fileData } = await supabase
        .from('files')
        .select('name')
        .eq('id', fileId)
        .single();

      if (fileData) {
        expect(fileData.name).not.toBe(newName);
      }
    });

    it('should prevent non-owner from updating file metadata', async () => {
      // Create two test users
      const owner = await createTestUser('user');
      const nonOwner = await createTestUser('user');

      // Sign in as owner and create a file
      await signInAsUser(owner);
      const fileId = await createTestFile(owner.id);

      // Get original access count
      const { data: originalData } = await supabase
        .from('files')
        .select('access_count')
        .eq('id', fileId)
        .single();

      // Sign in as non-owner
      await signInAsUser(nonOwner);

      // Try to update access count
      const { data, error } = await supabase
        .from('files')
        .update({ access_count: 999 })
        .eq('id', fileId)
        .select();

      // Verify the update failed or returned no data
      if (error) {
        expect(error).toBeDefined();
      } else {
        expect(data).toBeDefined();
        if (data) {
          expect(data.length).toBe(0);
        }
      }

      // Verify the file was not actually updated
      await signInAsUser(owner);
      const { data: fileData } = await supabase
        .from('files')
        .select('access_count')
        .eq('id', fileId)
        .single();

      if (fileData && originalData) {
        expect(fileData.access_count).toBe(originalData.access_count);
        expect(fileData.access_count).not.toBe(999);
      }
    });

    it('should prevent non-owner from deleting file', async () => {
      // Create two test users
      const owner = await createTestUser('user');
      const nonOwner = await createTestUser('user');

      // Sign in as owner and create a file
      await signInAsUser(owner);
      const fileId = await createTestFile(owner.id);

      // Sign in as non-owner
      await signInAsUser(nonOwner);

      // Try to delete the file
      const { error } = await supabase
        .from('files')
        .delete()
        .eq('id', fileId);

      // The delete might not error but should not delete anything
      // Verify the file still exists
      await signInAsUser(owner);
      const { data, error: selectError } = await supabase
        .from('files')
        .select('*')
        .eq('id', fileId)
        .single();

      expect(selectError).toBeNull();
      expect(data).toBeDefined();
      expect(data).not.toBeNull();

      if (data) {
        expect(data.id).toBe(fileId);
      }
    });

    it('should prevent non-owner from changing file owner', async () => {
      // Create two test users
      const owner = await createTestUser('user');
      const nonOwner = await createTestUser('user');

      // Sign in as owner and create a file
      await signInAsUser(owner);
      const fileId = await createTestFile(owner.id);

      // Sign in as non-owner
      await signInAsUser(nonOwner);

      // Try to change the owner
      const { data, error } = await supabase
        .from('files')
        .update({ owner_id: nonOwner.id })
        .eq('id', fileId)
        .select();

      // Verify the update failed or returned no data
      if (error) {
        expect(error).toBeDefined();
      } else {
        expect(data).toBeDefined();
        if (data) {
          expect(data.length).toBe(0);
        }
      }

      // Verify the owner was not changed
      await signInAsUser(owner);
      const { data: fileData } = await supabase
        .from('files')
        .select('owner_id')
        .eq('id', fileId)
        .single();

      if (fileData) {
        expect(fileData.owner_id).toBe(owner.id);
        expect(fileData.owner_id).not.toBe(nonOwner.id);
      }
    });

    it('should not allow non-owner to see file in their queries', async () => {
      // Create two test users
      const owner = await createTestUser('user');
      const nonOwner = await createTestUser('user');

      // Sign in as owner and create a file
      await signInAsUser(owner);
      const fileId = await createTestFile(owner.id);

      // Sign in as non-owner
      await signInAsUser(nonOwner);

      // Try to query the file
      const { data, error } = await supabase
        .from('files')
        .select('*')
        .eq('id', fileId);

      // Verify the query returns no data
      expect(error).toBeNull();
      expect(data).toBeDefined();
      expect(Array.isArray(data)).toBe(true);

      if (data) {
        expect(data.length).toBe(0);
      }
    });
  });

  /**
   * Test: Admin can update and delete any file
   * Requirement: 3.7
   * 
   * Verifies that:
   * - Admin users can update files they don't own
   * - Admin users can delete any file
   * - Admin privileges override ownership restrictions
   */
  describe('Admin can update and delete any file', () => {
    it('should allow admin to update file owned by another user', async () => {
      // Create an admin user and a regular user
      const adminUser = await createTestUser('admin');
      const regularUser = await createTestUser('user');

      // Manually set admin role
      await supabase.auth.signOut();
      await supabase
        .from('users')
        .update({ role: 'admin' })
        .eq('id', adminUser.id);

      // Sign in as regular user and create a file
      await signInAsUser(regularUser);
      const fileId = await createTestFile(regularUser.id);

      // Sign in as admin
      await signInAsUser(adminUser);

      // Update the file
      const newName = `admin-updated-${Date.now()}.txt`;
      const { data, error } = await supabase
        .from('files')
        .update({ name: newName })
        .eq('id', fileId)
        .select()
        .single();

      // Verify the update succeeded
      expect(error).toBeNull();
      expect(data).toBeDefined();

      if (data) {
        expect(data.id).toBe(fileId);
        expect(data.name).toBe(newName);
        expect(data.owner_id).toBe(regularUser.id);
      }
    });

    it('should allow admin to delete file owned by another user', async () => {
      // Create an admin user and a regular user
      const adminUser = await createTestUser('admin');
      const regularUser = await createTestUser('user');

      // Manually set admin role
      await supabase.auth.signOut();
      await supabase
        .from('users')
        .update({ role: 'admin' })
        .eq('id', adminUser.id);

      // Sign in as regular user and create a file
      await signInAsUser(regularUser);
      const fileId = await createTestFile(regularUser.id);

      // Sign in as admin
      await signInAsUser(adminUser);

      // Delete the file
      const { error } = await supabase
        .from('files')
        .delete()
        .eq('id', fileId);

      // Verify the delete succeeded
      expect(error).toBeNull();

      // Verify the file is gone
      const { data } = await supabase
        .from('files')
        .select('*')
        .eq('id', fileId)
        .single();

      expect(data).toBeNull();

      // Remove from cleanup list
      const index = createdFileIds.indexOf(fileId);
      if (index > -1) {
        createdFileIds.splice(index, 1);
      }
    });
  });
});
