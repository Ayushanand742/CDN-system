# Storage Configuration Checklist

Use this checklist to ensure the Supabase Storage bucket is configured correctly.

---

## Pre-Configuration

- [ ] Database tables created (tasks 2.1-2.5 completed)
- [ ] RLS policies applied (tasks 3.1-3.6 completed)
- [ ] Access to Supabase project dashboard
- [ ] SQL Editor access

---

## Bucket Creation

- [ ] Opened Supabase Dashboard
- [ ] Navigated to Storage section
- [ ] Clicked "New bucket"
- [ ] Set bucket name to: `user-files`
- [ ] Unchecked "Public bucket" (must be private)
- [ ] Set file size limit to: `52428800` (50 MB)
- [ ] Created the bucket successfully
- [ ] Verified bucket appears in buckets list

---

## RLS Policy Application

- [ ] Opened SQL Editor
- [ ] Created new query
- [ ] Copied contents of `012_create_storage_rls_policies.sql`
- [ ] Pasted into SQL Editor
- [ ] Executed the script (clicked Run)
- [ ] Received success confirmation
- [ ] No error messages displayed

---

## Validation

- [ ] Opened new SQL Editor query
- [ ] Copied contents of `validate_012_storage_bucket.sql`
- [ ] Executed validation script
- [ ] Test 1: ✓ Bucket exists
- [ ] Test 2: ✓ Bucket is private
- [ ] Test 3: ✓ File size limit is 50MB
- [ ] Test 4: ✓ All 5 policies exist
- [ ] Test 5: ✓ Upload policy exists
- [ ] Test 6: ✓ Read own files policy exists
- [ ] Test 7: ✓ Read permitted files policy exists
- [ ] Test 8: ✓ Delete policy exists
- [ ] Test 9: ✓ Admin access policy exists
- [ ] Test 10: ✓ Policy details reviewed

---

## Post-Configuration

- [ ] Documented any issues encountered
- [ ] Saved validation results
- [ ] Notified team of completion
- [ ] Ready to proceed to task 5 (TypeScript types)

---

## Troubleshooting Reference

If any validation test fails, refer to:
- `SETUP_INSTRUCTIONS.md` - Detailed setup steps
- `validate_012_storage_bucket.sql` - Troubleshooting section
- `README.md` - Complete documentation

---

## Notes

Date completed: _______________

Completed by: _______________

Issues encountered: _______________

Resolution: _______________

---

## Next Steps

After completing this checklist:
1. Mark task 4 as complete in `tasks.md`
2. Proceed to task 5: Create TypeScript type definitions
3. Reference `DEVELOPER_GUIDE.md` when implementing storage service (task 7)
