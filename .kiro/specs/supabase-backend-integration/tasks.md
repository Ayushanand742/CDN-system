# Implementation Plan: Supabase Backend Integration

## Overview

This implementation plan breaks down the Supabase backend integration into discrete, incremental coding tasks. Each task builds on previous work, starting with Supabase configuration and database setup, then moving to authentication integration, data layer implementation, frontend integration, and finally testing. The plan ensures that core functionality is validated early through code and tests.

c## Tasks

- [x] 1. Set up Supabase project and configuration
  - Create `.env` file with `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` variables
  - Install Supabase client library: `npm install @supabase/supabase-js`
  - Create `src/lib/supabase.ts` to initialize and export Supabase client
  - Add TypeScript types for environment variables
  - _Requirements: 6.1_

- [ ] 2. Create database schema using Supabase SQL editor
  - [x] 2.1 Create users table with columns and constraints
    - Write SQL to create users table with id, email, full_name, role, created_at, updated_at
    - Add CHECK constraint for role enum ('admin', 'user')
    - Add unique constraint on email
    - _Requirements: 1.1_
  
  - [x] 2.2 Create files table with columns and foreign keys
    - Write SQL to create files table with all specified columns
    - Add foreign key constraint to users table (owner_id)
    - Add indexes on owner_id and upload_date
    - _Requirements: 1.2, 1.6, 1.7_
  
  - [x] 2.3 Create file_permissions table
    - Write SQL to create file_permissions table
    - Add foreign keys to files and users tables
    - Add unique constraint on (file_id, user_id)
    - Add indexes on file_id and user_id
    - _Requirements: 1.3, 1.6, 1.7_
  
  - [x] 2.4 Create chat_messages table
    - Write SQL to create chat_messages table
    - Add foreign key to users table (sender_id)
    - Add index on sender_id and sent_at
    - _Requirements: 1.4, 1.6, 1.7_
  
  - [x] 2.5 Create security_logs table
    - Write SQL to create security_logs table
    - Add foreign key to users table (user_id) with ON DELETE SET NULL
    - Add indexes on user_id and timestamp
    - _Requirements: 1.5, 1.6, 1.7_

- [ ] 3. Implement Row Level Security policies
  - [x] 3.1 Enable RLS on all tables
    - Write SQL to enable RLS on users, files, file_permissions, chat_messages, security_logs
    - _Requirements: 3.1, 3.2, 3.3, 3.4, 3.5, 3.6, 3.7_
  
  - [x] 3.2 Create RLS policies for users table
    - Create policy: "Users can read own record"
    - Create policy: "Admins can read all users"
    - Create policy: "Users can update own record"
    - Create policy: "Admins can update all users"
    - _Requirements: 3.1, 3.7_
  
  - [x] 3.3 Create RLS policies for files table
    - Create policy: "Users can read own files"
    - Create policy: "Users can read files with permission"
    - Create policy: "Admins can read all files"
    - Create policy: "Users can insert own files"
    - Create policy: "Users can update own files"
    - Create policy: "Users can delete own files"
    - Create policy: "Admins can delete all files"
    - _Requirements: 3.2, 3.3, 3.4, 3.7_
  
  - [x] 3.4 Create RLS policies for file_permissions table
    - Create policy: "File owners can manage permissions"
    - Create policy: "Users can read their permissions"
    - _Requirements: 3.5_
  
  - [x] 3.5 Create RLS policies for chat_messages table
    - Create policy: "Users can read all chat messages"
    - Create policy: "Users can insert own messages"
    - Create policy: "Users can update own messages"
    - _Requirements: 3.6_
  
  - [x] 3.6 Create RLS policies for security_logs table
    - Create policy: "Admins can read all logs"
    - Create policy: "System can insert logs"
    - _Requirements: 3.7_

- [x] 4. Configure Supabase Storage bucket
  - Create 'user-files' storage bucket via Supabase dashboard
  - Configure bucket settings: public=false, fileSizeLimit=52428800 (50MB)
  - Create storage RLS policies for upload, read, and delete operations
  - _Requirements: 4.1, 4.4_

- [x] 5. Create TypeScript type definitions
  - Create `src/types/database.ts` with interfaces for User, File, FilePermission, ChatMessage, SecurityLog
  - Add type definitions for insert/update operations (e.g., UserInsert, FileUpdate)
  - Export all types for use throughout the application
  - _Requirements: 6.1_

- [ ] 6. Implement database service layer
  - [x] 6.1 Create database service for users
    - Create `src/services/database.ts`
    - Implement getUser, updateUser, listUsers functions with proper typing
    - Add pagination support to listUsers (page size: 50)
    - _Requirements: 7.1, 10.1_
  
  - [x] 6.2 Create database service for continue
    - Implement getFile, listFiles, createFile, deleteFile, updateFileAccess functions
    - Add pagination support to listFiles
    - _Requirements: 7.3, 10.1_
  
  - [x] 6.3 Create database service for file permissions
    - Implement grantPermission, revokePermission, checkPermission functions
    - _Requirements: 3.5_
  
  - [x] 6.4 Create database service for chat messages
    - Implement getChatMessages, sendChatMessage, markMessageRead functions
    - _Requirements: 5.1_
  
  - [x] 6.5 Create database service for security logs
    - Implement logSecurityEvent, getSecurityLogs functions
    - _Requirements: 9.4_

- [x] 7. Implement storage service layer
  - Create `src/services/storage.ts`
  - Implement uploadFile function with path structure: {userId}/{fileId}/{filename}
  - Implement downloadFile, deleteFile, getSignedUrl functions
  - Add error handling for storage operations
  - _Requirements: 4.2, 4.6, 4.7_

- [ ] 8. Integrate Supabase Auth with AuthContext
  - [x] 8.1 Update AuthContext to use Supabase Auth
    - Modify `src/contexts/AuthContext.tsx` to use supabase.auth methods
    - Implement signIn using supabase.auth.signInWithPassword()
    - Implement signUp using supabase.auth.signUp() and create user record in users table
    - Implement signOut using supabase.auth.signOut()
    - Implement resetPassword using supabase.auth.resetPasswordForEmail()
    - _Requirements: 2.1, 2.2, 2.3, 2.4, 2.7_
  
  - [x] 8.2 Add session state management
    - Use supabase.auth.onAuthStateChange() to listen for auth state changes
    - Store session in AuthContext state
    - Implement session persistence across browser refreshes
    - Handle session expiration and redirect to sign-in page
    - _Requirements: 2.5, 2.6, 6.2, 6.3_
  
  - [x] 8.3 Write property test for user sign-up
    - **Property 2: User Sign-Up Creates Database Record**
    - **Validates: Requirements 2.2**
  
  - [x] 8.4 Write property test for sign-in session
    - **Property 3: Sign-In Establishes Session**
    - **Validates: Requirements 2.3**
  
  - [x] 8.5 Write property test for sign-out
    - **Property 4: Sign-Out Invalidates Session**
    - **Validates: Requirements 2.4**

- [x] 9. Checkpoint - Verify authentication works
  - Test sign-up, sign-in, and sign-out flows manually
  - Verify user records are created in database
  - Ensure all tests pass, ask the user if questions arise

- [ ] 10. Create custom React hooks for data fetching
  - [x] 10.1 Install and configure React Query
    - Install: `npm install @tanstack/react-query`
    - Create `src/lib/queryClient.ts` and configure QueryClient
    - Wrap app with QueryClientProvider in main.tsx
    - _Requirements: 10.2_
  
  - [x] 10.2 Create hooks for users data
    - Create `src/hooks/useUsers.ts` with useUsers, useUser, useUpdateUser hooks
    - Implement loading states and error handling
    - Add React Query caching configuration
    - _Requirements: 6.5, 6.6, 6.7, 10.2_
  
  - [x] 10.3 Create hooks for files data
    - Create `src/hooks/useFiles.ts` with useFiles, useFile, useCreateFile, useDeleteFile hooks
    - Implement optimistic updates for file operations
    - _Requirements: 6.5, 6.6, 6.7, 10.2, 10.5_
  
  - [x] 10.4 Create hooks for chat messages
    - Create `src/hooks/useChatMessages.ts` with useChatMessages, useSendMessage hooks
    - _Requirements: 6.5, 6.6, 6.7_
  
  - [x] 10.5 Write property test for data fetching behavior
    - **Property 20: Data Fetching from Supabase**
    - **Validates: Requirements 6.5, 6.6, 6.7**

- [ ] 11. Implement real-time subscriptions
  - [x] 11.1 Create real-time subscription hook
    - Create `src/hooks/useRealtimeSubscription.ts`
    - Implement subscription setup with connection status tracking
    - Handle automatic reconnection on connection drops
    - _Requirements: 5.4_
  
  - [x] 11.2 Create chat messages real-time hook
    - Create `src/hooks/useChatMessagesRealtime.ts`
    - Use useRealtimeSubscription to listen for chat_messages inserts
    - Provide initial data snapshot before streaming updates
    - Integrate with React Query to update cache on new messages
    - _Requirements: 5.1, 5.2, 5.3, 5.5_
  
  - [x] 11.3 Write property test for real-time message delivery
    - **Property 16: Real-Time Message Delivery**
    - **Validates: Requirements 5.2**
  
  - [x] 11.4 Write property test for subscription filtering
    - **Property 17: Real-Time Subscription Filtering**
    - **Validates: Requirements 5.3**

- [ ] 12. Update UI components to use Supabase data
  - [x] 12.1 Update User Management page
    - Modify `src/pages/admin/UserManagement.tsx` to use useUsers hook
    - Replace mock data with Supabase queries
    - Implement user role update functionality using useUpdateUser
    - Add loading and error states
    - _Requirements: 6.4, 7.1, 7.2_
  
  - [x] 12.2 Update File Management page
    - Modify `src/pages/admin/FileManagement.tsx` to use useFiles hook
    - Replace mock data with Supabase queries
    - Implement file deletion using useDeleteFile
    - Ensure both database and storage are cleaned up on delete
    - Add loading and error states
    - _Requirements: 6.4, 7.3, 7.4_
  
  - [x] 12.3 Update Security Settings page
    - Modify `src/pages/admin/SecuritySettings.tsx` to fetch security logs
    - Display logs from security_logs table
    - Add pagination for logs
    - _Requirements: 7.5_
  
  - [x] 12.4 Update Upload page
    - Modify `src/pages/Upload.tsx` to use storage service
    - Implement file upload with authentication check
    - Create file metadata record after successful upload
    - Add error handling with user-friendly messages
    - Log security events for uploads
    - _Requirements: 4.2, 4.3, 9.5_
  
  - [x] 12.5 Update Support Chat page
    - Modify `src/pages/SupportChat.tsx` to use useChatMessagesRealtime hook
    - Display real-time chat messages
    - Implement send message functionality
    - _Requirements: 5.1, 5.2_
  
  - [x] 12.6 Remove mock data imports
    - Delete or comment out `src/data/mock-data.ts`
    - Remove all imports of mock data from components
    - Verify no components are using mock data
    - _Requirements: 6.4_

- [ ] 13. Implement error handling and logging
  - [x] 13.1 Create centralized error handler
    - Create `src/utils/errorHandler.ts`
    - Implement handleSupabaseError function to map errors to user-friendly messages
    - Add error logging to security_logs table
    - _Requirements: 9.1, 9.2_
  
  - [x] 13.2 Add error handling to all service functions
    - Wrap all database service functions with try-catch
    - Use handleSupabaseError for consistent error handling
    - _Requirements: 9.1, 9.2_
  
  - [x] 13.3 Implement security event logging
    - Add logSecurityEvent calls for login, logout, file access, permission changes
    - Include user_id, action_type, ip_address, and details in logs
    - _Requirements: 9.4_
  
  - [x] 13.4 Write property test for error logging
    - **Property 24: Operation Error Logging**
    - **Validates: Requirements 9.1**
  
  - [x] 13.5 Write property test for security event logging
    - **Property 26: Security Event Logging**
    - **Validates: Requirements 9.4**

- [ ] 14. Implement admin access control
  - [x] 14.1 Create admin route guard
    - Create `src/components/AdminRoute.tsx` component
    - Check user role from AuthContext
    - Redirect non-admin users to home page
    - _Requirements: 7.6_
  
  - [x] 14.2 Wrap admin routes with AdminRoute guard
    - Update router configuration to use AdminRoute for admin pages
    - _Requirements: 7.6_
  
  - [x] 14.3 Write property test for admin access control
    - **Property 22: Admin Page Access Control**
    - **Validates: Requirements 7.6**

- [ ] 15. Create database migration and seed scripts
  - [x] 15.1 Create user seed script
    - Create `scripts/seed-users.ts`
    - Generate mock user data using faker
    - Validate data before insertion
    - Handle conflicts if users already exist
    - _Requirements: 8.1, 8.3, 8.4_
  
  - [x] 15.2 Create file metadata seed script
    - Create `scripts/seed-files.ts`
    - Generate mock file metadata
    - Validate data before insertion
    - Handle conflicts if files already exist
    - _Requirements: 8.2, 8.3, 8.4_
  
  - [x] 15.3 Create rollback script
    - Create `scripts/rollback.ts`
    - Implement functionality to truncate tables and restore previous state
    - _Requirements: 8.5_

- [ ] 16. Write comprehensive property-based tests
  - [x] 16.1 Write property test for user data isolation
    - **Property 5: User Data Isolation**
    - **Validates: Requirements 3.1**
  
  - [x] 16.2 Write property test for file access control
    - **Property 6: File Access Control**
    - **Validates: Requirements 3.2, 4.5**
  
  - [x] 16.3 Write property test for file ownership enforcement
    - **Property 7: File Ownership Enforcement on Insert**
    - **Validates: Requirements 3.3**
  
  - [x] 16.4 Write property test for file modification restrictions
    - **Property 8: File Modification Restricted to Owner**
    - **Validates: Requirements 3.4**
  
  - [x] 16.5 Write property test for permission management
    - **Property 9: Permission Management Restricted to Owner**
    - **Validates: Requirements 3.5**
  
  - [x] 16.6 Write property test for admin full access
    - **Property 11: Admin Full Access**
    - **Validates: Requirements 3.7**
  
  - [x] 16.7 Write property test for file upload path structure
    - **Property 12: File Upload Path Structure**
    - **Validates: Requirements 4.2**
  
  - [x] 16.8 Write property test for upload authentication
    - **Property 13: Upload Requires Authentication**
    - **Validates: Requirements 4.3**
  
  - [x] 16.9 Write property test for file deletion consistency
    - **Property 15: File Deletion Consistency**
    - **Validates: Requirements 4.7, 7.4**
  
  - [x] 16.10 Write property test for optimistic updates
    - **Property 29: Optimistic UI Updates**
    - **Validates: Requirements 10.5**

- [ ] 17. Write unit tests for critical functionality
  - [x] 17.1 Write unit tests for authentication flows
    - Test sign-up with valid credentials
    - Test sign-in with valid credentials
    - Test sign-in with invalid credentials
    - Test sign-out
    - Test password reset
    - _Requirements: 2.1, 2.2, 2.3, 2.4, 2.7_
  
  - [x] 17.2 Write unit tests for database schema
    - Verify all tables exist
    - Verify all columns exist with correct types
    - Verify foreign key constraints
    - Verify indexes exist
    - _Requirements: 1.1, 1.2, 1.3, 1.4, 1.5, 1.6, 1.7_
  
  - [x] 17.3 Write unit tests for RLS policies
    - Test user can read own record
    - Test user cannot read other user records
    - Test admin can read all records
    - Test file owner can update file
    - Test non-owner cannot update file
    - _Requirements: 3.1, 3.2, 3.3, 3.4, 3.7_
  
  - [x] 17.4 Write unit tests for file storage
    - Test file upload with correct path
    - Test file download with permission
    - Test file download without permission fails
    - Test file deletion removes from storage
    - Test file size limit enforcement
    - _Requirements: 4.1, 4.2, 4.3, 4.4, 4.5, 4.7_
  
  - [x] 17.5 Write unit tests for error handling
    - Test database errors display user-friendly messages
    - Test auth errors provide specific messages
    - Test upload errors explain failure reason
    - Test errors are logged to security_logs
    - _Requirements: 9.1, 9.2, 9.3, 9.5_

- [x] 18. Final checkpoint - Integration testing and verification
  - Run all property-based tests (minimum 100 iterations each)
  - Run all unit tests
  - Verify test coverage meets 80% minimum
  - Test end-to-end user flows manually: sign-up, file upload, file sharing, admin management
  - Verify real-time chat works correctly
  - Ensure all tests pass, ask the user if questions arise

## Notes

- Each task references specific requirements for traceability
- Checkpoints ensure incremental validation
- Property tests validate universal correctness properties across randomized inputs
- Unit tests validate specific examples, edge cases, and integration points
- Both testing approaches are complementary and necessary for comprehensive coverage
- Install fast-check for property-based testing: `npm install --save-dev fast-check @types/fast-check`
- Use a separate Supabase test project for running tests
- Configure minimum 100 iterations per property test
