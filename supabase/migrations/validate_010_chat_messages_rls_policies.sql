-- Validation Script: Verify chat_messages RLS policies
-- Description: Validates that all required RLS policies exist on the chat_messages table
-- Task: 3.5

-- Check that RLS is enabled on chat_messages table
SELECT 
  CASE 
    WHEN relrowsecurity = true THEN 'PASS: RLS is enabled on chat_messages table'
    ELSE 'FAIL: RLS is NOT enabled on chat_messages table'
  END AS rls_status
FROM pg_class
WHERE relname = 'chat_messages';

-- Count the number of policies on chat_messages table
SELECT 
  COUNT(*) AS policy_count,
  CASE 
    WHEN COUNT(*) = 3 THEN 'PASS: All 3 policies exist'
    ELSE 'FAIL: Expected 3 policies, found ' || COUNT(*)
  END AS validation_result
FROM pg_policies
WHERE tablename = 'chat_messages';

-- List all policies on chat_messages table with details
SELECT 
  policyname AS policy_name,
  cmd AS command,
  permissive,
  CASE 
    WHEN qual IS NOT NULL THEN 'Has USING clause'
    ELSE 'No USING clause'
  END AS using_clause,
  CASE 
    WHEN with_check IS NOT NULL THEN 'Has WITH CHECK clause'
    ELSE 'No WITH CHECK clause'
  END AS with_check_clause
FROM pg_policies
WHERE tablename = 'chat_messages'
ORDER BY policyname;

-- Verify specific policies exist
SELECT 
  CASE 
    WHEN EXISTS (
      SELECT 1 FROM pg_policies 
      WHERE tablename = 'chat_messages' 
        AND policyname = 'Users can read all chat messages'
        AND cmd = 'SELECT'
    ) THEN 'PASS: "Users can read all chat messages" policy exists'
    ELSE 'FAIL: "Users can read all chat messages" policy missing'
  END AS policy_1_check;

SELECT 
  CASE 
    WHEN EXISTS (
      SELECT 1 FROM pg_policies 
      WHERE tablename = 'chat_messages' 
        AND policyname = 'Users can insert own messages'
        AND cmd = 'INSERT'
    ) THEN 'PASS: "Users can insert own messages" policy exists'
    ELSE 'FAIL: "Users can insert own messages" policy missing'
  END AS policy_2_check;

SELECT 
  CASE 
    WHEN EXISTS (
      SELECT 1 FROM pg_policies 
      WHERE tablename = 'chat_messages' 
        AND policyname = 'Users can update own messages'
        AND cmd = 'UPDATE'
    ) THEN 'PASS: "Users can update own messages" policy exists'
    ELSE 'FAIL: "Users can update own messages" policy missing'
  END AS policy_3_check;

-- Summary
SELECT 
  '=== VALIDATION SUMMARY ===' AS summary,
  CASE 
    WHEN (
      SELECT relrowsecurity FROM pg_class WHERE relname = 'chat_messages'
    ) = true
    AND (
      SELECT COUNT(*) FROM pg_policies WHERE tablename = 'chat_messages'
    ) = 3
    THEN '✅ ALL CHECKS PASSED'
    ELSE '❌ VALIDATION FAILED - Check details above'
  END AS result;
