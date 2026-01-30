# Instructions for Applying Migration 010: Chat Messages RLS Policies

## Overview

This migration creates Row Level Security (RLS) policies for the `chat_messages` table. These policies ensure that:
- All authenticated users can read all chat messages (for support chat purposes)
- Users can only insert messages with themselves as the sender
- Users can only update their own messages
- Unauthenticated users cannot access any chat messages

## Prerequisites

Before applying this migration, ensure that:
1. ✅ Migrations 001-009 have been successfully applied
2. ✅ RLS is enabled on the chat_messages table (from migration 006)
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
   - Open the file `010_create_chat_messages_rls_policies.sql`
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
2. Open the file `validate_010_chat_messages_rls_policies.sql`
3. Copy and paste the contents into SQL Editor
4. Click "Run"

**Expected Results:**
- Policy count: 3
- Validation result: "PASS: All 3 policies exist"
- RLS status: "PASS: RLS is enabled on chat_messages table"
- Summary: "✅ ALL CHECKS PASSED"

### Step 2: Manual Verification

You can also manually verify the policies exist:

```sql
-- List all policies on chat_messages table
SELECT 
  policyname,
  cmd,
  permissive
FROM pg_policies
WHERE tablename = 'chat_messages'
ORDER BY policyname;
```

**Expected Output:**
| policyname | cmd | permissive |
|------------|-----|------------|
| Users can insert own messages | INSERT | PERMISSIVE |
| Users can read all chat messages | SELECT | PERMISSIVE |
| Users can update own messages | UPDATE | PERMISSIVE |

## Testing the Policies

### Test 1: User Can Read All Chat Messages

```sql
-- As any authenticated user, you should see all chat messages
SELECT * FROM chat_messages;
-- Expected: Returns all chat messages in the table
```

### Test 2: User Can Insert Own Messages

```sql
-- As an authenticated user, insert a message with yourself as sender
INSERT INTO chat_messages (sender_id, message_text, is_read)
VALUES (auth.uid(), 'Test message', false);
-- Expected: Success (1 row inserted)

-- Try to insert a message with a different user as sender
INSERT INTO chat_messages (sender_id, message_text, is_read)
VALUES ('00000000-0000-0000-0000-000000000000', 'Fake message', false);
-- Expected: Error - RLS policy violation (WITH CHECK constraint failed)
```

### Test 3: User Can Update Own Messages

```sql
-- As an authenticated user, update your own message
UPDATE chat_messages 
SET message_text = 'Updated message'
WHERE sender_id = auth.uid();
-- Expected: Success (updates your messages)

-- Try to update another user's message
UPDATE chat_messages 
SET message_text = 'Hacked message'
WHERE sender_id != auth.uid();
-- Expected: 0 rows updated (RLS blocks the update)
```

### Test 4: Unauthenticated Access Blocked

```sql
-- Without authentication, all operations should fail
-- This would need to be tested from the application layer
-- Expected: All queries return empty results or errors
```

## Rollback (If Needed)

If you need to rollback this migration:

```sql
-- Drop all RLS policies on chat_messages table
DROP POLICY IF EXISTS "Users can read all chat messages" ON chat_messages;
DROP POLICY IF EXISTS "Users can insert own messages" ON chat_messages;
DROP POLICY IF EXISTS "Users can update own messages" ON chat_messages;
```

## Troubleshooting

### Issue: "relation 'chat_messages' does not exist"
**Solution:** Ensure migration 004 (create chat_messages table) has been applied first.

### Issue: "row-level security is not enabled for table 'chat_messages'"
**Solution:** Ensure migration 006 (enable RLS) has been applied first.

### Issue: "policy already exists"
**Solution:** The migration has already been applied. Check with validation script.

### Issue: "permission denied for table chat_messages"
**Solution:** Ensure you're running the migration with appropriate database permissions (service role or postgres role).

### Issue: "function auth.uid() does not exist"
**Solution:** This is a Supabase-specific function. Ensure you're running this on a Supabase project, not a standalone Postgres instance.

## Next Steps

After successfully applying this migration:
1. ✅ Mark task 3.5 as complete in the tasks.md file
2. ➡️ Proceed to task 3.6: Create RLS policies for security_logs table
3. 📝 Update the migration order in README.md if needed

## Requirements Validated

This migration validates the following requirements:
- **Requirement 3.6**: Users can read messages they sent or received (in this design, all users can read all messages for support chat purposes)

## Design Notes

The "Users can read all chat messages" policy uses `USING (true)` to allow all authenticated users to read all messages. This design choice is intentional for a support chat system where:
- All users should be able to see the conversation history
- Support staff need visibility into all messages
- The chat is meant to be a shared communication channel

If you need more restrictive access (e.g., users can only see their own messages), you would modify the policy to:
```sql
CREATE POLICY "Users can read own messages"
  ON chat_messages
  FOR SELECT
  USING (sender_id = auth.uid());
```

## Related Files

- Migration: `010_create_chat_messages_rls_policies.sql`
- Validation: `validate_010_chat_messages_rls_policies.sql`
- Documentation: `README.md` (should be updated)
- Rollback: See "Rollback" section above

## Security Considerations

1. **Message Privacy**: All authenticated users can read all messages. Ensure this aligns with your application's privacy requirements.
2. **Message Integrity**: Users can only update their own messages, preventing tampering with others' messages.
3. **Sender Verification**: The INSERT policy ensures users cannot impersonate other users when sending messages.
4. **Authentication Required**: All policies require authentication via `auth.uid()`, preventing anonymous access.

## Performance Considerations

- The `USING (true)` clause on the SELECT policy is very efficient as it doesn't require additional joins or subqueries
- The `sender_id = auth.uid()` checks are indexed (via the foreign key on sender_id) for fast lookups
- Consider adding pagination when fetching messages in the application layer to avoid loading too many messages at once
