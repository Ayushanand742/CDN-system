-- Validation script for migration 008: Create RLS policies for files table
-- This script verifies that all RLS policies for the files table have been created correctly

-- Check that all 7 policies exist for the files table
SELECT 
  COUNT(*) as policy_count,
  CASE 
    WHEN COUNT(*) = 7 THEN '✓ All 7 policies exist'
    ELSE '✗ Expected 7 policies, found ' || COUNT(*)
  END as status
FROM pg_policies
WHERE tablename = 'files';

-- List all policies for the files table with their details
SELECT 
  policyname as policy_name,
  cmd as command,
  CASE 
    WHEN qual IS NOT NULL THEN 'USING clause present'
    ELSE 'No USING clause'
  END as using_clause,
  CASE 
    WHEN with_check IS NOT NULL THEN 'WITH CHECK clause present'
    ELSE 'No WITH CHECK clause'
  END as with_check_clause
FROM pg_policies
WHERE tablename = 'files'
ORDER BY policyname;

-- Verify specific policies exist
SELECT 
  CASE 
    WHEN EXISTS (
      SELECT 1 FROM pg_policies 
      WHERE tablename = 'files' 
        AND policyname = 'Users can read own files'
        AND cmd = 'SELECT'
    ) THEN '✓ "Users can read own files" policy exists'
    ELSE '✗ "Users can read own files" policy missing'
  END as policy_1;

SELECT 
  CASE 
    WHEN EXISTS (
      SELECT 1 FROM pg_policies 
      WHERE tablename = 'files' 
        AND policyname = 'Users can read files with permission'
        AND cmd = 'SELECT'
    ) THEN '✓ "Users can read files with permission" policy exists'
    ELSE '✗ "Users can read files with permission" policy missing'
  END as policy_2;

SELECT 
  CASE 
    WHEN EXISTS (
      SELECT 1 FROM pg_policies 
      WHERE tablename = 'files' 
        AND policyname = 'Admins can read all files'
        AND cmd = 'SELECT'
    ) THEN '✓ "Admins can read all files" policy exists'
    ELSE '✗ "Admins can read all files" policy missing'
  END as policy_3;

SELECT 
  CASE 
    WHEN EXISTS (
      SELECT 1 FROM pg_policies 
      WHERE tablename = 'files' 
        AND policyname = 'Users can insert own files'
        AND cmd = 'INSERT'
    ) THEN '✓ "Users can insert own files" policy exists'
    ELSE '✗ "Users can insert own files" policy missing'
  END as policy_4;

SELECT 
  CASE 
    WHEN EXISTS (
      SELECT 1 FROM pg_policies 
      WHERE tablename = 'files' 
        AND policyname = 'Users can update own files'
        AND cmd = 'UPDATE'
    ) THEN '✓ "Users can update own files" policy exists'
    ELSE '✗ "Users can update own files" policy missing'
  END as policy_5;

SELECT 
  CASE 
    WHEN EXISTS (
      SELECT 1 FROM pg_policies 
      WHERE tablename = 'files' 
        AND policyname = 'Users can delete own files'
        AND cmd = 'DELETE'
    ) THEN '✓ "Users can delete own files" policy exists'
    ELSE '✗ "Users can delete own files" policy missing'
  END as policy_6;

SELECT 
  CASE 
    WHEN EXISTS (
      SELECT 1 FROM pg_policies 
      WHERE tablename = 'files' 
        AND policyname = 'Admins can delete all files'
        AND cmd = 'DELETE'
    ) THEN '✓ "Admins can delete all files" policy exists'
    ELSE '✗ "Admins can delete all files" policy missing'
  END as policy_7;

-- Verify RLS is enabled on the files table
SELECT 
  CASE 
    WHEN relrowsecurity THEN '✓ RLS is enabled on files table'
    ELSE '✗ RLS is NOT enabled on files table'
  END as rls_status
FROM pg_class
WHERE relname = 'files';
