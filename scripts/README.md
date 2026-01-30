# Database Seed Scripts

This directory contains scripts for seeding the Supabase database with mock data for development and testing purposes.

## Prerequisites

Before running any seed scripts, ensure you have:

1. **Environment Variables**: Create a `.env` file in the project root with:
   ```env
   VITE_SUPABASE_URL=your_supabase_project_url
   VITE_SUPABASE_ANON_KEY=your_supabase_anon_key
   SUPABASE_SERVICE_ROLE_KEY=your_supabase_service_role_key
   ```

2. **Service Role Key**: The seed scripts require the Supabase service role key (not the anon key) to bypass Row Level Security policies. You can find this in your Supabase project settings under API.

   ⚠️ **Security Warning**: Never commit the service role key to version control. Keep it in your `.env` file which should be in `.gitignore`.

## Available Scripts

### User Seed Script

Seeds the database with mock user data including both admin and regular users.

**Run the script:**
```bash
npm run seed:users
```

**What it does:**
- Generates 10 mock users (2 admins, 8 regular users)
- Uses faker to create realistic user data (names, emails)
- Validates all data before insertion
- Creates both auth users and database records
- Handles conflicts gracefully if users already exist
- Provides detailed console output about the seeding process

**Features:**
- ✅ Data validation before insertion
- ✅ Conflict handling (skips existing users)
- ✅ Detailed logging and error reporting
- ✅ Creates both auth users and database records
- ✅ Generates realistic data using faker

**Example output:**
```
🌱 Starting user seed process...

📊 Generating 10 mock users:
   - 2 admin users
   - 8 regular users

✅ Validating user data...
✅ All user data validated successfully

💾 Inserting users into database...
✅ Created: john.doe@example.com (admin)
✅ Created: jane.smith@example.com (admin)
✅ Created: bob.johnson@example.com (user)
⏭️  Skipped: alice.williams@example.com (already exists)
...

==================================================
📈 Seed Summary:
   ✅ Successfully created: 9 users
   ⏭️  Skipped (already exist): 1 users
   ❌ Errors: 0 users
==================================================

🎉 User seeding completed successfully!
```

## Troubleshooting

### Error: VITE_SUPABASE_URL environment variable is not set
Make sure you have a `.env` file in the project root with the required environment variables.

### Error: SUPABASE_SERVICE_ROLE_KEY environment variable is not set
You need to add the service role key to your `.env` file. Find it in your Supabase project settings under API → Project API keys → service_role.

### Error: User already exists
This is normal behavior. The script will skip users that already exist and continue with the rest.

### Error: Invalid email format
Check that the faker library is generating valid email addresses. This should not happen under normal circumstances.

## Development

To modify the seed scripts:

1. Edit the TypeScript files in this directory
2. The scripts use the same types from `src/types/database.ts`
3. Test your changes by running the script
4. Check the Supabase dashboard to verify the data was inserted correctly

### File Metadata Seed Script

Seeds the database with mock file metadata records for existing users.

**Run the script:**
```bash
npm run seed:files
```

**Prerequisites:**
- Users must already exist in the database (run `npm run seed:users` first)

**What it does:**
- Fetches all existing users from the database
- Generates 5 mock file metadata records per user
- Uses faker to create realistic file data (names, sizes, MIME types)
- Validates all data before insertion
- Handles conflicts gracefully if files already exist
- Provides detailed console output about the seeding process

**Important Notes:**
- ⚠️ This script only creates file metadata records in the database
- ⚠️ It does NOT create actual files in Supabase Storage
- The storage_path follows the pattern: `{userId}/{fileId}/{filename}`

**Features:**
- ✅ Data validation before insertion
- ✅ Conflict handling (skips existing files)
- ✅ Foreign key validation (ensures owners exist)
- ✅ Detailed logging and error reporting
- ✅ Generates realistic file data with various types (PDF, DOCX, images, etc.)
- ✅ File sizes between 1KB and 10MB for realistic data

**Example output:**
```
🌱 Starting file metadata seed process...

👥 Fetching existing users from database...
✅ Found 10 users in database

📊 Generating 50 mock file records:
   - 5 files per user
   - 10 users

✅ Validating file metadata...
✅ All file metadata validated successfully

💾 Inserting file metadata into database...
⚠️  Note: This only creates metadata records, not actual files in storage

✅ Created: report.pdf (2.45 MB, owner: a1b2c3d4...)
✅ Created: presentation.pptx (5.12 MB, owner: a1b2c3d4...)
✅ Created: data.xlsx (1.23 MB, owner: e5f6g7h8...)
⏭️  Skipped: document.docx (storage path already exists)
...

==================================================
📈 Seed Summary:
   ✅ Successfully created: 48 files
   ⏭️  Skipped (already exist): 2 files
   ❌ Errors: 0 files
==================================================

🎉 File metadata seeding completed successfully!

💡 Remember: This script only created metadata records.
   No actual files were uploaded to Supabase Storage.
```

### Rollback Script

Provides functionality to rollback (truncate) tables in the Supabase database. This is useful for cleaning up test data or resetting the database to a clean state.

**Run the script:**
```bash
# Interactive mode (prompts for confirmation)
npx tsx scripts/rollback.ts

# Rollback all tables
npx tsx scripts/rollback.ts --all

# Rollback specific tables
npx tsx scripts/rollback.ts --tables=files,chat_messages

# Rollback all tables and delete auth users
npx tsx scripts/rollback.ts --all --delete-auth

# Skip confirmation prompts (use with caution!)
npx tsx scripts/rollback.ts --all --yes
```

**What it does:**
- Truncates (deletes all rows from) specified database tables
- Respects foreign key constraints by truncating tables in the correct order
- Optionally deletes auth users from Supabase Auth
- Shows row counts before deletion
- Provides detailed console output about the rollback process
- Requires explicit confirmation before destructive operations

**Table Truncation Order:**
The script truncates tables in this order to respect foreign key constraints:
1. `security_logs` (references users, nullable)
2. `chat_messages` (references users)
3. `file_permissions` (references files and users)
4. `files` (references users)
5. `users` (no dependencies)

**Features:**
- ✅ Interactive mode with confirmation prompts
- ✅ Command-line options for automation
- ✅ Table name validation
- ✅ Row count display before deletion
- ✅ Respects foreign key constraints
- ✅ Optional auth user deletion
- ✅ Detailed logging and error reporting
- ✅ Safety features to prevent accidental data loss

**Example output:**
```
🔄 Database Rollback Script

⚠️  WARNING: This operation is DESTRUCTIVE and cannot be undone!
⚠️  Always backup your data before proceeding.

📋 Rollback Plan:
   Tables to truncate: security_logs, chat_messages, file_permissions, files, users
   Delete auth users: No

📊 Current row counts:
   security_logs: 150 rows
   chat_messages: 45 rows
   file_permissions: 20 rows
   files: 50 rows
   users: 10 rows

⚠️  You are about to delete 275 rows from 5 table(s).

Are you sure you want to proceed? (yes/no): yes

🗑️  Starting rollback process...

🗑️  Truncating security_logs (150 rows)...
   ✅ Successfully truncated security_logs
🗑️  Truncating chat_messages (45 rows)...
   ✅ Successfully truncated chat_messages
🗑️  Truncating file_permissions (20 rows)...
   ✅ Successfully truncated file_permissions
🗑️  Truncating files (50 rows)...
   ✅ Successfully truncated files
🗑️  Truncating users (10 rows)...
   ✅ Successfully truncated users

==================================================
📈 Rollback Summary:
   ✅ Successfully truncated: 5 tables
   ❌ Errors: 0 operations
==================================================

🎉 Rollback completed successfully!
💡 Your database tables have been truncated.
```

**Command-line Options:**
- `--all` - Rollback all tables
- `--tables=table1,table2` - Rollback specific tables (comma-separated)
- `--delete-auth` - Also delete auth users (requires `--all` or users table)
- `-y, --yes` - Skip confirmation prompts
- `-h, --help` - Show help message

**Important Notes:**
- ⚠️ This operation is DESTRUCTIVE and cannot be undone
- ⚠️ Always backup your data before running this script
- ⚠️ Use `--delete-auth` carefully as it removes auth users permanently
- ⚠️ The script requires the service role key (not the anon key)
- ⚠️ Tables are truncated in the correct order to respect foreign key constraints

**Safety Features:**
1. **Confirmation Prompts**: Requires explicit "yes" confirmation before proceeding
2. **Row Count Display**: Shows how many rows will be deleted before proceeding
3. **Table Validation**: Validates table names before attempting deletion
4. **Dependency Ordering**: Truncates tables in the correct order to avoid foreign key errors
5. **Skip Empty Tables**: Automatically skips tables that are already empty
6. **Detailed Error Reporting**: Shows which operations succeeded and which failed
