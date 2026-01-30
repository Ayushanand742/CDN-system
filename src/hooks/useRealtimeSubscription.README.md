# useRealtimeSubscription Hook

A React hook for subscribing to real-time database changes in Supabase with automatic reconnection and connection status tracking.

## Features

- ✅ **Connection Status Tracking**: Monitor connection state (connecting, connected, disconnected)
- ✅ **Automatic Reconnection**: Handles connection drops with exponential backoff
- ✅ **RLS Policy Compliance**: Respects Row Level Security policies
- ✅ **Event Filtering**: Subscribe to specific events (INSERT, UPDATE, DELETE, or all)
- ✅ **Column Filtering**: Filter events by column values
- ✅ **Manual Control**: Reconnect or disconnect on demand
- ✅ **TypeScript Support**: Full type safety with generics
- ✅ **Cleanup on Unmount**: Automatic subscription cleanup

## Installation

The hook is already included in the project. It uses `@supabase/supabase-js` which should be installed:

```bash
npm install @supabase/supabase-js
```

## Basic Usage

```tsx
import { useRealtimeSubscription } from './hooks/useRealtimeSubscription';

function ChatComponent() {
  const { status, error } = useRealtimeSubscription({
    table: 'chat_messages',
    event: 'INSERT',
    callback: (payload) => {
      console.log('New message:', payload.new);
      // Update your state or React Query cache here
    },
  });

  return (
    <div>
      <div>Status: {status}</div>
      {error && <div>Error: {error.message}</div>}
    </div>
  );
}
```

## API Reference

### Parameters

The hook accepts a single options object with the following properties:

| Property | Type | Required | Description |
|----------|------|----------|-------------|
| `table` | `string` | Yes | The database table to subscribe to |
| `event` | `'INSERT' \| 'UPDATE' \| 'DELETE' \| '*'` | Yes | The type of database event to listen for |
| `callback` | `(payload) => void` | Yes | Function called when a matching event occurs |
| `filter` | `string` | No | Optional filter (e.g., `"owner_id=eq.123"`) |
| `onStatusChange` | `(status) => void` | No | Callback invoked when connection status changes |
| `enabled` | `boolean` | No | Whether subscription is enabled (default: `true`) |

### Return Value

The hook returns an object with the following properties:

| Property | Type | Description |
|----------|------|-------------|
| `status` | `'connecting' \| 'connected' \| 'disconnected'` | Current connection status |
| `error` | `Error \| null` | Error object if subscription failed |
| `reconnect` | `() => void` | Function to manually reconnect |
| `disconnect` | `() => void` | Function to manually disconnect |

## Examples

### Listen to All Events

```tsx
useRealtimeSubscription({
  table: 'files',
  event: '*', // Listen to INSERT, UPDATE, and DELETE
  callback: (payload) => {
    switch (payload.eventType) {
      case 'INSERT':
        console.log('New file:', payload.new);
        break;
      case 'UPDATE':
        console.log('Updated file:', payload.new);
        break;
      case 'DELETE':
        console.log('Deleted file:', payload.old);
        break;
    }
  },
});
```

### Filter by Column Value

```tsx
useRealtimeSubscription({
  table: 'files',
  event: 'INSERT',
  filter: `owner_id=eq.${userId}`, // Only files owned by this user
  callback: (payload) => {
    console.log('Your new file:', payload.new);
  },
});
```

### Integration with React Query

```tsx
import { useQueryClient } from '@tanstack/react-query';

function Component() {
  const queryClient = useQueryClient();

  useRealtimeSubscription({
    table: 'chat_messages',
    event: 'INSERT',
    callback: (payload) => {
      // Update React Query cache
      queryClient.setQueryData(['chatMessages'], (old) => {
        return [payload.new, ...old];
      });
    },
  });
}
```

### Conditional Subscription

```tsx
function Component({ isAuthenticated }) {
  useRealtimeSubscription({
    table: 'chat_messages',
    event: 'INSERT',
    callback: (payload) => {
      console.log('New message:', payload.new);
    },
    enabled: isAuthenticated, // Only subscribe when authenticated
  });
}
```

### Manual Reconnection

```tsx
function Component() {
  const { status, error, reconnect } = useRealtimeSubscription({
    table: 'chat_messages',
    event: 'INSERT',
    callback: (payload) => {
      console.log('New message:', payload.new);
    },
  });

  if (error) {
    return (
      <div>
        <div>Connection error: {error.message}</div>
        <button onClick={reconnect}>Retry Connection</button>
      </div>
    );
  }

  return <div>Status: {status}</div>;
}
```

### Status Change Notifications

```tsx
useRealtimeSubscription({
  table: 'chat_messages',
  event: 'INSERT',
  callback: (payload) => {
    console.log('New message:', payload.new);
  },
  onStatusChange: (status) => {
    if (status === 'connected') {
      toast.success('Connected to real-time updates');
    } else if (status === 'disconnected') {
      toast.error('Lost connection to real-time updates');
    }
  },
});
```

## Connection Management

### Automatic Reconnection

The hook automatically attempts to reconnect when the connection drops:

- Uses exponential backoff (1s, 2s, 4s, 8s, 16s, 30s max)
- Maximum 5 reconnection attempts
- Resets attempt counter on successful connection
- Manual reconnect resets the attempt counter

### Connection States

1. **connecting**: Initial state or attempting to connect
2. **connected**: Successfully subscribed and receiving events
3. **disconnected**: Connection lost or subscription disabled

## Row Level Security (RLS)

The subscription respects Supabase Row Level Security policies. Users will only receive updates for records they have permission to access.

Example: If a user can only read their own files, they will only receive real-time updates for their files, even if subscribed to all file events.

## Performance Considerations

- Each subscription creates a separate WebSocket channel
- Multiple subscriptions to the same table with different filters create separate channels
- Consider using a single subscription with event filtering in the callback for better performance
- The hook automatically cleans up subscriptions on component unmount

## Error Handling

The hook handles various error scenarios:

- **Channel errors**: Sets error state and attempts reconnection
- **Timeouts**: Sets error state and attempts reconnection
- **Max reconnection attempts**: Sets error with message "Maximum reconnection attempts reached"
- **Subscription errors**: Catches and sets error state

## TypeScript Support

The hook supports TypeScript generics for type-safe payloads:

```tsx
import type { ChatMessage } from '../types/database';

useRealtimeSubscription<ChatMessage>({
  table: 'chat_messages',
  event: 'INSERT',
  callback: (payload) => {
    // payload.new is typed as ChatMessage
    const message: ChatMessage = payload.new;
  },
});
```

## Testing

The hook includes comprehensive unit tests covering:

- Connection status tracking
- Event handling
- Automatic reconnection with exponential backoff
- Manual reconnect/disconnect
- Cleanup on unmount
- Filter configuration
- Conditional subscription (enabled prop)
- Status change callbacks

Run tests with:

```bash
npm test -- useRealtimeSubscription.test.ts
```

## Requirements Validation

This hook validates the following requirements from the Supabase Backend Integration spec:

- **Requirement 5.4**: Handle automatic reconnection on connection drops ✅
- **Requirement 5.3**: Real-time subscription filters messages based on RLS policies ✅
- Connection status tracking for UI feedback ✅
- Cleanup on component unmount ✅

## Related Hooks

- `useChatMessagesRealtime`: Higher-level hook for chat messages using this hook
- `useFiles`: File management with React Query
- `useUsers`: User management with React Query

## Troubleshooting

### Subscription not receiving events

1. Check that RLS policies allow the user to read the records
2. Verify the table name is correct
3. Ensure the Supabase client is properly configured
4. Check browser console for WebSocket errors

### Connection keeps dropping

1. Check network connectivity
2. Verify Supabase project is active
3. Check for rate limiting or quota issues
4. Review browser console for specific error messages

### Events not filtered correctly

1. Verify filter syntax: `"column=eq.value"` or `"column=in.(value1,value2)"`
2. Check that the column exists in the table
3. Ensure the filter value matches the data type

## License

This hook is part of the Supabase Backend Integration project.
