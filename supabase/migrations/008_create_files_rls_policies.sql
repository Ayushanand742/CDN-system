-- Migration: Create RLS policies for files table
-- Description: Creates policies for users to manage their own files, access shared files, and admins to manage all files
-- Requirements: 3.2, 3.3, 3.4, 3.7
-- Task: 3.3

-- Policy: Users can read their own files
-- Allows authenticated users to SELECT files they own
CREATE POLICY "Users can read own files"
  ON files
  FOR SELECT
  USING (owner_id = auth.uid());

-- Policy: Users can read files with permission
-- Allows authenticated users to SELECT files they have been granted permission to access
CREATE POLICY "Users can read files with permission"
  ON files
  FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM file_permissions
      WHERE file_id = files.id
        AND user_id = auth.uid()
    )
  );

-- Policy: Admins can read all files
-- Allows users with role 'admin' to SELECT all files
CREATE POLICY "Admins can read all files"
  ON files
  FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM users
      WHERE id = auth.uid() AND role = 'admin'
    )
  );

-- Policy: Users can insert their own files
-- Allows authenticated users to INSERT files only with themselves as the owner
CREATE POLICY "Users can insert own files"
  ON files
  FOR INSERT
  WITH CHECK (owner_id = auth.uid());

-- Policy: Users can update their own files
-- Allows authenticated users to UPDATE files they own
CREATE POLICY "Users can update own files"
  ON files
  FOR UPDATE
  USING (owner_id = auth.uid());

-- Policy: Users can delete their own files
-- Allows authenticated users to DELETE files they own
CREATE POLICY "Users can delete own files"
  ON files
  FOR DELETE
  USING (owner_id = auth.uid());

-- Policy: Admins can delete all files
-- Allows users with role 'admin' to DELETE all files
CREATE POLICY "Admins can delete all files"
  ON files
  FOR DELETE
  USING (
    EXISTS (
      SELECT 1 FROM users
      WHERE id = auth.uid() AND role = 'admin'
    )
  );

-- Add comments for documentation
COMMENT ON POLICY "Users can read own files" ON files IS 
  'Allows users to read files they own (Requirement 3.2)';

COMMENT ON POLICY "Users can read files with permission" ON files IS 
  'Allows users to read files they have been granted permission to access (Requirement 3.2)';

COMMENT ON POLICY "Admins can read all files" ON files IS 
  'Allows admin users to read all files (Requirement 3.7)';

COMMENT ON POLICY "Users can insert own files" ON files IS 
  'Allows users to insert files only with themselves as the owner (Requirement 3.3)';

COMMENT ON POLICY "Users can update own files" ON files IS 
  'Allows users to update files they own (Requirement 3.4)';

COMMENT ON POLICY "Users can delete own files" ON files IS 
  'Allows users to delete files they own (Requirement 3.4)';

COMMENT ON POLICY "Admins can delete all files" ON files IS 
  'Allows admin users to delete all files (Requirement 3.7)';
