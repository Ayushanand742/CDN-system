-- Migration: Create security_logs table
-- Description: Creates the security_logs table for storing security-related events and audit logs
-- Requirements: 1.5, 1.6, 1.7
-- Task: 2.5

-- Create security_logs table
-- This table stores security-related events and audit logs for the application
CREATE TABLE security_logs (
  -- Primary key - unique identifier for each log entry
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  
  -- Foreign key to users table - the user who performed the action
  -- NULL allowed for system events or when user is deleted
  -- ON DELETE SET NULL ensures logs are preserved even if user is deleted
  user_id UUID REFERENCES users(id) ON DELETE SET NULL,
  
  -- Type of action performed (e.g., 'login', 'logout', 'file_access', 'permission_grant')
  action_type TEXT NOT NULL,
  
  -- IP address from which the action was performed
  ip_address TEXT,
  
  -- Timestamp when the action occurred
  timestamp TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  
  -- Additional details about the action stored as JSON
  details JSONB
);

-- Create index on user_id for faster lookups of logs by user
CREATE INDEX idx_security_logs_user ON security_logs(user_id);

-- Create index on timestamp for sorting logs by time (descending order)
CREATE INDEX idx_security_logs_timestamp ON security_logs(timestamp DESC);

-- Create index on action_type for filtering logs by action type
CREATE INDEX idx_security_logs_action_type ON security_logs(action_type);

-- Create composite index for filtering logs by user and time range
CREATE INDEX idx_security_logs_user_timestamp ON security_logs(user_id, timestamp DESC);

-- Add comment to table
COMMENT ON TABLE security_logs IS 'Security audit logs for tracking user actions and system events';

-- Add comments to columns
COMMENT ON COLUMN security_logs.id IS 'Unique identifier for the log entry';
COMMENT ON COLUMN security_logs.user_id IS 'User ID who performed the action (references users table, NULL for system events)';
COMMENT ON COLUMN security_logs.action_type IS 'Type of action performed (e.g., login, logout, file_access)';
COMMENT ON COLUMN security_logs.ip_address IS 'IP address from which the action was performed';
COMMENT ON COLUMN security_logs.timestamp IS 'Timestamp when the action occurred';
COMMENT ON COLUMN security_logs.details IS 'Additional details about the action stored as JSON';
