/**
 * Database Rollback Script
 * 
 * This script provides functionality to rollback (truncate) tables in the Supabase database.
 * It can rollback specific tables or all tables, respecting foreign key constraints.
 * 
 * Usage: 
 *   npx tsx scripts/rollback.ts                    # Interactive mode
 *   npx tsx scripts/rollback.ts --all              # Rollback all tables
 *   npx tsx scripts/rollback.ts --tables=files,chat_messages  # Rollback specific tables
 *   npx tsx scripts/rollback.ts --delete-auth      # Also delete auth users
 * 
 * Requirements validated: 8.5
 */

import { createClient } from '@supabase/supabase-js';
import * as readline from 'readline';

// Load environment variables
const supabaseUrl = process.env.VITE_SUPABASE_URL;
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

// Validate environment variables
if (!supabaseUrl) {
  console.error('❌ Error: VITE_SUPABASE_URL environment variable is not set');
  process.exit(1);
}

if (!supabaseServiceKey) {
  console.error('❌ Error: SUPABASE_SERVICE_ROLE_KEY environment variable is not set');
  console.log('💡 Tip: You need the service role key (not the anon key) to rollback data');
  process.exit(1);
}

// Create Supabase client with service role key for admin operations
const supabase = createClient(supabaseUrl, supabaseServiceKey, {
  auth: {
    autoRefreshToken: false,
    persistSession: false,
  },
});

// Define table order for truncation (respecting foreign key constraints)
// Tables must be truncated in reverse dependency order
const TABLE_ORDER = [
  'security_logs',      // References users (nullable)
  'chat_messages',      // References users
  'file_permissions',   // References files and users
  'files',              // References users
  'users',              // No dependencies (but referenced by auth.users)
];

const ALL_TABLES = new Set(TABLE_ORDER);

interface RollbackOptions {
  tables: string[];
  deleteAuth: boolean;
  skipConfirmation: boolean;
}

/**
 * Parse command line arguments
 */
function parseArguments(): RollbackOptions {
  const args = process.argv.slice(2);
  const options: RollbackOptions = {
    tables: [],
    deleteAuth: false,
    skipConfirmation: false,
  };

  for (const arg of args) {
    if (arg === '--all') {
      options.tables = TABLE_ORDER;
    } else if (arg.startsWith('--tables=')) {
      const tableList = arg.substring('--tables='.length);
      options.tables = tableList.split(',').map(t => t.trim());
    } else if (arg === '--delete-auth') {
      options.deleteAuth = true;
    } else if (arg === '--yes' || arg === '-y') {
      options.skipConfirmation = true;
    } else if (arg === '--help' || arg === '-h') {
      printHelp();
      process.exit(0);
    } else {
      console.error(`❌ Unknown argument: ${arg}`);
      console.log('Use --help for usage information');
      process.exit(1);
    }
  }

  return options;
}

/**
 * Print help message
 */
function printHelp(): void {
  console.log(`
Database Rollback Script

Usage:
  npx tsx scripts/rollback.ts [options]

Options:
  --all                    Rollback all tables
  --tables=table1,table2   Rollback specific tables (comma-separated)
  --delete-auth            Also delete auth users (requires --all or users table)
  -y, --yes                Skip confirmation prompts
  -h, --help               Show this help message

Available tables:
  ${TABLE_ORDER.join(', ')}

Examples:
  npx tsx scripts/rollback.ts --all
  npx tsx scripts/rollback.ts --tables=files,chat_messages
  npx tsx scripts/rollback.ts --all --delete-auth
  npx tsx scripts/rollback.ts --all --yes

Notes:
  - Tables are truncated in the correct order to respect foreign key constraints
  - This operation is DESTRUCTIVE and cannot be undone
  - Always backup your data before running this script
  - Use --delete-auth carefully as it removes auth users permanently
`);
}

/**
 * Validate table names
 */
function validateTables(tables: string[]): { valid: boolean; errors: string[] } {
  const errors: string[] = [];

  for (const table of tables) {
    if (!ALL_TABLES.has(table)) {
      errors.push(`Unknown table: ${table}. Available tables: ${Array.from(ALL_TABLES).join(', ')}`);
    }
  }

  return {
    valid: errors.length === 0,
    errors,
  };
}

/**
 * Order tables for truncation (respecting dependencies)
 */
function orderTablesForTruncation(tables: string[]): string[] {
  // Filter TABLE_ORDER to only include requested tables
  return TABLE_ORDER.filter(table => tables.includes(table));
}

/**
 * Prompt user for confirmation
 */
async function promptConfirmation(message: string): Promise<boolean> {
  const rl = readline.createInterface({
    input: process.stdin,
    output: process.stdout,
  });

  return new Promise((resolve) => {
    rl.question(`${message} (yes/no): `, (answer) => {
      rl.close();
      resolve(answer.toLowerCase() === 'yes' || answer.toLowerCase() === 'y');
    });
  });
}

/**
 * Get row count for a table
 */
async function getRowCount(table: string): Promise<number> {
  const { count, error } = await supabase
    .from(table)
    .select('*', { count: 'exact', head: true });

  if (error) {
    console.warn(`⚠️  Could not get row count for ${table}: ${error.message}`);
    return 0;
  }

  return count || 0;
}

/**
 * Truncate a single table
 */
async function truncateTable(table: string): Promise<{ success: boolean; error?: string }> {
  try {
    // Use DELETE instead of TRUNCATE to respect RLS and triggers
    const { error } = await supabase
      .from(table)
      .delete()
      .neq('id', '00000000-0000-0000-0000-000000000000'); // Delete all rows (using impossible condition)

    if (error) {
      return { success: false, error: error.message };
    }

    return { success: true };
  } catch (error) {
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Unknown error',
    };
  }
}

/**
 * Delete all auth users
 */
async function deleteAuthUsers(): Promise<{ success: boolean; count: number; error?: string }> {
  try {
    // List all users
    const { data: { users }, error: listError } = await supabase.auth.admin.listUsers();

    if (listError) {
      return { success: false, count: 0, error: listError.message };
    }

    if (!users || users.length === 0) {
      return { success: true, count: 0 };
    }

    console.log(`   Found ${users.length} auth users to delete...`);

    let successCount = 0;
    let errorCount = 0;

    for (const user of users) {
      const { error: deleteError } = await supabase.auth.admin.deleteUser(user.id);
      
      if (deleteError) {
        console.error(`   ❌ Failed to delete auth user ${user.email}: ${deleteError.message}`);
        errorCount++;
      } else {
        successCount++;
      }
    }

    if (errorCount > 0) {
      return {
        success: false,
        count: successCount,
        error: `Failed to delete ${errorCount} auth users`,
      };
    }

    return { success: true, count: successCount };
  } catch (error) {
    return {
      success: false,
      count: 0,
      error: error instanceof Error ? error.message : 'Unknown error',
    };
  }
}

/**
 * Main rollback function
 */
async function rollback() {
  console.log('🔄 Database Rollback Script\n');
  console.log('⚠️  WARNING: This operation is DESTRUCTIVE and cannot be undone!');
  console.log('⚠️  Always backup your data before proceeding.\n');

  // Parse command line arguments
  const options = parseArguments();

  // Interactive mode if no tables specified
  if (options.tables.length === 0) {
    console.log('No tables specified. Running in interactive mode.\n');
    console.log('Available options:');
    console.log('  1. Rollback all tables');
    console.log('  2. Rollback specific tables');
    console.log('  3. Exit\n');

    const choice = await promptConfirmation('Enter your choice (1-3)');
    
    if (choice === false) {
      console.log('\n❌ Rollback cancelled.');
      process.exit(0);
    }

    // For simplicity in interactive mode, we'll just ask for confirmation
    const rollbackAll = await promptConfirmation('Do you want to rollback ALL tables?');
    
    if (rollbackAll) {
      options.tables = TABLE_ORDER;
    } else {
      console.log('\n💡 Use --tables=table1,table2 to specify tables');
      console.log('   Example: npx tsx scripts/rollback.ts --tables=files,chat_messages');
      process.exit(0);
    }
  }

  // Validate tables
  const validation = validateTables(options.tables);
  if (!validation.valid) {
    console.error('❌ Invalid table names:');
    validation.errors.forEach(error => console.error(`   - ${error}`));
    process.exit(1);
  }

  // Order tables for truncation
  const orderedTables = orderTablesForTruncation(options.tables);

  console.log('📋 Rollback Plan:');
  console.log(`   Tables to truncate: ${orderedTables.join(', ')}`);
  console.log(`   Delete auth users: ${options.deleteAuth ? 'Yes' : 'No'}`);
  console.log('');

  // Get row counts
  console.log('📊 Current row counts:');
  const rowCounts: Record<string, number> = {};
  
  for (const table of orderedTables) {
    const count = await getRowCount(table);
    rowCounts[table] = count;
    console.log(`   ${table}: ${count} rows`);
  }
  console.log('');

  // Confirmation prompt
  if (!options.skipConfirmation) {
    const totalRows = Object.values(rowCounts).reduce((sum, count) => sum + count, 0);
    console.log(`⚠️  You are about to delete ${totalRows} rows from ${orderedTables.length} table(s).`);
    
    if (options.deleteAuth) {
      console.log('⚠️  You will also delete ALL auth users.');
    }
    
    console.log('');
    const confirmed = await promptConfirmation('Are you sure you want to proceed?');
    
    if (!confirmed) {
      console.log('\n❌ Rollback cancelled.');
      process.exit(0);
    }
  }

  console.log('\n🗑️  Starting rollback process...\n');

  // Truncate tables
  let successCount = 0;
  let errorCount = 0;

  for (const table of orderedTables) {
    const rowCount = rowCounts[table];
    
    if (rowCount === 0) {
      console.log(`⏭️  Skipped: ${table} (already empty)`);
      successCount++;
      continue;
    }

    console.log(`🗑️  Truncating ${table} (${rowCount} rows)...`);
    
    const result = await truncateTable(table);
    
    if (result.success) {
      console.log(`   ✅ Successfully truncated ${table}`);
      successCount++;
    } else {
      console.error(`   ❌ Failed to truncate ${table}: ${result.error}`);
      errorCount++;
    }
  }

  // Delete auth users if requested
  if (options.deleteAuth) {
    console.log('\n🗑️  Deleting auth users...');
    
    const authResult = await deleteAuthUsers();
    
    if (authResult.success) {
      console.log(`   ✅ Successfully deleted ${authResult.count} auth users`);
    } else {
      console.error(`   ❌ Failed to delete auth users: ${authResult.error}`);
      if (authResult.count > 0) {
        console.log(`   ℹ️  Deleted ${authResult.count} users before error occurred`);
      }
      errorCount++;
    }
  }

  // Summary
  console.log('\n' + '='.repeat(50));
  console.log('📈 Rollback Summary:');
  console.log(`   ✅ Successfully truncated: ${successCount} tables`);
  console.log(`   ❌ Errors: ${errorCount} operations`);
  console.log('='.repeat(50));

  if (errorCount > 0) {
    console.log('\n⚠️  Some operations failed. Check the errors above.');
    console.log('💡 Tip: Some errors may be due to foreign key constraints.');
    console.log('   Try using --all to truncate all tables in the correct order.');
    process.exit(1);
  } else {
    console.log('\n🎉 Rollback completed successfully!');
    console.log('💡 Your database tables have been truncated.');
    
    if (options.deleteAuth) {
      console.log('💡 Auth users have been deleted.');
    }
  }
}

// Run the rollback script
rollback().catch((error) => {
  console.error('\n❌ Fatal error during rollback process:', error);
  process.exit(1);
});
