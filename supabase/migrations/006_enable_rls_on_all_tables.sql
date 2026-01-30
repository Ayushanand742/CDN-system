-- Migration: Enable Row Level Security on all tables
-- Description: Enables RLS on users, files, file_permissions, chat_messages, and security_logs tables
-- Requirements: 3.1, 3.2, 3.3, 3.4, 3.5, 3.6, 3.7
-- Task: 3.1

-- Enable Row Level Security on users table
-- This ensures users can only access their own data unless they are admins
ALTER TABLE users ENABLE ROW LEVEL SECURITY;

-- Add comment
COMMENT ON TABLE users IS 'User profile information extending Supabase auth.users (RLS enabled)';

-- Enable Row Level Security on files table
-- This ensures users can only access files they own or have been granted permission to
ALTER TABLE files ENABLE ROW LEVEL SECURITY;

-- Add comment
COMMENT ON TABLE files IS 'File metadata and storage information (RLS enabled)';

-- Enable Row Level Security on file_permissions table
-- This ensures only file owners can manage permissions
ALTER TABLE file_permissions ENABLE ROW LEVEL SECURITY;

-- Add comment
COMMENT ON TABLE file_permissions IS 'File access permissions for users (RLS enabled)';

-- Enable Row Level Security on chat_messages table
-- This ensures users can only access messages they are authorized to see
ALTER TABLE chat_messages ENABLE ROW LEVEL SECURITY;

-- Add comment
COMMENT ON TABLE chat_messages IS 'Chat messages for support system (RLS enabled)';

-- Enable Row Level Security on security_logs table
-- This ensures only admins can read logs, but system can insert
ALTER TABLE security_logs ENABLE ROW LEVEL SECURITY;

-- Add comment
COMMENT ON TABLE security_logs IS 'Security audit logs (RLS enabled)';
