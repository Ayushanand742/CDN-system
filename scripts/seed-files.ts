/**
 * File Metadata Seed Script
 * 
 * This script generates and seeds mock file metadata into the Supabase database.
 * It uses faker to generate realistic file data and handles conflicts gracefully.
 * 
 * NOTE: This script only creates file metadata records in the database.
 * It does NOT create actual files in Supabase Storage.
 * 
 * Usage: npx tsx scripts/seed-files.ts
 * 
 * Requirements validated: 8.2, 8.3, 8.4
 */

import { faker } from '@faker-js/faker';
import { createClient } from '@supabase/supabase-js';
import type { FileInsert } from '../src/types/database';

// Load environment variables
const supabaseUrl = process.env.VITE_SUPABASE_URL;
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

// Validate environment variables
if (!supabaseUrl) {
  console.error('❌ Error: VITE_SUPABASE_URL environment variable is not set');
  process.exit(1);
}

if (!supabaseServiceKey) {
  console.error('❌ Error: SUPABASE_SERVICE_ROLE_KEY environment variable is not set');
  console.log('💡 Tip: You need the service role key (not the anon key) to seed data');
  process.exit(1);
}

// Create Supabase client with service role key for admin operations
const supabase = createClient(supabaseUrl, supabaseServiceKey, {
  auth: {
    autoRefreshToken: false,
    persistSession: false,
  },
});

// Common file types with their MIME types
const FILE_TYPES = [
  { extension: 'pdf', mimeType: 'application/pdf' },
  { extension: 'docx', mimeType: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' },
  { extension: 'xlsx', mimeType: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' },
  { extension: 'pptx', mimeType: 'application/vnd.openxmlformats-officedocument.presentationml.presentation' },
  { extension: 'txt', mimeType: 'text/plain' },
  { extension: 'csv', mimeType: 'text/csv' },
  { extension: 'jpg', mimeType: 'image/jpeg' },
  { extension: 'png', mimeType: 'image/png' },
  { extension: 'gif', mimeType: 'image/gif' },
  { extension: 'mp4', mimeType: 'video/mp4' },
  { extension: 'zip', mimeType: 'application/zip' },
  { extension: 'json', mimeType: 'application/json' },
];

/**
 * Validates file metadata before insertion
 */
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

/**
 * Generates a mock file with realistic metadata
 */
function generateMockFile(ownerId: string): FileInsert {
  // Select a random file type
  const fileType = faker.helpers.arrayElement(FILE_TYPES);
  
  // Generate a realistic file name
  const baseName = faker.system.fileName().replace(/\.[^/.]+$/, ''); // Remove any existing extension
  const fileName = `${baseName}.${fileType.extension}`;
  
  // Generate file size (between 1KB and 10MB for realistic data)
  const minSize = 1024; // 1KB
  const maxSize = 10 * 1024 * 1024; // 10MB
  const fileSize = faker.number.int({ min: minSize, max: maxSize });
  
  // Generate file ID for storage path
  const fileId = faker.string.uuid();
  
  // Create storage path following the pattern: {userId}/{fileId}/{filename}
  const storagePath = `${ownerId}/${fileId}/${fileName}`;
  
  return {
    name: fileName,
    size: fileSize,
    mime_type: fileType.mimeType,
    owner_id: ownerId,
    storage_path: storagePath,
  };
}

/**
 * Fetches all user IDs from the database
 */
async function fetchUserIds(): Promise<string[]> {
  const { data, error } = await supabase
    .from('users')
    .select('id');

  if (error) {
    throw new Error(`Failed to fetch users: ${error.message}`);
  }

  if (!data || data.length === 0) {
    throw new Error('No users found in database. Please run seed-users.ts first.');
  }

  return data.map(user => user.id);
}

/**
 * Seeds file metadata into the database
 */
async function seedFiles() {
  console.log('🌱 Starting file metadata seed process...\n');

  // Fetch existing users
  console.log('👥 Fetching existing users from database...');
  let userIds: string[];
  
  try {
    userIds = await fetchUserIds();
    console.log(`✅ Found ${userIds.length} users in database\n`);
  } catch (error) {
    console.error(`❌ ${error instanceof Error ? error.message : 'Unknown error'}`);
    process.exit(1);
  }

  // Generate mock files
  const filesPerUser = 5; // Each user will have 5 files
  const totalFiles = userIds.length * filesPerUser;

  console.log(`📊 Generating ${totalFiles} mock file records:`);
  console.log(`   - ${filesPerUser} files per user`);
  console.log(`   - ${userIds.length} users\n`);

  const files: FileInsert[] = [];

  // Generate files for each user
  for (const userId of userIds) {
    for (let i = 0; i < filesPerUser; i++) {
      files.push(generateMockFile(userId));
    }
  }

  // Validate all files before insertion
  console.log('✅ Validating file metadata...');
  let validationErrors = 0;

  for (const file of files) {
    const validation = validateFileData(file);
    if (!validation.valid) {
      console.error(`❌ Validation failed for file ${file.name}:`);
      validation.errors.forEach(error => console.error(`   - ${error}`));
      validationErrors++;
    }
  }

  if (validationErrors > 0) {
    console.error(`\n❌ ${validationErrors} validation error(s) found. Aborting seed process.`);
    process.exit(1);
  }

  console.log('✅ All file metadata validated successfully\n');

  // Insert files into database
  console.log('💾 Inserting file metadata into database...');
  console.log('⚠️  Note: This only creates metadata records, not actual files in storage\n');
  
  let successCount = 0;
  let skipCount = 0;
  let errorCount = 0;

  for (const file of files) {
    try {
      const { error: dbError } = await supabase
        .from('files')
        .insert(file);

      if (dbError) {
        // Check if it's a conflict error (duplicate storage_path)
        if (dbError.code === '23505') { // Unique constraint violation
          console.log(`⏭️  Skipped: ${file.name} (storage path already exists)`);
          skipCount++;
          continue;
        }
        
        // Check if it's a foreign key violation (owner doesn't exist)
        if (dbError.code === '23503') {
          console.error(`❌ Error: Owner ${file.owner_id} does not exist for file ${file.name}`);
          errorCount++;
          continue;
        }
        
        throw dbError;
      }

      console.log(`✅ Created: ${file.name} (${formatFileSize(file.size)}, owner: ${file.owner_id.substring(0, 8)}...)`);
      successCount++;

    } catch (error) {
      console.error(`❌ Error creating file ${file.name}:`, error);
      errorCount++;
    }
  }

  // Summary
  console.log('\n' + '='.repeat(50));
  console.log('📈 Seed Summary:');
  console.log(`   ✅ Successfully created: ${successCount} files`);
  console.log(`   ⏭️  Skipped (already exist): ${skipCount} files`);
  console.log(`   ❌ Errors: ${errorCount} files`);
  console.log('='.repeat(50));

  if (errorCount > 0) {
    console.log('\n⚠️  Some files failed to seed. Check the errors above.');
    process.exit(1);
  } else {
    console.log('\n🎉 File metadata seeding completed successfully!');
    console.log('\n💡 Remember: This script only created metadata records.');
    console.log('   No actual files were uploaded to Supabase Storage.');
  }
}

/**
 * Formats file size in human-readable format
 */
function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(2)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

// Run the seed script
seedFiles().catch((error) => {
  console.error('\n❌ Fatal error during seed process:', error);
  process.exit(1);
});
