-- Migration: Create RLS policies for file_permissions table
-- Description: Creates policies for file owners to manage permissions and users to read their own permissions
-- Requirements: 3.5
-- Task: 3.4

-- Policy: File owners can manage permissions
-- Allows file owners to perform all operations (SELECT, INSERT, UPDATE, DELETE) on permissions for their files
CREATE POLICY "File owners can manage permissions"
  ON file_permissions
  FOR ALL
  USING (
    EXISTS (
      SELECT 1 FROM files
      WHERE id = file_permissions.file_id
        AND owner_id = auth.uid()
    )
  );

-- Policy: Users can read their permissions
-- Allows authenticated users to SELECT permissions that have been granted to them
CREATE POLICY "Users can read their permissions"
  ON file_permissions
  FOR SELECT
  USING (user_id = auth.uid());

-- Add comments for documentation
COMMENT ON POLICY "File owners can manage permissions" ON file_permissions IS 
  'Allows file owners to grant and revoke permissions on their files (Requirement 3.5)';

COMMENT ON POLICY "Users can read their permissions" ON file_permissions IS 
  'Allows users to read permissions that have been granted to them (Requirement 3.5)';
