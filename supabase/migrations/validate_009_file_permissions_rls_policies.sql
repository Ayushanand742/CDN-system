-- Validation script for migration 009: file_permissions RLS policies
-- This script verifies that the RLS policies for file_permissions table were created correctly

-- Check if "File owners can manage permissions" policy exists
SELECT 
  CASE 
    WHEN COUNT(*) = 1 THEN 'PASS: "File owners can manage permissions" policy exists'
    ELSE 'FAIL: "File owners can manage permissions" policy not found'
  END AS validation_result
FROM pg_policies
WHERE schemaname = 'public'
  AND tablename = 'file_permissions'
  AND policyname = 'File owners can manage permissions';

-- Check if "Users can read their permissions" policy exists
SELECT 
  CASE 
    WHEN COUNT(*) = 1 THEN 'PASS: "Users can read their permissions" policy exists'
    ELSE 'FAIL: "Users can read their permissions" policy not found'
  END AS validation_result
FROM pg_policies
WHERE schemaname = 'public'
  AND tablename = 'file_permissions'
  AND policyname = 'Users can read their permissions';

-- Check that the "File owners can manage permissions" policy applies to all commands
SELECT 
  CASE 
    WHEN cmd = 'ALL' THEN 'PASS: "File owners can manage permissions" applies to ALL commands'
    ELSE 'FAIL: "File owners can manage permissions" does not apply to ALL commands'
  END AS validation_result
FROM pg_policies
WHERE schemaname = 'public'
  AND tablename = 'file_permissions'
  AND policyname = 'File owners can manage permissions';

-- Check that the "Users can read their permissions" policy applies to SELECT
SELECT 
  CASE 
    WHEN cmd = 'SELECT' THEN 'PASS: "Users can read their permissions" applies to SELECT'
    ELSE 'FAIL: "Users can read their permissions" does not apply to SELECT'
  END AS validation_result
FROM pg_policies
WHERE schemaname = 'public'
  AND tablename = 'file_permissions'
  AND policyname = 'Users can read their permissions';

-- Summary: Count total policies on file_permissions table
SELECT 
  COUNT(*) AS total_policies,
  CASE 
    WHEN COUNT(*) >= 2 THEN 'PASS: Expected number of policies exist'
    ELSE 'FAIL: Missing policies on file_permissions table'
  END AS validation_result
FROM pg_policies
WHERE schemaname = 'public'
  AND tablename = 'file_permissions';
