-- Migration: Create RLS policies for security_logs table
-- Description: Creates policies for admins to read all logs and system to insert logs
-- Requirements: 3.7
-- Task: 3.6

-- Policy: Admins can read all logs
-- Allows users with role 'admin' to SELECT all security logs
CREATE POLICY "Admins can read all logs"
  ON security_logs
  FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM users
      WHERE id = auth.uid() AND role = 'admin'
    )
  );

-- Policy: System can insert logs
-- Allows any authenticated user/system to INSERT security logs
-- This is necessary for logging security events from the application
CREATE POLICY "System can insert logs"
  ON security_logs
  FOR INSERT
  WITH CHECK (true);

-- Add comments for documentation
COMMENT ON POLICY "Admins can read all logs" ON security_logs IS 
  'Allows users with admin role to read all security logs (Requirement 3.7)';

COMMENT ON POLICY "System can insert logs" ON security_logs IS 
  'Allows the system to insert security log entries for audit purposes (Requirement 3.7)';
