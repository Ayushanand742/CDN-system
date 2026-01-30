# Developer Guide: Supabase Storage

## Quick Reference

### File Path Structure
```
{userId}/{fileId}/{filename}
```

### Configuration
- **Bucket**: `user-files`
- **Max Size**: 50 MB (52428800 bytes)
- **Access**: Private (authentication required)

---

## Common Operations

### Upload File
```typescript
import { supabase } from '@/lib/supabase';
import { v4 as uuidv4 } from 'uuid';

async function uploadFile(file: File, userId: string) {
  const fileId = uuidv4();
  const filePath = `${userId}/${fileId}/${file.name}`;
  
  const { data, error } = await supabase.storage
    .from('user-files')
    .upload(filePath, file);
  
  if (error) throw error;
  return { path: data.path, fileId };
}
```

### Download File
```typescript
async function downloadFile(filePath: string) {
  const { data, error } = await supabase.storage
    .from('user-files')
    .download(filePath);
  
  if (error) throw error;
  return data; // Blob
}
```

### Get Signed URL
```typescript
async function getSignedUrl(filePath: string, expiresIn = 3600) {
  const { data, error } = await supabase.storage
    .from('user-files')
    .createSignedUrl(filePath, expiresIn);
  
  if (error) throw error;
  return data.signedUrl;
}
```

### Delete File
```typescript
async function deleteFile(filePath: string) {
  const { error } = await supabase.storage
    .from('user-files')
    .remove([filePath]);
  
  if (error) throw error;
}
```

---

## Access Control

### Who Can Access What?

| User Type | Upload | Read Own | Read Shared | Delete Own | Delete Any |
|-----------|--------|----------|-------------|------------|------------|
| Regular User | ✅ Own folder | ✅ | ✅ With permission | ✅ | ❌ |
| Admin | ✅ Any folder | ✅ | ✅ | ✅ | ✅ |
| Unauthenticated | ❌ | ❌ | ❌ | ❌ | ❌ |

### Permission Checks

Files are accessible if:
1. User owns the file (userId matches folder), OR
2. User has permission in `file_permissions` table, OR
3. User has admin role

---

## Error Handling

### Common Errors

**Permission Denied**
```typescript
// Error: "new row violates row-level security policy"
// Cause: Trying to upload to another user's folder
// Fix: Ensure path starts with authenticated user's ID
```

**File Too Large**
```typescript
// Error: "Payload too large"
// Cause: File exceeds 50 MB limit
// Fix: Check file size before upload
if (file.size > 52428800) {
  throw new Error('File must be less than 50 MB');
}
```

**File Not Found**
```typescript
// Error: "Object not found"
// Cause: File doesn't exist or no permission
// Fix: Verify file path and user permissions
```

---

## Best Practices

1. **Always validate file size** before upload
2. **Generate unique file IDs** using UUID
3. **Store file metadata** in `files` table
4. **Clean up storage** when deleting database records
5. **Use signed URLs** for temporary access
6. **Log security events** for file operations

---

## Integration with Database

When uploading a file, also create a database record:

```typescript
async function uploadAndTrack(file: File, userId: string) {
  // 1. Upload to storage
  const { path, fileId } = await uploadFile(file, userId);
  
  // 2. Create database record
  const { data, error } = await supabase
    .from('files')
    .insert({
      id: fileId,
      name: file.name,
      size: file.size,
      mime_type: file.type,
      owner_id: userId,
      storage_path: path
    })
    .select()
    .single();
  
  if (error) {
    // Rollback: delete from storage
    await deleteFile(path);
    throw error;
  }
  
  return data;
}
```

---

## Testing

See `src/services/storage.ts` for the complete implementation.

Run tests with:
```bash
npm test src/services/storage.test.ts
```
