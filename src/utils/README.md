# Utility Functions

This directory contains utility functions used throughout the application.

## Error Handler

The `errorHandler.ts` module provides centralized error handling for all Supabase operations.

### Features

- **User-Friendly Messages**: Converts technical Supabase errors into clear, actionable messages for users
- **Automatic Logging**: Logs all errors to the `security_logs` table with context information
- **Type Safety**: Handles PostgrestError, AuthError, StorageError, and generic errors
- **Session Management**: Automatically redirects users when sessions expire
- **Context Tracking**: Captures operation details, user IDs, and custom context for debugging

### Usage

#### Basic Usage

```typescript
import { handleSupabaseError } from '../utils/errorHandler';

const { data, error } = await supabase.from('users').select('*');

if (error) {
  const userError = handleSupabaseError(error);
  console.error(userError.message); // User-friendly message
  
  if (userError.redirect) {
    navigate(userError.redirect); // Handle session expiration
  }
}
```

#### With Context

```typescript
import { handleSupabaseError, getCurrentUserId } from '../utils/errorHandler';

const { data, error } = await supabase.from('files').insert(fileData);

if (error) {
  const userError = handleSupabaseError(error, {
    userId: await getCurrentUserId(),
    operation: 'create_file',
    resource: 'files',
    fileName: fileData.name,
  });
  
  // Error is automatically logged to security_logs
  toast.error(userError.message);
}
```

#### In React Components

```typescript
const [error, setError] = useState<string | null>(null);

const handleSubmit = async () => {
  try {
    const { data, error: queryError } = await supabase
      .from('users')
      .update(updates)
      .eq('id', userId);

    if (queryError) {
      const userError = handleSupabaseError(queryError, {
        userId,
        operation: 'update_user',
      });
      
      setError(userError.message);
      return;
    }
    
    // Success handling...
  } catch (err) {
    const userError = handleSupabaseError(err as Error);
    setError(userError.message);
  }
};
```

### Error Types Handled

#### Database Errors (PostgrestError)

- **PGRST116**: Permission denied (RLS policy violation)
- **23503**: Foreign key violation
- **23505**: Unique constraint violation
- **23514**: Check constraint violation
- **Connection errors**: Network failures

#### Authentication Errors (AuthError)

- Invalid credentials
- User already registered
- JWT expired (with automatic redirect)
- Invalid JWT
- Email not confirmed
- Weak password
- Rate limit exceeded

#### Storage Errors (StorageError)

- File size limit exceeded (50MB)
- Invalid file type
- File not found
- Permission denied
- Storage quota exceeded
- Upload failures

#### Generic Errors

- Network errors
- Timeout errors
- Unknown errors

### Error Logging

All errors are automatically logged to the `security_logs` table with:

- User ID (if available)
- Action type: `'error'`
- Error message and code
- Operation and resource context
- Timestamp
- Stack trace (in development mode)
- Custom context fields

### API Reference

#### `handleSupabaseError(error, context?)`

Handles Supabase errors and returns user-friendly messages.

**Parameters:**
- `error`: PostgrestError | AuthError | StorageError | Error - The error to handle
- `context`: ErrorContext (optional) - Additional context for logging
  - `userId`: string | null - ID of the user
  - `operation`: string - Operation being performed (e.g., 'create_file')
  - `resource`: string - Resource being accessed (e.g., 'files')
  - `ipAddress`: string | null - IP address of the request
  - Additional custom fields

**Returns:**
- `UserFacingError` object with:
  - `message`: string - User-friendly error message
  - `redirect`: string (optional) - URL to redirect to (for session expiration)

#### `getCurrentUserId()`

Helper function to get the current user's ID from the Supabase session.

**Returns:**
- `Promise<string | null>` - User ID or null if not authenticated

### Best Practices

1. **Always use handleSupabaseError** for Supabase operations
2. **Provide context** when available (userId, operation, resource)
3. **Check for redirects** and handle session expiration
4. **Display user-friendly messages** in the UI
5. **Don't expose technical details** to end users
6. **Let the handler log errors** - don't duplicate logging

### Examples

See `errorHandler.example.ts` for comprehensive usage examples including:
- Database queries
- Authentication flows
- File uploads
- React components
- Service layer functions
- Toast notifications
- React Query mutations

### Testing

The error handler is fully tested in `src/test/errorHandler.test.ts` with coverage for:
- All error types (PostgrestError, AuthError, StorageError)
- Error logging to security_logs
- Context handling
- User ID extraction
- Edge cases and error conditions

### Requirements Validated

This error handler validates:
- **Requirement 9.1**: Logs errors with context information
- **Requirement 9.2**: Displays user-friendly error messages
