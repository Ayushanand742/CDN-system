# Instructions for Applying Migration 009: File Permissions RLS Policies

## Overview

This migration creates Row Level Security (RLS) policies for the `file_permissions` table. These policies ensure that:
- File owners can manage (create, read, update, delete) permissions for their files
- Users can read permissions that have been granted to them
- Unauthenticated users cannot access any file permissions

## Prerequisites

Before applying this migration, ensure that:
1. ✅ Migrations 001-008 have been successfully applied
2. ✅ RLS is enabled on the file_permissions table (from migration 006)
3. ✅ The files table exists with proper foreign key relationships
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
   - Open the file `009_create_file_permissions_rls_policies.sql`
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
2. Open the file `validate_009_file_permissions_rls_policies.sql`
3. Copy and paste the contents into SQL Editor
4. Click "Run"

**Expected Results:**
- All validation checks should show "PASS"
- Total policies: 2 or more
- "File owners can manage permissions" policy exists
- "Users can read their permissions" policy exists

### Step 2: Manual Verification

You can also manually verify the policies exist:

```sql
-- List all policies on file_permissions table
SELECT 
  policyname,
  cmd,
  permissive
FROM pg_policies
WHERE tablename = 'file_permissions'
ORDER BY policyname;
```

**Expected Output:**
| policyname | cmd | permissive |
|------------|-----|------------|
| File owners can manage permissions | ALL | PERMISSIVE |
| Users can read their permissions | SELECT | PERMISSIVE |

## Testing the Policies

### Test 1: File Owner Can Grant Permissions

```sql
-- As a file owner, grant permission to another user
-- First, create a test file (if you don't have one)
INSERT INTO files (name, size, mime_type, owner_id, storage_path)
VALUES ('test.txt', 1024, 'text/plain', auth.uid(), 'test/path/test.txt')
RETURNING id;

-- Grant permission to another user
INSERT INTO file_permissions (file_id, user_id, permission_type)
VALUES ('<file-id-from-above>', '<another-user-id>', 'read');
-- Expected: Success (1 row inserted)
```

### Test 2: File Owner Can Read Permissions

```sql
-- As a file owner, read permissions for your files
SELECT * FROM file_permissions fp
WHERE EXISTS (
  SELECT 1 FROM files f
  WHERE f.id = fp.file_id AND f.owner_id = auth.uid()
);
-- Expected: Returns all permissions for your files
```

### Test 3: File Owner Can Revoke Permissions

```sql
-- As a file owner, delete a permission
DELETE FROM file_permissions
WHERE file_id = '<your-file-id>' AND user_id = '<some-user-id>';
-- Expected: Success (1 row deleted)
```

### Test 4: User Can Read Their Own Permissions

```sql
-- As a regular user, read permissions granted to you
SELECT * FROM file_permissions WHERE user_id = auth.uid();
-- Expected: Returns all permissions granted to you
```

### Test 5: User Cannot Grant Permissions for Files They Don't Own

```sql
-- As a regular user, try to grant permission for someone else's file
INSERT INTO file_permissions (file_id, user_id, permission_type)
VALUES ('<someone-elses-file-id>', '<another-user-id>', 'read');
-- Expected: Error (RLS policy violation)
```

### Test 6: User Cannot Read Other Users' Permissions

```sql
-- As a regular user, try to read permissions for other users
SELECT * FROM file_permissions WHERE user_id != auth.uid();
-- Expected: Returns 0 rows (RLS blocks access)
```

## Rollback (If Needed)

If you need to rollback this migration:

```sql
-- Drop all RLS policies on file_permissions table
DROP POLICY IF EXISTS "File owners can manage permissions" ON file_permissions;
DROP POLICY IF EXISTS "Users can read their permissions" ON file_permissions;
```

## Troubleshooting

### Issue: "relation 'file_permissions' does not exist"
**Solution:** Ensure migration 003 (create file_permissions table) has been applied first.

### Issue: "row-level security is not enabled for table 'file_permissions'"
**Solution:** Ensure migration 006 (enable RLS) has been applied first.

### Issue: "policy already exists"
**Solution:** The migration has already been applied. Check with validation script.

### Issue: "permission denied for table file_permissions"
**Solution:** Ensure you're running the migration with appropriate database permissions (service role or postgres role).

### Issue: "relation 'files' does not exist"
**Solution:** Ensure migration 002 (create files table) has been applied first, as the policy references the files table.

## Next Steps

After successfully applying this migration:
1. ✅ Mark task 3.4 as complete in the tasks.md file
2. ➡️ Proceed to task 3.5: Create RLS policies for chat_messages table
3. 📝 Update the migration order in README.md if needed

## Requirements Validated

This migration validates the following requirements:
- **Requirement 3.5**: File owners can grant and revoke permissions, and users can read their own permissions

## Related Files

- Migration: `009_create_file_permissions_rls_policies.sql`
- Validation: `validate_009_file_permissions_rls_policies.sql`
- Documentation: `README.md`
- Rollback: See "Rollback" section above

## Security Notes

- The "File owners can manage permissions" policy uses `FOR ALL` to allow all operations (SELECT, INSERT, UPDATE, DELETE) for file owners
- The policy checks ownership by joining with the files table to verify the authenticated user is the file owner
- Users can only see permissions that have been granted to them, maintaining privacy
- This design allows file owners to have full control over who can access their files
