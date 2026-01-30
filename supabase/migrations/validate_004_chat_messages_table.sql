-- Validation Script for 004_create_chat_messages_table.sql
-- Run this after executing the migration to verify everything was created correctly

-- 1. Check if chat_messages table exists
SELECT 
  CASE 
    WHEN EXISTS (
      SELECT 1 
      FROM information_schema.tables 
      WHERE table_schema = 'public' 
      AND table_name = 'chat_messages'
    ) 
    THEN '✓ Chat_messages table exists'
    ELSE '✗ Chat_messages table NOT found'
  END AS table_check;

-- 2. Check table structure
SELECT 
  column_name,
  data_type,
  is_nullable,
  column_default,
  CASE 
    WHEN column_name = 'id' AND data_type = 'uuid' AND is_nullable = 'NO' THEN '✓'
    WHEN column_name = 'sender_id' AND data_type = 'uuid' AND is_nullable = 'NO' THEN '✓'
    WHEN column_name = 'message_text' AND data_type = 'text' AND is_nullable = 'NO' THEN '✓'
    WHEN column_name = 'sent_at' AND data_type = 'timestamp with time zone' THEN '✓'
    WHEN column_name = 'is_read' AND data_type = 'boolean' THEN '✓'
    ELSE '✗'
  END AS status
FROM information_schema.columns
WHERE table_name = 'chat_messages'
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
WHERE table_name = 'chat_messages';

-- 4. Check foreign key relationship to users table
SELECT 
  tc.constraint_name,
  kcu.column_name,
  ccu.table_name AS foreign_table_name,
  ccu.column_name AS foreign_column_name,
  CASE 
    WHEN ccu.table_name = 'users' AND kcu.column_name = 'sender_id' 
    THEN '✓ Foreign key to users(id) exists'
    ELSE '✗ Foreign key configuration incorrect'
  END AS status
FROM information_schema.table_constraints AS tc
JOIN information_schema.key_column_usage AS kcu
  ON tc.constraint_name = kcu.constraint_name
JOIN information_schema.constraint_column_usage AS ccu
  ON ccu.constraint_name = tc.constraint_name
WHERE tc.table_name = 'chat_messages' 
  AND tc.constraint_type = 'FOREIGN KEY';

-- 5. Check indexes
SELECT 
  indexname,
  CASE 
    WHEN indexname LIKE '%sender%' THEN '✓ Sender_id index exists'
    WHEN indexname LIKE '%sent_at%' THEN '✓ Sent_at index exists'
    WHEN indexname LIKE '%pkey%' THEN '✓ Primary key index exists'
    ELSE '✓ ' || indexname
  END AS status
FROM pg_indexes
WHERE tablename = 'chat_messages';

-- 6. Test inserting a message (requires a test user)
-- First, create a test user if not exists
INSERT INTO users (id, email, full_name, role) 
VALUES (
  '00000000-0000-0000-0000-000000000001'::uuid, 
  'test_chat_user@example.com', 
  'Test Chat User', 
  'user'
) 
ON CONFLICT (email) DO NOTHING;

-- Insert a test message
INSERT INTO chat_messages (sender_id, message_text, is_read) 
VALUES (
  '00000000-0000-0000-0000-000000000001'::uuid,
  'This is a test message',
  FALSE
);

-- 7. Verify the message was inserted correctly
SELECT 
  id,
  sender_id,
  message_text,
  sent_at,
  is_read,
  CASE 
    WHEN sender_id = '00000000-0000-0000-0000-000000000001'::uuid 
      AND message_text = 'This is a test message'
      AND is_read = FALSE
      AND sent_at IS NOT NULL
    THEN '✓ Message inserted correctly with all fields'
    ELSE '✗ Message data incorrect'
  END AS insert_status
FROM chat_messages
WHERE sender_id = '00000000-0000-0000-0000-000000000001'::uuid
ORDER BY sent_at DESC
LIMIT 1;

-- 8. Test updating is_read flag
UPDATE chat_messages 
SET is_read = TRUE 
WHERE sender_id = '00000000-0000-0000-0000-000000000001'::uuid;

-- Verify update worked
SELECT 
  message_text,
  is_read,
  CASE 
    WHEN is_read = TRUE THEN '✓ Update successful: is_read set to TRUE'
    ELSE '✗ Update failed: is_read should be TRUE'
  END AS update_status
FROM chat_messages
WHERE sender_id = '00000000-0000-0000-0000-000000000001'::uuid
ORDER BY sent_at DESC
LIMIT 1;

-- 9. Test foreign key constraint (should fail if user doesn't exist)
-- This should FAIL with foreign key violation (uncomment to test)
-- INSERT INTO chat_messages (sender_id, message_text) 
-- VALUES (
--   '99999999-9999-9999-9999-999999999999'::uuid,
--   'This should fail'
-- );

-- 10. Test CASCADE delete (deleting user should delete their messages)
-- Count messages before delete
SELECT COUNT(*) AS messages_before_delete
FROM chat_messages
WHERE sender_id = '00000000-0000-0000-0000-000000000001'::uuid;

-- Delete the test user (should cascade to messages)
DELETE FROM users WHERE id = '00000000-0000-0000-0000-000000000001'::uuid;

-- Count messages after delete (should be 0)
SELECT 
  COUNT(*) AS messages_after_delete,
  CASE 
    WHEN COUNT(*) = 0 THEN '✓ CASCADE delete working: messages deleted with user'
    ELSE '✗ CASCADE delete NOT working: messages still exist'
  END AS cascade_status
FROM chat_messages
WHERE sender_id = '00000000-0000-0000-0000-000000000001'::uuid;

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
- Foreign key to users(sender_id): ✓
- Sender_id index: ✓
- Sent_at index: ✓
- Message insert/update: ✓
- CASCADE delete: ✓
========================================
' AS validation_complete;
