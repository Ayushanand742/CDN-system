# Supabase Database Migrations

This directory contains SQL migration files for setting up the Supabase database schema.

## How to Execute Migrations

### Using Supabase SQL Editor (Recommended for Development)

1. Log in to your Supabase project dashboard at https://app.supabase.com
2. Navigate to the **SQL Editor** in the left sidebar
3. Click **New Query**
4. Copy the contents of each migration file in order (001, 002, 003, etc.)
5. Paste into the SQL Editor
6. Click **Run** to execute the migration

### Using Supabase CLI (Recommended for Production)

1. Install the Supabase CLI:
   ```bash
   npm install -g supabase
   ```

2. Link your project:
   ```bash
   supabase link --project-ref your-project-ref
   ```

3. Apply migrations:
   ```bash
   supabase db push
   ```

## Migration Files

### 001_create_users_table.sql
Creates the `users` table that extends Supabase `auth.users` with additional profile information.

**Features:**
- Primary key references `auth.users(id)` with CASCADE delete
- Unique constraint on `email`
- CHECK constraint for `role` enum ('admin', 'user')
- Automatic `updated_at` timestamp trigger
- Indexes on `email` and `role` for performance

**Columns:**
- `id` (UUID): Primary key, references auth.users(id)
- `email` (TEXT): User email address (unique)
- `full_name` (TEXT): User's full name
- `role` (TEXT): User role ('admin' or 'user')
- `created_at` (TIMESTAMP): Record creation timestamp
- `updated_at` (TIMESTAMP): Last update timestamp

### 002_create_files_table.sql
Creates the `files` table for storing file metadata with owner relationships.

**Features:**
- Foreign key to `users` table (owner_id) with CASCADE delete
- Unique constraint on `storage_path`
- CHECK constraints for `size` (> 0) and `access_count` (>= 0)
- Indexes on `owner_id`, `upload_date`, and `mime_type` for performance
- Default values for timestamps and access counter

**Columns:**
- `id` (UUID): Primary key, auto-generated
- `name` (TEXT): Original filename
- `size` (BIGINT): File size in bytes (must be > 0)
- `mime_type` (TEXT): MIME type (e.g., 'image/png', 'application/pdf')
- `owner_id` (UUID): Foreign key to users(id)
- `upload_date` (TIMESTAMP): When file was uploaded (default: NOW())
- `last_accessed` (TIMESTAMP): When file was last accessed (default: NOW())
- `access_count` (INTEGER): Number of accesses (default: 0, must be >= 0)
- `storage_path` (TEXT): Path in Supabase Storage bucket (unique)

### 003_create_file_permissions_table.sql
Creates the `file_permissions` table for managing file access permissions.

**Features:**
- Foreign keys to both `files` and `users` tables with CASCADE delete
- Unique constraint on `(file_id, user_id)` to prevent duplicate permissions
- CHECK constraint for `permission_type` enum ('read', 'write', 'admin')
- Indexes on `file_id`, `user_id`, and composite `(file_id, user_id)` for performance
- Default value for `granted_at` timestamp

**Columns:**
- `id` (UUID): Primary key, auto-generated
- `file_id` (UUID): Foreign key to files(id)
- `user_id` (UUID): Foreign key to users(id)
- `permission_type` (TEXT): Permission type ('read', 'write', or 'admin')
- `granted_at` (TIMESTAMP): When permission was granted (default: NOW())

### 004_create_chat_messages_table.sql
Creates the `chat_messages` table for storing support chat messages.

**Features:**
- Foreign key to `users` table (sender_id) with CASCADE delete
- Indexes on `sender_id`, `sent_at`, and composite `(sender_id, is_read)` for performance
- Default values for `sent_at` timestamp and `is_read` flag
- Supports real-time subscriptions for live chat functionality

**Columns:**
- `id` (UUID): Primary key, auto-generated
- `sender_id` (UUID): Foreign key to users(id)
- `message_text` (TEXT): Text content of the message
- `sent_at` (TIMESTAMP): When message was sent (default: NOW())
- `is_read` (BOOLEAN): Whether message has been read (default: FALSE)

### 005_create_security_logs_table.sql
Creates the `security_logs` table for storing security-related events and audit logs.

**Features:**
- Foreign key to `users` table (user_id) with **ON DELETE SET NULL** (preserves logs when user is deleted)
- Indexes on `user_id`, `timestamp`, `action_type`, and composite `(user_id, timestamp)` for performance
- JSONB column for flexible storage of additional event details
- Allows NULL `user_id` for system events or when user is deleted
- Default value for `timestamp`

**Columns:**
- `id` (UUID): Primary key, auto-generated
- `user_id` (UUID): Foreign key to users(id), NULL allowed for system events
- `action_type` (TEXT): Type of action (e.g., 'login', 'logout', 'file_access')
- `ip_address` (TEXT): IP address from which action was performed
- `timestamp` (TIMESTAMP): When action occurred (default: NOW())
- `details` (JSONB): Additional details about the action stored as JSON

### 006_enable_rls_on_all_tables.sql
Enables Row Level Security (RLS) on all tables to enforce access control policies.

**Features:**
- Enables RLS on `users`, `files`, `file_permissions`, `chat_messages`, and `security_logs` tables
- Prepares tables for RLS policy creation in subsequent migrations
- Ensures data access is controlled at the database level
- Required before creating any RLS policies

**Tables with RLS Enabled:**
- `users`: Restricts users to their own records (admins can see all)
- `files`: Restricts access to owned files or files with granted permissions
- `file_permissions`: Restricts permission management to file owners
- `chat_messages`: Controls message visibility based on sender/recipient
- `security_logs`: Restricts log access to admins only

### 007_create_users_rls_policies.sql
Creates Row Level Security policies for the `users` table to control data access.

**Features:**
- Creates 4 policies for SELECT and UPDATE operations on the users table
- Implements user data isolation (users can only access their own records)
- Grants admin users full access to all user records
- Enforces requirements 3.1 and 3.7 from the specification

**Policies Created:**
- `Users can read own record`: Allows users to SELECT their own user record using `auth.uid()`
- `Admins can read all users`: Allows admin users to SELECT all user records
- `Users can update own record`: Allows users to UPDATE their own user record
- `Admins can update all users`: Allows admin users to UPDATE all user records

**Security Model:**
- Regular users: Can only read and update their own record (id = auth.uid())
- Admin users: Can read and update all user records (role = 'admin')
- Unauthenticated users: Cannot access any user records (RLS blocks all access)

### 008_create_files_rls_policies.sql
Creates Row Level Security policies for the `files` table to control file access and management.

**Features:**
- Creates 7 policies for SELECT, INSERT, UPDATE, and DELETE operations on the files table
- Implements file ownership-based access control
- Supports permission-based file sharing via file_permissions table
- Grants admin users full access to all files
- Enforces requirements 3.2, 3.3, 3.4, and 3.7 from the specification

**Policies Created:**
- `Users can read own files`: Allows users to SELECT files they own (owner_id = auth.uid())
- `Users can read files with permission`: Allows users to SELECT files they have been granted permission to access
- `Admins can read all files`: Allows admin users to SELECT all files
- `Users can insert own files`: Allows users to INSERT files only with themselves as the owner (WITH CHECK)
- `Users can update own files`: Allows users to UPDATE files they own
- `Users can delete own files`: Allows users to DELETE files they own
- `Admins can delete all files`: Allows admin users to DELETE all files

**Security Model:**
- Regular users: Can read files they own or have permission to access, can only create/modify/delete their own files
- Admin users: Can read and delete all files (role = 'admin')
- File sharing: Implemented via file_permissions table - file owners can grant access to other users
- Insert protection: Users cannot create files owned by other users (prevents impersonation)
- Modification protection: Users cannot modify or delete files they don't own (prevents unauthorized changes)

### 009_create_file_permissions_rls_policies.sql
Creates Row Level Security policies for the `file_permissions` table to control permission management.

**Features:**
- Creates 2 policies for managing file permissions
- Implements file owner-based permission management
- Allows users to view permissions granted to them
- Enforces requirement 3.5 from the specification

**Policies Created:**
- `File owners can manage permissions`: Allows file owners to perform all operations (SELECT, INSERT, UPDATE, DELETE) on permissions for their files
- `Users can read their permissions`: Allows users to SELECT permissions that have been granted to them

**Security Model:**
- File owners: Can grant, revoke, and manage all permissions for their files (verified via files table join)
- Regular users: Can only read permissions that have been granted to them (user_id = auth.uid())
- Permission privacy: Users cannot see permissions granted to other users
- Unauthenticated users: Cannot access any file permissions (RLS blocks all access)

### 010_create_chat_messages_rls_policies.sql
Creates Row Level Security policies for the `chat_messages` table to control message access and management.

**Features:**
- Creates 3 policies for SELECT, INSERT, and UPDATE operations on the chat_messages table
- Implements open read access for all authenticated users (support chat model)
- Enforces sender verification on message creation
- Restricts message updates to the original sender
- Enforces requirement 3.6 from the specification

**Policies Created:**
- `Users can read all chat messages`: Allows all authenticated users to SELECT all chat messages (USING true)
- `Users can insert own messages`: Allows users to INSERT messages only with themselves as the sender (WITH CHECK)
- `Users can update own messages`: Allows users to UPDATE only messages they sent

**Security Model:**
- All authenticated users: Can read all chat messages (support chat visibility)
- Message senders: Can only create messages with themselves as the sender (prevents impersonation)
- Message senders: Can only update their own messages (prevents tampering)
- Unauthenticated users: Cannot access any chat messages (RLS blocks all access)

**Design Note:**
The "Users can read all chat messages" policy uses `USING (true)` to allow all authenticated users to read all messages. This is intentional for a support chat system where all users should see the conversation history. If you need more restrictive access (e.g., private messages), modify the policy to filter by sender_id or add a recipient_id column.

### 011_create_security_logs_rls_policies.sql
Creates Row Level Security policies for the `security_logs` table to control access to security audit logs.

**Features:**
- Creates 2 policies for SELECT and INSERT operations on the security_logs table
- Restricts log viewing to admin users only
- Allows system to insert security log entries for audit purposes
- Enforces requirement 3.7 from the specification

**Policies Created:**
- `Admins can read all logs`: Allows users with 'admin' role to SELECT all security logs
- `System can insert logs`: Allows any authenticated user/system to INSERT security log entries (WITH CHECK true)

**Security Model:**
- Admin users: Can read all security logs (role = 'admin' verified via users table join)
- All authenticated users/system: Can insert security log entries (for audit trail)
- Regular users: Cannot read any security logs (RLS blocks access)
- Unauthenticated users: Cannot access any security logs (RLS blocks all access)

**Design Note:**
The "System can insert logs" policy uses `WITH CHECK (true)` to allow any authenticated user or system process to insert logs. This is intentional because security logging should not be blocked by permission issues, and the application needs to log events for all users. The user_id field can be NULL for system-level events.

## Migration Order

Execute migrations in numerical order:
1. `001_create_users_table.sql` - Users table ✓
2. `002_create_files_table.sql` - Files table ✓
3. `003_create_file_permissions_table.sql` - File permissions table ✓
4. `004_create_chat_messages_table.sql` - Chat messages table ✓
5. `005_create_security_logs_table.sql` - Security logs table ✓
6. `006_enable_rls_on_all_tables.sql` - Enable RLS on all tables ✓
7. `007_create_users_rls_policies.sql` - Create RLS policies for users table ✓
8. `008_create_files_rls_policies.sql` - Create RLS policies for files table ✓
9. `009_create_file_permissions_rls_policies.sql` - Create RLS policies for file_permissions table ✓
10. `010_create_chat_messages_rls_policies.sql` - Create RLS policies for chat_messages table ✓
11. `011_create_security_logs_rls_policies.sql` - Create RLS policies for security_logs table ✓

## Rollback

To rollback a migration, you'll need to manually write and execute the reverse SQL commands. 

### Rollback 011_create_security_logs_rls_policies.sql

```sql
-- Drop all RLS policies on security_logs table
DROP POLICY IF EXISTS "Admins can read all logs" ON security_logs;
DROP POLICY IF EXISTS "System can insert logs" ON security_logs;
```

### Rollback 010_create_chat_messages_rls_policies.sql

```sql
-- Drop all RLS policies on chat_messages table
DROP POLICY IF EXISTS "Users can read all chat messages" ON chat_messages;
DROP POLICY IF EXISTS "Users can insert own messages" ON chat_messages;
DROP POLICY IF EXISTS "Users can update own messages" ON chat_messages;
```

### Rollback 007_create_users_rls_policies.sql

```sql
-- Drop all RLS policies on users table
DROP POLICY IF EXISTS "Users can read own record" ON users;
DROP POLICY IF EXISTS "Admins can read all users" ON users;
DROP POLICY IF EXISTS "Users can update own record" ON users;
DROP POLICY IF EXISTS "Admins can update all users" ON users;
```

### Rollback 009_create_file_permissions_rls_policies.sql

```sql
-- Drop all RLS policies on file_permissions table
DROP POLICY IF EXISTS "File owners can manage permissions" ON file_permissions;
DROP POLICY IF EXISTS "Users can read their permissions" ON file_permissions;
```

### Rollback 008_create_files_rls_policies.sql

```sql
-- Drop all RLS policies on files table
DROP POLICY IF EXISTS "Users can read own files" ON files;
DROP POLICY IF EXISTS "Users can read files with permission" ON files;
DROP POLICY IF EXISTS "Admins can read all files" ON files;
DROP POLICY IF EXISTS "Users can insert own files" ON files;
DROP POLICY IF EXISTS "Users can update own files" ON files;
DROP POLICY IF EXISTS "Users can delete own files" ON files;
DROP POLICY IF EXISTS "Admins can delete all files" ON files;
```

### Rollback 006_enable_rls_on_all_tables.sql

```sql
-- Disable Row Level Security on all tables
ALTER TABLE users DISABLE ROW LEVEL SECURITY;
ALTER TABLE files DISABLE ROW LEVEL SECURITY;
ALTER TABLE file_permissions DISABLE ROW LEVEL SECURITY;
ALTER TABLE chat_messages DISABLE ROW LEVEL SECURITY;
ALTER TABLE security_logs DISABLE ROW LEVEL SECURITY;
```

### Rollback 005_create_security_logs_table.sql

```sql
-- Drop indexes
DROP INDEX IF EXISTS idx_security_logs_user_timestamp;
DROP INDEX IF EXISTS idx_security_logs_action_type;
DROP INDEX IF EXISTS idx_security_logs_timestamp;
DROP INDEX IF EXISTS idx_security_logs_user;

-- Drop table (CASCADE will handle any dependent objects)
DROP TABLE IF EXISTS security_logs CASCADE;
```

### Rollback 004_create_chat_messages_table.sql

```sql
-- Drop indexes
DROP INDEX IF EXISTS idx_chat_messages_sender_unread;
DROP INDEX IF EXISTS idx_chat_messages_sent_at;
DROP INDEX IF EXISTS idx_chat_messages_sender;

-- Drop table (CASCADE will handle any dependent objects)
DROP TABLE IF EXISTS chat_messages CASCADE;
```

### Rollback 003_create_file_permissions_table.sql

```sql
-- Drop indexes
DROP INDEX IF EXISTS idx_file_permissions_file_user;
DROP INDEX IF EXISTS idx_file_permissions_user;
DROP INDEX IF EXISTS idx_file_permissions_file;

-- Drop table (CASCADE will handle any dependent objects)
DROP TABLE IF EXISTS file_permissions CASCADE;
```

### Rollback 002_create_files_table.sql

```sql
-- Drop indexes
DROP INDEX IF EXISTS idx_files_mime_type;
DROP INDEX IF EXISTS idx_files_upload_date;
DROP INDEX IF EXISTS idx_files_owner;

-- Drop table (CASCADE will handle any dependent objects)
DROP TABLE IF EXISTS files CASCADE;
```

### Rollback 001_create_users_table.sql

```sql
-- Drop trigger
DROP TRIGGER IF EXISTS update_users_updated_at ON users;

-- Drop function
DROP FUNCTION IF EXISTS update_updated_at_column();

-- Drop indexes
DROP INDEX IF EXISTS idx_users_role;
DROP INDEX IF EXISTS idx_users_email;

-- Drop table
DROP TABLE IF EXISTS users;
```

## Notes

- Always backup your database before running migrations in production
- Test migrations in a development environment first
- The `users` table is designed to work with Supabase Auth
- When a user signs up via Supabase Auth, you must create a corresponding record in the `users` table
- The `ON DELETE CASCADE` ensures that when an auth user is deleted, the profile is also deleted
- The `files` table depends on the `users` table, so `001_create_users_table.sql` must be executed first
- When a user is deleted, all their files are automatically deleted due to `ON DELETE CASCADE`
- The `storage_path` must be unique to prevent conflicts in Supabase Storage
- The `file_permissions` table depends on both `users` and `files` tables, so migrations 001 and 002 must be executed first
- When a file is deleted, all permissions for that file are automatically deleted due to `ON DELETE CASCADE`
- When a user is deleted, all permissions granted to that user are automatically deleted due to `ON DELETE CASCADE`
- The unique constraint on `(file_id, user_id)` prevents duplicate permissions for the same file-user pair
- The `chat_messages` table depends on the `users` table, so `001_create_users_table.sql` must be executed first
- When a user is deleted, all their chat messages are automatically deleted due to `ON DELETE CASCADE`
- The `chat_messages` table is designed to work with Supabase Realtime for live chat functionality
- The composite index on `(sender_id, is_read)` optimizes queries for unread messages by sender
- The `security_logs` table depends on the `users` table, so `001_create_users_table.sql` must be executed first
- When a user is deleted, their `user_id` in security logs is set to NULL (not deleted) due to `ON DELETE SET NULL`
- This preserves audit logs even after user deletion for compliance and security purposes
- The `user_id` column allows NULL values to support system events and preserve logs after user deletion
- The `details` column uses JSONB for flexible storage of event-specific information
- The composite index on `(user_id, timestamp)` optimizes queries for user activity history

## Validation

After running each migration, you can use the corresponding validation script to verify it was created successfully.

### Validate Users Table

Run the validation script:
```bash
# Execute validate_001_users_table.sql in Supabase SQL Editor
```

Or manually check:

```sql
-- Check if table exists
SELECT table_name 
FROM information_schema.tables 
WHERE table_schema = 'public' 
AND table_name = 'users';

-- Check table structure
SELECT column_name, data_type, is_nullable, column_default
FROM information_schema.columns
WHERE table_name = 'users'
ORDER BY ordinal_position;

-- Check constraints
SELECT constraint_name, constraint_type
FROM information_schema.table_constraints
WHERE table_name = 'users';

-- Check indexes
SELECT indexname, indexdef
FROM pg_indexes
WHERE tablename = 'users';

-- Check triggers
SELECT trigger_name, event_manipulation, action_statement
FROM information_schema.triggers
WHERE event_object_table = 'users';
```

### Validate Files Table

Run the validation script:
```bash
# Execute validate_002_files_table.sql in Supabase SQL Editor
```

Or manually check:

```sql
-- Check if table exists
SELECT table_name 
FROM information_schema.tables 
WHERE table_schema = 'public' 
AND table_name = 'files';

-- Check table structure
SELECT column_name, data_type, is_nullable, column_default
FROM information_schema.columns
WHERE table_name = 'files'
ORDER BY ordinal_position;

-- Check constraints
SELECT constraint_name, constraint_type
FROM information_schema.table_constraints
WHERE table_name = 'files';

-- Check indexes
SELECT indexname, indexdef
FROM pg_indexes
WHERE tablename = 'files';

-- Check foreign key relationships
SELECT 
  tc.constraint_name,
  kcu.column_name,
  ccu.table_name AS foreign_table_name,
  ccu.column_name AS foreign_column_name
FROM information_schema.table_constraints AS tc
JOIN information_schema.key_column_usage AS kcu
  ON tc.constraint_name = kcu.constraint_name
JOIN information_schema.constraint_column_usage AS ccu
  ON ccu.constraint_name = tc.constraint_name
WHERE tc.constraint_type = 'FOREIGN KEY' 
  AND tc.table_name = 'files';
```

### Validate File Permissions Table

Run the validation script:
```bash
# Execute validate_003_file_permissions_table.sql in Supabase SQL Editor
```

Or manually check:

```sql
-- Check if table exists
SELECT table_name 
FROM information_schema.tables 
WHERE table_schema = 'public' 
AND table_name = 'file_permissions';

-- Check table structure
SELECT column_name, data_type, is_nullable, column_default
FROM information_schema.columns
WHERE table_name = 'file_permissions'
ORDER BY ordinal_position;

-- Check constraints
SELECT constraint_name, constraint_type
FROM information_schema.table_constraints
WHERE table_name = 'file_permissions';

-- Check indexes
SELECT indexname, indexdef
FROM pg_indexes
WHERE tablename = 'file_permissions';

-- Check foreign key relationships
SELECT 
  tc.constraint_name,
  kcu.column_name,
  ccu.table_name AS foreign_table_name,
  ccu.column_name AS foreign_column_name
FROM information_schema.table_constraints AS tc
JOIN information_schema.key_column_usage AS kcu
  ON tc.constraint_name = kcu.constraint_name
JOIN information_schema.constraint_column_usage AS ccu
  ON ccu.constraint_name = tc.constraint_name
WHERE tc.constraint_type = 'FOREIGN KEY' 
  AND tc.table_name = 'file_permissions';
```

### Validate Chat Messages Table

Run the validation script:
```bash
# Execute validate_004_chat_messages_table.sql in Supabase SQL Editor
```

Or manually check:

```sql
-- Check if table exists
SELECT table_name 
FROM information_schema.tables 
WHERE table_schema = 'public' 
AND table_name = 'chat_messages';

-- Check table structure
SELECT column_name, data_type, is_nullable, column_default
FROM information_schema.columns
WHERE table_name = 'chat_messages'
ORDER BY ordinal_position;

-- Check constraints
SELECT constraint_name, constraint_type
FROM information_schema.table_constraints
WHERE table_name = 'chat_messages';

-- Check indexes
SELECT indexname, indexdef
FROM pg_indexes
WHERE tablename = 'chat_messages';

-- Check foreign key relationships
SELECT 
  tc.constraint_name,
  kcu.column_name,
  ccu.table_name AS foreign_table_name,
  ccu.column_name AS foreign_column_name
FROM information_schema.table_constraints AS tc
JOIN information_schema.key_column_usage AS kcu
  ON tc.constraint_name = kcu.constraint_name
JOIN information_schema.constraint_column_usage AS ccu
  ON ccu.constraint_name = tc.constraint_name
WHERE tc.constraint_type = 'FOREIGN KEY' 
  AND tc.table_name = 'chat_messages';
```

### Validate Security Logs Table

Run the validation script:
```bash
# Execute validate_005_security_logs_table.sql in Supabase SQL Editor
```

Or manually check:

```sql
-- Check if table exists
SELECT table_name 
FROM information_schema.tables 
WHERE table_schema = 'public' 
AND table_name = 'security_logs';

-- Check table structure
SELECT column_name, data_type, is_nullable, column_default
FROM information_schema.columns
WHERE table_name = 'security_logs'
ORDER BY ordinal_position;

-- Check constraints
SELECT constraint_name, constraint_type
FROM information_schema.table_constraints
WHERE table_name = 'security_logs';

-- Check indexes
SELECT indexname, indexdef
FROM pg_indexes
WHERE tablename = 'security_logs';

-- Check foreign key relationships and ON DELETE behavior
SELECT 
  tc.constraint_name,
  kcu.column_name,
  ccu.table_name AS foreign_table_name,
  ccu.column_name AS foreign_column_name,
  rc.delete_rule
FROM information_schema.table_constraints AS tc
JOIN information_schema.key_column_usage AS kcu
  ON tc.constraint_name = kcu.constraint_name
JOIN information_schema.constraint_column_usage AS ccu
  ON ccu.constraint_name = tc.constraint_name
JOIN information_schema.referential_constraints AS rc
  ON tc.constraint_name = rc.constraint_name
WHERE tc.constraint_type = 'FOREIGN KEY' 
  AND tc.table_name = 'security_logs';
```

### Validate RLS Enabled on All Tables

Run the validation script:
```bash
# Execute validate_006_rls_enabled.sql in Supabase SQL Editor
```

Or manually check:

```sql
-- Check RLS status on all tables
SELECT 
  schemaname,
  tablename,
  rowsecurity AS rls_enabled
FROM pg_tables
WHERE schemaname = 'public'
  AND tablename IN ('users', 'files', 'file_permissions', 'chat_messages', 'security_logs')
ORDER BY tablename;

-- Expected: All tables should have rls_enabled = true

-- Alternative detailed check
SELECT 
  c.relname AS table_name,
  c.relrowsecurity AS rls_enabled,
  c.relforcerowsecurity AS rls_forced,
  CASE 
    WHEN c.relrowsecurity THEN 'RLS is enabled'
    ELSE 'RLS is NOT enabled'
  END AS status
FROM pg_class c
JOIN pg_namespace n ON n.oid = c.relnamespace
WHERE n.nspname = 'public'
  AND c.relkind = 'r'
  AND c.relname IN ('users', 'files', 'file_permissions', 'chat_messages', 'security_logs')
ORDER BY c.relname;

-- Count check: Should return 5 tables with RLS enabled
SELECT 
  COUNT(*) AS tables_with_rls_enabled,
  CASE 
    WHEN COUNT(*) = 5 THEN 'PASS: All 5 tables have RLS enabled'
    ELSE 'FAIL: Expected 5 tables with RLS enabled, found ' || COUNT(*)
  END AS validation_result
FROM pg_class c
JOIN pg_namespace n ON n.oid = c.relnamespace
WHERE n.nspname = 'public'
  AND c.relkind = 'r'
  AND c.relname IN ('users', 'files', 'file_permissions', 'chat_messages', 'security_logs')
  AND c.relrowsecurity = true;
```

### Validate Users RLS Policies

Run the validation script:
```bash
# Execute validate_007_users_rls_policies.sql in Supabase SQL Editor
```

Or manually check:

```sql
-- Check that all 4 policies exist on the users table
SELECT 
  COUNT(*) as policy_count,
  CASE 
    WHEN COUNT(*) = 4 THEN 'PASS: All 4 policies exist'
    ELSE 'FAIL: Expected 4 policies, found ' || COUNT(*)
  END as validation_result
FROM pg_policies
WHERE tablename = 'users'
  AND policyname IN (
    'Users can read own record',
    'Admins can read all users',
    'Users can update own record',
    'Admins can update all users'
  );

-- List all policies on users table for verification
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
WHERE tablename = 'users'
ORDER BY policyname;

-- Verify RLS is enabled on users table
SELECT 
  schemaname,
  tablename,
  rowsecurity,
  CASE 
    WHEN rowsecurity = true THEN 'PASS: RLS is enabled on users table'
    ELSE 'FAIL: RLS is not enabled on users table'
  END as rls_status
FROM pg_tables
WHERE tablename = 'users';
```


### Validate Files RLS Policies

Run the validation script:
```bash
# Execute validate_008_files_rls_policies.sql in Supabase SQL Editor
```

Or manually check:

```sql
-- Check that all 7 policies exist on the files table
SELECT 
  COUNT(*) as policy_count,
  CASE 
    WHEN COUNT(*) = 7 THEN 'PASS: All 7 policies exist'
    ELSE 'FAIL: Expected 7 policies, found ' || COUNT(*)
  END as validation_result
FROM pg_policies
WHERE tablename = 'files'
  AND policyname IN (
    'Users can read own files',
    'Users can read files with permission',
    'Admins can read all files',
    'Users can insert own files',
    'Users can update own files',
    'Users can delete own files',
    'Admins can delete all files'
  );

-- List all policies on files table for verification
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
WHERE tablename = 'files'
ORDER BY policyname;

-- Verify RLS is enabled on files table
SELECT 
  schemaname,
  tablename,
  rowsecurity,
  CASE 
    WHEN rowsecurity = true THEN 'PASS: RLS is enabled on files table'
    ELSE 'FAIL: RLS is not enabled on files table'
  END as rls_status
FROM pg_tables
WHERE tablename = 'files';
```

### Validate File Permissions RLS Policies

Run the validation script:
```bash
# Execute validate_009_file_permissions_rls_policies.sql in Supabase SQL Editor
```

Or manually check:

```sql
-- Check that all 2 policies exist on the file_permissions table
SELECT 
  COUNT(*) as policy_count,
  CASE 
    WHEN COUNT(*) >= 2 THEN 'PASS: Expected policies exist'
    ELSE 'FAIL: Expected at least 2 policies, found ' || COUNT(*)
  END as validation_result
FROM pg_policies
WHERE tablename = 'file_permissions'
  AND policyname IN (
    'File owners can manage permissions',
    'Users can read their permissions'
  );

-- List all policies on file_permissions table for verification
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
WHERE tablename = 'file_permissions'
ORDER BY policyname;

-- Verify RLS is enabled on file_permissions table
SELECT 
  schemaname,
  tablename,
  rowsecurity,
  CASE 
    WHEN rowsecurity = true THEN 'PASS: RLS is enabled on file_permissions table'
    ELSE 'FAIL: RLS is not enabled on file_permissions table'
  END as rls_status
FROM pg_tables
WHERE tablename = 'file_permissions';
```

### Validate Chat Messages RLS Policies

Run the validation script:
```bash
# Execute validate_010_chat_messages_rls_policies.sql in Supabase SQL Editor
```

Or manually check:

```sql
-- Check that all 3 policies exist on the chat_messages table
SELECT 
  COUNT(*) as policy_count,
  CASE 
    WHEN COUNT(*) = 3 THEN 'PASS: All 3 policies exist'
    ELSE 'FAIL: Expected 3 policies, found ' || COUNT(*)
  END as validation_result
FROM pg_policies
WHERE tablename = 'chat_messages'
  AND policyname IN (
    'Users can read all chat messages',
    'Users can insert own messages',
    'Users can update own messages'
  );

-- List all policies on chat_messages table for verification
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
WHERE tablename = 'chat_messages'
ORDER BY policyname;

-- Verify RLS is enabled on chat_messages table
SELECT 
  schemaname,
  tablename,
  rowsecurity,
  CASE 
    WHEN rowsecurity = true THEN 'PASS: RLS is enabled on chat_messages table'
    ELSE 'FAIL: RLS is not enabled on chat_messages table'
  END as rls_status
FROM pg_tables
WHERE tablename = 'chat_messages';
```


### Validate Security Logs RLS Policies

Run the validation script:
```bash
# Execute validate_011_security_logs_rls_policies.sql in Supabase SQL Editor
```

Or manually check:

```sql
-- Check that all 2 policies exist on the security_logs table
SELECT 
  COUNT(*) as policy_count,
  CASE 
    WHEN COUNT(*) = 2 THEN 'PASS: All 2 policies exist'
    ELSE 'FAIL: Expected 2 policies, found ' || COUNT(*)
  END as validation_result
FROM pg_policies
WHERE tablename = 'security_logs'
  AND policyname IN (
    'Admins can read all logs',
    'System can insert logs'
  );

-- List all policies on security_logs table for verification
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
WHERE tablename = 'security_logs'
ORDER BY policyname;

-- Verify RLS is enabled on security_logs table
SELECT 
  schemaname,
  tablename,
  rowsecurity,
  CASE 
    WHEN rowsecurity = true THEN 'PASS: RLS is enabled on security_logs table'
    ELSE 'FAIL: RLS is not enabled on security_logs table'
  END as rls_status
FROM pg_tables
WHERE tablename = 'security_logs';
```
