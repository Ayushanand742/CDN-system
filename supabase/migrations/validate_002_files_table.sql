-- Validation Script for 002_create_files_table.sql
-- Run this after executing the migration to verify everything was created correctly

-- 1. Check if files table exists
SELECT 
  CASE 
    WHEN EXISTS (
      SELECT 1 
      FROM information_schema.tables 
      WHERE table_schema = 'public' 
      AND table_name = 'files'
    ) 
    THEN '✓ Files table exists'
    ELSE '✗ Files table NOT found'
  END AS table_check;

-- 2. Check table structure
SELECT 
  column_name,
  data_type,
  is_nullable,
  column_default,
  CASE 
    WHEN column_name = 'id' AND data_type = 'uuid' AND is_nullable = 'NO' THEN '✓'
    WHEN column_name = 'name' AND data_type = 'text' AND is_nullable = 'NO' THEN '✓'
    WHEN column_name = 'size' AND data_type = 'bigint' AND is_nullable = 'NO' THEN '✓'
    WHEN column_name = 'mime_type' AND data_type = 'text' AND is_nullable = 'NO' THEN '✓'
    WHEN column_name = 'owner_id' AND data_type = 'uuid' AND is_nullable = 'NO' THEN '✓'
    WHEN column_name = 'upload_date' AND data_type = 'timestamp with time zone' THEN '✓'
    WHEN column_name = 'last_accessed' AND data_type = 'timestamp with time zone' THEN '✓'
    WHEN column_name = 'access_count' AND data_type = 'integer' THEN '✓'
    WHEN column_name = 'storage_path' AND data_type = 'text' AND is_nullable = 'NO' THEN '✓'
    ELSE '✗'
  END AS status
FROM information_schema.columns
WHERE table_name = 'files'
ORDER BY ordinal_position;

-- 3. Check constraints
SELECT 
  constraint_name,
  constraint_type,
  CASE 
    WHEN constraint_type = 'PRIMARY KEY' THEN '✓ Primary key exists'
    WHEN constraint_type = 'UNIQUE' THEN '✓ Unique constraint exists'
    WHEN constraint_type = 'CHECK' THEN '✓ Check constraint exists'
    WHEN constraint_type = 'FOREIGN KEY' THEN '✓ Foreign key exists'
    ELSE constraint_type
  END AS status
FROM information_schema.table_constraints
WHERE table_name = 'files';

-- 4. Check indexes
SELECT 
  indexname,
  CASE 
    WHEN indexname LIKE '%owner%' THEN '✓ Owner index exists'
    WHEN indexname LIKE '%upload_date%' THEN '✓ Upload date index exists'
    WHEN indexname LIKE '%mime_type%' THEN '✓ MIME type index exists'
    WHEN indexname LIKE '%pkey%' THEN '✓ Primary key index exists'
    ELSE '✓ ' || indexname
  END AS status
FROM pg_indexes
WHERE tablename = 'files';

-- 5. Check foreign key relationship to users table
SELECT 
  tc.constraint_name,
  tc.table_name,
  kcu.column_name,
  ccu.table_name AS foreign_table_name,
  ccu.column_name AS foreign_column_name,
  CASE 
    WHEN ccu.table_name = 'users' AND ccu.column_name = 'id' 
    THEN '✓ Foreign key to users(id) exists'
    ELSE '✗ Foreign key incorrect'
  END AS status
FROM information_schema.table_constraints AS tc
JOIN information_schema.key_column_usage AS kcu
  ON tc.constraint_name = kcu.constraint_name
  AND tc.table_schema = kcu.table_schema
JOIN information_schema.constraint_column_usage AS ccu
  ON ccu.constraint_name = tc.constraint_name
  AND ccu.table_schema = tc.table_schema
WHERE tc.constraint_type = 'FOREIGN KEY' 
  AND tc.table_name = 'files';

-- 6. Create a test user for file testing
INSERT INTO users (id, email, full_name, role) 
VALUES (
  '00000000-0000-0000-0000-000000000001'::uuid, 
  'test_file_owner@example.com', 
  'Test File Owner', 
  'user'
) 
ON CONFLICT (email) DO NOTHING;

-- 7. Test file insertion with valid data
INSERT INTO files (id, name, size, mime_type, owner_id, storage_path) 
VALUES (
  '00000000-0000-0000-0000-000000000002'::uuid,
  'test_document.pdf',
  1024000,
  'application/pdf',
  '00000000-0000-0000-0000-000000000001'::uuid,
  '00000000-0000-0000-0000-000000000001/00000000-0000-0000-0000-000000000002/test_document.pdf'
) 
ON CONFLICT (storage_path) DO NOTHING;

-- 8. Test CHECK constraint on size (should succeed with positive size)
INSERT INTO files (id, name, size, mime_type, owner_id, storage_path) 
VALUES (
  '00000000-0000-0000-0000-000000000003'::uuid,
  'test_image.png',
  500000,
  'image/png',
  '00000000-0000-0000-0000-000000000001'::uuid,
  '00000000-0000-0000-0000-000000000001/00000000-0000-0000-0000-000000000003/test_image.png'
) 
ON CONFLICT (storage_path) DO NOTHING;

-- 9. Test CHECK constraint on size (should FAIL with zero or negative size - uncomment to test)
-- INSERT INTO files (id, name, size, mime_type, owner_id, storage_path) 
-- VALUES (
--   gen_random_uuid(),
--   'invalid_file.txt',
--   0,
--   'text/plain',
--   '00000000-0000-0000-0000-000000000001'::uuid,
--   'test/invalid_file.txt'
-- );

-- 10. Test CHECK constraint on access_count (should FAIL with negative count - uncomment to test)
-- INSERT INTO files (id, name, size, mime_type, owner_id, storage_path, access_count) 
-- VALUES (
--   gen_random_uuid(),
--   'invalid_count.txt',
--   1000,
--   'text/plain',
--   '00000000-0000-0000-0000-000000000001'::uuid,
--   'test/invalid_count.txt',
--   -1
-- );

-- 11. Test UNIQUE constraint on storage_path (should FAIL - uncomment to test)
-- INSERT INTO files (id, name, size, mime_type, owner_id, storage_path) 
-- VALUES (
--   gen_random_uuid(),
--   'duplicate_path.pdf',
--   1000,
--   'application/pdf',
--   '00000000-0000-0000-0000-000000000001'::uuid,
--   '00000000-0000-0000-0000-000000000001/00000000-0000-0000-0000-000000000002/test_document.pdf'
-- );

-- 12. Test foreign key constraint (should FAIL with non-existent user - uncomment to test)
-- INSERT INTO files (id, name, size, mime_type, owner_id, storage_path) 
-- VALUES (
--   gen_random_uuid(),
--   'orphan_file.txt',
--   1000,
--   'text/plain',
--   '99999999-9999-9999-9999-999999999999'::uuid,
--   'test/orphan_file.txt'
-- );

-- 13. Verify default values
SELECT 
  name,
  upload_date,
  last_accessed,
  access_count,
  CASE 
    WHEN upload_date IS NOT NULL THEN '✓ upload_date has default value'
    ELSE '✗ upload_date missing default'
  END AS upload_date_check,
  CASE 
    WHEN last_accessed IS NOT NULL THEN '✓ last_accessed has default value'
    ELSE '✗ last_accessed missing default'
  END AS last_accessed_check,
  CASE 
    WHEN access_count = 0 THEN '✓ access_count defaults to 0'
    ELSE '✗ access_count default incorrect'
  END AS access_count_check
FROM files
WHERE name = 'test_document.pdf';

-- 14. Test CASCADE delete (deleting user should delete their files)
-- Create a temporary user and file
INSERT INTO users (id, email, full_name, role) 
VALUES (
  '00000000-0000-0000-0000-000000000004'::uuid, 
  'test_cascade_user@example.com', 
  'Test Cascade User', 
  'user'
) 
ON CONFLICT (email) DO NOTHING;

INSERT INTO files (id, name, size, mime_type, owner_id, storage_path) 
VALUES (
  '00000000-0000-0000-0000-000000000005'::uuid,
  'cascade_test.txt',
  1000,
  'text/plain',
  '00000000-0000-0000-0000-000000000004'::uuid,
  '00000000-0000-0000-0000-000000000004/00000000-0000-0000-0000-000000000005/cascade_test.txt'
) 
ON CONFLICT (storage_path) DO NOTHING;

-- Delete the user and check if file is also deleted
DELETE FROM users WHERE id = '00000000-0000-0000-0000-000000000004'::uuid;

SELECT 
  CASE 
    WHEN NOT EXISTS (
      SELECT 1 FROM files WHERE id = '00000000-0000-0000-0000-000000000005'::uuid
    ) 
    THEN '✓ CASCADE delete working: file deleted when user deleted'
    ELSE '✗ CASCADE delete NOT working: file still exists'
  END AS cascade_check;

-- 15. Clean up test data
DELETE FROM files WHERE owner_id = '00000000-0000-0000-0000-000000000001'::uuid;
DELETE FROM users WHERE id = '00000000-0000-0000-0000-000000000001'::uuid;

-- Summary
SELECT '
========================================
VALIDATION SUMMARY
========================================
If all checks show ✓, the migration was successful!

Expected results:
- Table exists: ✓
- All 9 columns with correct types: ✓
- Primary key constraint: ✓
- Unique constraint on storage_path: ✓
- Check constraint on size (> 0): ✓
- Check constraint on access_count (>= 0): ✓
- Foreign key to users(id): ✓
- Owner_id index: ✓
- Upload_date index: ✓
- MIME_type index: ✓
- Default values working: ✓
- CASCADE delete working: ✓
========================================
' AS validation_complete;
