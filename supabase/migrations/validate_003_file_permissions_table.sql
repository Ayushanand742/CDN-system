-- Validation Script for 003_create_file_permissions_table.sql
-- Run this after executing the migration to verify everything was created correctly

-- 1. Check if file_permissions table exists
SELECT 
  CASE 
    WHEN EXISTS (
      SELECT 1 
      FROM information_schema.tables 
      WHERE table_schema = 'public' 
      AND table_name = 'file_permissions'
    ) 
    THEN '✓ File_permissions table exists'
    ELSE '✗ File_permissions table NOT found'
  END AS table_check;

-- 2. Check table structure
SELECT 
  column_name,
  data_type,
  is_nullable,
  column_default,
  CASE 
    WHEN column_name = 'id' AND data_type = 'uuid' AND is_nullable = 'NO' THEN '✓'
    WHEN column_name = 'file_id' AND data_type = 'uuid' AND is_nullable = 'NO' THEN '✓'
    WHEN column_name = 'user_id' AND data_type = 'uuid' AND is_nullable = 'NO' THEN '✓'
    WHEN column_name = 'permission_type' AND data_type = 'text' AND is_nullable = 'NO' THEN '✓'
    WHEN column_name = 'granted_at' AND data_type = 'timestamp with time zone' THEN '✓'
    ELSE '✗'
  END AS status
FROM information_schema.columns
WHERE table_name = 'file_permissions'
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
WHERE table_name = 'file_permissions';

-- 4. Check indexes
SELECT 
  indexname,
  CASE 
    WHEN indexname LIKE '%file_id%' AND indexname LIKE '%user_id%' THEN '✓ Composite file_id + user_id index exists'
    WHEN indexname LIKE '%file%' THEN '✓ File_id index exists'
    WHEN indexname LIKE '%user%' THEN '✓ User_id index exists'
    WHEN indexname LIKE '%pkey%' THEN '✓ Primary key index exists'
    ELSE '✓ ' || indexname
  END AS status
FROM pg_indexes
WHERE tablename = 'file_permissions';

-- 5. Check foreign key relationship to files table
SELECT 
  tc.constraint_name,
  tc.table_name,
  kcu.column_name,
  ccu.table_name AS foreign_table_name,
  ccu.column_name AS foreign_column_name,
  CASE 
    WHEN ccu.table_name = 'files' AND ccu.column_name = 'id' 
    THEN '✓ Foreign key to files(id) exists'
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
  AND tc.table_name = 'file_permissions'
  AND kcu.column_name = 'file_id';

-- 6. Check foreign key relationship to users table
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
  AND tc.table_name = 'file_permissions'
  AND kcu.column_name = 'user_id';

-- 7. Create test users for permission testing
INSERT INTO users (id, email, full_name, role) 
VALUES 
  ('00000000-0000-0000-0000-000000000010'::uuid, 'test_owner@example.com', 'Test Owner', 'user'),
  ('00000000-0000-0000-0000-000000000011'::uuid, 'test_recipient@example.com', 'Test Recipient', 'user')
ON CONFLICT (email) DO NOTHING;

-- 8. Create test file
INSERT INTO files (id, name, size, mime_type, owner_id, storage_path) 
VALUES (
  '00000000-0000-0000-0000-000000000012'::uuid,
  'shared_document.pdf',
  2048000,
  'application/pdf',
  '00000000-0000-0000-0000-000000000010'::uuid,
  '00000000-0000-0000-0000-000000000010/00000000-0000-0000-0000-000000000012/shared_document.pdf'
) 
ON CONFLICT (storage_path) DO NOTHING;

-- 9. Test permission insertion with valid data (read permission)
INSERT INTO file_permissions (id, file_id, user_id, permission_type) 
VALUES (
  '00000000-0000-0000-0000-000000000013'::uuid,
  '00000000-0000-0000-0000-000000000012'::uuid,
  '00000000-0000-0000-0000-000000000011'::uuid,
  'read'
) 
ON CONFLICT (file_id, user_id) DO NOTHING;

-- 10. Test permission insertion with valid data (write permission)
INSERT INTO users (id, email, full_name, role) 
VALUES ('00000000-0000-0000-0000-000000000014'::uuid, 'test_writer@example.com', 'Test Writer', 'user')
ON CONFLICT (email) DO NOTHING;

INSERT INTO file_permissions (id, file_id, user_id, permission_type) 
VALUES (
  '00000000-0000-0000-0000-000000000015'::uuid,
  '00000000-0000-0000-0000-000000000012'::uuid,
  '00000000-0000-0000-0000-000000000014'::uuid,
  'write'
) 
ON CONFLICT (file_id, user_id) DO NOTHING;

-- 11. Test permission insertion with valid data (admin permission)
INSERT INTO users (id, email, full_name, role) 
VALUES ('00000000-0000-0000-0000-000000000016'::uuid, 'test_admin_perm@example.com', 'Test Admin Perm', 'user')
ON CONFLICT (email) DO NOTHING;

INSERT INTO file_permissions (id, file_id, user_id, permission_type) 
VALUES (
  '00000000-0000-0000-0000-000000000017'::uuid,
  '00000000-0000-0000-0000-000000000012'::uuid,
  '00000000-0000-0000-0000-000000000016'::uuid,
  'admin'
) 
ON CONFLICT (file_id, user_id) DO NOTHING;

-- 12. Test CHECK constraint on permission_type (should FAIL with invalid type - uncomment to test)
-- INSERT INTO file_permissions (file_id, user_id, permission_type) 
-- VALUES (
--   '00000000-0000-0000-0000-000000000012'::uuid,
--   '00000000-0000-0000-0000-000000000011'::uuid,
--   'invalid_permission'
-- );

-- 13. Test UNIQUE constraint on (file_id, user_id) (should FAIL - uncomment to test)
-- INSERT INTO file_permissions (file_id, user_id, permission_type) 
-- VALUES (
--   '00000000-0000-0000-0000-000000000012'::uuid,
--   '00000000-0000-0000-0000-000000000011'::uuid,
--   'write'
-- );

-- 14. Test foreign key constraint to files (should FAIL with non-existent file - uncomment to test)
-- INSERT INTO file_permissions (file_id, user_id, permission_type) 
-- VALUES (
--   '99999999-9999-9999-9999-999999999999'::uuid,
--   '00000000-0000-0000-0000-000000000011'::uuid,
--   'read'
-- );

-- 15. Test foreign key constraint to users (should FAIL with non-existent user - uncomment to test)
-- INSERT INTO file_permissions (file_id, user_id, permission_type) 
-- VALUES (
--   '00000000-0000-0000-0000-000000000012'::uuid,
--   '99999999-9999-9999-9999-999999999999'::uuid,
--   'read'
-- );

-- 16. Verify default values
SELECT 
  permission_type,
  granted_at,
  CASE 
    WHEN granted_at IS NOT NULL THEN '✓ granted_at has default value'
    ELSE '✗ granted_at missing default'
  END AS granted_at_check
FROM file_permissions
WHERE id = '00000000-0000-0000-0000-000000000013'::uuid;

-- 17. Test CASCADE delete when file is deleted (permissions should be deleted)
-- Create a temporary file and permission
INSERT INTO files (id, name, size, mime_type, owner_id, storage_path) 
VALUES (
  '00000000-0000-0000-0000-000000000018'::uuid,
  'cascade_test_file.txt',
  1000,
  'text/plain',
  '00000000-0000-0000-0000-000000000010'::uuid,
  '00000000-0000-0000-0000-000000000010/00000000-0000-0000-0000-000000000018/cascade_test_file.txt'
) 
ON CONFLICT (storage_path) DO NOTHING;

INSERT INTO file_permissions (id, file_id, user_id, permission_type) 
VALUES (
  '00000000-0000-0000-0000-000000000019'::uuid,
  '00000000-0000-0000-0000-000000000018'::uuid,
  '00000000-0000-0000-0000-000000000011'::uuid,
  'read'
) 
ON CONFLICT (file_id, user_id) DO NOTHING;

-- Delete the file and check if permission is also deleted
DELETE FROM files WHERE id = '00000000-0000-0000-0000-000000000018'::uuid;

SELECT 
  CASE 
    WHEN NOT EXISTS (
      SELECT 1 FROM file_permissions WHERE id = '00000000-0000-0000-0000-000000000019'::uuid
    ) 
    THEN '✓ CASCADE delete working: permission deleted when file deleted'
    ELSE '✗ CASCADE delete NOT working: permission still exists'
  END AS cascade_file_check;

-- 18. Test CASCADE delete when user is deleted (permissions should be deleted)
-- Create a temporary user and permission
INSERT INTO users (id, email, full_name, role) 
VALUES ('00000000-0000-0000-0000-000000000020'::uuid, 'test_cascade_perm@example.com', 'Test Cascade Perm', 'user')
ON CONFLICT (email) DO NOTHING;

INSERT INTO file_permissions (id, file_id, user_id, permission_type) 
VALUES (
  '00000000-0000-0000-0000-000000000021'::uuid,
  '00000000-0000-0000-0000-000000000012'::uuid,
  '00000000-0000-0000-0000-000000000020'::uuid,
  'read'
) 
ON CONFLICT (file_id, user_id) DO NOTHING;

-- Delete the user and check if permission is also deleted
DELETE FROM users WHERE id = '00000000-0000-0000-0000-000000000020'::uuid;

SELECT 
  CASE 
    WHEN NOT EXISTS (
      SELECT 1 FROM file_permissions WHERE id = '00000000-0000-0000-0000-000000000021'::uuid
    ) 
    THEN '✓ CASCADE delete working: permission deleted when user deleted'
    ELSE '✗ CASCADE delete NOT working: permission still exists'
  END AS cascade_user_check;

-- 19. Verify all three permission types are accepted
SELECT 
  permission_type,
  COUNT(*) as count,
  CASE 
    WHEN permission_type IN ('read', 'write', 'admin') THEN '✓ Valid permission type'
    ELSE '✗ Invalid permission type'
  END AS validation
FROM file_permissions
WHERE file_id = '00000000-0000-0000-0000-000000000012'::uuid
GROUP BY permission_type
ORDER BY permission_type;

-- 20. Clean up test data
DELETE FROM file_permissions WHERE file_id = '00000000-0000-0000-0000-000000000012'::uuid;
DELETE FROM files WHERE id = '00000000-0000-0000-0000-000000000012'::uuid;
DELETE FROM users WHERE id IN (
  '00000000-0000-0000-0000-000000000010'::uuid,
  '00000000-0000-0000-0000-000000000011'::uuid,
  '00000000-0000-0000-0000-000000000014'::uuid,
  '00000000-0000-0000-0000-000000000016'::uuid
);

-- Summary
SELECT '
========================================
VALIDATION SUMMARY
========================================
If all checks show ✓, the migration was successful!

Expected results:
- Table exists: ✓
- All 5 columns with correct types: ✓
- Primary key constraint: ✓
- Unique constraint on (file_id, user_id): ✓
- Check constraint on permission_type: ✓
- Foreign key to files(id): ✓
- Foreign key to users(id): ✓
- File_id index: ✓
- User_id index: ✓
- Composite file_id + user_id index: ✓
- Default value for granted_at: ✓
- CASCADE delete when file deleted: ✓
- CASCADE delete when user deleted: ✓
- All permission types (read, write, admin) accepted: ✓
========================================
' AS validation_complete;
