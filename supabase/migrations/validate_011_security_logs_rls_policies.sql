-- Validation Script: Verify security_logs RLS policies
-- Description: Validates that all required RLS policies exist on the security_logs table
-- Task: 3.6

-- Check that RLS is enabled on security_logs table
SELECT 
  CASE 
    WHEN relrowsecurity = true THEN 'PASS: RLS is enabled on security_logs table'
    ELSE 'FAIL: RLS is NOT enabled on security_logs table'
  END AS rls_status
FROM pg_class
WHERE relname = 'security_logs';

-- Count the number of policies on security_logs table
SELECT 
  COUNT(*) AS policy_count,
  CASE 
    WHEN COUNT(*) = 2 THEN 'PASS: All 2 policies exist'
    ELSE 'FAIL: Expected 2 policies, found ' || COUNT(*)
  END AS validation_result
FROM pg_policies
WHERE tablename = 'security_logs';

-- List all policies on security_logs table with details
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
WHERE tablename = 'security_logs'
ORDER BY policyname;

-- Verify specific policies exist
SELECT 
  CASE 
    WHEN EXISTS (
      SELECT 1 FROM pg_policies 
      WHERE tablename = 'security_logs' 
        AND policyname = 'Admins can read all logs'
        AND cmd = 'SELECT'
    ) THEN 'PASS: "Admins can read all logs" policy exists'
    ELSE 'FAIL: "Admins can read all logs" policy missing'
  END AS policy_1_check;

SELECT 
  CASE 
    WHEN EXISTS (
      SELECT 1 FROM pg_policies 
      WHERE tablename = 'security_logs' 
        AND policyname = 'System can insert logs'
        AND cmd = 'INSERT'
    ) THEN 'PASS: "System can insert logs" policy exists'
    ELSE 'FAIL: "System can insert logs" policy missing'
  END AS policy_2_check;

-- Summary
SELECT 
  '=== VALIDATION SUMMARY ===' AS summary,
  CASE 
    WHEN (
      SELECT relrowsecurity FROM pg_class WHERE relname = 'security_logs'
    ) = true
    AND (
      SELECT COUNT(*) FROM pg_policies WHERE tablename = 'security_logs'
    ) = 2
    THEN '✅ ALL CHECKS PASSED'
    ELSE '❌ VALIDATION FAILED - Check details above'
  END AS result;
