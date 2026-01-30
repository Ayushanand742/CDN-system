-- Validation Script for 005_create_security_logs_table.sql
-- Run this after executing the migration to verify everything was created correctly

-- 1. Check if security_logs table exists
SELECT 
  CASE 
    WHEN EXISTS (
      SELECT 1 
      FROM information_schema.tables 
      WHERE table_schema = 'public' 
      AND table_name = 'security_logs'
    ) 
    THEN '✓ Security_logs table exists'
    ELSE '✗ Security_logs table NOT found'
  END AS table_check;

-- 2. Check table structure
SELECT 
  column_name,
  data_type,
  is_nullable,
  column_default,
  CASE 
    WHEN column_name = 'id' AND data_type = 'uuid' AND is_nullable = 'NO' THEN '✓'
    WHEN column_name = 'user_id' AND data_type = 'uuid' AND is_nullable = 'YES' THEN '✓'
    WHEN column_name = 'action_type' AND data_type = 'text' AND is_nullable = 'NO' THEN '✓'
    WHEN column_name = 'ip_address' AND data_type = 'text' AND is_nullable = 'YES' THEN '✓'
    WHEN column_name = 'timestamp' AND data_type = 'timestamp with time zone' THEN '✓'
    WHEN column_name = 'details' AND data_type = 'jsonb' AND is_nullable = 'YES' THEN '✓'
    ELSE '✗'
  END AS status
FROM information_schema.columns
WHERE table_name = 'security_logs'
ORDER BY ordinal_position;

-- 3. Check constraints
SELECT 
  constraint_name,
  constraint_type,
  CASE 
    WHEN constraint_type = 'PRIMARY KEY' THEN '✓ Primary key exists'
    WHEN constraint_type = 'FOREIGN KEY' THEN '✓ Foreign key exists'
    ELSE constraint_type
  END AS status
FROM information_schema.table_constraints
WHERE table_name = 'security_logs';

-- 4. Check foreign key relationship to users table with ON DELETE SET NULL
SELECT 
  tc.constraint_name,
  kcu.column_name,
  ccu.table_name AS foreign_table_name,
  ccu.column_name AS foreign_column_name,
  rc.delete_rule,
  CASE 
    WHEN ccu.table_name = 'users' 
      AND kcu.column_name = 'user_id' 
      AND rc.delete_rule = 'SET NULL'
    THEN '✓ Foreign key to users(id) with ON DELETE SET NULL exists'
    ELSE '✗ Foreign key configuration incorrect'
  END AS status
FROM information_schema.table_constraints AS tc
JOIN information_schema.key_column_usage AS kcu
  ON tc.constraint_name = kcu.constraint_name
JOIN information_schema.constraint_column_usage AS ccu
  ON ccu.constraint_name = tc.constraint_name
JOIN information_schema.referential_constraints AS rc
  ON tc.constraint_name = rc.constraint_name
WHERE tc.table_name = 'security_logs' 
  AND tc.constraint_type = 'FOREIGN KEY';

-- 5. Check indexes
SELECT 
  indexname,
  CASE 
    WHEN indexname LIKE '%user%' THEN '✓ User_id index exists'
    WHEN indexname LIKE '%timestamp%' THEN '✓ Timestamp index exists'
    WHEN indexname LIKE '%action_type%' THEN '✓ Action_type index exists'
    WHEN indexname LIKE '%pkey%' THEN '✓ Primary key index exists'
    ELSE '✓ ' || indexname
  END AS status
FROM pg_indexes
WHERE tablename = 'security_logs';

-- 6. Test inserting a log entry (requires a test user)
-- First, create a test user if not exists
INSERT INTO users (id, email, full_name, role) 
VALUES (
  '00000000-0000-0000-0000-000000000002'::uuid, 
  'test_security_user@example.com', 
  'Test Security User', 
  'user'
) 
ON CONFLICT (email) DO NOTHING;

-- Insert a test log entry with user_id
INSERT INTO security_logs (user_id, action_type, ip_address, details) 
VALUES (
  '00000000-0000-0000-0000-000000000002'::uuid,
  'login',
  '192.168.1.1',
  '{"browser": "Chrome", "os": "Windows"}'::jsonb
);

-- Insert a test log entry without user_id (system event)
INSERT INTO security_logs (user_id, action_type, ip_address, details) 
VALUES (
  NULL,
  'system_startup',
  NULL,
  '{"version": "1.0.0"}'::jsonb
);

-- 7. Verify the log entries were inserted correctly
SELECT 
  id,
  user_id,
  action_type,
  ip_address,
  timestamp,
  details,
  CASE 
    WHEN user_id = '00000000-0000-0000-0000-000000000002'::uuid 
      AND action_type = 'login'
      AND ip_address = '192.168.1.1'
      AND timestamp IS NOT NULL
      AND details->>'browser' = 'Chrome'
    THEN '✓ User log entry inserted correctly with all fields'
    WHEN user_id IS NULL
      AND action_type = 'system_startup'
      AND details->>'version' = '1.0.0'
    THEN '✓ System log entry inserted correctly (NULL user_id allowed)'
    ELSE '✗ Log data incorrect'
  END AS insert_status
FROM security_logs
WHERE action_type IN ('login', 'system_startup')
ORDER BY timestamp DESC
LIMIT 2;

-- 8. Test updating a log entry (though logs are typically immutable)
UPDATE security_logs 
SET details = jsonb_set(details, '{updated}', 'true'::jsonb)
WHERE user_id = '00000000-0000-0000-0000-000000000002'::uuid
  AND action_type = 'login';

-- Verify update worked
SELECT 
  action_type,
  details,
  CASE 
    WHEN details->>'updated' = 'true' THEN '✓ Update successful: details modified'
    ELSE '✗ Update failed: details should contain updated field'
  END AS update_status
FROM security_logs
WHERE user_id = '00000000-0000-0000-0000-000000000002'::uuid
  AND action_type = 'login'
ORDER BY timestamp DESC
LIMIT 1;

-- 9. Test foreign key constraint (should succeed with NULL user_id)
-- This should SUCCEED because user_id allows NULL
INSERT INTO security_logs (user_id, action_type, ip_address) 
VALUES (
  NULL,
  'test_null_user',
  '127.0.0.1'
);

SELECT 
  CASE 
    WHEN EXISTS (
      SELECT 1 FROM security_logs 
      WHERE action_type = 'test_null_user' AND user_id IS NULL
    )
    THEN '✓ NULL user_id allowed: log entry created successfully'
    ELSE '✗ NULL user_id NOT allowed'
  END AS null_user_test;

-- Clean up test entry
DELETE FROM security_logs WHERE action_type = 'test_null_user';

-- 10. Test ON DELETE SET NULL (deleting user should set user_id to NULL, not delete log)
-- Count logs before delete
SELECT COUNT(*) AS logs_before_delete
FROM security_logs
WHERE user_id = '00000000-0000-0000-0000-000000000002'::uuid;

-- Delete the test user (should SET NULL on user_id, not delete logs)
DELETE FROM users WHERE id = '00000000-0000-0000-0000-000000000002'::uuid;

-- Check logs after delete (should still exist with user_id = NULL)
SELECT 
  COUNT(*) AS logs_after_delete,
  CASE 
    WHEN COUNT(*) > 0 THEN '✓ ON DELETE SET NULL working: logs preserved with user_id = NULL'
    ELSE '✗ ON DELETE SET NULL NOT working: logs were deleted'
  END AS set_null_status
FROM security_logs
WHERE action_type = 'login';

-- Verify user_id is now NULL
SELECT 
  action_type,
  user_id,
  CASE 
    WHEN user_id IS NULL THEN '✓ user_id correctly set to NULL after user deletion'
    ELSE '✗ user_id should be NULL after user deletion'
  END AS null_check
FROM security_logs
WHERE action_type = 'login'
ORDER BY timestamp DESC
LIMIT 1;

-- 11. Test JSONB functionality
INSERT INTO security_logs (user_id, action_type, details) 
VALUES (
  NULL,
  'test_jsonb',
  '{"test": "value", "nested": {"key": "data"}}'::jsonb
);

SELECT 
  details,
  details->>'test' AS test_value,
  details->'nested'->>'key' AS nested_value,
  CASE 
    WHEN details->>'test' = 'value' 
      AND details->'nested'->>'key' = 'data'
    THEN '✓ JSONB storage and querying working correctly'
    ELSE '✗ JSONB functionality not working'
  END AS jsonb_status
FROM security_logs
WHERE action_type = 'test_jsonb';

-- Clean up test entries
DELETE FROM security_logs WHERE action_type IN ('login', 'system_startup', 'test_jsonb');

-- Summary
SELECT '
========================================
VALIDATION SUMMARY
========================================
If all checks show ✓, the migration was successful!

Expected results:
- Table exists: ✓
- All 6 columns with correct types: ✓
- user_id allows NULL: ✓
- Primary key constraint: ✓
- Foreign key to users(user_id) with ON DELETE SET NULL: ✓
- User_id index: ✓
- Timestamp index: ✓
- Action_type index: ✓
- Log insert with user_id: ✓
- Log insert with NULL user_id: ✓
- ON DELETE SET NULL: ✓
- JSONB functionality: ✓
========================================
' AS validation_complete;
