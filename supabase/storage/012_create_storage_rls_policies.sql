-- =====================================================
-- Storage RLS Policies for user-files Bucket
-- =====================================================
-- This script creates Row Level Security policies for the 'user-files' storage bucket.
-- 
-- Prerequisites:
-- 1. The 'user-files' bucket must be created via Supabase dashboard
-- 2. The users table must exist with role column
-- 3. The files table must exist with storage_path column
-- 4. The file_permissions table must exist
--
-- Requirements: 4.1, 4.4
-- =====================================================

-- Policy 1: Users can upload files to their own folder
-- Allows authenticated users to upload files only to paths starting with their user ID
CREATE POLICY "Users can upload own files"
ON storage.objects
FOR INSERT
TO authenticated
WITH CHECK (
  bucket_id = 'user-files' AND
  (storage.foldername(name))[1] = auth.uid()::text
);

-- Policy 2: Users can read files in their own folder
-- Allows users to download/view files they own
CREATE POLICY "Users can read own files"
ON storage.objects
FOR SELECT
TO authenticated
USING (
  bucket_id = 'user-files' AND
  (storage.foldername(name))[1] = auth.uid()::text
);

-- Policy 3: Users can read files they have been granted permission to access
-- Allows users to download/view files shared with them via file_permissions table
CREATE POLICY "Users can read permitted files"
ON storage.objects
FOR SELECT
TO authenticated
USING (
  bucket_id = 'user-files' AND
  EXISTS (
    SELECT 1 
    FROM public.files f
    JOIN public.file_permissions fp ON f.id = fp.file_id
    WHERE f.storage_path = storage.objects.name
      AND fp.user_id = auth.uid()
  )
);

-- Policy 4: Users can delete files in their own folder
-- Allows users to delete files they own
CREATE POLICY "Users can delete own files"
ON storage.objects
FOR DELETE
TO authenticated
USING (
  bucket_id = 'user-files' AND
  (storage.foldername(name))[1] = auth.uid()::text
);

-- Policy 5: Admins have full access to all files
-- Allows admin users to perform any operation on any file
CREATE POLICY "Admins can access all files"
ON storage.objects
FOR ALL
TO authenticated
USING (
  bucket_id = 'user-files' AND
  EXISTS (
    SELECT 1 
    FROM public.users
    WHERE id = auth.uid() 
      AND role = 'admin'
  )
)
WITH CHECK (
  bucket_id = 'user-files' AND
  EXISTS (
    SELECT 1 
    FROM public.users
    WHERE id = auth.uid() 
      AND role = 'admin'
  )
);

-- =====================================================
-- Verification Queries
-- =====================================================
-- Run these queries to verify the policies were created successfully

-- Check that all 5 policies exist for the storage.objects table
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

-- Expected result: 5 rows showing all the policies

-- =====================================================
-- Notes
-- =====================================================
-- 1. The storage.foldername() function extracts folder names from the file path
--    For path "userId/fileId/filename.txt", foldername returns ["userId", "fileId"]
--    We use [1] to get the first folder (userId)
--
-- 2. The policies use auth.uid() to get the authenticated user's ID
--
-- 3. The "Users can read permitted files" policy joins with the files and 
--    file_permissions tables to check if the user has been granted access
--
-- 4. Admin users bypass all restrictions through the "Admins can access all files" policy
--
-- 5. These policies work in conjunction with the RLS policies on the files table
--    to provide comprehensive access control
--
-- 6. Remember to create the 'user-files' bucket in the Supabase dashboard with:
--    - public: false
--    - fileSizeLimit: 52428800 (50MB)
