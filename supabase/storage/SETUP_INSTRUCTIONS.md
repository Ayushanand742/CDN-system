# Storage Bucket Setup Instructions

## Overview
This guide walks you through configuring the Supabase Storage bucket for the application.

**Time Required**: ~10 minutes  
**Prerequisites**: Access to Supabase project dashboard

---

## Step 1: Create the Storage Bucket

1. **Open Supabase Dashboard**
   - Navigate to your Supabase project at https://app.supabase.com
   - Select your project

2. **Navigate to Storage**
   - Click **Storage** in the left sidebar
   - You'll see the storage buckets page

3. **Create New Bucket**
   - Click the **New bucket** button
   - Fill in the bucket configuration:

   | Setting | Value | Description |
   |---------|-------|-------------|
   | **Name** | `user-files` | Bucket identifier (must match exactly) |
   | **Public bucket** | ❌ Unchecked | Keep files private |
   | **File size limit** | `52428800` | 50 MB in bytes |
   | **Allowed MIME types** | (optional) | Leave empty or specify allowed types |

4. **Create the Bucket**
   - Click **Create bucket**
   - You should see "user-files" in your buckets list

---

## Step 2: Apply Storage RLS Policies

1. **Open SQL Editor**
   - Click **SQL Editor** in the left sidebar
   - Click **New query** button

2. **Load the Policy Script**
   - Open the file: `supabase/storage/012_create_storage_rls_policies.sql`
   - Copy the entire contents

3. **Execute the Script**
   - Paste the SQL into the editor
   - Click **Run** (or press Ctrl/Cmd + Enter)
   - Wait for confirmation message

4. **Verify Success**
   - You should see: "Success. No rows returned"
   - Check the verification queries at the bottom of the script

---

## Step 3: Validate Configuration

1. **Run Validation Script**
   - In SQL Editor, click **New query**
   - Open: `supabase/storage/validate_012_storage_bucket.sql`
   - Copy and paste the contents
   - Click **Run**

2. **Review Results**
   - All tests should show ✓ PASS
   - If any test fails, see troubleshooting section below

---

## Expected Results

After successful setup, you should have:

✅ Storage bucket named "user-files"  
✅ Bucket is private (not public)  
✅ File size limit set to 50 MB  
✅ 5 RLS policies applied:
   - Users can upload own files
   - Users can read own files
   - Users can read permitted files
   - Users can delete own files
   - Admins can access all files

---

## Troubleshooting

### Bucket Creation Issues

**Problem**: Cannot create bucket  
**Solution**: Ensure you have admin access to the Supabase project

**Problem**: Bucket name already exists  
**Solution**: Use the existing bucket or delete it first

### Policy Application Issues

**Problem**: SQL script fails with "relation does not exist"  
**Solution**: Ensure database tables are created first (tasks 2 and 3)

**Problem**: Policies already exist  
**Solution**: Drop existing policies or skip if they're correct
