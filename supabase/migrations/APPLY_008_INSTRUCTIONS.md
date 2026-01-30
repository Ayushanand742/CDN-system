# Instructions for Applying Migration 008: Files RLS Policies

## Overview

This migration creates Row Level Security (RLS) policies for the `files` table. These policies ensure that:
- Users can read files they own
- Users can read files they have been granted permission to access
- Admin users can read all files
- Users can insert files only with themselves as the owner
- Users can update and delete only files they own
- Admin users can delete all files

## Prerequisites

Before applying this migration, ensure that:
1. ✅ Migrations 001-007 have been successfully applied
2. ✅ RLS is enabled on the files table (from migration 006)
3. ✅ The file_permissions table exists (from migration 003)
4. ✅ You have access to your Supabase project dashboard

## How to Apply the Migration

### Option 1: Using Supabase SQL Editor (Recommended)

1. **Log in to Supabase Dashboard**
   - Go to https://app.supabase.com
   - Select your project

2. **Open SQL Editor**
   - Click on "SQL Editor" in the left sidebar
   - Click "New Query"

3. **Copy and Execute Migration**
   - Open the file `008_create_files_rls_policies.sql`
   - Copy the entire contents
   - Paste into the SQL Editor
   - Click "Run" to execute

4. **Verify Success**
   - You should see a success message
   - No errors should be displayed

### Option 2: Using Supabase CLI

If you have the Supabase CLI installed and linked to your project:

```bash
# Navigate to your project root
cd /path/to/your/project

# Apply the migration
supabase db push
```

## Validation

After applying the migration, validate it was successful:

### Step 1: Run Validation Script

1. Open SQL Editor in Supabase Dashboard
2. Open the file `validate_008_files_rls_policies.sql`
3. Copy and paste the contents into SQL Editor
4. Click "Run"

**Expected Results:**
- Policy count: 7
- Status: "✓ All 7 policies exist"
- All individual policy checks should show ✓
- RLS status: "✓ RLS is enabled on files table"

### Step 2: Manual Verification

You can also manually verify the policies exist:

```sql
-- List all policies on files table
SELECT 
  policyname,
  cmd,
  permissive
FROM pg_policies
WHERE tablename = 'files'
ORDER BY policyname;
```

**Expected Output:**
| policyname | cmd | permissive |
|------------|-----|------------|
| Admins can delete all files | DELETE | PERMISSIVE |
| Admins can read all files | SELECT | PERMISSIVE |
| Users can delete own files | DELETE | PERMISSIVE |
| Users can insert own files | INSERT | PERMISSIVE |
| Users can read files with permission | SELECT | PERMISSIVE |
| Users can read own files | SELECT | PERMISSIVE |
| Users can update own files | UPDATE | PERMISSIVE |

## Testing the Policies

### Test 1: User Can Read Own Files

```sql
-- As a regular user, you should only see your own files
SELECT * FROM files WHERE owner_id = auth.uid();
-- Expected: Returns only files owned by the authenticated user

SELECT * FROM files;
-- Expected: Returns only files owned by you or files you have permission to access
```

### Test 2: User Can Read Files With Permission

```sql
-- First, grant permission to a file (as the file owner)
INSERT INTO file_permissions (file_id, user_id, permission_type)
VALUES ('<file-id>', '<other-user-id>', 'read');

-- As the other user, query files
SELECT * FROM files WHERE id = '<file-id>';
-- Expected: Returns the file (even though you're not the owner)
```

### Test 3: Admin Can Read All Files

```sql
-- As an admin user, you should see all files
SELECT * FROM files;
-- Expected: Returns all file records in the table
```

### Test 4: User Can Insert Own Files

```sql
-- As a regular user, insert a file with yourself as owner
INSERT INTO files (name, size, mime_type, owner_id, storage_path)
VALUES ('test.txt', 1024, 'text/plain', auth.uid(), 'path/to/file');
-- Expected: Success (1 row inserted)

-- Try to insert a file with another user as owner
INSERT INTO files (name, size, mime_type, owner_id, storage_path)
VALUES ('hack.txt', 1024, 'text/plain', '<other-user-id>', 'path/to/hack');
-- Expected: Error (RLS policy violation - WITH CHECK fails)
```

### Test 5: User Can Update Own Files

```sql
-- As a regular user, update your own file
UPDATE files 
SET name = 'updated.txt'
WHERE owner_id = auth.uid();
-- Expected: Success (rows updated)

-- Try to update another user's file
UPDATE files 
SET name = 'hacked.txt'
WHERE owner_id != auth.uid();
-- Expected: 0 rows updated (RLS blocks the update)
```

### Test 6: User Can Delete Own Files

```sql
-- As a regular user, delete your own file
DELETE FROM files 
WHERE owner_id = auth.uid() AND id = '<your-file-id>';
-- Expected: Success (1 row deleted)

-- Try to delete another user's file
DELETE FROM files 
WHERE owner_id != auth.uid();
-- Expected: 0 rows deleted (RLS blocks the delete)
```

### Test 7: Admin Can Delete All Files

```sql
-- As an admin user, delete any file
DELETE FROM files 
WHERE id = '<any-file-id>';
-- Expected: Success (1 row deleted)
```

## Rollback (If Needed)

If you need to rollback this migration:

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

## Troubleshooting

### Issue: "relation 'files' does not exist"
**Solution:** Ensure migration 002 (create files table) has been applied first.

### Issue: "row-level security is not enabled for table 'files'"
**Solution:** Ensure migration 006 (enable RLS) has been applied first.

### Issue: "relation 'file_permissions' does not exist"
**Solution:** Ensure migration 003 (create file_permissions table) has been applied first. The "Users can read files with permission" policy depends on this table.

### Issue: "policy already exists"
**Solution:** The migration has already been applied. Check with validation script.

### Issue: "permission denied for table files"
**Solution:** Ensure you're running the migration with appropriate database permissions (service role or postgres role).

### Issue: "infinite recursion detected in policy for relation 'users'"
**Solution:** This can occur if the admin check policy creates a circular reference. Ensure the users table has proper policies applied (migration 007).

## Next Steps

After successfully applying this migration:
1. ✅ Mark task 3.3 as complete in the tasks.md file
2. ➡️ Proceed to task 3.4: Create RLS policies for file_permissions table
3. 📝 Update the migration order in README.md

## Requirements Validated

This migration validates the following requirements:
- **Requirement 3.2**: Users can read only files they own or have been granted permission to access
- **Requirement 3.3**: Users can insert files only with themselves as the owner
- **Requirement 3.4**: Users can update or delete only files they own
- **Requirement 3.7**: Admin users have read and write access to all tables

## Related Files

- Migration: `008_create_files_rls_policies.sql`
- Validation: `validate_008_files_rls_policies.sql`
- Instructions: `APPLY_008_INSTRUCTIONS.md` (this file)
- Documentation: `README.md` (to be updated)
- Rollback: See "Rollback" section above

## Security Considerations

These policies implement a comprehensive security model for file access:

1. **Ownership-based access**: Users have full control over their own files
2. **Permission-based sharing**: File owners can grant access to other users via the file_permissions table
3. **Admin override**: Administrators can access and manage all files for system maintenance
4. **Insert protection**: Users cannot create files owned by other users (prevents impersonation)
5. **Modification protection**: Users cannot modify or delete files they don't own (prevents unauthorized changes)

This ensures that file data is properly isolated and access is controlled according to business rules.
