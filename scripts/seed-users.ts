/**
 * User Seed Script
 * 
 * This script generates and seeds mock user data into the Supabase database.
 * It uses faker to generate realistic user data and handles conflicts gracefully.
 * 
 * Usage: npx tsx scripts/seed-users.ts
 * 
 * Requirements validated: 8.1, 8.3, 8.4
 */

import { faker } from '@faker-js/faker';
import { createClient } from '@supabase/supabase-js';
import type { UserInsert } from '../src/types/database';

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
  console.log('💡 Tip: You need the service role key (not the anon key) to seed data');
  process.exit(1);
}

// Create Supabase client with service role key for admin operations
const supabase = createClient(supabaseUrl, supabaseServiceKey, {
  auth: {
    autoRefreshToken: false,
    persistSession: false,
  },
});

/**
 * Validates user data before insertion
 */
function validateUserData(user: UserInsert): { valid: boolean; errors: string[] } {
  const errors: string[] = [];

  // Validate email format
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (!user.email || !emailRegex.test(user.email)) {
    errors.push(`Invalid email format: ${user.email}`);
  }

  // Validate full_name
  if (!user.full_name || user.full_name.trim().length === 0) {
    errors.push('Full name cannot be empty');
  }

  // Validate role
  if (user.role && !['admin', 'user'].includes(user.role)) {
    errors.push(`Invalid role: ${user.role}. Must be 'admin' or 'user'`);
  }

  // Validate id (UUID format)
  const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
  if (!user.id || !uuidRegex.test(user.id)) {
    errors.push(`Invalid UUID format for id: ${user.id}`);
  }

  return {
    valid: errors.length === 0,
    errors,
  };
}

/**
 * Generates a mock user with realistic data
 */
function generateMockUser(role: 'admin' | 'user' = 'user'): UserInsert {
  const firstName = faker.person.firstName();
  const lastName = faker.person.lastName();
  
  return {
    id: faker.string.uuid(),
    email: faker.internet.email({ firstName, lastName }).toLowerCase(),
    full_name: `${firstName} ${lastName}`,
    role,
  };
}

/**
 * Seeds users into the database
 */
async function seedUsers() {
  console.log('🌱 Starting user seed process...\n');

  // Generate mock users
  const adminCount = 2;
  const regularUserCount = 8;
  const totalUsers = adminCount + regularUserCount;

  console.log(`📊 Generating ${totalUsers} mock users:`);
  console.log(`   - ${adminCount} admin users`);
  console.log(`   - ${regularUserCount} regular users\n`);

  const users: UserInsert[] = [];

  // Generate admin users
  for (let i = 0; i < adminCount; i++) {
    users.push(generateMockUser('admin'));
  }

  // Generate regular users
  for (let i = 0; i < regularUserCount; i++) {
    users.push(generateMockUser('user'));
  }

  // Validate all users before insertion
  console.log('✅ Validating user data...');
  let validationErrors = 0;

  for (const user of users) {
    const validation = validateUserData(user);
    if (!validation.valid) {
      console.error(`❌ Validation failed for user ${user.email}:`);
      validation.errors.forEach(error => console.error(`   - ${error}`));
      validationErrors++;
    }
  }

  if (validationErrors > 0) {
    console.error(`\n❌ ${validationErrors} validation error(s) found. Aborting seed process.`);
    process.exit(1);
  }

  console.log('✅ All user data validated successfully\n');

  // Insert users into database
  console.log('💾 Inserting users into database...');
  
  let successCount = 0;
  let skipCount = 0;
  let errorCount = 0;

  for (const user of users) {
    try {
      // First, create the auth user
      const { data: authData, error: authError } = await supabase.auth.admin.createUser({
        email: user.email,
        email_confirm: true,
        user_metadata: {
          full_name: user.full_name,
        },
      });

      if (authError) {
        // Check if user already exists
        if (authError.message.includes('already registered') || authError.message.includes('already exists')) {
          console.log(`⏭️  Skipped: ${user.email} (already exists)`);
          skipCount++;
          continue;
        }
        throw authError;
      }

      // Then insert into users table with the auth user's ID
      const { error: dbError } = await supabase
        .from('users')
        .insert({
          id: authData.user.id,
          email: user.email,
          full_name: user.full_name,
          role: user.role || 'user',
        });

      if (dbError) {
        // Check if it's a conflict error
        if (dbError.code === '23505') { // Unique constraint violation
          console.log(`⏭️  Skipped: ${user.email} (already exists in database)`);
          skipCount++;
          continue;
        }
        throw dbError;
      }

      console.log(`✅ Created: ${user.email} (${user.role})`);
      successCount++;

    } catch (error) {
      console.error(`❌ Error creating user ${user.email}:`, error);
      errorCount++;
    }
  }

  // Summary
  console.log('\n' + '='.repeat(50));
  console.log('📈 Seed Summary:');
  console.log(`   ✅ Successfully created: ${successCount} users`);
  console.log(`   ⏭️  Skipped (already exist): ${skipCount} users`);
  console.log(`   ❌ Errors: ${errorCount} users`);
  console.log('='.repeat(50));

  if (errorCount > 0) {
    console.log('\n⚠️  Some users failed to seed. Check the errors above.');
    process.exit(1);
  } else {
    console.log('\n🎉 User seeding completed successfully!');
  }
}

// Run the seed script
seedUsers().catch((error) => {
  console.error('\n❌ Fatal error during seed process:', error);
  process.exit(1);
});
