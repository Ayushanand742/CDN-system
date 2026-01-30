# Instructions for Applying Migration 007: Users RLS Policies

## Overview

This migration creates Row Level Security (RLS) policies for the `users` table. These policies ensure that:
- Regular users can only read and update their own user records
- Admin users can read and update all user records
- Unauthenticated users cannot access any user records

## Prerequisites

Before applying this migration, ensure that:
1. ✅ Migration 001-006 have been successfully applied
2. ✅ RLS is enabled on the users table (from migration 006)
3. ✅ You have access to your Supabase project dashboard

## How to Apply the Migration

### Option 1: Using Supabase SQL Editor (Recommended)

1. **Log in to Supabase Dashboard**
   - Go to https://app.supabase.com
   - Select your project

2. **Open SQL Editor**
   - Click on "SQL Editor" in the left sidebar
   - Click "New Query"

3. **Copy and Execute Migration**
   - Open the file `007_create_users_rls_policies.sql`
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
2. Open the file `validate_007_users_rls_policies.sql`
3. Copy and paste the contents into SQL Editor
4. Click "Run"

**Expected Results:**
- Policy count: 4
- Validation result: "PASS: All 4 policies exist"
- RLS status: "PASS: RLS is enabled on users table"

### Step 2: Manual Verification

You can also manually verify the policies exist:

```sql
-- List all policies on users table
SELECT 
  policyname,
  cmd,
  permissive
FROM pg_policies
WHERE tablename = 'users'
ORDER BY policyname;
```

**Expected Output:**
| policyname | cmd | permissive |
|------------|-----|------------|
| Admins can read all users | SELECT | PERMISSIVE |
| Admins can update all users | UPDATE | PERMISSIVE |
| Users can read own record | SELECT | PERMISSIVE |
| Users can update own record | UPDATE | PERMISSIVE |

## Testing the Policies

### Test 1: User Can Read Own Record

```sql
-- As a regular user, you should only see your own record
SELECT * FROM users WHERE id = auth.uid();
-- Expected: Returns 1 row (your own user record)

SELECT * FROM users;
-- Expected: Returns 1 row (only your own record, not other users)
```

### Test 2: Admin Can Read All Users

```sql
-- As an admin user, you should see all user records
SELECT * FROM users;
-- Expected: Returns all user records in the table
```

### Test 3: User Can Update Own Record

```sql
-- As a regular user, update your own record
UPDATE users 
SET full_name = 'Updated Name'
WHERE id = auth.uid();
-- Expected: Success (1 row updated)

-- Try to update another user's record
UPDATE users 
SET full_name = 'Hacker Name'
WHERE id != auth.uid();
-- Expected: 0 rows updated (RLS blocks the update)
```

### Test 4: Admin Can Update All Users

```sql
-- As an admin user, update any user's record
UPDATE users 
SET full_name = 'Admin Updated Name'
WHERE id = '<some-user-id>';
-- Expected: Success (1 row updated)
```

## Rollback (If Needed)

If you need to rollback this migration:

```sql
-- Drop all RLS policies on users table
DROP POLICY IF EXISTS "Users can read own record" ON users;
DROP POLICY IF EXISTS "Admins can read all users" ON users;
DROP POLICY IF EXISTS "Users can update own record" ON users;
DROP POLICY IF EXISTS "Admins can update all users" ON users;
```

## Troubleshooting

### Issue: "relation 'users' does not exist"
**Solution:** Ensure migration 001 (create users table) has been applied first.

### Issue: "row-level security is not enabled for table 'users'"
**Solution:** Ensure migration 006 (enable RLS) has been applied first.

### Issue: "policy already exists"
**Solution:** The migration has already been applied. Check with validation script.

### Issue: "permission denied for table users"
**Solution:** Ensure you're running the migration with appropriate database permissions (service role or postgres role).

## Next Steps

After successfully applying this migration:
1. ✅ Mark task 3.2 as complete in the tasks.md file
2. ➡️ Proceed to task 3.3: Create RLS policies for files table
3. 📝 Update the migration order in README.md (already done)

## Requirements Validated

This migration validates the following requirements:
- **Requirement 3.1**: Users can read only their own user record
- **Requirement 3.7**: Admin users have read and write access to all tables

## Related Files

- Migration: `007_create_users_rls_policies.sql`
- Validation: `validate_007_users_rls_policies.sql`
- Documentation: `README.md` (updated)
- Rollback: See "Rollback" section above
