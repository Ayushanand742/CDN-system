# Supabase Storage Configuration

This directory contains configuration and setup instructions for Supabase Storage buckets.

## Overview

The application uses Supabase Storage to store user-uploaded files securely. Files are organized by user ID and file ID to ensure proper isolation and access control.

## Storage Bucket: user-files

### Configuration

- **Bucket Name**: `user-files`
- **Public Access**: `false` (private bucket)
- **File Size Limit**: `52428800` bytes (50 MB)
- **Allowed MIME Types**: 
  - `image/*` (all image types)
  - `application/pdf`
  - `application/msword`
  - `application/vnd.openxmlformats-officedocument.*` (Office documents)
  - `text/*` (text files)

### File Path Structure

Files are stored using the following path structure:
```
{userId}/{fileId}/{filename}
```

**Example**: `550e8400-e29b-41d4-a716-446655440000/7c9e6679-7425-40de-944b-e07fc1f90ae7/document.pdf`

This structure ensures:
- Files are organized by user
- Each file has a unique identifier
- Original filenames are preserved
- Easy cleanup when users are deleted

## Setup Instructions

### Step 1: Create the Storage Bucket

1. Open your Supabase project dashboard
2. Navigate to **Storage** in the left sidebar
3. Click **New bucket**
4. Configure the bucket:
   - **Name**: `user-files`
   - **Public bucket**: Uncheck (keep it private)
   - **File size limit**: `52428800` (50 MB)
   - **Allowed MIME types**: Leave empty or specify the types listed above
5. Click **Create bucket**

### Step 2: Apply Storage RLS Policies

After creating the bucket, you need to apply Row Level Security (RLS) policies to control access.

Run the SQL script located at:
```
supabase/storage/012_create_storage_rls_policies.sql
```

**To apply the policies:**

1. Open your Supabase project dashboard
2. Navigate to **SQL Editor** in the left sidebar
3. Click **New query**
4. Copy the contents of `012_create_storage_rls_policies.sql`
5. Paste into the SQL editor
6. Click **Run** to execute the script

### Step 3: Verify the Configuration

After applying the policies, verify the setup:

1. Run the validation script:
   ```
   supabase/storage/validate_012_storage_bucket.sql
   ```

2. Check that all policies are created:
   - Users can upload to their own folder
   - Users can read their own files
   - Users can read files with permissions
   - Users can delete their own files
   - Admins have full access

## Storage RLS Policies

The following policies are applied to the `user-files` bucket:

### 1. Upload Policy
**Name**: `Users can upload own files`
- **Operation**: INSERT
- **Rule**: Users can only upload files to their own folder (`{userId}/*`)

### 2. Read Policies
**Name**: `Users can read own files`
- **Operation**: SELECT
- **Rule**: Users can read files in their own folder

**Name**: `Users can read permitted files`
- **Operation**: SELECT
- **Rule**: Users can read files they have been granted permission to access (via `file_permissions` table)

### 3. Delete Policy
**Name**: `Users can delete own files`
- **Operation**: DELETE
- **Rule**: Users can only delete files in their own folder

### 4. Admin Policy
**Name**: `Admins can access all files`
- **Operation**: ALL
- **Rule**: Users with role 'admin' have full access to all files

## Usage in Application

### Upload a File

```typescript
import { supabase } from '@/lib/supabase';
import { v4 as uuidv4 } from 'uuid';

async function uploadFile(file: File, userId: string) {
  const fileId = uuidv4();
  const filePath = `${userId}/${fileId}/${file.name}`;
  
  const { data, error } = await supabase.storage
    .from('user-files')
    .upload(filePath, file, {
      cacheControl: '3600',
      upsert: false
    });
  
  if (error) throw error;
  return { path: data.path, fileId };
}
```

### Download a File

```typescript
async function downloadFile(filePath: string) {
  const { data, error } = await supabase.storage
    .from('user-files')
    .download(filePath);
  
  if (error) throw error;
  return data;
}
```

### Get Signed URL

```typescript
async function getSignedUrl(filePath: string, expiresIn: number = 3600) {
  const { data, error } = await supabase.storage
    .from('user-files')
    .createSignedUrl(filePath, expiresIn);
  
  if (error) throw error;
  return data.signedUrl;
}
```

### Delete a File

```typescript
async function deleteFile(filePath: string) {
  const { error } = await supabase.storage
    .from('user-files')
    .remove([filePath]);
  
  if (error) throw error;
}
```

## Security Considerations

1. **Authentication Required**: All storage operations require a valid user session
2. **Path Validation**: Always validate that the userId in the path matches the authenticated user
3. **File Size Limits**: The 50MB limit is enforced at the bucket level
4. **MIME Type Validation**: Consider validating MIME types in your application code as well
5. **Cleanup**: When deleting a file record from the database, ensure the storage file is also deleted

## Troubleshooting

### Upload Fails with "Permission Denied"
- Verify the user is authenticated
- Check that the file path starts with the user's ID
- Ensure RLS policies are applied correctly

### Cannot Read File
- Verify the user owns the file or has been granted permission
- Check that the file exists in storage
- Ensure the file path is correct

### File Size Limit Exceeded
- The bucket enforces a 50MB limit
- Check file size before upload: `file.size <= 52428800`
- Display appropriate error message to users

## Related Files

- **SQL Script**: `supabase/storage/012_create_storage_rls_policies.sql`
- **Validation Script**: `supabase/storage/validate_012_storage_bucket.sql`
- **Storage Service**: `src/services/storage.ts` (to be implemented in task 7)
- **Requirements**: See requirements 4.1, 4.2, 4.3, 4.4, 4.5, 4.6, 4.7 in `.kiro/specs/supabase-backend-integration/requirements.md`
