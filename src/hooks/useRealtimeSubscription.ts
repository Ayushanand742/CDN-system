import { useEffect, useRef, useState } from 'react';
import { supabase } from '../lib/supabase';
import type { RealtimeChannel, RealtimePostgresChangesPayload } from '@supabase/supabase-js';

/**
 * Connection status for real-time subscription
 */
export type ConnectionStatus = 'connecting' | 'connected' | 'disconnected';

/**
 * Supabase real-time event types
 */
export type RealtimeEvent = 'INSERT' | 'UPDATE' | 'DELETE' | '*';

/**
 * Options for configuring a real-time subscription
 */
export interface UseRealtimeSubscriptionOptions<T = any> {
  /**
   * The database table to subscribe to
   */
  table: string;

  /**
   * The type of database event to listen for
   * - 'INSERT': New records
   * - 'UPDATE': Modified records
   * - 'DELETE': Deleted records
   * - '*': All events
   */
  event: RealtimeEvent;

  /**
   * Optional filter to apply to the subscription
   * Format: "column=eq.value" or "column=in.(value1,value2)"
   * Example: "sender_id=eq.123" or "status=in.(active,pending)"
   */
  filter?: string;

  /**
   * Callback function invoked when a matching event occurs
   * @param payload - The event payload containing old and new record data
   */
  callback: (payload: RealtimePostgresChangesPayload<T>) => void;

  /**
   * Optional callback invoked when subscription status changes
   * @param status - The new connection status
   */
  onStatusChange?: (status: ConnectionStatus) => void;

  /**
   * Whether the subscription should be enabled
   * Set to false to temporarily disable the subscription
   * @default true
   */
  enabled?: boolean;
}

/**
 * Return type for the useRealtimeSubscription hook
 */
export interface UseRealtimeSubscriptionReturn {
  /**
   * Current connection status of the subscription
   */
  status: ConnectionStatus;

  /**
   * Error object if subscription failed, null otherwise
   */
  error: Error | null;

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
 * Custom hook for subscribing to real-time database changes in Supabase
 *
 * This hook manages a real-time subscription to a Supabase table, handling:
 * - Connection status tracking (connecting, connected, disconnected)
 * - Automatic reconnection on connection drops
 * - Cleanup on component unmount
 * - Optional filtering of events
 *
 * The subscription respects Row Level Security (RLS) policies, so users will
 * only receive updates for records they have permission to access.
 *
 * @template T - The type of the database record
 * @param options - Configuration options for the subscription
 * @returns Object containing connection status, error state, and control functions
 *
 * @example
 * ```tsx
 * // Subscribe to new chat messages
 * const { status, error } = useRealtimeSubscription({
 *   table: 'chat_messages',
 *   event: 'INSERT',
 *   callback: (payload) => {
 *     console.log('New message:', payload.new);
 *     // Update local state or React Query cache
 *   },
 *   onStatusChange: (status) => {
 *     console.log('Connection status:', status);
 *   }
 * });
 *
 * if (status === 'disconnected' && error) {
 *   return <div>Connection error: {error.message}</div>;
 * }
 * ```
 *
 * @example
 * ```tsx
 * // Subscribe to file updates for a specific user
 * const { status, reconnect } = useRealtimeSubscription({
 *   table: 'files',
 *   event: '*',
 *   filter: `owner_id=eq.${userId}`,
 *   callback: (payload) => {
 *     if (payload.eventType === 'INSERT') {
 *       console.log('New file:', payload.new);
 *     } else if (payload.eventType === 'UPDATE') {
 *       console.log('Updated file:', payload.new);
 *     } else if (payload.eventType === 'DELETE') {
 *       console.log('Deleted file:', payload.old);
 *     }
 *   }
 * });
 *
 * // Manually reconnect if needed
 * <button onClick={reconnect}>Reconnect</button>
 * ```
 */
export function useRealtimeSubscription<T = any>(
  options: UseRealtimeSubscriptionOptions<T>
): UseRealtimeSubscriptionReturn {
  const { table, event, filter, callback, onStatusChange, enabled = true } = options;

  const [status, setStatus] = useState<ConnectionStatus>('connecting');
  const [error, setError] = useState<Error | null>(null);

  // Use refs to store the channel and callback to avoid recreating subscription
  const channelRef = useRef<RealtimeChannel | null>(null);
  const callbackRef = useRef(callback);
  const reconnectTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const reconnectAttemptsRef = useRef(0);

  // Maximum number of reconnection attempts before giving up
  const MAX_RECONNECT_ATTEMPTS = 5;
  // Base delay for exponential backoff (in milliseconds)
  const BASE_RECONNECT_DELAY = 1000;

  // Update callback ref when callback changes
  useEffect(() => {
    callbackRef.current = callback;
  }, [callback]);

  // Update status and notify via callback
  const updateStatus = (newStatus: ConnectionStatus) => {
    setStatus(newStatus);
    onStatusChange?.(newStatus);
  };

  // Calculate reconnection delay with exponential backoff
  const getReconnectDelay = (attempt: number): number => {
    return Math.min(BASE_RECONNECT_DELAY * Math.pow(2, attempt), 30000); // Max 30 seconds
  };

  // Cleanup function to remove subscription
  const cleanup = () => {
    if (reconnectTimeoutRef.current) {
      clearTimeout(reconnectTimeoutRef.current);
      reconnectTimeoutRef.current = null;
    }

    if (channelRef.current) {
      supabase.removeChannel(channelRef.current);
      channelRef.current = null;
    }
  };

  // Function to establish subscription
  const subscribe = () => {
    // Clear any existing subscription
    cleanup();

    // Reset error state
    setError(null);
    updateStatus('connecting');

    try {
      // Create a unique channel name based on table, event, and filter
      const channelName = `realtime:${table}:${event}${filter ? `:${filter}` : ''}`;

      // Create the channel
      const channel = supabase.channel(channelName);

      // Configure the postgres changes subscription
      let subscription = channel.on(
        'postgres_changes',
        {
          event,
          schema: 'public',
          table,
          ...(filter && { filter }),
        },
        (payload: RealtimePostgresChangesPayload<T>) => {
          // Call the callback with the payload
          callbackRef.current(payload);
        }
      );

      // Subscribe to the channel
      subscription.subscribe((status, err) => {
        if (status === 'SUBSCRIBED') {
          updateStatus('connected');
          reconnectAttemptsRef.current = 0; // Reset reconnect attempts on successful connection
        } else if (status === 'CHANNEL_ERROR') {
          const errorObj = err || new Error('Channel subscription error');
          setError(errorObj);
          updateStatus('disconnected');

          // Attempt to reconnect with exponential backoff
          if (reconnectAttemptsRef.current < MAX_RECONNECT_ATTEMPTS) {
            const delay = getReconnectDelay(reconnectAttemptsRef.current);
            reconnectAttemptsRef.current++;

            reconnectTimeoutRef.current = setTimeout(() => {
              subscribe();
            }, delay);
          } else {
            setError(new Error('Maximum reconnection attempts reached'));
          }
        } else if (status === 'TIMED_OUT') {
          const errorObj = new Error('Subscription timed out');
          setError(errorObj);
          updateStatus('disconnected');

          // Attempt to reconnect
          if (reconnectAttemptsRef.current < MAX_RECONNECT_ATTEMPTS) {
            const delay = getReconnectDelay(reconnectAttemptsRef.current);
            reconnectAttemptsRef.current++;

            reconnectTimeoutRef.current = setTimeout(() => {
              subscribe();
            }, delay);
          }
        } else if (status === 'CLOSED') {
          updateStatus('disconnected');
        }
      });

      // Store the channel reference
      channelRef.current = channel;
    } catch (err) {
      const errorObj = err instanceof Error ? err : new Error('Failed to create subscription');
      setError(errorObj);
      updateStatus('disconnected');
    }
  };

  // Manual reconnect function
  const reconnect = () => {
    reconnectAttemptsRef.current = 0; // Reset attempts for manual reconnect
    subscribe();
  };

  // Manual disconnect function
  const disconnect = () => {
    cleanup();
    updateStatus('disconnected');
  };

  // Set up subscription when component mounts or options change
  useEffect(() => {
    if (!enabled) {
      cleanup();
      updateStatus('disconnected');
      return;
    }

    subscribe();

    // Cleanup on unmount or when dependencies change
    return () => {
      cleanup();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [table, event, filter, enabled]);

  return {
    status,
    error,
    reconnect,
    disconnect,
  };
}
