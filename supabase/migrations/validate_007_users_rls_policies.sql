-- Validation: Verify RLS policies for users table
-- Description: Checks that all required RLS policies exist on the users table
-- Task: 3.2

-- Check that all 4 policies exist on the users table
SELECT 
  COUNT(*) as policy_count,
  CASE 
    WHEN COUNT(*) = 4 THEN 'PASS: All 4 policies exist'
    ELSE 'FAIL: Expected 4 policies, found ' || COUNT(*)
  END as validation_result
FROM pg_policies
WHERE tablename = 'users'
  AND policyname IN (
    'Users can read own record',
    'Admins can read all users',
    'Users can update own record',
    'Admins can update all users'
  );

-- List all policies on users table for verification
SELECT 
  schemaname,
  tablename,
  policyname,
  permissive,
  roles,
  cmd,
  qual,
  with_check
FROM pg_policies
WHERE tablename = 'users'
ORDER BY policyname;

-- Verify RLS is enabled on users table
SELECT 
  schemaname,
  tablename,
  rowsecurity,
  CASE 
    WHEN rowsecurity = true THEN 'PASS: RLS is enabled on users table'
    ELSE 'FAIL: RLS is not enabled on users table'
  END as rls_status
FROM pg_tables
WHERE tablename = 'users';
