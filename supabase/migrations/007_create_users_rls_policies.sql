-- Migration: Create RLS policies for users table
-- Description: Creates policies for users to read/update their own records and admins to read/update all users
-- Requirements: 3.1, 3.7
-- Task: 3.2

-- Policy: Users can read their own record
-- Allows authenticated users to SELECT their own user record
CREATE POLICY "Users can read own record"
  ON users
  FOR SELECT
  USING (auth.uid() = id);

-- Policy: Admins can read all users
-- Allows users with role 'admin' to SELECT all user records
CREATE POLICY "Admins can read all users"
  ON users
  FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM users
      WHERE id = auth.uid() AND role = 'admin'
    )
  );

-- Policy: Users can update their own record
-- Allows authenticated users to UPDATE their own user record
CREATE POLICY "Users can update own record"
  ON users
  FOR UPDATE
  USING (auth.uid() = id);

-- Policy: Admins can update all users
-- Allows users with role 'admin' to UPDATE all user records
CREATE POLICY "Admins can update all users"
  ON users
  FOR UPDATE
  USING (
    EXISTS (
      SELECT 1 FROM users
      WHERE id = auth.uid() AND role = 'admin'
    )
  );

-- Add comments for documentation
COMMENT ON POLICY "Users can read own record" ON users IS 
  'Allows users to read their own user record (Requirement 3.1)';

COMMENT ON POLICY "Admins can read all users" ON users IS 
  'Allows admin users to read all user records (Requirement 3.7)';

COMMENT ON POLICY "Users can update own record" ON users IS 
  'Allows users to update their own user record (Requirement 3.1)';

COMMENT ON POLICY "Admins can update all users" ON users IS 
  'Allows admin users to update all user records (Requirement 3.7)';
