-- Validation Script for 001_create_users_table.sql
-- Run this after executing the migration to verify everything was created correctly

-- 1. Check if users table exists
SELECT 
  CASE 
    WHEN EXISTS (
      SELECT 1 
      FROM information_schema.tables 
      WHERE table_schema = 'public' 
      AND table_name = 'users'
    ) 
    THEN '✓ Users table exists'
    ELSE '✗ Users table NOT found'
  END AS table_check;

-- 2. Check table structure
SELECT 
  column_name,
  data_type,
  is_nullable,
  column_default,
  CASE 
    WHEN column_name = 'id' AND data_type = 'uuid' AND is_nullable = 'NO' THEN '✓'
    WHEN column_name = 'email' AND data_type = 'text' AND is_nullable = 'NO' THEN '✓'
    WHEN column_name = 'full_name' AND data_type = 'text' AND is_nullable = 'NO' THEN '✓'
    WHEN column_name = 'role' AND data_type = 'text' AND is_nullable = 'NO' THEN '✓'
    WHEN column_name = 'created_at' AND data_type = 'timestamp with time zone' THEN '✓'
    WHEN column_name = 'updated_at' AND data_type = 'timestamp with time zone' THEN '✓'
    ELSE '✗'
  END AS status
FROM information_schema.columns
WHERE table_name = 'users'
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
WHERE table_name = 'users';

-- 4. Check indexes
SELECT 
  indexname,
  CASE 
    WHEN indexname LIKE '%email%' THEN '✓ Email index exists'
    WHEN indexname LIKE '%role%' THEN '✓ Role index exists'
    WHEN indexname LIKE '%pkey%' THEN '✓ Primary key index exists'
    ELSE '✓ ' || indexname
  END AS status
FROM pg_indexes
WHERE tablename = 'users';

-- 5. Check triggers
SELECT 
  trigger_name,
  event_manipulation,
  CASE 
    WHEN trigger_name = 'update_users_updated_at' THEN '✓ Updated_at trigger exists'
    ELSE '✓ ' || trigger_name
  END AS status
FROM information_schema.triggers
WHERE event_object_table = 'users';

-- 6. Check function exists
SELECT 
  CASE 
    WHEN EXISTS (
      SELECT 1 
      FROM pg_proc 
      WHERE proname = 'update_updated_at_column'
    ) 
    THEN '✓ update_updated_at_column function exists'
    ELSE '✗ update_updated_at_column function NOT found'
  END AS function_check;

-- 7. Test CHECK constraint on role
-- This should succeed
INSERT INTO users (id, email, full_name, role) 
VALUES (
  gen_random_uuid(), 
  'test_admin@example.com', 
  'Test Admin', 
  'admin'
) 
ON CONFLICT (email) DO NOTHING;

-- This should succeed
INSERT INTO users (id, email, full_name, role) 
VALUES (
  gen_random_uuid(), 
  'test_user@example.com', 
  'Test User', 
  'user'
) 
ON CONFLICT (email) DO NOTHING;

-- This should FAIL with CHECK constraint violation (uncomment to test)
-- INSERT INTO users (id, email, full_name, role) 
-- VALUES (
--   gen_random_uuid(), 
--   'test_invalid@example.com', 
--   'Test Invalid', 
--   'invalid_role'
-- );

-- 8. Test UNIQUE constraint on email
-- This should FAIL with unique constraint violation (uncomment to test)
-- INSERT INTO users (id, email, full_name, role) 
-- VALUES (
--   gen_random_uuid(), 
--   'test_admin@example.com', 
--   'Duplicate Email', 
--   'user'
-- );

-- 9. Test updated_at trigger
-- Update a test record and verify updated_at changes
UPDATE users 
SET full_name = 'Updated Name' 
WHERE email = 'test_admin@example.com';

-- Check if updated_at was automatically updated (should be more recent than created_at)
SELECT 
  email,
  created_at,
  updated_at,
  CASE 
    WHEN updated_at > created_at THEN '✓ Trigger working: updated_at > created_at'
    ELSE '✗ Trigger NOT working: updated_at should be > created_at'
  END AS trigger_status
FROM users
WHERE email = 'test_admin@example.com';

-- 10. Clean up test data
DELETE FROM users WHERE email IN ('test_admin@example.com', 'test_user@example.com');

-- Summary
SELECT '
========================================
VALIDATION SUMMARY
========================================
If all checks show ✓, the migration was successful!

Expected results:
- Table exists: ✓
- All 6 columns with correct types: ✓
- Primary key constraint: ✓
- Unique constraint on email: ✓
- Check constraint on role: ✓
- Foreign key to auth.users: ✓
- Email index: ✓
- Role index: ✓
- Updated_at trigger: ✓
- Update function: ✓
========================================
' AS validation_complete;
