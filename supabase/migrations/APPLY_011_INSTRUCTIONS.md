# Instructions for Applying Migration 011: Security Logs RLS Policies

## Overview

This migration creates Row Level Security (RLS) policies for the `security_logs` table. These policies ensure that:
- Only users with 'admin' role can read security logs
- The system can insert security log entries for audit purposes
- Regular users cannot access security logs
- Unauthenticated users cannot access any security logs

## Prerequisites

Before applying this migration, ensure that:
1. ✅ Migrations 001-010 have been successfully applied
2. ✅ RLS is enabled on the security_logs table (from migration 006)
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
   - Open the file `011_create_security_logs_rls_policies.sql`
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
2. Open the file `validate_011_security_logs_rls_policies.sql`
3. Copy and paste the contents into SQL Editor
4. Click "Run"

**Expected Results:**
- Policy count: 2
- Validation result: "PASS: All 2 policies exist"
- RLS status: "PASS: RLS is enabled on security_logs table"
- Summary: "✅ ALL CHECKS PASSED"

### Step 2: Manual Verification

You can also manually verify the policies exist:

```sql
-- List all policies on security_logs table
SELECT 
  policyname,
  cmd,
  permissive
FROM pg_policies
WHERE tablename = 'security_logs'
ORDER BY policyname;
```

**Expected Output:**
| policyname | cmd | permissive |
|------------|-----|------------|
| Admins can read all logs | SELECT | PERMISSIVE |
| System can insert logs | INSERT | PERMISSIVE |

## Testing the Policies

### Test 1: Admin Can Read All Logs

```sql
-- As an admin user, you should see all security logs
-- First, ensure you have an admin user in the database
-- Then authenticate as that admin user in your application

SELECT * FROM security_logs;
-- Expected: Returns all security logs in the table (if you're an admin)
-- Expected: Returns empty result set (if you're not an admin)
```

### Test 2: Regular User Cannot Read Logs

```sql
-- As a regular (non-admin) user, you should not see any logs
SELECT * FROM security_logs;
-- Expected: Returns empty result set (RLS blocks access)
```

### Test 3: System Can Insert Logs

```sql
-- As any authenticated user, insert a security log entry
INSERT INTO security_logs (user_id, action_type, ip_address, details)
VALUES (auth.uid(), 'test_action', '127.0.0.1', '{"test": true}'::jsonb);
-- Expected: Success (1 row inserted)

-- Insert a log without user_id (for system events)
INSERT INTO security_logs (user_id, action_type, ip_address, details)
VALUES (NULL, 'system_action', '127.0.0.1', '{"automated": true}'::jsonb);
-- Expected: Success (1 row inserted)
```

### Test 4: Unauthenticated Access Blocked

```sql
-- Without authentication, all operations should fail
-- This would need to be tested from the application layer
-- Expected: All queries return empty results or errors
```

### Test 5: Admin Role Verification

To test the admin access control, you need to:

1. Create a test admin user:
```sql
-- Insert a test admin user (requires service role access)
INSERT INTO users (id, email, full_name, role)
VALUES (
  '00000000-0000-0000-0000-000000000001',
  'admin@test.com',
  'Test Admin',
  'admin'
);
```

2. Authenticate as the admin user in your application
3. Query security_logs - should return all logs
4. Authenticate as a regular user
5. Query security_logs - should return empty result

## Rollback (If Needed)

If you need to rollback this migration:

```sql
-- Drop all RLS policies on security_logs table
DROP POLICY IF EXISTS "Admins can read all logs" ON security_logs;
DROP POLICY IF EXISTS "System can insert logs" ON security_logs;
```

## Troubleshooting

### Issue: "relation 'security_logs' does not exist"
**Solution:** Ensure migration 005 (create security_logs table) has been applied first.

### Issue: "row-level security is not enabled for table 'security_logs'"
**Solution:** Ensure migration 006 (enable RLS) has been applied first.

### Issue: "policy already exists"
**Solution:** The migration has already been applied. Check with validation script.

### Issue: "permission denied for table security_logs"
**Solution:** Ensure you're running the migration with appropriate database permissions (service role or postgres role).

### Issue: "function auth.uid() does not exist"
**Solution:** This is a Supabase-specific function. Ensure you're running this on a Supabase project, not a standalone Postgres instance.

### Issue: "relation 'users' does not exist" when testing admin policy
**Solution:** Ensure migration 001 (create users table) has been applied first.

## Next Steps

After successfully applying this migration:
1. ✅ Mark task 3.6 as complete in the tasks.md file
2. ✅ All RLS policies are now complete (tasks 3.1-3.6)
3. ➡️ Proceed to task 4: Configure Supabase Storage bucket
4. 📝 Update the migration order in README.md if needed

## Requirements Validated

This migration validates the following requirements:
- **Requirement 3.7**: When a user has role 'admin', the database shall allow read and write access to all tables (specifically for security_logs)

## Design Notes

### Admin Read Access
The "Admins can read all logs" policy uses a subquery to check if the authenticated user has the 'admin' role:
```sql
EXISTS (
  SELECT 1 FROM users
  WHERE id = auth.uid() AND role = 'admin'
)
```

This ensures that:
- Only authenticated users can attempt to read logs
- The user's role is verified against the users table
- The check is performed on every query for real-time role enforcement

### System Insert Access
The "System can insert logs" policy uses `WITH CHECK (true)` to allow any authenticated user or system process to insert logs. This design choice is intentional because:
- Security logging should not be blocked by permission issues
- The application needs to log events for all users (including their own actions)
- Failed authentication attempts and other security events need to be logged
- The user_id field can be NULL for system-level events

If you need more restrictive access (e.g., only service role can insert logs), you would need to implement this at the application layer or use database functions with SECURITY DEFINER.

## Related Files

- Migration: `011_create_security_logs_rls_policies.sql`
- Validation: `validate_011_security_logs_rls_policies.sql`
- Documentation: `README.md` (should be updated)
- Rollback: See "Rollback" section above

## Security Considerations

1. **Admin-Only Access**: Only users with 'admin' role can read security logs, protecting sensitive audit information.
2. **Audit Trail Integrity**: The system can always insert logs, ensuring a complete audit trail.
3. **User Privacy**: Regular users cannot see security logs, including logs about their own actions.
4. **Role Verification**: The admin check queries the users table on every request, ensuring real-time role enforcement.
5. **Authentication Required**: All policies require authentication via `auth.uid()`, preventing anonymous access.

## Performance Considerations

- The admin check requires a subquery to the users table, which is indexed on the id column (primary key) for fast lookups
- Consider the performance impact if security_logs grows very large - implement pagination in the application layer
- The INSERT policy with `WITH CHECK (true)` is very efficient as it doesn't require additional checks
- Consider adding indexes on commonly queried columns (user_id, timestamp, action_type) if not already present from migration 005

## Application Integration

When implementing security logging in your application:

1. **Log Security Events**: Use the database service to log events like:
   - User login/logout
   - Failed authentication attempts
   - Permission changes
   - File access
   - Role changes
   - Admin actions

2. **Example Usage** (TypeScript):
```typescript
// Log a security event
await supabase.from('security_logs').insert({
  user_id: user.id,
  action_type: 'login',
  ip_address: request.ip,
  details: {
    user_agent: request.headers['user-agent'],
    timestamp: new Date().toISOString()
  }
});
```

3. **Admin Dashboard**: Create an admin page to view security logs with:
   - Filtering by user, action type, date range
   - Pagination for large result sets
   - Export functionality for compliance/auditing

4. **Error Handling**: Ensure logging failures don't break the main application flow:
```typescript
try {
  await logSecurityEvent(event);
} catch (error) {
  console.error('Failed to log security event:', error);
  // Continue with main application flow
}
```
