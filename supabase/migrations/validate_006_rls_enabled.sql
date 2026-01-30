-- Validation: Verify RLS is enabled on all tables
-- Description: Checks that Row Level Security is enabled on all required tables
-- Task: 3.1

-- Query to check RLS status on all tables
-- This query returns the RLS status for each table
SELECT 
  schemaname,
  tablename,
  rowsecurity AS rls_enabled
FROM pg_tables
WHERE schemaname = 'public'
  AND tablename IN ('users', 'files', 'file_permissions', 'chat_messages', 'security_logs')
ORDER BY tablename;

-- Expected output:
-- All tables should have rls_enabled = true
-- 
-- schemaname | tablename          | rls_enabled
-- -----------|--------------------|-----------
-- public     | chat_messages      | t
-- public     | file_permissions   | t
-- public     | files              | t
-- public     | security_logs      | t
-- public     | users              | t

-- Alternative validation query with more details
SELECT 
  c.relname AS table_name,
  c.relrowsecurity AS rls_enabled,
  c.relforcerowsecurity AS rls_forced,
  CASE 
    WHEN c.relrowsecurity THEN 'RLS is enabled'
    ELSE 'RLS is NOT enabled'
  END AS status
FROM pg_class c
JOIN pg_namespace n ON n.oid = c.relnamespace
WHERE n.nspname = 'public'
  AND c.relkind = 'r'
  AND c.relname IN ('users', 'files', 'file_permissions', 'chat_messages', 'security_logs')
ORDER BY c.relname;

-- Count check: Should return 5 tables with RLS enabled
SELECT 
  COUNT(*) AS tables_with_rls_enabled,
  CASE 
    WHEN COUNT(*) = 5 THEN 'PASS: All 5 tables have RLS enabled'
    ELSE 'FAIL: Expected 5 tables with RLS enabled, found ' || COUNT(*)
  END AS validation_result
FROM pg_class c
JOIN pg_namespace n ON n.oid = c.relnamespace
WHERE n.nspname = 'public'
  AND c.relkind = 'r'
  AND c.relname IN ('users', 'files', 'file_permissions', 'chat_messages', 'security_logs')
  AND c.relrowsecurity = true;
