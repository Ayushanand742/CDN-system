-- Migration: Create users table
-- Description: Creates the users table that extends Supabase auth.users with additional profile information
-- Requirements: 1.1
-- Task: 2.1

-- Create users table
-- This table extends auth.users with application-specific user data
CREATE TABLE users (
  -- Primary key references Supabase auth.users(id)
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  
  -- User email (must match auth.users email)
  email TEXT UNIQUE NOT NULL,
  
  -- User's full name
  full_name TEXT NOT NULL,
  
  -- User role with CHECK constraint for enum values
  role TEXT NOT NULL DEFAULT 'user' CHECK (role IN ('admin', 'user')),
  
  -- Timestamp when user record was created
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  
  -- Timestamp when user record was last updated
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create index on email for faster lookups
CREATE INDEX idx_users_email ON users(email);

-- Create index on role for filtering by role
CREATE INDEX idx_users_role ON users(role);

-- Add comment to table
COMMENT ON TABLE users IS 'User profile information extending Supabase auth.users';

-- Add comments to columns
COMMENT ON COLUMN users.id IS 'User ID from auth.users';
COMMENT ON COLUMN users.email IS 'User email address (unique)';
COMMENT ON COLUMN users.full_name IS 'User full name';
COMMENT ON COLUMN users.role IS 'User role: admin or user';
COMMENT ON COLUMN users.created_at IS 'Timestamp when user was created';
COMMENT ON COLUMN users.updated_at IS 'Timestamp when user was last updated';

-- Create function to automatically update updated_at timestamp
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Create trigger to automatically update updated_at on row updates
CREATE TRIGGER update_users_updated_at
  BEFORE UPDATE ON users
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

-- Add comment to trigger
COMMENT ON TRIGGER update_users_updated_at ON users IS 'Automatically updates updated_at timestamp on row updates';
