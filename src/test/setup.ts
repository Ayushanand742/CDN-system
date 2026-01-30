/**
 * Vitest setup file for Supabase Backend Integration tests
 * 
 * This file is executed before running tests to set up the test environment.
 */

import { beforeAll, afterAll } from 'vitest';

// Setup before all tests
beforeAll(() => {
  // Ensure environment variables are loaded
  if (!import.meta.env.VITE_SUPABASE_URL || !import.meta.env.VITE_SUPABASE_ANON_KEY) {
    console.warn(
      'Warning: VITE_SUPABASE_URL or VITE_SUPABASE_ANON_KEY not found in environment variables. ' +
      'Tests may fail if Supabase is not properly configured.'
    );
  }
});

// Cleanup after all tests
afterAll(() => {
  // Any global cleanup can go here
});
