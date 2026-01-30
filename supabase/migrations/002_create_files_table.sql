-- Migration: Create files table
-- Description: Creates the files table for storing file metadata with owner relationships
-- Requirements: 1.2, 1.6, 1.7
-- Task: 2.2

-- Create files table
-- This table stores metadata for files uploaded to Supabase Storage
CREATE TABLE files (
  -- Primary key - unique identifier for each file
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  
  -- File name as uploaded by user
  name TEXT NOT NULL,
  
  -- File size in bytes
  size BIGINT NOT NULL CHECK (size > 0),
  
  -- MIME type of the file (e.g., 'image/png', 'application/pdf')
  mime_type TEXT NOT NULL,
  
  -- Foreign key to users table - the owner of the file
  owner_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  
  -- Timestamp when file was uploaded
  upload_date TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  
  -- Timestamp when file was last accessed
  last_accessed TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  
  -- Counter for number of times file has been accessed
  access_count INTEGER DEFAULT 0 CHECK (access_count >= 0),
  
  -- Path to file in Supabase Storage bucket
  storage_path TEXT NOT NULL UNIQUE
);

-- Create index on owner_id for faster lookups of files by owner
CREATE INDEX idx_files_owner ON files(owner_id);

-- Create index on upload_date for sorting and filtering by date (descending order)
CREATE INDEX idx_files_upload_date ON files(upload_date DESC);

-- Create index on mime_type for filtering by file type
CREATE INDEX idx_files_mime_type ON files(mime_type);

-- Add comment to table
COMMENT ON TABLE files IS 'File metadata for files stored in Supabase Storage';

-- Add comments to columns
COMMENT ON COLUMN files.id IS 'Unique identifier for the file';
COMMENT ON COLUMN files.name IS 'Original filename as uploaded by user';
COMMENT ON COLUMN files.size IS 'File size in bytes';
COMMENT ON COLUMN files.mime_type IS 'MIME type of the file';
COMMENT ON COLUMN files.owner_id IS 'User ID of the file owner (references users table)';
COMMENT ON COLUMN files.upload_date IS 'Timestamp when file was uploaded';
COMMENT ON COLUMN files.last_accessed IS 'Timestamp when file was last accessed';
COMMENT ON COLUMN files.access_count IS 'Number of times file has been accessed';
COMMENT ON COLUMN files.storage_path IS 'Path to file in Supabase Storage bucket (unique)';
