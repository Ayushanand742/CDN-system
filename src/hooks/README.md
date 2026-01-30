# React Hooks for Supabase Integration

This directory contains custom React hooks that wrap Supabase database operations with React Query for efficient data fetching, caching, and state management.

## Available Hooks

### useUsers.ts

Hooks for managing user data from the Supabase `users` table.

#### `useUsers(page?, pageSize?)`

Fetches a paginated list of users.

**Parameters:**
- `page` (number, optional): Page number (0-indexed). Default: 0
- `pageSize` (number, optional): Number of records per page. Default: 50

**Returns:** `UseQueryResult<User[], Error>`

**Features:**
- Automatic caching (5 minutes stale time)
- Loading and error states
- Automatic refetching on window focus
- Pagination support

**Example:**
```tsx
function UserList() {
  const { data: users, isLoading, error } = useUsers(0, 50);

  if (isLoading) return <div>Loading users...</div>;
  if (error) return <div>Error: {error.message}</div>;

  return (
    <ul>
      {users?.map(user => (
        <li key={user.id}>{user.full_name} ({user.email})</li>
      ))}
    </ul>
  );
}
```

#### `useUser(id)`

Fetches a single user by ID.

**Parameters:**
- `id` (string): User ID

**Returns:** `UseQueryResult<User | null, Error>`

**Features:**
- Only fetches when ID is provided (enabled: !!id)
- Automatic caching
- Returns null if user not found

**Example:**
```tsx
function UserProfile({ userId }: { userId: string }) {
  const { data: user, isLoading, error } = useUser(userId);

  if (isLoading) return <div>Loading...</div>;
  if (error) return <div>Error: {error.message}</div>;
  if (!user) return <div>User not found</div>;

  return (
    <div>
      <h2>{user.full_name}</h2>
      <p>{user.email}</p>
      <p>Role: {user.role}</p>
    </div>
  );
}
```

#### `useUpdateUser()`

Mutation hook for updating user information.

**Returns:** `UseMutationResult<User, Error, { id: string; updates: UserUpdate }>`

**Features:**
- Automatically invalidates user list queries on success
- Updates specific user cache
- Error handling
- Optimistic updates support

**Example:**
```tsx
function UpdateUserRole({ userId }: { userId: string }) {
  const updateUser = useUpdateUser();

  const handleMakeAdmin = async () => {
    try {
      await updateUser.mutateAsync({
        id: userId,
        updates: { role: 'admin' }
      });
      toast.success('User role updated successfully');
    } catch (error) {
      toast.error('Failed to update user role');
    }
  };

  return (
    <button 
      onClick={handleMakeAdmin}
      disabled={updateUser.isPending}
    >
      {updateUser.isPending ? 'Updating...' : 'Make Admin'}
    </button>
  );
}
```

## Query Key Structure

The hooks use a hierarchical query key structure for efficient cache management:

```typescript
['users']                    // All user-related queries
['users', 'list']            // All user list queries
['users', 'list', page]      // Specific page of users
['users', 'detail']          // All individual user queries
['users', 'detail', id]      // Specific user by ID
```

This structure allows for:
- Targeted cache invalidation
- Efficient refetching
- Proper cache isolation

## Caching Configuration

- **Stale Time**: 5 minutes - Data is considered fresh for 5 minutes
- **GC Time**: 10 minutes - Unused data is garbage collected after 10 minutes
- **Refetch on Window Focus**: Enabled - Ensures data is fresh when user returns
- **Refetch on Mount**: Disabled - Uses cached data if fresh
- **Refetch on Reconnect**: Enabled - Updates data after network reconnection

## Error Handling

All hooks include built-in error handling:

1. Errors are logged to console
2. Error state is available via `error` property
3. Loading states prevent UI flickering
4. Mutations include error callbacks

## Testing

Unit tests are provided in `src/test/useUsers.test.ts` covering:

- Successful data fetching
- Error handling
- Pagination
- Cache invalidation
- Mutation success and failure

## Requirements Validation

These hooks satisfy the following requirements:

- **Requirement 6.5**: Components fetch data from Supabase
- **Requirement 6.6**: Loading states while data is being fetched
- **Requirement 6.7**: Error handling and display
- **Requirement 10.2**: React Query caching for frequently accessed data

## Dependencies

- `@tanstack/react-query` - Data fetching and caching
- `../services/database` - Database service layer
- `../types/database` - TypeScript type definitions

## Next Steps

To use these hooks in your application:

1. Ensure React Query is installed: `npm install @tanstack/react-query`
2. Ensure the QueryClientProvider is set up in your app (already done in `src/main.tsx`)
3. Import and use the hooks in your components
4. Handle loading and error states appropriately
5. Consider implementing optimistic updates for better UX
