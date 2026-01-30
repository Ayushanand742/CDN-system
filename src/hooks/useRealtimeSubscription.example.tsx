/**
 * Example usage of useRealtimeSubscription hook
 * 
 * This file demonstrates various ways to use the real-time subscription hook
 * for different use cases.
 */

import React, { useState } from 'react';
import { useRealtimeSubscription } from './useRealtimeSubscription';
import type { ChatMessage } from '../types/database';
import type { RealtimePostgresChangesPayload } from '@supabase/supabase-js';

/**
 * Example 1: Basic chat message subscription
 * Listens for new chat messages and updates local state
 */
export function ChatMessagesExample() {
  const [messages, setMessages] = useState<ChatMessage[]>([]);

  const { status, error } = useRealtimeSubscription<ChatMessage>({
    table: 'chat_messages',
    event: 'INSERT',
    callback: (payload: RealtimePostgresChangesPayload<ChatMessage>) => {
      if (payload.new) {
        setMessages((prev) => [payload.new as ChatMessage, ...prev]);
      }
    },
    onStatusChange: (status) => {
      console.log('Chat subscription status:', status);
    },
  });

  return (
    <div>
      <div>Status: {status}</div>
      {error && <div>Error: {error.message}</div>}
      <div>
        {messages.map((msg) => (
          <div key={msg.id}>{msg.message_text}</div>
        ))}
      </div>
    </div>
  );
}

/**
 * Example 2: Filtered subscription for user-specific files
 * Only receives updates for files owned by a specific user
 */
export function UserFilesExample({ userId }: { userId: string }) {
  const [fileCount, setFileCount] = useState(0);

  const { status, error, reconnect } = useRealtimeSubscription({
    table: 'files',
    event: '*', // Listen to all events (INSERT, UPDATE, DELETE)
    filter: `owner_id=eq.${userId}`,
    callback: (payload) => {
      if (payload.eventType === 'INSERT') {
        setFileCount((prev) => prev + 1);
      } else if (payload.eventType === 'DELETE') {
        setFileCount((prev) => Math.max(0, prev - 1));
      }
    },
  });

  return (
    <div>
      <div>Connection: {status}</div>
      {error && (
        <div>
          <div>Error: {error.message}</div>
          <button onClick={reconnect}>Reconnect</button>
        </div>
      )}
      <div>Your files: {fileCount}</div>
    </div>
  );
}

/**
 * Example 3: Conditional subscription
 * Only subscribes when user is authenticated
 */
export function ConditionalSubscriptionExample({ isAuthenticated }: { isAuthenticated: boolean }) {
  const [notifications, setNotifications] = useState<string[]>([]);

  const { status } = useRealtimeSubscription({
    table: 'chat_messages',
    event: 'INSERT',
    callback: (payload) => {
      setNotifications((prev) => [...prev, `New message: ${payload.new?.message_text}`]);
    },
    enabled: isAuthenticated, // Only subscribe when authenticated
  });

  if (!isAuthenticated) {
    return <div>Please sign in to receive notifications</div>;
  }

  return (
    <div>
      <div>Status: {status}</div>
      <div>
        {notifications.map((notif, idx) => (
          <div key={idx}>{notif}</div>
        ))}
      </div>
    </div>
  );
}

/**
 * Example 4: Integration with React Query
 * Updates React Query cache when real-time events occur
 */
import { useQueryClient } from '@tanstack/react-query';

export function ReactQueryIntegrationExample() {
  const queryClient = useQueryClient();

  const { status, error } = useRealtimeSubscription<ChatMessage>({
    table: 'chat_messages',
    event: 'INSERT',
    callback: (payload) => {
      // Update React Query cache with new message
      queryClient.setQueryData<ChatMessage[]>(['chatMessages', 'list'], (old) => {
        if (!old) return [payload.new as ChatMessage];
        return [payload.new as ChatMessage, ...old];
      });

      // Or invalidate to refetch
      // queryClient.invalidateQueries({ queryKey: ['chatMessages'] });
    },
  });

  return (
    <div>
      <div>Real-time sync: {status}</div>
      {error && <div>Sync error: {error.message}</div>}
    </div>
  );
}

/**
 * Example 5: Multiple subscriptions
 * Subscribe to multiple tables simultaneously
 */
export function MultipleSubscriptionsExample() {
  const [chatStatus, setChatStatus] = useState<string>('disconnected');
  const [fileStatus, setFileStatus] = useState<string>('disconnected');

  // Subscribe to chat messages
  useRealtimeSubscription({
    table: 'chat_messages',
    event: 'INSERT',
    callback: (payload) => {
      console.log('New chat message:', payload.new);
    },
    onStatusChange: (status) => setChatStatus(status),
  });

  // Subscribe to file updates
  useRealtimeSubscription({
    table: 'files',
    event: '*',
    callback: (payload) => {
      console.log('File event:', payload.eventType, payload.new || payload.old);
    },
    onStatusChange: (status) => setFileStatus(status),
  });

  return (
    <div>
      <div>Chat: {chatStatus}</div>
      <div>Files: {fileStatus}</div>
    </div>
  );
}

/**
 * Example 6: Manual control with disconnect/reconnect
 * Provides UI controls for managing the subscription
 */
export function ManualControlExample() {
  const [isEnabled, setIsEnabled] = useState(true);

  const { status, error, reconnect, disconnect } = useRealtimeSubscription({
    table: 'chat_messages',
    event: 'INSERT',
    callback: (payload) => {
      console.log('New message:', payload.new);
    },
    enabled: isEnabled,
  });

  return (
    <div>
      <div>Status: {status}</div>
      {error && <div>Error: {error.message}</div>}
      
      <div>
        <button onClick={() => setIsEnabled(!isEnabled)}>
          {isEnabled ? 'Disable' : 'Enable'} Subscription
        </button>
        <button onClick={reconnect} disabled={status === 'connected'}>
          Reconnect
        </button>
        <button onClick={disconnect} disabled={status === 'disconnected'}>
          Disconnect
        </button>
      </div>
    </div>
  );
}

/**
 * Example 7: Status indicator component
 * Visual indicator for connection status
 */
export function ConnectionStatusIndicator({ status }: { status: 'connecting' | 'connected' | 'disconnected' }) {
  const statusColors = {
    connecting: 'yellow',
    connected: 'green',
    disconnected: 'red',
  };

  const statusLabels = {
    connecting: 'Connecting...',
    connected: 'Live',
    disconnected: 'Offline',
  };

  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
      <div
        style={{
          width: '8px',
          height: '8px',
          borderRadius: '50%',
          backgroundColor: statusColors[status],
        }}
      />
      <span>{statusLabels[status]}</span>
    </div>
  );
}
