import { useEffect } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { useRealtimeSubscription } from './useRealtimeSubscription';
import { useChatMessages } from './useChatMessages';
import type { ChatMessage } from '../types/database';
import type { RealtimePostgresChangesPayload } from '@supabase/supabase-js';

/**
 * Options for configuring the real-time chat messages hook
 */
export interface UseChatMessagesRealtimeOptions {
  /**
   * Maximum number of messages to fetch initially
   * @default 100
   */
  limit?: number;

  /**
   * Whether the real-time subscription should be enabled
   * Set to false to temporarily disable real-time updates
   * @default true
   */
  enabled?: boolean;

  /**
   * Optional callback invoked when a new message is received
   * @param message - The new chat message
   */
  onNewMessage?: (message: ChatMessage) => void;
}

/**
 * Return type for the useChatMessagesRealtime hook
 */
export interface UseChatMessagesRealtimeReturn {
  /**
   * Array of chat messages (from React Query cache)
   */
  messages: ChatMessage[] | undefined;

  /**
   * Whether the initial data is loading
   */
  isLoading: boolean;

  /**
   * Error from fetching initial data
   */
  error: Error | null;

  /**
   * Connection status of the real-time subscription
   */
  connectionStatus: 'connecting' | 'connected' | 'disconnected';

  /**
   * Error from the real-time subscription
   */
  subscriptionError: Error | null;

  /**
   * Function to manually reconnect the subscription
   */
  reconnect: () => void;

  /**
   * Function to manually disconnect the subscription
   */
  disconnect: () => void;
}

/**
 * Custom hook for fetching chat messages with real-time updates
 *
 * This hook combines the useChatMessages hook (for initial data fetching and React Query caching)
 * with useRealtimeSubscription (for real-time updates). It provides:
 *
 * - Initial data snapshot from the database
 * - Real-time updates when new messages are inserted
 * - Automatic React Query cache updates on new messages
 * - Connection status tracking
 * - Automatic reconnection on connection drops
 *
 * The subscription respects Row Level Security (RLS) policies, so users will only receive
 * updates for messages they have permission to see.
 *
 * **Validates: Requirements 5.1, 5.2, 5.3, 5.5**
 *
 * @param options - Configuration options for the hook
 * @returns Object containing messages, loading state, connection status, and control functions
 *
 * @example
 * ```tsx
 * function ChatComponent() {
 *   const {
 *     messages,
 *     isLoading,
 *     error,
 *     connectionStatus,
 *     reconnect
 *   } = useChatMessagesRealtime({
 *     limit: 50,
 *     onNewMessage: (message) => {
 *       // Show notification for new message
 *       toast.info(`New message from ${message.sender_id}`);
 *     }
 *   });
 *
 *   if (isLoading) return <div>Loading messages...</div>;
 *   if (error) return <div>Error: {error.message}</div>;
 *
 *   return (
 *     <div>
 *       <ConnectionIndicator status={connectionStatus} />
 *       <MessageList messages={messages} />
 *       {connectionStatus === 'disconnected' && (
 *         <button onClick={reconnect}>Reconnect</button>
 *       )}
 *     </div>
 *   );
 * }
 * ```
 *
 * @example
 * ```tsx
 * // Disable real-time updates conditionally
 * function ChatComponent({ isActive }: { isActive: boolean }) {
 *   const { messages, connectionStatus } = useChatMessagesRealtime({
 *     enabled: isActive, // Only subscribe when chat is active
 *   });
 *
 *   return (
 *     <div>
 *       {connectionStatus === 'connected' && <LiveIndicator />}
 *       <MessageList messages={messages} />
 *     </div>
 *   );
 * }
 * ```
 */
export function useChatMessagesRealtime(
  options: UseChatMessagesRealtimeOptions = {}
): UseChatMessagesRealtimeReturn {
  const { limit = 100, enabled = true, onNewMessage } = options;

  const queryClient = useQueryClient();

  // Fetch initial data snapshot using the existing useChatMessages hook
  // This provides the initial data before streaming updates
  const {
    data: messages,
    isLoading,
    error,
  } = useChatMessages(limit);

  // Set up real-time subscription for INSERT events on chat_messages table
  const {
    status: connectionStatus,
    error: subscriptionError,
    reconnect,
    disconnect,
  } = useRealtimeSubscription<ChatMessage>({
    table: 'chat_messages',
    event: 'INSERT',
    enabled,
    callback: (payload: RealtimePostgresChangesPayload<ChatMessage>) => {
      // Extract the new message from the payload
      const newMessage = payload.new as ChatMessage;

      // Update React Query cache with the new message
      // This ensures the UI updates immediately without refetching
      queryClient.setQueriesData<ChatMessage[]>(
        { queryKey: ['chatMessages', 'list'] },
        (oldMessages) => {
          if (!oldMessages) {
            // If no cached data exists, return array with just the new message
            return [newMessage];
          }

          // Check if message already exists (to avoid duplicates from optimistic updates)
          const messageExists = oldMessages.some((msg) => msg.id === newMessage.id);
          if (messageExists) {
            return oldMessages;
          }

          // Add new message to the beginning of the array
          // Messages are typically ordered by sent_at descending (newest first)
          return [newMessage, ...oldMessages];
        }
      );

      // Call the optional callback if provided
      if (onNewMessage) {
        onNewMessage(newMessage);
      }
    },
  });

  // Log connection status changes for debugging
  useEffect(() => {
    if (connectionStatus === 'connected') {
      console.log('[useChatMessagesRealtime] Real-time subscription connected');
    } else if (connectionStatus === 'disconnected' && subscriptionError) {
      console.error('[useChatMessagesRealtime] Subscription error:', subscriptionError);
    }
  }, [connectionStatus, subscriptionError]);

  return {
    messages,
    isLoading,
    error,
    connectionStatus,
    subscriptionError,
    reconnect,
    disconnect,
  };
}
