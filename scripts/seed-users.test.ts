/**
 * Unit tests for user seed script
 * 
 * Tests the validation logic and data generation for the seed script.
 */

import { describe, it, expect } from 'vitest';
import { faker } from '@faker-js/faker';
import type { UserInsert } from '../src/types/database';

/**
 * Validates user data before insertion
 * (Copied from seed-users.ts for testing)
 */
function validateUserData(user: UserInsert): { valid: boolean; errors: string[] } {
  const errors: string[] = [];

  // Validate email format
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (!user.email || !emailRegex.test(user.email)) {
    errors.push(`Invalid email format: ${user.email}`);
  }

  // Validate full_name
  if (!user.full_name || user.full_name.trim().length === 0) {
    errors.push('Full name cannot be empty');
  }

  // Validate role
  if (user.role && !['admin', 'user'].includes(user.role)) {
    errors.push(`Invalid role: ${user.role}. Must be 'admin' or 'user'`);
  }

  // Validate id (UUID format)
  const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
  if (!user.id || !uuidRegex.test(user.id)) {
    errors.push(`Invalid UUID format for id: ${user.id}`);
  }

  return {
    valid: errors.length === 0,
    errors,
  };
}

/**
 * Generates a mock user with realistic data
 * (Copied from seed-users.ts for testing)
 */
function generateMockUser(role: 'admin' | 'user' = 'user'): UserInsert {
  const firstName = faker.person.firstName();
  const lastName = faker.person.lastName();
  
  return {
    id: faker.string.uuid(),
    email: faker.internet.email({ firstName, lastName }).toLowerCase(),
    full_name: `${firstName} ${lastName}`,
    role,
  };
}

describe('User Seed Script - Validation', () => {
  describe('validateUserData', () => {
    it('should validate a correct user', () => {
      const user: UserInsert = {
        id: faker.string.uuid(),
        email: 'test@example.com',
        full_name: 'Test User',
        role: 'user',
      };

      const result = validateUserData(user);
      expect(result.valid).toBe(true);
      expect(result.errors).toHaveLength(0);
    });

    it('should reject invalid email format', () => {
      const user: UserInsert = {
        id: faker.string.uuid(),
        email: 'invalid-email',
        full_name: 'Test User',
        role: 'user',
      };

      const result = validateUserData(user);
      expect(result.valid).toBe(false);
      expect(result.errors).toContain('Invalid email format: invalid-email');
    });

    it('should reject empty full name', () => {
      const user: UserInsert = {
        id: faker.string.uuid(),
        email: 'test@example.com',
        full_name: '',
        role: 'user',
      };

      const result = validateUserData(user);
      expect(result.valid).toBe(false);
      expect(result.errors).toContain('Full name cannot be empty');
    });

    it('should reject whitespace-only full name', () => {
      const user: UserInsert = {
        id: faker.string.uuid(),
        email: 'test@example.com',
        full_name: '   ',
        role: 'user',
      };

      const result = validateUserData(user);
      expect(result.valid).toBe(false);
      expect(result.errors).toContain('Full name cannot be empty');
    });

    it('should reject invalid role', () => {
      const user: UserInsert = {
        id: faker.string.uuid(),
        email: 'test@example.com',
        full_name: 'Test User',
        role: 'superadmin' as any,
      };

      const result = validateUserData(user);
      expect(result.valid).toBe(false);
      expect(result.errors.some(e => e.includes('Invalid role'))).toBe(true);
    });

    it('should reject invalid UUID format', () => {
      const user: UserInsert = {
        id: 'not-a-uuid',
        email: 'test@example.com',
        full_name: 'Test User',
        role: 'user',
      };

      const result = validateUserData(user);
      expect(result.valid).toBe(false);
      expect(result.errors.some(e => e.includes('Invalid UUID format'))).toBe(true);
    });

    it('should accept admin role', () => {
      const user: UserInsert = {
        id: faker.string.uuid(),
        email: 'admin@example.com',
        full_name: 'Admin User',
        role: 'admin',
      };

      const result = validateUserData(user);
      expect(result.valid).toBe(true);
      expect(result.errors).toHaveLength(0);
    });

    it('should collect multiple validation errors', () => {
      const user: UserInsert = {
        id: 'invalid-id',
        email: 'invalid-email',
        full_name: '',
        role: 'invalid' as any,
      };

      const result = validateUserData(user);
      expect(result.valid).toBe(false);
      expect(result.errors.length).toBeGreaterThan(1);
    });
  });

  describe('generateMockUser', () => {
    it('should generate a valid user with default role', () => {
      const user = generateMockUser();
      const validation = validateUserData(user);

      expect(validation.valid).toBe(true);
      expect(user.role).toBe('user');
      expect(user.email).toBeTruthy();
      expect(user.full_name).toBeTruthy();
      expect(user.id).toBeTruthy();
    });

    it('should generate a valid admin user', () => {
      const user = generateMockUser('admin');
      const validation = validateUserData(user);

      expect(validation.valid).toBe(true);
      expect(user.role).toBe('admin');
    });

    it('should generate unique emails', () => {
      const users = Array.from({ length: 10 }, () => generateMockUser());
      const emails = users.map(u => u.email);
      const uniqueEmails = new Set(emails);

      // All emails should be unique
      expect(uniqueEmails.size).toBe(emails.length);
    });

    it('should generate unique IDs', () => {
      const users = Array.from({ length: 10 }, () => generateMockUser());
      const ids = users.map(u => u.id);
      const uniqueIds = new Set(ids);

      // All IDs should be unique
      expect(uniqueIds.size).toBe(ids.length);
    });

    it('should generate lowercase emails', () => {
      const user = generateMockUser();
      expect(user.email).toBe(user.email.toLowerCase());
    });

    it('should generate full names with first and last name', () => {
      const user = generateMockUser();
      // Full name should contain at least one space (first name + space + last name)
      expect(user.full_name).toMatch(/\s/);
      expect(user.full_name.split(' ').length).toBeGreaterThanOrEqual(2);
    });
  });

  describe('Data integrity', () => {
    it('should generate 10 valid users (2 admin, 8 regular)', () => {
      const adminCount = 2;
      const regularUserCount = 8;
      const users: UserInsert[] = [];

      // Generate admin users
      for (let i = 0; i < adminCount; i++) {
        users.push(generateMockUser('admin'));
      }

      // Generate regular users
      for (let i = 0; i < regularUserCount; i++) {
        users.push(generateMockUser('user'));
      }

      // Validate all users
      const validationResults = users.map(validateUserData);
      const allValid = validationResults.every(r => r.valid);

      expect(allValid).toBe(true);
      expect(users).toHaveLength(10);
      expect(users.filter(u => u.role === 'admin')).toHaveLength(2);
      expect(users.filter(u => u.role === 'user')).toHaveLength(8);
    });

    it('should generate users with no duplicate emails', () => {
      const users = Array.from({ length: 50 }, () => generateMockUser());
      const emails = users.map(u => u.email);
      const uniqueEmails = new Set(emails);

      expect(uniqueEmails.size).toBe(emails.length);
    });

    it('should generate users with no duplicate IDs', () => {
      const users = Array.from({ length: 50 }, () => generateMockUser());
      const ids = users.map(u => u.id);
      const uniqueIds = new Set(ids);

      expect(uniqueIds.size).toBe(ids.length);
    });
  });
});
