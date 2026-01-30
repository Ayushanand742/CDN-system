/**
 * Unit tests for useRealtimeSubscription hook
 * 
 * Tests the real-time subscription functionality including:
 * - Connection status tracking
 * - Event handling
 * - Automatic reconnection
 * - Cleanup on unmount
 */

import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { renderHook, waitFor } from '@testing-library/react';
import { useRealtimeSubscription } from '../hooks/useRealtimeSubscription';
import type { RealtimeChannel, RealtimePostgresChangesPayload } from '@supabase/supabase-js';

// Mock the supabase client
vi.mock('../lib/supabase', () => {
  const mockChannel = {
    on: vi.fn().mockReturnThis(),
    subscribe: vi.fn(),
  };

  return {
    supabase: {
      channel: vi.fn(() => mockChannel),
      removeChannel: vi.fn(),
    },
  };
});

describe('useRealtimeSubscription', () => {
  let mockChannel: any;
  let mockSubscribe: any;
  let mockOn: any;

  beforeEach(() => {
    // Reset mocks before each test
    vi.clearAllMocks();

    // Get references to the mocked functions
    const { supabase } = require('../lib/supabase');
    mockChannel = supabase.channel();
    mockSubscribe = mockChannel.subscribe;
    mockOn = mockChannel.on;
  });

  afterEach(() => {
    vi.clearAllTimers();
  });

  it('should initialize with connecting status', () => {
    const callback = vi.fn();

    const { result } = renderHook(() =>
      useRealtimeSubscription({
        table: 'chat_messages',
        event: 'INSERT',
        callback,
      })
    );

    expect(result.current.status).toBe('connecting');
    expect(result.current.error).toBeNull();
  });

  it('should create a channel with correct configuration', () => {
    const { supabase } = require('../lib/supabase');
    const callback = vi.fn();

    renderHook(() =>
      useRealtimeSubscription({
        table: 'chat_messages',
        event: 'INSERT',
        callback,
      })
    );

    expect(supabase.channel).toHaveBeenCalledWith('realtime:chat_messages:INSERT');
  });

  it('should configure postgres_changes subscription with correct parameters', () => {
    const callback = vi.fn();

    renderHook(() =>
      useRealtimeSubscription({
        table: 'chat_messages',
        event: 'INSERT',
        callback,
      })
    );

    expect(mockOn).toHaveBeenCalledWith(
      'postgres_changes',
      {
        event: 'INSERT',
        schema: 'public',
        table: 'chat_messages',
      },
      expect.any(Function)
    );
  });

  it('should include filter in subscription when provided', () => {
    const callback = vi.fn();

    renderHook(() =>
      useRealtimeSubscription({
        table: 'files',
        event: '*',
        filter: 'owner_id=eq.123',
        callback,
      })
    );

    expect(mockOn).toHaveBeenCalledWith(
      'postgres_changes',
      {
        event: '*',
        schema: 'public',
        table: 'files',
        filter: 'owner_id=eq.123',
      },
      expect.any(Function)
    );
  });

  it('should update status to connected when subscription succeeds', async () => {
    const callback = vi.fn();

    // Mock successful subscription
    mockSubscribe.mockImplementation((statusCallback: any) => {
      statusCallback('SUBSCRIBED', null);
    });

    const { result } = renderHook(() =>
      useRealtimeSubscription({
        table: 'chat_messages',
        event: 'INSERT',
        callback,
      })
    );

    await waitFor(() => {
      expect(result.current.status).toBe('connected');
    });

    expect(result.current.error).toBeNull();
  });

  it('should call onStatusChange callback when status changes', async () => {
    const callback = vi.fn();
    const onStatusChange = vi.fn();

    // Mock successful subscription
    mockSubscribe.mockImplementation((statusCallback: any) => {
      statusCallback('SUBSCRIBED', null);
    });

    renderHook(() =>
      useRealtimeSubscription({
        table: 'chat_messages',
        event: 'INSERT',
        callback,
        onStatusChange,
      })
    );

    await waitFor(() => {
      expect(onStatusChange).toHaveBeenCalledWith('connected');
    });
  });

  it('should invoke callback when event is received', async () => {
    const callback = vi.fn();
    let eventHandler: any;

    // Capture the event handler
    mockOn.mockImplementation((type: string, config: any, handler: any) => {
      eventHandler = handler;
      return mockChannel;
    });

    // Mock successful subscription
    mockSubscribe.mockImplementation((statusCallback: any) => {
      statusCallback('SUBSCRIBED', null);
    });

    renderHook(() =>
      useRealtimeSubscription({
        table: 'chat_messages',
        event: 'INSERT',
        callback,
      })
    );

    await waitFor(() => {
      expect(mockSubscribe).toHaveBeenCalled();
    });

    // Simulate an event
    const mockPayload: RealtimePostgresChangesPayload<any> = {
      schema: 'public',
      table: 'chat_messages',
      commit_timestamp: '2024-01-01T00:00:00Z',
      eventType: 'INSERT',
      new: {
        id: '1',
        sender_id: 'user-1',
        message_text: 'Hello',
        sent_at: '2024-01-01T00:00:00Z',
        is_read: false,
      },
      old: {},
      errors: null,
    };

    eventHandler(mockPayload);

    expect(callback).toHaveBeenCalledWith(mockPayload);
  });

  it('should handle channel error and update status to disconnected', async () => {
    const callback = vi.fn();
    const error = new Error('Connection failed');

    // Mock failed subscription
    mockSubscribe.mockImplementation((statusCallback: any) => {
      statusCallback('CHANNEL_ERROR', error);
    });

    const { result } = renderHook(() =>
      useRealtimeSubscription({
        table: 'chat_messages',
        event: 'INSERT',
        callback,
      })
    );

    await waitFor(() => {
      expect(result.current.status).toBe('disconnected');
    });

    expect(result.current.error).toBe(error);
  });

  it('should handle timeout and update status to disconnected', async () => {
    const callback = vi.fn();

    // Mock timeout
    mockSubscribe.mockImplementation((statusCallback: any) => {
      statusCallback('TIMED_OUT', null);
    });

    const { result } = renderHook(() =>
      useRealtimeSubscription({
        table: 'chat_messages',
        event: 'INSERT',
        callback,
      })
    );

    await waitFor(() => {
      expect(result.current.status).toBe('disconnected');
    });

    expect(result.current.error).toBeTruthy();
    expect(result.current.error?.message).toBe('Subscription timed out');
  });

  it('should attempt reconnection on channel error', async () => {
    vi.useFakeTimers();
    const callback = vi.fn();
    const { supabase } = require('../lib/supabase');

    let subscribeCallCount = 0;

    // Mock first call fails, second succeeds
    mockSubscribe.mockImplementation((statusCallback: any) => {
      subscribeCallCount++;
      if (subscribeCallCount === 1) {
        statusCallback('CHANNEL_ERROR', new Error('Connection failed'));
      } else {
        statusCallback('SUBSCRIBED', null);
      }
    });

    const { result } = renderHook(() =>
      useRealtimeSubscription({
        table: 'chat_messages',
        event: 'INSERT',
        callback,
      })
    );

    // Wait for initial connection attempt
    await waitFor(() => {
      expect(result.current.status).toBe('disconnected');
    });

    // Fast-forward time to trigger reconnection
    vi.advanceTimersByTime(1000);

    await waitFor(() => {
      expect(supabase.channel).toHaveBeenCalledTimes(2);
    });

    vi.useRealTimers();
  });

  it('should stop reconnecting after max attempts', async () => {
    vi.useFakeTimers();
    const callback = vi.fn();
    const { supabase } = require('../lib/supabase');

    // Mock all attempts fail
    mockSubscribe.mockImplementation((statusCallback: any) => {
      statusCallback('CHANNEL_ERROR', new Error('Connection failed'));
    });

    const { result } = renderHook(() =>
      useRealtimeSubscription({
        table: 'chat_messages',
        event: 'INSERT',
        callback,
      })
    );

    // Fast-forward through all reconnection attempts
    for (let i = 0; i < 5; i++) {
      vi.advanceTimersByTime(30000); // Max delay
      await waitFor(() => {
        expect(supabase.channel).toHaveBeenCalled();
      });
    }

    // Should have attempted 6 times total (initial + 5 reconnects)
    expect(supabase.channel).toHaveBeenCalledTimes(6);

    // Should have error about max attempts
    await waitFor(() => {
      expect(result.current.error?.message).toBe('Maximum reconnection attempts reached');
    });

    vi.useRealTimers();
  });

  it('should manually reconnect when reconnect is called', async () => {
    const callback = vi.fn();
    const { supabase } = require('../lib/supabase');

    // Mock successful subscription
    mockSubscribe.mockImplementation((statusCallback: any) => {
      statusCallback('SUBSCRIBED', null);
    });

    const { result } = renderHook(() =>
      useRealtimeSubscription({
        table: 'chat_messages',
        event: 'INSERT',
        callback,
      })
    );

    await waitFor(() => {
      expect(result.current.status).toBe('connected');
    });

    // Call reconnect
    result.current.reconnect();

    await waitFor(() => {
      expect(supabase.channel).toHaveBeenCalledTimes(2);
    });
  });

  it('should manually disconnect when disconnect is called', async () => {
    const callback = vi.fn();
    const { supabase } = require('../lib/supabase');

    // Mock successful subscription
    mockSubscribe.mockImplementation((statusCallback: any) => {
      statusCallback('SUBSCRIBED', null);
    });

    const { result } = renderHook(() =>
      useRealtimeSubscription({
        table: 'chat_messages',
        event: 'INSERT',
        callback,
      })
    );

    await waitFor(() => {
      expect(result.current.status).toBe('connected');
    });

    // Call disconnect
    result.current.disconnect();

    await waitFor(() => {
      expect(result.current.status).toBe('disconnected');
    });

    expect(supabase.removeChannel).toHaveBeenCalled();
  });

  it('should not subscribe when enabled is false', () => {
    const callback = vi.fn();
    const { supabase } = require('../lib/supabase');

    const { result } = renderHook(() =>
      useRealtimeSubscription({
        table: 'chat_messages',
        event: 'INSERT',
        callback,
        enabled: false,
      })
    );

    expect(result.current.status).toBe('disconnected');
    expect(supabase.channel).not.toHaveBeenCalled();
  });

  it('should cleanup subscription on unmount', async () => {
    const callback = vi.fn();
    const { supabase } = require('../lib/supabase');

    // Mock successful subscription
    mockSubscribe.mockImplementation((statusCallback: any) => {
      statusCallback('SUBSCRIBED', null);
    });

    const { unmount } = renderHook(() =>
      useRealtimeSubscription({
        table: 'chat_messages',
        event: 'INSERT',
        callback,
      })
    );

    await waitFor(() => {
      expect(mockSubscribe).toHaveBeenCalled();
    });

    unmount();

    expect(supabase.removeChannel).toHaveBeenCalled();
  });

  it('should resubscribe when table changes', async () => {
    const callback = vi.fn();
    const { supabase } = require('../lib/supabase');

    // Mock successful subscription
    mockSubscribe.mockImplementation((statusCallback: any) => {
      statusCallback('SUBSCRIBED', null);
    });

    const { rerender } = renderHook(
      ({ table }) =>
        useRealtimeSubscription({
          table,
          event: 'INSERT',
          callback,
        }),
      {
        initialProps: { table: 'chat_messages' },
      }
    );

    await waitFor(() => {
      expect(supabase.channel).toHaveBeenCalledWith('realtime:chat_messages:INSERT');
    });

    // Change table
    rerender({ table: 'files' });

    await waitFor(() => {
      expect(supabase.channel).toHaveBeenCalledWith('realtime:files:INSERT');
    });

    expect(supabase.removeChannel).toHaveBeenCalled();
  });

  it('should use exponential backoff for reconnection delays', async () => {
    vi.useFakeTimers();
    const callback = vi.fn();

    let subscribeCallCount = 0;

    // Mock failures for first few attempts
    mockSubscribe.mockImplementation((statusCallback: any) => {
      subscribeCallCount++;
      if (subscribeCallCount <= 3) {
        statusCallback('CHANNEL_ERROR', new Error('Connection failed'));
      } else {
        statusCallback('SUBSCRIBED', null);
      }
    });

    renderHook(() =>
      useRealtimeSubscription({
        table: 'chat_messages',
        event: 'INSERT',
        callback,
      })
    );

    // First reconnect after 1 second (2^0 * 1000)
    vi.advanceTimersByTime(1000);
    await waitFor(() => {
      expect(subscribeCallCount).toBe(2);
    });

    // Second reconnect after 2 seconds (2^1 * 1000)
    vi.advanceTimersByTime(2000);
    await waitFor(() => {
      expect(subscribeCallCount).toBe(3);
    });

    // Third reconnect after 4 seconds (2^2 * 1000)
    vi.advanceTimersByTime(4000);
    await waitFor(() => {
      expect(subscribeCallCount).toBe(4);
    });

    vi.useRealTimers();
  });
});
