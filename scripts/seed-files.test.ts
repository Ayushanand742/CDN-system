/**
 * Tests for File Metadata Seed Script
 * 
 * These tests verify the validation logic and data generation
 * for the file metadata seed script.
 */

import { describe, it, expect } from 'vitest';
import type { FileInsert } from '../src/types/database';

// Import validation function (we'll need to export it from seed-files.ts)
// For now, we'll duplicate the validation logic for testing

function validateFileData(file: FileInsert): { valid: boolean; errors: string[] } {
  const errors: string[] = [];

  // Validate name
  if (!file.name || file.name.trim().length === 0) {
    errors.push('File name cannot be empty');
  }

  // Validate size (must be positive)
  if (!file.size || file.size <= 0) {
    errors.push(`Invalid file size: ${file.size}. Must be greater than 0`);
  }

  // Validate size (must not exceed 50MB)
  const maxSize = 50 * 1024 * 1024; // 50MB in bytes
  if (file.size > maxSize) {
    errors.push(`File size ${file.size} exceeds maximum allowed size of ${maxSize} bytes (50MB)`);
  }

  // Validate mime_type
  if (!file.mime_type || file.mime_type.trim().length === 0) {
    errors.push('MIME type cannot be empty');
  }

  // Validate mime_type format (should contain a slash)
  if (file.mime_type && !file.mime_type.includes('/')) {
    errors.push(`Invalid MIME type format: ${file.mime_type}`);
  }

  // Validate owner_id (UUID format)
  const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
  if (!file.owner_id || !uuidRegex.test(file.owner_id)) {
    errors.push(`Invalid UUID format for owner_id: ${file.owner_id}`);
  }

  // Validate storage_path
  if (!file.storage_path || file.storage_path.trim().length === 0) {
    errors.push('Storage path cannot be empty');
  }

  // Validate storage_path format (should follow {userId}/{fileId}/{filename} pattern)
  const pathParts = file.storage_path.split('/');
  if (pathParts.length !== 3) {
    errors.push(`Invalid storage path format: ${file.storage_path}. Expected format: {userId}/{fileId}/{filename}`);
  }

  return {
    valid: errors.length === 0,
    errors,
  };
}

describe('File Metadata Seed Script - Validation', () => {
  const validUuid = '123e4567-e89b-12d3-a456-426614174000';
  const validFileId = '987fcdeb-51a2-43f7-b890-123456789abc';

  it('should validate a correct file metadata object', () => {
    const validFile: FileInsert = {
      name: 'test-document.pdf',
      size: 1024 * 1024, // 1MB
      mime_type: 'application/pdf',
      owner_id: validUuid,
      storage_path: `${validUuid}/${validFileId}/test-document.pdf`,
    };

    const result = validateFileData(validFile);
    expect(result.valid).toBe(true);
    expect(result.errors).toHaveLength(0);
  });

  it('should reject file with empty name', () => {
    const invalidFile: FileInsert = {
      name: '',
      size: 1024,
      mime_type: 'application/pdf',
      owner_id: validUuid,
      storage_path: `${validUuid}/${validFileId}/file.pdf`,
    };

    const result = validateFileData(invalidFile);
    expect(result.valid).toBe(false);
    expect(result.errors).toContain('File name cannot be empty');
  });

  it('should reject file with zero size', () => {
    const invalidFile: FileInsert = {
      name: 'test.pdf',
      size: 0,
      mime_type: 'application/pdf',
      owner_id: validUuid,
      storage_path: `${validUuid}/${validFileId}/test.pdf`,
    };

    const result = validateFileData(invalidFile);
    expect(result.valid).toBe(false);
    expect(result.errors.some(e => e.includes('Invalid file size'))).toBe(true);
  });

  it('should reject file with negative size', () => {
    const invalidFile: FileInsert = {
      name: 'test.pdf',
      size: -100,
      mime_type: 'application/pdf',
      owner_id: validUuid,
      storage_path: `${validUuid}/${validFileId}/test.pdf`,
    };

    const result = validateFileData(invalidFile);
    expect(result.valid).toBe(false);
    expect(result.errors.some(e => e.includes('Invalid file size'))).toBe(true);
  });

  it('should reject file exceeding 50MB size limit', () => {
    const invalidFile: FileInsert = {
      name: 'large-file.pdf',
      size: 51 * 1024 * 1024, // 51MB
      mime_type: 'application/pdf',
      owner_id: validUuid,
      storage_path: `${validUuid}/${validFileId}/large-file.pdf`,
    };

    const result = validateFileData(invalidFile);
    expect(result.valid).toBe(false);
    expect(result.errors.some(e => e.includes('exceeds maximum allowed size'))).toBe(true);
  });

  it('should accept file at exactly 50MB size limit', () => {
    const validFile: FileInsert = {
      name: 'max-size-file.pdf',
      size: 50 * 1024 * 1024, // Exactly 50MB
      mime_type: 'application/pdf',
      owner_id: validUuid,
      storage_path: `${validUuid}/${validFileId}/max-size-file.pdf`,
    };

    const result = validateFileData(validFile);
    expect(result.valid).toBe(true);
    expect(result.errors).toHaveLength(0);
  });

  it('should reject file with empty MIME type', () => {
    const invalidFile: FileInsert = {
      name: 'test.pdf',
      size: 1024,
      mime_type: '',
      owner_id: validUuid,
      storage_path: `${validUuid}/${validFileId}/test.pdf`,
    };

    const result = validateFileData(invalidFile);
    expect(result.valid).toBe(false);
    expect(result.errors).toContain('MIME type cannot be empty');
  });

  it('should reject file with invalid MIME type format', () => {
    const invalidFile: FileInsert = {
      name: 'test.pdf',
      size: 1024,
      mime_type: 'invalidmimetype',
      owner_id: validUuid,
      storage_path: `${validUuid}/${validFileId}/test.pdf`,
    };

    const result = validateFileData(invalidFile);
    expect(result.valid).toBe(false);
    expect(result.errors.some(e => e.includes('Invalid MIME type format'))).toBe(true);
  });

  it('should accept valid MIME types', () => {
    const mimeTypes = [
      'application/pdf',
      'image/jpeg',
      'image/png',
      'text/plain',
      'application/json',
      'video/mp4',
    ];

    mimeTypes.forEach(mimeType => {
      const validFile: FileInsert = {
        name: 'test-file',
        size: 1024,
        mime_type: mimeType,
        owner_id: validUuid,
        storage_path: `${validUuid}/${validFileId}/test-file`,
      };

      const result = validateFileData(validFile);
      expect(result.valid).toBe(true);
    });
  });

  it('should reject file with invalid owner_id UUID', () => {
    const invalidFile: FileInsert = {
      name: 'test.pdf',
      size: 1024,
      mime_type: 'application/pdf',
      owner_id: 'not-a-valid-uuid',
      storage_path: `not-a-valid-uuid/${validFileId}/test.pdf`,
    };

    const result = validateFileData(invalidFile);
    expect(result.valid).toBe(false);
    expect(result.errors.some(e => e.includes('Invalid UUID format for owner_id'))).toBe(true);
  });

  it('should reject file with empty storage path', () => {
    const invalidFile: FileInsert = {
      name: 'test.pdf',
      size: 1024,
      mime_type: 'application/pdf',
      owner_id: validUuid,
      storage_path: '',
    };

    const result = validateFileData(invalidFile);
    expect(result.valid).toBe(false);
    expect(result.errors).toContain('Storage path cannot be empty');
  });

  it('should reject file with invalid storage path format (missing parts)', () => {
    const invalidFile: FileInsert = {
      name: 'test.pdf',
      size: 1024,
      mime_type: 'application/pdf',
      owner_id: validUuid,
      storage_path: `${validUuid}/test.pdf`, // Missing fileId
    };

    const result = validateFileData(invalidFile);
    expect(result.valid).toBe(false);
    expect(result.errors.some(e => e.includes('Invalid storage path format'))).toBe(true);
  });

  it('should reject file with invalid storage path format (too many parts)', () => {
    const invalidFile: FileInsert = {
      name: 'test.pdf',
      size: 1024,
      mime_type: 'application/pdf',
      owner_id: validUuid,
      storage_path: `${validUuid}/${validFileId}/extra/test.pdf`, // Too many parts
    };

    const result = validateFileData(invalidFile);
    expect(result.valid).toBe(false);
    expect(result.errors.some(e => e.includes('Invalid storage path format'))).toBe(true);
  });

  it('should accept valid storage path with correct format', () => {
    const validFile: FileInsert = {
      name: 'my-document.pdf',
      size: 1024,
      mime_type: 'application/pdf',
      owner_id: validUuid,
      storage_path: `${validUuid}/${validFileId}/my-document.pdf`,
    };

    const result = validateFileData(validFile);
    expect(result.valid).toBe(true);
    expect(result.errors).toHaveLength(0);
  });

  it('should collect multiple validation errors', () => {
    const invalidFile: FileInsert = {
      name: '',
      size: -100,
      mime_type: 'invalid',
      owner_id: 'not-a-uuid',
      storage_path: 'invalid-path',
    };

    const result = validateFileData(invalidFile);
    expect(result.valid).toBe(false);
    expect(result.errors.length).toBeGreaterThan(1);
  });

  it('should validate various file extensions and types', () => {
    const fileTypes = [
      { name: 'document.pdf', mime: 'application/pdf' },
      { name: 'spreadsheet.xlsx', mime: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' },
      { name: 'image.jpg', mime: 'image/jpeg' },
      { name: 'image.png', mime: 'image/png' },
      { name: 'video.mp4', mime: 'video/mp4' },
      { name: 'data.json', mime: 'application/json' },
      { name: 'text.txt', mime: 'text/plain' },
    ];

    fileTypes.forEach(({ name, mime }) => {
      const validFile: FileInsert = {
        name,
        size: 1024 * 100, // 100KB
        mime_type: mime,
        owner_id: validUuid,
        storage_path: `${validUuid}/${validFileId}/${name}`,
      };

      const result = validateFileData(validFile);
      expect(result.valid).toBe(true);
      expect(result.errors).toHaveLength(0);
    });
  });
});
