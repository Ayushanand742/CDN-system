-- Migration: Create file_permissions table
-- Description: Creates the file_permissions table for managing file access permissions
-- Requirements: 1.3, 1.6, 1.7
-- Task: 2.3

-- Create file_permissions table
-- This table manages permissions for users to access files they don't own
CREATE TABLE file_permissions (
  -- Primary key - unique identifier for each permission record
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  
  -- Foreign key to files table - the file being shared
  file_id UUID NOT NULL REFERENCES files(id) ON DELETE CASCADE,
  
  -- Foreign key to users table - the user receiving permission
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  
  -- Type of permission granted: 'read', 'write', or 'admin'
  permission_type TEXT NOT NULL CHECK (permission_type IN ('read', 'write', 'admin')),
  
  -- Timestamp when permission was granted
  granted_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  
  -- Unique constraint to prevent duplicate permissions for same file-user pair
  UNIQUE(file_id, user_id)
);

-- Create index on file_id for faster lookups of permissions by file
CREATE INDEX idx_file_permissions_file ON file_permissions(file_id);

-- Create index on user_id for faster lookups of permissions by user
CREATE INDEX idx_file_permissions_user ON file_permissions(user_id);

-- Create composite index for checking specific file-user permission
CREATE INDEX idx_file_permissions_file_user ON file_permissions(file_id, user_id);

-- Add comment to table
COMMENT ON TABLE file_permissions IS 'File access permissions for users who are not the file owner';

-- Add comments to columns
COMMENT ON COLUMN file_permissions.id IS 'Unique identifier for the permission record';
COMMENT ON COLUMN file_permissions.file_id IS 'File ID (references files table)';
COMMENT ON COLUMN file_permissions.user_id IS 'User ID receiving permission (references users table)';
COMMENT ON COLUMN file_permissions.permission_type IS 'Type of permission: read, write, or admin';
COMMENT ON COLUMN file_permissions.granted_at IS 'Timestamp when permission was granted';
