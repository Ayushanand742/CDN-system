-- =====================================================
-- Validation Script for Storage Bucket Configuration
-- =====================================================
-- This script validates that the 'user-files' storage bucket
-- and its RLS policies are configured correctly.
--
-- Run this script after:
-- 1. Creating the 'user-files' bucket via Supabase dashboard
-- 2. Applying the 012_create_storage_rls_policies.sql script
-- =====================================================

-- Test 1: Verify the user-files bucket exists
SELECT 
  'Test 1: Bucket Exists' as test_name,
  CASE 
    WHEN EXISTS (
      SELECT 1 FROM storage.buckets WHERE name = 'user-files'
    ) THEN '✓ PASS: user-files bucket exists'
    ELSE '✗ FAIL: user-files bucket not found'
  END as result;

-- Test 2: Verify bucket is private (not public)
SELECT 
  'Test 2: Bucket Privacy' as test_name,
  CASE 
    WHEN EXISTS (
      SELECT 1 FROM storage.buckets 
      WHERE name = 'user-files' AND public = false
    ) THEN '✓ PASS: user-files bucket is private'
    WHEN EXISTS (
      SELECT 1 FROM storage.buckets 
      WHERE name = 'user-files' AND public = true
    ) THEN '✗ FAIL: user-files bucket is public (should be private)'
    ELSE '✗ FAIL: user-files bucket not found'
  END as result;

-- Test 3: Verify file size limit is set to 50MB (52428800 bytes)
SELECT 
  'Test 3: File Size Limit' as test_name,
  CASE 
    WHEN EXISTS (
      SELECT 1 FROM storage.buckets 
      WHERE name = 'user-files' AND file_size_limit = 52428800
    ) THEN '✓ PASS: File size limit is 50MB'
    WHEN EXISTS (
      SELECT 1 FROM storage.buckets 
      WHERE name = 'user-files' AND file_size_limit IS NULL
    ) THEN '⚠ WARNING: File size limit not set (unlimited)'
    ELSE '✗ FAIL: File size limit is not 50MB'
  END as result,
  (SELECT file_size_limit FROM storage.buckets WHERE name = 'user-files') as current_limit;

-- Test 4: Count storage RLS policies
SELECT 
  'Test 4: Policy Count' as test_name,
  CASE 
    WHEN COUNT(*) = 5 THEN '✓ PASS: All 5 storage policies exist'
    WHEN COUNT(*) > 5 THEN '⚠ WARNING: More than 5 policies found'
    ELSE '✗ FAIL: Expected 5 policies, found ' || COUNT(*)::text
  END as result,
  COUNT(*) as policy_count
FROM pg_policies
WHERE schemaname = 'storage' 
  AND tablename = 'objects'
  AND policyname IN (
    'Users can upload own files',
    'Users can read own files',
    'Users can read permitted files',
    'Users can delete own files',
    'Admins can access all files'
  );

-- Test 5: Verify upload policy exists
SELECT 
  'Test 5: Upload Policy' as test_name,
  CASE 
    WHEN EXISTS (
      SELECT 1 FROM pg_policies
      WHERE schemaname = 'storage' 
        AND tablename = 'objects'
        AND policyname = 'Users can upload own files'
        AND cmd = 'INSERT'
    ) THEN '✓ PASS: Upload policy exists with correct command'
    ELSE '✗ FAIL: Upload policy missing or incorrect'
  END as result;

-- Test 6: Verify read own files policy exists
SELECT 
  'Test 6: Read Own Files Policy' as test_name,
  CASE 
    WHEN EXISTS (
      SELECT 1 FROM pg_policies
      WHERE schemaname = 'storage' 
        AND tablename = 'objects'
        AND policyname = 'Users can read own files'
        AND cmd = 'SELECT'
    ) THEN '✓ PASS: Read own files policy exists with correct command'
    ELSE '✗ FAIL: Read own files policy missing or incorrect'
  END as result;

-- Test 7: Verify read permitted files policy exists
SELECT 
  'Test 7: Read Permitted Files Policy' as test_name,
  CASE 
    WHEN EXISTS (
      SELECT 1 FROM pg_policies
      WHERE schemaname = 'storage' 
        AND tablename = 'objects'
        AND policyname = 'Users can read permitted files'
        AND cmd = 'SELECT'
    ) THEN '✓ PASS: Read permitted files policy exists with correct command'
    ELSE '✗ FAIL: Read permitted files policy missing or incorrect'
  END as result;

-- Test 8: Verify delete policy exists
SELECT 
  'Test 8: Delete Policy' as test_name,
  CASE 
    WHEN EXISTS (
      SELECT 1 FROM pg_policies
      WHERE schemaname = 'storage' 
        AND tablename = 'objects'
        AND policyname = 'Users can delete own files'
        AND cmd = 'DELETE'
    ) THEN '✓ PASS: Delete policy exists with correct command'
    ELSE '✗ FAIL: Delete policy missing or incorrect'
  END as result;

-- Test 9: Verify admin access policy exists
SELECT 
  'Test 9: Admin Access Policy' as test_name,
  CASE 
    WHEN EXISTS (
      SELECT 1 FROM pg_policies
      WHERE schemaname = 'storage' 
        AND tablename = 'objects'
        AND policyname = 'Admins can access all files'
        AND cmd = 'ALL'
    ) THEN '✓ PASS: Admin access policy exists with correct command'
    ELSE '✗ FAIL: Admin access policy missing or incorrect'
  END as result;

-- Test 10: List all storage policies for review
SELECT 
  'Test 10: Policy Details' as test_name,
  '✓ INFO: See policy details below' as result;

SELECT 
  policyname as policy_name,
  cmd as command,
  permissive,
  roles,
  CASE 
    WHEN length(qual::text) > 100 THEN left(qual::text, 100) || '...'
    ELSE qual::text
  END as using_clause,
  CASE 
    WHEN length(with_check::text) > 100 THEN left(with_check::text, 100) || '...'
    ELSE with_check::text
  END as with_check_clause
FROM pg_policies
WHERE schemaname = 'storage' 
  AND tablename = 'objects'
  AND policyname IN (
    'Users can upload own files',
    'Users can read own files',
    'Users can read permitted files',
    'Users can delete own files',
    'Admins can access all files'
  )
ORDER BY policyname;

-- =====================================================
-- Summary
-- =====================================================
SELECT 
  '=== VALIDATION SUMMARY ===' as summary,
  '' as details
UNION ALL
SELECT 
  'Total Tests:' as summary,
  '10' as details
UNION ALL
SELECT 
  'Expected Results:' as summary,
  'All tests should show ✓ PASS' as details
UNION ALL
SELECT 
  'Next Steps:' as summary,
  'If any tests fail, review the bucket configuration and RLS policies' as details;

-- =====================================================
-- Troubleshooting
-- =====================================================
-- If Test 1 fails (bucket doesn't exist):
--   1. Go to Supabase Dashboard > Storage
--   2. Click "New bucket"
--   3. Name: user-files
--   4. Public: false
--   5. File size limit: 52428800
--
-- If Test 2 fails (bucket is public):
--   1. Go to Supabase Dashboard > Storage
--   2. Click on user-files bucket
--   3. Click "Edit bucket"
--   4. Uncheck "Public bucket"
--   5. Save changes
--
-- If Test 3 fails (wrong file size limit):
--   1. Go to Supabase Dashboard > Storage
--   2. Click on user-files bucket
--   3. Click "Edit bucket"
--   4. Set "File size limit" to 52428800
--   5. Save changes
--
-- If Tests 4-9 fail (policies missing):
--   1. Run the 012_create_storage_rls_policies.sql script
--   2. Check for any error messages
--   3. Verify the users, files, and file_permissions tables exist
--   4. Re-run this validation script
