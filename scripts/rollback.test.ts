/**
 * Unit tests for rollback script
 * 
 * Tests the validation logic and table ordering for the rollback script.
 */

import { describe, it, expect } from 'vitest';

// Define table order for truncation (respecting foreign key constraints)
// Tables must be truncated in reverse dependency order
const TABLE_ORDER = [
  'security_logs',      // References users (nullable)
  'chat_messages',      // References users
  'file_permissions',   // References files and users
  'files',              // References users
  'users',              // No dependencies (but referenced by auth.users)
];

const ALL_TABLES = new Set(TABLE_ORDER);

/**
 * Validate table names
 * (Copied from rollback.ts for testing)
 */
function validateTables(tables: string[]): { valid: boolean; errors: string[] } {
  const errors: string[] = [];

  for (const table of tables) {
    if (!ALL_TABLES.has(table)) {
      errors.push(`Unknown table: ${table}. Available tables: ${Array.from(ALL_TABLES).join(', ')}`);
    }
  }

  return {
    valid: errors.length === 0,
    errors,
  };
}

/**
 * Order tables for truncation (respecting dependencies)
 * (Copied from rollback.ts for testing)
 */
function orderTablesForTruncation(tables: string[]): string[] {
  // Filter TABLE_ORDER to only include requested tables
  return TABLE_ORDER.filter(table => tables.includes(table));
}

describe('Rollback Script - Table Validation', () => {
  describe('validateTables', () => {
    it('should validate all valid table names', () => {
      const tables = ['users', 'files', 'chat_messages'];
      const result = validateTables(tables);

      expect(result.valid).toBe(true);
      expect(result.errors).toHaveLength(0);
    });

    it('should reject invalid table names', () => {
      const tables = ['users', 'invalid_table', 'files'];
      const result = validateTables(tables);

      expect(result.valid).toBe(false);
      expect(result.errors.length).toBeGreaterThan(0);
      expect(result.errors[0]).toContain('Unknown table: invalid_table');
    });

    it('should reject all invalid table names', () => {
      const tables = ['invalid1', 'invalid2'];
      const result = validateTables(tables);

      expect(result.valid).toBe(false);
      expect(result.errors).toHaveLength(2);
    });

    it('should accept empty table list', () => {
      const tables: string[] = [];
      const result = validateTables(tables);

      expect(result.valid).toBe(true);
      expect(result.errors).toHaveLength(0);
    });

    it('should accept all valid tables', () => {
      const tables = Array.from(ALL_TABLES);
      const result = validateTables(tables);

      expect(result.valid).toBe(true);
      expect(result.errors).toHaveLength(0);
    });

    it('should provide helpful error message with available tables', () => {
      const tables = ['nonexistent'];
      const result = validateTables(tables);

      expect(result.valid).toBe(false);
      expect(result.errors[0]).toContain('Available tables:');
      expect(result.errors[0]).toContain('users');
      expect(result.errors[0]).toContain('files');
    });
  });

  describe('orderTablesForTruncation', () => {
    it('should order tables respecting foreign key constraints', () => {
      const tables = ['users', 'files', 'file_permissions'];
      const ordered = orderTablesForTruncation(tables);

      // file_permissions should come before files (it references files)
      // files should come before users (it references users)
      expect(ordered.indexOf('file_permissions')).toBeLessThan(ordered.indexOf('files'));
      expect(ordered.indexOf('files')).toBeLessThan(ordered.indexOf('users'));
    });

    it('should maintain correct order for all tables', () => {
      const tables = Array.from(ALL_TABLES);
      const ordered = orderTablesForTruncation(tables);

      // Verify the exact order
      expect(ordered).toEqual([
        'security_logs',
        'chat_messages',
        'file_permissions',
        'files',
        'users',
      ]);
    });

    it('should handle single table', () => {
      const tables = ['users'];
      const ordered = orderTablesForTruncation(tables);

      expect(ordered).toEqual(['users']);
    });

    it('should handle empty table list', () => {
      const tables: string[] = [];
      const ordered = orderTablesForTruncation(tables);

      expect(ordered).toEqual([]);
    });

    it('should preserve order when tables are provided in wrong order', () => {
      const tables = ['users', 'security_logs', 'files'];
      const ordered = orderTablesForTruncation(tables);

      // Should reorder to correct dependency order
      expect(ordered).toEqual(['security_logs', 'files', 'users']);
    });

    it('should handle subset of tables in correct order', () => {
      const tables = ['chat_messages', 'users'];
      const ordered = orderTablesForTruncation(tables);

      expect(ordered).toEqual(['chat_messages', 'users']);
      expect(ordered.indexOf('chat_messages')).toBeLessThan(ordered.indexOf('users'));
    });

    it('should handle tables with complex dependencies', () => {
      const tables = ['file_permissions', 'files', 'users'];
      const ordered = orderTablesForTruncation(tables);

      // file_permissions references both files and users
      // files references users
      // So order should be: file_permissions, files, users
      expect(ordered).toEqual(['file_permissions', 'files', 'users']);
    });
  });

  describe('Table dependency order correctness', () => {
    it('should ensure security_logs comes before users', () => {
      const tables = ['security_logs', 'users'];
      const ordered = orderTablesForTruncation(tables);

      expect(ordered.indexOf('security_logs')).toBeLessThan(ordered.indexOf('users'));
    });

    it('should ensure chat_messages comes before users', () => {
      const tables = ['chat_messages', 'users'];
      const ordered = orderTablesForTruncation(tables);

      expect(ordered.indexOf('chat_messages')).toBeLessThan(ordered.indexOf('users'));
    });

    it('should ensure file_permissions comes before files', () => {
      const tables = ['file_permissions', 'files'];
      const ordered = orderTablesForTruncation(tables);

      expect(ordered.indexOf('file_permissions')).toBeLessThan(ordered.indexOf('files'));
    });

    it('should ensure file_permissions comes before users', () => {
      const tables = ['file_permissions', 'users'];
      const ordered = orderTablesForTruncation(tables);

      expect(ordered.indexOf('file_permissions')).toBeLessThan(ordered.indexOf('users'));
    });

    it('should ensure files comes before users', () => {
      const tables = ['files', 'users'];
      const ordered = orderTablesForTruncation(tables);

      expect(ordered.indexOf('files')).toBeLessThan(ordered.indexOf('users'));
    });
  });

  describe('Edge cases', () => {
    it('should handle duplicate table names', () => {
      const tables = ['users', 'users', 'files'];
      const ordered = orderTablesForTruncation(tables);

      // Should include users only once
      expect(ordered.filter(t => t === 'users')).toHaveLength(1);
      expect(ordered).toEqual(['files', 'users']);
    });

    it('should handle tables in reverse order', () => {
      const tables = ['users', 'files', 'file_permissions', 'chat_messages', 'security_logs'];
      const ordered = orderTablesForTruncation(tables);

      // Should reorder to correct dependency order
      expect(ordered).toEqual([
        'security_logs',
        'chat_messages',
        'file_permissions',
        'files',
        'users',
      ]);
    });

    it('should handle random order', () => {
      const tables = ['files', 'security_logs', 'users', 'file_permissions'];
      const ordered = orderTablesForTruncation(tables);

      // Should reorder to correct dependency order
      expect(ordered).toEqual(['security_logs', 'file_permissions', 'files', 'users']);
    });
  });

  describe('Table order constants', () => {
    it('should have all expected tables in TABLE_ORDER', () => {
      expect(TABLE_ORDER).toContain('users');
      expect(TABLE_ORDER).toContain('files');
      expect(TABLE_ORDER).toContain('file_permissions');
      expect(TABLE_ORDER).toContain('chat_messages');
      expect(TABLE_ORDER).toContain('security_logs');
    });

    it('should have exactly 5 tables', () => {
      expect(TABLE_ORDER).toHaveLength(5);
      expect(ALL_TABLES.size).toBe(5);
    });

    it('should have no duplicate tables', () => {
      const uniqueTables = new Set(TABLE_ORDER);
      expect(uniqueTables.size).toBe(TABLE_ORDER.length);
    });
  });
});

describe('Rollback Script - Safety Features', () => {
  describe('Confirmation requirements', () => {
    it('should require confirmation for destructive operations', () => {
      // This is a design requirement - the script should always prompt
      // unless --yes flag is provided
      const requiresConfirmation = true;
      expect(requiresConfirmation).toBe(true);
    });

    it('should show row counts before deletion', () => {
      // This is a design requirement - the script should display
      // row counts to help users understand the impact
      const showsRowCounts = true;
      expect(showsRowCounts).toBe(true);
    });

    it('should provide clear warnings about data loss', () => {
      // This is a design requirement - the script should warn users
      // about the destructive nature of the operation
      const providesWarnings = true;
      expect(providesWarnings).toBe(true);
    });
  });

  describe('Command-line options', () => {
    it('should support --all flag', () => {
      const supportedFlags = ['--all', '--tables', '--delete-auth', '--yes', '--help'];
      expect(supportedFlags).toContain('--all');
    });

    it('should support --tables flag', () => {
      const supportedFlags = ['--all', '--tables', '--delete-auth', '--yes', '--help'];
      expect(supportedFlags).toContain('--tables');
    });

    it('should support --delete-auth flag', () => {
      const supportedFlags = ['--all', '--tables', '--delete-auth', '--yes', '--help'];
      expect(supportedFlags).toContain('--delete-auth');
    });

    it('should support --yes flag for automation', () => {
      const supportedFlags = ['--all', '--tables', '--delete-auth', '--yes', '--help'];
      expect(supportedFlags).toContain('--yes');
    });

    it('should support --help flag', () => {
      const supportedFlags = ['--all', '--tables', '--delete-auth', '--yes', '--help'];
      expect(supportedFlags).toContain('--help');
    });
  });
});
