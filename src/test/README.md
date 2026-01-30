# Supabase Backend Integration Tests

This directory contains property-based tests for the Supabase backend integration feature.

## Prerequisites

Before running the tests, you need to install the required dependencies:

```bash
npm install --save-dev vitest @vitest/ui fast-check @types/fast-check
```

## Test Configuration

The tests are configured in `vite.config.ts` with the following settings:
- Test environment: jsdom
- Test timeout: 180 seconds (3 minutes) for property tests
- Setup file: `src/test/setup.ts`

## Running Tests

### Run all tests in watch mode
```bash
npm test
```

### Run tests once (CI mode)
```bash
npm run test:run
```

### Run tests with UI
```bash
npm run test:ui
```

### Run specific test file
```bash
npx vitest src/test/auth.property.test.ts
```

## Test Structure

### Property-Based Tests

Property-based tests verify universal properties that should hold true across all valid inputs using randomized test data generation with fast-check.

Each property test:
- Runs 100 iterations with randomized inputs
- Tests a specific correctness property from the design document
- Validates one or more requirements from the requirements document
- Includes proper cleanup to avoid test pollution

### Test Files

- `auth.property.test.ts` - Property tests for authentication functionality
  - Property 2: User Sign-Up Creates Database Record
  - Property 3: Sign-In Establishes Session

## Environment Variables

The tests require the following environment variables to be set in your `.env` file:

```
VITE_SUPABASE_URL=your_supabase_project_url
VITE_SUPABASE_ANON_KEY=your_supabase_anon_key
```

## Test Database

**Important:** Use a separate Supabase test project for running tests, not your production database.

The tests will:
- Create test users during execution
- Attempt to clean up test data after each test
- May leave some test data if cleanup fails

## Troubleshooting

### Rate Limiting

If you encounter rate limiting errors from Supabase:
- The tests are designed to skip iterations that hit rate limits
- Consider reducing the number of test runs temporarily
- Wait a few minutes between test runs

### Cleanup Issues

If test users are not being cleaned up properly:
- The cleanup function requires admin privileges to delete auth users
- You may need to manually clean up test users from the Supabase dashboard
- Consider using a service role key for test cleanup (not recommended for production)

### Timeout Errors

If tests timeout:
- Property tests have a 3-minute timeout by default
- Network latency to Supabase can affect test duration
- Consider increasing the timeout in the test configuration

## Writing New Tests

When adding new property tests:

1. Follow the existing test structure
2. Use the provided arbitraries for generating test data
3. Include proper cleanup in the `afterEach` hook
4. Document the property being tested with a comment
5. Reference the design document property number
6. Validate specific requirements from the requirements document
7. Run at least 100 iterations for property tests

Example:

```typescript
/**
 * Feature: supabase-backend-integration, Property X: Property Name
 * 
 * **Validates: Requirements X.X**
 * 
 * Property: Description of the property being tested
 */
it('should verify property for any valid input', async () => {
  await fc.assert(
    fc.asyncProperty(
      // arbitraries here
      async (input) => {
        // test implementation
      }
    ),
    { numRuns: 100 }
  );
}, 180000);
```

## Additional Resources

- [Vitest Documentation](https://vitest.dev/)
- [fast-check Documentation](https://fast-check.dev/)
- [Supabase Testing Guide](https://supabase.com/docs/guides/testing)
