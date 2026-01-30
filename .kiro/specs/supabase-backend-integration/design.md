# Design Document: Supabase Backend Integration

## Overview

This design document outlines the architecture and implementation approach for integrating Supabase as the backend database, authentication, and storage system for a React application. The integration will replace mock data with a production-ready Supabase backend, implementing a complete database schema, Row Level Security (RLS) policies, authentication flows, file storage, and real-time subscriptions.

The design follows a layered architecture approach:
- **Data Layer**: Supabase Postgres database with RLS policies
- **Authentication Layer**: Supabase Auth for user identity and session management
- **Storage Layer**: Supabase Storage for file management
- **API Layer**: Supabase client SDK for database queries and real-time subscriptions
- **Application Layer**: React components and contexts consuming Supabase services

## Architecture

### High-Level Architecture

```mermaid
graph TB
    subgraph "React Application"
        UI[UI Components]
        AC[AuthContext]
        Hooks[Custom Hooks]
        Utils[Utility Functions]
    end
    
    subgraph "Supabase Client Layer"
        SC[Supabase Client]
        Auth[Auth Module]
        DB[Database Module]
        Storage[Storage Module]
        RT[Realtime Module]
    end
    
    subgraph "Supabase Backend"
        PG[(Postgres DB)]
        AuthSvc[Auth Service]
        StorageSvc[Storage Service]
        RTSvc[Realtime Service]
    end
    
    UI --> AC
    UI --> Hooks
    Hooks --> SC
    AC --> Auth
    Utils --> DB
    Utils --> Storage
    
    Auth --> AuthSvc
    DB --> PG
    Storage --> StorageSvc
    RT --> RTSvc
    
    PG -.RLS Policies.-> PG
```

### Database Schema Design

The database schema consists of five core tables with relationships:

```mermaid
erDiagram
    users ||--o{ files : owns
    users ||--o{ file_permissions : grants
    users ||--o{ file_permissions : receives
    users ||--o{ chat_messages : sends
    users ||--o{ security_logs : generates
    files ||--o{ file_permissions : has
    
    users {
        uuid id PK
        text email UK
        text full_name
        text role
        timestamp created_at
        timestamp updated_at
    }
    
    files {
        uuid id PK
        text name
        bigint size
        text mime_type
        uuid owner_id FK
        timestamp upload_date
        timestamp last_accessed
        int access_count
        text storage_path
    }
    
    file_permissions {
        uuid id PK
        uuid file_id FK
        uuid user_id FK
        text permission_type
        timestamp granted_at
    }
    
    chat_messages {
        uuid id PK
        uuid sender_id FK
        text message_text
        timestamp sent_at
        boolean is_read
    }
    
    security_logs {
        uuid id PK
        uuid user_id FK
        text action_type
        text ip_address
        timestamp timestamp
        jsonb details
    }
```

### Authentication Flow

```mermaid
sequenceDiagram
    participant User
    participant React
    participant AuthContext
    participant Supabase
    participant Postgres
    
    User->>React: Enter credentials
    React->>AuthContext: signIn(email, password)
    AuthContext->>Supabase: auth.signInWithPassword()
    Supabase->>Postgres: Verify credentials
    Postgres-->>Supabase: User data
    Supabase-->>AuthContext: Session + JWT
    AuthContext->>AuthContext: Store session
    AuthContext-->>React: User authenticated
    React-->>User: Redirect to dashboard
```

### File Upload Flow

```mermaid
sequenceDiagram
    participant User
    participant React
    participant Supabase
    participant Storage
    participant Postgres
    
    User->>React: Select file
    React->>Supabase: Check auth
    Supabase-->>React: Valid session
    React->>Storage: upload(file, path)
    Storage-->>React: Storage path
    React->>Postgres: Insert file metadata
    Postgres-->>React: File record
    React-->>User: Upload complete
```

## Components and Interfaces

### Supabase Client Configuration

**File**: `src/lib/supabase.ts`

```typescript
interface SupabaseConfig {
  url: string;
  anonKey: string;
}

// Initialize Supabase client
const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

export const supabase = createClient(supabaseUrl, supabaseAnonKey);
```

### Authentication Context Integration

**File**: `src/contexts/AuthContext.tsx`

The existing AuthContext will be updated to use Supabase Auth:

```typescript
interface AuthContextType {
  user: User | null;
  session: Session | null;
  signIn: (email: string, password: string) => Promise<void>;
  signUp: (email: string, password: string, fullName: string) => Promise<void>;
  signOut: () => Promise<void>;
  resetPassword: (email: string) => Promise<void>;
  loading: boolean;
}

// Key methods:
// - signIn: Uses supabase.auth.signInWithPassword()
// - signUp: Uses supabase.auth.signUp() + creates user record
// - signOut: Uses supabase.auth.signOut()
// - Session listener: supabase.auth.onAuthStateChange()
```

### Database Service Layer

**File**: `src/services/database.ts`

Provides typed functions for database operations:

```typescript
interface DatabaseService {
  // Users
  getUser(id: string): Promise<User>;
  updateUser(id: string, updates: Partial<User>): Promise<User>;
  listUsers(page: number, pageSize: number): Promise<User[]>;
  
  // Files
  getFile(id: string): Promise<File>;
  listFiles(userId: string, page: number): Promise<File[]>;
  createFile(file: FileInsert): Promise<File>;
  deleteFile(id: string): Promise<void>;
  updateFileAccess(id: string): Promise<void>;
  
  // File Permissions
  grantPermission(fileId: string, userId: string, type: string): Promise<void>;
  revokePermission(fileId: string, userId: string): Promise<void>;
  checkPermission(fileId: string, userId: string): Promise<boolean>;
  
  // Chat Messages
  getChatMessages(limit: number): Promise<ChatMessage[]>;
  sendChatMessage(senderId: string, text: string): Promise<ChatMessage>;
  markMessageRead(id: string): Promise<void>;
  
  // Security Logs
  logSecurityEvent(userId: string, action: string, details: object): Promise<void>;
  getSecurityLogs(page: number): Promise<SecurityLog[]>;
}
```

### Storage Service Layer

**File**: `src/services/storage.ts`

Handles file upload/download operations:

```typescript
interface StorageService {
  uploadFile(file: File, userId: string): Promise<string>;
  downloadFile(path: string): Promise<Blob>;
  deleteFile(path: string): Promise<void>;
  getSignedUrl(path: string, expiresIn: number): Promise<string>;
}

// File path structure: {userId}/{fileId}/{filename}
```

### Real-Time Hooks

**File**: `src/hooks/useRealtimeSubscription.ts`

Custom hook for real-time data subscriptions:

```typescript
interface UseRealtimeSubscriptionOptions {
  table: string;
  event: 'INSERT' | 'UPDATE' | 'DELETE' | '*';
  filter?: string;
  callback: (payload: RealtimePayload) => void;
}

function useRealtimeSubscription(options: UseRealtimeSubscriptionOptions): {
  status: 'connecting' | 'connected' | 'disconnected';
  error: Error | null;
}
```

### Custom Hooks for Data Fetching

**File**: `src/hooks/useSupabaseQuery.ts`

React Query integration for Supabase:

```typescript
// Example hooks:
function useUsers(page: number): UseQueryResult<User[]>;
function useFiles(userId: string): UseQueryResult<File[]>;
function useChatMessages(): UseQueryResult<ChatMessage[]>;

// Mutation hooks:
function useCreateFile(): UseMutationResult<File, Error, FileInsert>;
function useUpdateUser(): UseMutationResult<User, Error, UserUpdate>;
function useDeleteFile(): UseMutationResult<void, Error, string>;
```

## Data Models

### TypeScript Interfaces

**File**: `src/types/database.ts`

```typescript
interface User {
  id: string;
  email: string;
  full_name: string;
  role: 'admin' | 'user';
  created_at: string;
  updated_at: string;
}

interface File {
  id: string;
  name: string;
  size: number;
  mime_type: string;
  owner_id: string;
  upload_date: string;
  last_accessed: string;
  access_count: number;
  storage_path: string;
}

interface FilePermission {
  id: string;
  file_id: string;
  user_id: string;
  permission_type: 'read' | 'write' | 'admin';
  granted_at: string;
}

interface ChatMessage {
  id: string;
  sender_id: string;
  message_text: string;
  sent_at: string;
  is_read: boolean;
}

interface SecurityLog {
  id: string;
  user_id: string;
  action_type: string;
  ip_address: string;
  timestamp: string;
  details: Record<string, any>;
}
```

### Database Table Definitions

**SQL Schema** (to be created via Supabase):

```sql
-- Users table (extends Supabase auth.users)
CREATE TABLE users (
  id UUID PRIMARY KEY REFERENCES auth.users(id),
  email TEXT UNIQUE NOT NULL,
  full_name TEXT NOT NULL,
  role TEXT NOT NULL DEFAULT 'user' CHECK (role IN ('admin', 'user')),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Files table
CREATE TABLE files (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  size BIGINT NOT NULL,
  mime_type TEXT NOT NULL,
  owner_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  upload_date TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  last_accessed TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  access_count INTEGER DEFAULT 0,
  storage_path TEXT NOT NULL UNIQUE
);

-- File permissions table
CREATE TABLE file_permissions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  file_id UUID NOT NULL REFERENCES files(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  permission_type TEXT NOT NULL CHECK (permission_type IN ('read', 'write', 'admin')),
  granted_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  UNIQUE(file_id, user_id)
);

-- Chat messages table
CREATE TABLE chat_messages (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  sender_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  message_text TEXT NOT NULL,
  sent_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  is_read BOOLEAN DEFAULT FALSE
);

-- Security logs table
CREATE TABLE security_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES users(id) ON DELETE SET NULL,
  action_type TEXT NOT NULL,
  ip_address TEXT,
  timestamp TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  details JSONB
);

-- Indexes
CREATE INDEX idx_files_owner ON files(owner_id);
CREATE INDEX idx_files_upload_date ON files(upload_date DESC);
CREATE INDEX idx_file_permissions_file ON file_permissions(file_id);
CREATE INDEX idx_file_permissions_user ON file_permissions(user_id);
CREATE INDEX idx_chat_messages_sender ON chat_messages(sender_id);
CREATE INDEX idx_chat_messages_sent_at ON chat_messages(sent_at DESC);
CREATE INDEX idx_security_logs_user ON security_logs(user_id);
CREATE INDEX idx_security_logs_timestamp ON security_logs(timestamp DESC);
```

### Row Level Security Policies

**RLS Policies** (to be created via Supabase):

```sql
-- Enable RLS on all tables
ALTER TABLE users ENABLE ROW LEVEL SECURITY;
ALTER TABLE files ENABLE ROW LEVEL SECURITY;
ALTER TABLE file_permissions ENABLE ROW LEVEL SECURITY;
ALTER TABLE chat_messages ENABLE ROW LEVEL SECURITY;
ALTER TABLE security_logs ENABLE ROW LEVEL SECURITY;

-- Users table policies
CREATE POLICY "Users can read own record"
  ON users FOR SELECT
  USING (auth.uid() = id);

CREATE POLICY "Admins can read all users"
  ON users FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM users
      WHERE id = auth.uid() AND role = 'admin'
    )
  );

CREATE POLICY "Users can update own record"
  ON users FOR UPDATE
  USING (auth.uid() = id);

CREATE POLICY "Admins can update all users"
  ON users FOR UPDATE
  USING (
    EXISTS (
      SELECT 1 FROM users
      WHERE id = auth.uid() AND role = 'admin'
    )
  );

-- Files table policies
CREATE POLICY "Users can read own files"
  ON files FOR SELECT
  USING (owner_id = auth.uid());

CREATE POLICY "Users can read files with permission"
  ON files FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM file_permissions
      WHERE file_id = files.id
        AND user_id = auth.uid()
    )
  );

CREATE POLICY "Admins can read all files"
  ON files FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM users
      WHERE id = auth.uid() AND role = 'admin'
    )
  );

CREATE POLICY "Users can insert own files"
  ON files FOR INSERT
  WITH CHECK (owner_id = auth.uid());

CREATE POLICY "Users can update own files"
  ON files FOR UPDATE
  USING (owner_id = auth.uid());

CREATE POLICY "Users can delete own files"
  ON files FOR DELETE
  USING (owner_id = auth.uid());

CREATE POLICY "Admins can delete all files"
  ON files FOR DELETE
  USING (
    EXISTS (
      SELECT 1 FROM users
      WHERE id = auth.uid() AND role = 'admin'
    )
  );

-- File permissions policies
CREATE POLICY "File owners can manage permissions"
  ON file_permissions FOR ALL
  USING (
    EXISTS (
      SELECT 1 FROM files
      WHERE id = file_permissions.file_id
        AND owner_id = auth.uid()
    )
  );

CREATE POLICY "Users can read their permissions"
  ON file_permissions FOR SELECT
  USING (user_id = auth.uid());

-- Chat messages policies
CREATE POLICY "Users can read all chat messages"
  ON chat_messages FOR SELECT
  USING (true);

CREATE POLICY "Users can insert own messages"
  ON chat_messages FOR INSERT
  WITH CHECK (sender_id = auth.uid());

CREATE POLICY "Users can update own messages"
  ON chat_messages FOR UPDATE
  USING (sender_id = auth.uid());

-- Security logs policies
CREATE POLICY "Admins can read all logs"
  ON security_logs FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM users
      WHERE id = auth.uid() AND role = 'admin'
    )
  );

CREATE POLICY "System can insert logs"
  ON security_logs FOR INSERT
  WITH CHECK (true);
```

### Storage Bucket Configuration

**Bucket Setup**:

```typescript
// Bucket name: 'user-files'
// Configuration:
{
  public: false,
  fileSizeLimit: 52428800, // 50MB
  allowedMimeTypes: [
    'image/*',
    'application/pdf',
    'application/msword',
    'application/vnd.openxmlformats-officedocument.*',
    'text/*'
  ]
}

// Storage policies:
// - Users can upload to their own folder: {userId}/*
// - Users can read files they own or have permission for
// - Admins can access all files
```

**Storage RLS Policies**:

```sql
-- Allow users to upload to their own folder
CREATE POLICY "Users can upload own files"
  ON storage.objects FOR INSERT
  WITH CHECK (
    bucket_id = 'user-files' AND
    (storage.foldername(name))[1] = auth.uid()::text
  );

-- Allow users to read files they own
CREATE POLICY "Users can read own files"
  ON storage.objects FOR SELECT
  USING (
    bucket_id = 'user-files' AND
    (storage.foldername(name))[1] = auth.uid()::text
  );

-- Allow users to read files with permission
CREATE POLICY "Users can read permitted files"
  ON storage.objects FOR SELECT
  USING (
    bucket_id = 'user-files' AND
    EXISTS (
      SELECT 1 FROM files f
      JOIN file_permissions fp ON f.id = fp.file_id
      WHERE f.storage_path = storage.objects.name
        AND fp.user_id = auth.uid()
    )
  );

-- Allow users to delete own files
CREATE POLICY "Users can delete own files"
  ON storage.objects FOR DELETE
  USING (
    bucket_id = 'user-files' AND
    (storage.foldername(name))[1] = auth.uid()::text
  );

-- Allow admins full access
CREATE POLICY "Admins can access all files"
  ON storage.objects FOR ALL
  USING (
    bucket_id = 'user-files' AND
    EXISTS (
      SELECT 1 FROM users
      WHERE id = auth.uid() AND role = 'admin'
    )
  );
```


## Correctness Properties

*A property is a characteristic or behavior that should hold true across all valid executions of a system—essentially, a formal statement about what the system should do. Properties serve as the bridge between human-readable specifications and machine-verifiable correctness guarantees.*

### Property 1: Database Schema Completeness

*For any* required table (users, files, file_permissions, chat_messages, security_logs), the database schema should contain that table with all specified columns, correct data types, foreign key relationships, and appropriate indexes.

**Validates: Requirements 1.1, 1.2, 1.3, 1.4, 1.5, 1.6, 1.7**

### Property 2: User Sign-Up Creates Database Record

*For any* valid sign-up credentials (email, password, full name), when a user signs up through the Auth_System, a corresponding user record should be created in the users table with matching email and full_name.

**Validates: Requirements 2.2**

### Property 3: Sign-In Establishes Session

*For any* valid user credentials, when a user signs in through the Auth_System, a session should be established and an access token should be returned.

**Validates: Requirements 2.3**

### Property 4: Sign-Out Invalidates Session

*For any* active user session, when the user signs out, the session should be invalidated and subsequent requests with that session should fail authentication.

**Validates: Requirements 2.4**

### Property 5: User Data Isolation

*For any* non-admin user, when querying the users table, only their own user record should be returned, not records of other users.

**Validates: Requirements 3.1**

### Property 6: File Access Control

*For any* user and any file, the user should be able to read the file if and only if they are the owner OR they have been granted read permission OR they have admin role.

**Validates: Requirements 3.2, 4.5**

### Property 7: File Ownership Enforcement on Insert

*For any* file insert operation, the operation should succeed only if the owner_id field matches the authenticated user's ID.

**Validates: Requirements 3.3**

### Property 8: File Modification Restricted to Owner

*For any* file update or delete operation, the operation should succeed only if the authenticated user is the file owner OR has admin role.

**Validates: Requirements 3.4**

### Property 9: Permission Management Restricted to Owner

*For any* file permission grant or revoke operation, the operation should succeed only if the authenticated user is the file owner.

**Validates: Requirements 3.5**

### Property 10: Chat Message Visibility

*For any* chat message query by a user, all returned messages should be messages where the user is either the sender or a recipient (in this design, all users can see all chat messages for support purposes).

**Validates: Requirements 3.6**

### Property 11: Admin Full Access

*For any* user with role 'admin', queries to any table should return all records without RLS restrictions, and all insert/update/delete operations should succeed regardless of ownership.

**Validates: Requirements 3.7**

### Property 12: File Upload Path Structure

*For any* file uploaded to the Storage_Bucket, the storage path should follow the pattern `{userId}/{fileId}/{filename}` where userId matches the authenticated user.

**Validates: Requirements 4.2**

### Property 13: Upload Requires Authentication

*For any* file upload attempt, the operation should fail if the user is not authenticated with a valid session.

**Validates: Requirements 4.3**

### Property 14: Signed URL Generation

*For any* file in storage, when requesting a signed URL with expiration time T, a valid signed URL should be generated that grants temporary access for duration T.

**Validates: Requirements 4.6**

### Property 15: File Deletion Consistency

*For any* file deletion (whether by owner or admin), both the database record in the files table AND the corresponding file in the Storage_Bucket should be removed.

**Validates: Requirements 4.7, 7.4**

### Property 16: Real-Time Message Delivery

*For any* new chat message inserted into the database, all clients subscribed to the chat_messages table should receive a real-time notification of the insert within a reasonable time window (< 1 second).

**Validates: Requirements 5.2**

### Property 17: Real-Time Subscription Filtering

*For any* user subscribed to real-time updates on a table, the updates delivered should respect RLS policies and only include records the user is authorized to see.

**Validates: Requirements 5.3**

### Property 18: Subscription Initial Snapshot

*For any* new real-time subscription established, the client should receive an initial snapshot of existing data before receiving streaming updates.

**Validates: Requirements 5.5**

### Property 19: Session State Availability

*For any* authenticated user, when they sign in, the session should be stored in AuthContext and be accessible to all React components throughout the application.

**Validates: Requirements 6.3**

### Property 20: Data Fetching from Supabase

*For any* React component that displays data, when the component mounts, it should fetch data from Supabase (not mock data), display a loading state during the fetch, and handle any errors by displaying error messages to the user.

**Validates: Requirements 6.5, 6.6, 6.7**

### Property 21: Admin Role Update Propagation

*For any* user role update performed by an admin, the change should be persisted to the users table and the UI should reflect the updated role immediately (via optimistic update or refetch).

**Validates: Requirements 7.2**

### Property 22: Admin Page Access Control

*For any* user without admin role, attempts to access admin pages should be blocked by RLS policies returning empty results or by frontend route guards.

**Validates: Requirements 7.6**

### Property 23: Migration Data Validation

*For any* data record in a migration script, the record should be validated against the table schema before insertion, and invalid records should be rejected with clear error messages.

**Validates: Requirements 8.3**

### Property 24: Operation Error Logging

*For any* failed Supabase operation (query, mutation, auth), an error should be logged with context information including operation type, user ID, timestamp, and error details.

**Validates: Requirements 9.1**

### Property 25: User-Friendly Error Display

*For any* database query or mutation failure, the React application should catch the error and display a user-friendly error message (not raw database errors) to the user.

**Validates: Requirements 9.2**

### Property 26: Security Event Logging

*For any* security-relevant event (login, logout, permission grant, role change, file access), an entry should be created in the security_logs table with user_id, action_type, timestamp, and relevant details.

**Validates: Requirements 9.4**

### Property 27: Upload Error Feedback

*For any* file upload failure (size limit, authentication, storage error), the React application should provide clear feedback to the user explaining the specific reason for failure.

**Validates: Requirements 9.5**

### Property 28: Query Optimization with Filters

*For any* data fetch operation, the Supabase query should use appropriate filters (WHERE clauses, column selection, pagination) to minimize data transfer and only fetch necessary data.

**Validates: Requirements 10.3**

### Property 29: Optimistic UI Updates

*For any* mutation operation (create, update, delete), the React application should update the UI optimistically before receiving server confirmation, then reconcile with the actual server response.

**Validates: Requirements 10.5**

## Error Handling

### Error Categories

1. **Authentication Errors**
   - Invalid credentials
   - Expired session
   - Missing authentication
   - Email already exists

2. **Authorization Errors**
   - Insufficient permissions (RLS policy violations)
   - Admin-only operation attempted by regular user
   - File access denied

3. **Validation Errors**
   - Invalid email format
   - File size exceeds limit
   - Missing required fields
   - Invalid data types

4. **Database Errors**
   - Connection failures
   - Query timeouts
   - Constraint violations
   - Foreign key violations

5. **Storage Errors**
   - Upload failures
   - File not found
   - Storage quota exceeded
   - Invalid file type

### Error Handling Strategy

**Client-Side Error Handling**:

```typescript
// Centralized error handler
function handleSupabaseError(error: PostgrestError | StorageError | AuthError): UserFacingError {
  // Log error with context
  logError(error);
  
  // Map to user-friendly message
  if (error.code === 'PGRST116') {
    return { message: 'You do not have permission to access this resource.' };
  }
  
  if (error.message.includes('JWT expired')) {
    return { message: 'Your session has expired. Please sign in again.', redirect: '/signin' };
  }
  
  // Default fallback
  return { message: 'An unexpected error occurred. Please try again.' };
}

// Usage in components
try {
  const { data, error } = await supabase.from('files').select('*');
  if (error) throw error;
  setFiles(data);
} catch (error) {
  const userError = handleSupabaseError(error);
  setErrorMessage(userError.message);
  if (userError.redirect) navigate(userError.redirect);
}
```

**Server-Side Error Handling** (Database Functions):

```sql
-- Example: Safe file deletion with error handling
CREATE OR REPLACE FUNCTION delete_file_safely(file_id UUID)
RETURNS BOOLEAN AS $$
BEGIN
  -- Delete from database
  DELETE FROM files WHERE id = file_id;
  
  -- If successful, return true
  RETURN TRUE;
EXCEPTION
  WHEN foreign_key_violation THEN
    RAISE EXCEPTION 'Cannot delete file: referenced by other records';
  WHEN OTHERS THEN
    RAISE EXCEPTION 'Failed to delete file: %', SQLERRM;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;
```

**Error Logging**:

All errors should be logged to the security_logs table with appropriate context:

```typescript
async function logError(error: Error, context: Record<string, any>) {
  await supabase.from('security_logs').insert({
    user_id: context.userId || null,
    action_type: 'error',
    ip_address: context.ipAddress,
    details: {
      error_message: error.message,
      error_code: error.code,
      stack_trace: error.stack,
      context: context
    }
  });
}
```

## Testing Strategy

### Dual Testing Approach

This feature requires both **unit tests** and **property-based tests** for comprehensive coverage:

- **Unit tests**: Verify specific examples, edge cases, integration points, and error conditions
- **Property tests**: Verify universal properties across all inputs using randomized test data

Both testing approaches are complementary and necessary. Unit tests catch concrete bugs in specific scenarios, while property tests verify general correctness across a wide range of inputs.

### Property-Based Testing Configuration

**Library Selection**: 
- **JavaScript/TypeScript**: Use `fast-check` library for property-based testing
- Install: `npm install --save-dev fast-check @types/fast-check`

**Test Configuration**:
- Each property test MUST run minimum 100 iterations (due to randomization)
- Each property test MUST reference its design document property using a comment tag
- Tag format: `// Feature: supabase-backend-integration, Property {number}: {property_text}`

**Example Property Test Structure**:

```typescript
import fc from 'fast-check';
import { describe, it, expect } from 'vitest';

describe('Supabase Backend Integration - Property Tests', () => {
  // Feature: supabase-backend-integration, Property 2: User Sign-Up Creates Database Record
  it('should create database record for any valid sign-up', async () => {
    await fc.assert(
      fc.asyncProperty(
        fc.emailAddress(),
        fc.string({ minLength: 8 }),
        fc.string({ minLength: 1 }),
        async (email, password, fullName) => {
          // Sign up user
          const { data: authData, error: authError } = await supabase.auth.signUp({
            email,
            password,
            options: { data: { full_name: fullName } }
          });
          
          if (authError) return; // Skip invalid cases
          
          // Verify user record exists
          const { data: userData, error: dbError } = await supabase
            .from('users')
            .select('*')
            .eq('email', email)
            .single();
          
          expect(dbError).toBeNull();
          expect(userData).toBeDefined();
          expect(userData.email).toBe(email);
          expect(userData.full_name).toBe(fullName);
          
          // Cleanup
          await supabase.auth.admin.deleteUser(authData.user!.id);
        }
      ),
      { numRuns: 100 }
    );
  });
});
```

### Unit Testing Strategy

**Test Categories**:

1. **Authentication Tests**
   - Sign up with valid credentials
   - Sign in with valid credentials
   - Sign in with invalid credentials
   - Sign out
   - Session persistence
   - Password reset flow

2. **Database Schema Tests**
   - Verify all tables exist
   - Verify all columns exist with correct types
   - Verify foreign key constraints
   - Verify indexes exist

3. **RLS Policy Tests**
   - User can read own record
   - User cannot read other user records
   - Admin can read all records
   - File owner can update file
   - Non-owner cannot update file
   - Permission grants work correctly

4. **File Storage Tests**
   - Upload file successfully
   - Upload file with correct path structure
   - Download file with permission
   - Download file without permission fails
   - Delete file removes from storage
   - File size limit enforcement

5. **Real-Time Tests**
   - Subscription receives new messages
   - Subscription filters by RLS
   - Subscription provides initial snapshot
   - Reconnection after disconnect

6. **Error Handling Tests**
   - Database errors display user-friendly messages
   - Auth errors provide specific messages
   - Upload errors explain failure reason
   - Errors are logged to security_logs

7. **Integration Tests**
   - End-to-end user sign-up and file upload
   - Admin user management flow
   - File sharing with permissions
   - Chat message real-time delivery

### Test Data Management

**Test Database Setup**:
- Use a separate Supabase project for testing
- Reset database state before each test suite
- Use database transactions for test isolation where possible

**Mock Data Generation**:
- Use `faker` library for generating realistic test data
- Use `fast-check` arbitraries for property test data generation

**Cleanup Strategy**:
- Delete test users after authentication tests
- Delete test files from storage after upload tests
- Truncate tables between test suites (in test environment only)

### Performance Testing

While not part of automated testing, performance should be validated:

1. **Query Performance**: Verify indexes improve query speed
2. **Pagination**: Test with large datasets (1000+ records)
3. **Real-Time Latency**: Measure message delivery time
4. **File Upload Speed**: Test with various file sizes
5. **Concurrent Users**: Test with multiple simultaneous connections

### Testing Tools

- **Test Framework**: Vitest (for React + TypeScript)
- **Property Testing**: fast-check
- **Test Data**: faker, fast-check arbitraries
- **Mocking**: vitest mocks for Supabase client (unit tests only)
- **Integration Testing**: Real Supabase test project

### Test Coverage Goals

- **Unit Test Coverage**: Minimum 80% code coverage
- **Property Test Coverage**: All 29 correctness properties implemented
- **Integration Test Coverage**: All major user flows covered
- **RLS Policy Coverage**: All policies tested with positive and negative cases
