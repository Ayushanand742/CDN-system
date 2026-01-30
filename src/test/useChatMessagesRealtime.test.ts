/**
 * Unit tests for useChatMessagesRealtime hook
 * 
 * Tests the real-time chat messages functionality including:
 * - Initial data snapshot fetching
 * - Real-time subscription integration
 * - React Query cache updates on new messages
 * - Connection status tracking
 * - Error handling
 * 
 * **Validates: Requirements 5.1, 5.2, 5.3, 5.5**
 */

import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { renderHook, waitFor } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { useChatMessagesRealtime } from '../hooks/useChatMessagesRealtime';
import * as databaseService from '../services/database';
import type { ChatMessage } from '../types/database';
import type { RealtimePostgresChangesPayload } from '@supabase/supabase-js';
import React from 'react';

// Mock the database service
vi.mock('../services/database', () => ({
  getChatMessages: vi.fn(),
  sendChatMessage: vi.fn(),
  markMessageRead: vi.fn(),
}));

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

// Helper to create a wrapper with QueryClient
function createWrapper() {
  const queryClient = new QueryClient({
    defaultOptions: {
      queries: {
        retry: false, // Disable retries in tests
      },
      mutations: {
        retry: false,
      },
    },
  });

  return ({ children }: { children: React.ReactNode }) => (
    <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
  );
}

describe('useChatMessagesRealtime', () => {
  let mockChannel: any;
  let mockSubscribe: any;
  let mockOn: any;
  let eventHandler: any;

  beforeEach(() => {
    // Reset mocks before each test
    vi.clearAllMocks();

    // Get references to the mocked functions
    const { supabase } = require('../lib/supabase');
    mockChannel = supabase.channel();
    mockSubscribe = mockChannel.subscribe;
    mockOn = mockChannel.on;

    // Capture the event handler
    mockOn.mockImplementation((type: string, config: any, handler: any) => {
      eventHandler = handler;
      return mockChannel;
    });

    // Mock successful subscription by default
    mockSubscribe.mockImplementation((statusCallback: any) => {
      statusCallback('SUBSCRIBED', null);
    });
  });

  afterEach(() => {
    vi.clearAllTimers();
  });

  describe('Initial data snapshot', () => {
    it('should fetch initial messages on mount', async () => {
      const mockMessages: ChatMessage[] = [
        {
          id: '1',
          sender_id: 'user1',
          message_text: 'Hello, world!',
          sent_at: '2024-01-01T12:00:00Z',
          is_read: false,
        },
        {
          id: '2',
          sender_id: 'user2',
          message_text: 'Hi there!',
          sent_at: '2024-01-01T12:01:00Z',
          is_read: true,
        },
      ];

      vi.mocked(databaseService.getChatMessages).mockResolvedValue(mockMessages);

      const { result } = renderHook(() => useChatMessagesRealtime(), {
        wrapper: createWrapper(),
      });

      // Initially loading
      expect(result.current.isLoading).toBe(true);

      // Wait for the query to complete
      await waitFor(() => expect(result.current.messages).toEqual(mockMessages));

      expect(result.current.error).toBeNull();
      expect(databaseService.getChatMessages).toHaveBeenCalledWith(100);
    });

    it('should support custom limit parameter', async () => {
      const mockMessages: ChatMessage[] = [
        {
          id: '1',
          sender_id: 'user1',
          message_text: 'Test message',
          sent_at: '2024-01-01T12:00:00Z',
          is_read: false,
        },
      ];

      vi.mocked(databaseService.getChatMessages).mockResolvedValue(mockMessages);

      const { result } = renderHook(() => useChatMessagesRealtime({ limit: 50 }), {
        wrapper: createWrapper(),
      });

      await waitFor(() => expect(result.current.messages).toEqual(mockMessages));

      expect(databaseService.getChatMessages).toHaveBeenCalledWith(50);
    });

    it('should handle errors when fetching initial messages', async () => {
      const mockError = new Error('Failed to fetch messages');
      vi.mocked(databaseService.getChatMessages).mockRejectedValue(mockError);

      const { result } = renderHook(() => useChatMessagesRealtime(), {
        wrapper: createWrapper(),
      });

      await waitFor(() => expect(result.current.error).toEqual(mockError));

      expect(result.current.messages).toBeUndefined();
    });
  });

  describe('Real-time subscription', () => {
    it('should set up real-time subscription for INSERT events', async () => {
      const mockMessages: ChatMessage[] = [];
      vi.mocked(databaseService.getChatMessages).mockResolvedValue(mockMessages);

      renderHook(() => useChatMessagesRealtime(), {
        wrapper: createWrapper(),
      });

      await waitFor(() => {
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
    });

    it('should update connection status to connected when subscription succeeds', async () => {
      const mockMessages: ChatMessage[] = [];
      vi.mocked(databaseService.getChatMessages).mockResolvedValue(mockMessages);

      const { result } = renderHook(() => useChatMessagesRealtime(), {
        wrapper: createWrapper(),
      });

      await waitFor(() => {
        expect(result.current.connectionStatus).toBe('connected');
      });

      expect(result.current.subscriptionError).toBeNull();
    });

    it('should handle subscription errors', async () => {
      const mockMessages: ChatMessage[] = [];
      vi.mocked(databaseService.getChatMessages).mockResolvedValue(mockMessages);

      const subscriptionError = new Error('Subscription failed');

      // Mock failed subscription
      mockSubscribe.mockImplementation((statusCallback: any) => {
        statusCallback('CHANNEL_ERROR', subscriptionError);
      });

      const { result } = renderHook(() => useChatMessagesRealtime(), {
        wrapper: createWrapper(),
      });

      await waitFor(() => {
        expect(result.current.connectionStatus).toBe('disconnected');
      });

      expect(result.current.subscriptionError).toBe(subscriptionError);
    });

    it('should not subscribe when enabled is false', async () => {
      const mockMessages: ChatMessage[] = [];
      vi.mocked(databaseService.getChatMessages).mockResolvedValue(mockMessages);
      const { supabase } = require('../lib/supabase');

      const { result } = renderHook(() => useChatMessagesRealtime({ enabled: false }), {
        wrapper: createWrapper(),
      });

      await waitFor(() => {
        expect(result.current.messages).toEqual(mockMessages);
      });

      expect(result.current.connectionStatus).toBe('disconnected');
      expect(supabase.channel).not.toHaveBeenCalled();
    });
  });

  describe('React Query cache updates', () => {
    it('should update cache when new message is received', async () => {
      const initialMessages: ChatMessage[] = [
        {
          id: '1',
          sender_id: 'user1',
          message_text: 'First message',
          sent_at: '2024-01-01T12:00:00Z',
          is_read: false,
        },
      ];

      vi.mocked(databaseService.getChatMessages).mockResolvedValue(initialMessages);

      const { result } = renderHook(() => useChatMessagesRealtime(), {
        wrapper: createWrapper(),
      });

      // Wait for initial data
      await waitFor(() => {
        expect(result.current.messages).toEqual(initialMessages);
      });

      // Simulate a new message event
      const newMessage: ChatMessage = {
        id: '2',
        sender_id: 'user2',
        message_text: 'New message',
        sent_at: '2024-01-01T12:01:00Z',
        is_read: false,
      };

      const mockPayload: RealtimePostgresChangesPayload<ChatMessage> = {
        schema: 'public',
        table: 'chat_messages',
        commit_timestamp: '2024-01-01T12:01:00Z',
        eventType: 'INSERT',
        new: newMessage,
        old: {},
        errors: null,
      };

      eventHandler(mockPayload);

      // Wait for cache to update
      await waitFor(() => {
        expect(result.current.messages).toHaveLength(2);
      });

      expect(result.current.messages).toEqual([newMessage, ...initialMessages]);
    });

    it('should add new message to empty cache', async () => {
      const initialMessages: ChatMessage[] = [];
      vi.mocked(databaseService.getChatMessages).mockResolvedValue(initialMessages);

      const { result } = renderHook(() => useChatMessagesRealtime(), {
        wrapper: createWrapper(),
      });

      // Wait for initial data
      await waitFor(() => {
        expect(result.current.messages).toEqual([]);
      });

      // Simulate a new message event
      const newMessage: ChatMessage = {
        id: '1',
        sender_id: 'user1',
        message_text: 'First message',
        sent_at: '2024-01-01T12:00:00Z',
        is_read: false,
      };

      const mockPayload: RealtimePostgresChangesPayload<ChatMessage> = {
        schema: 'public',
        table: 'chat_messages',
        commit_timestamp: '2024-01-01T12:00:00Z',
        eventType: 'INSERT',
        new: newMessage,
        old: {},
        errors: null,
      };

      eventHandler(mockPayload);

      // Wait for cache to update
      await waitFor(() => {
        expect(result.current.messages).toHaveLength(1);
      });

      expect(result.current.messages).toEqual([newMessage]);
    });

    it('should not add duplicate messages', async () => {
      const initialMessages: ChatMessage[] = [
        {
          id: '1',
          sender_id: 'user1',
          message_text: 'First message',
          sent_at: '2024-01-01T12:00:00Z',
          is_read: false,
        },
      ];

      vi.mocked(databaseService.getChatMessages).mockResolvedValue(initialMessages);

      const { result } = renderHook(() => useChatMessagesRealtime(), {
        wrapper: createWrapper(),
      });

      // Wait for initial data
      await waitFor(() => {
        expect(result.current.messages).toEqual(initialMessages);
      });

      // Simulate receiving the same message again (e.g., from optimistic update)
      const mockPayload: RealtimePostgresChangesPayload<ChatMessage> = {
        schema: 'public',
        table: 'chat_messages',
        commit_timestamp: '2024-01-01T12:00:00Z',
        eventType: 'INSERT',
        new: initialMessages[0],
        old: {},
        errors: null,
      };

      eventHandler(mockPayload);

      // Wait a bit to ensure no update happens
      await new Promise((resolve) => setTimeout(resolve, 100));

      // Should still have only one message
      expect(result.current.messages).toHaveLength(1);
      expect(result.current.messages).toEqual(initialMessages);
    });

    it('should handle multiple new messages in sequence', async () => {
      const initialMessages: ChatMessage[] = [];
      vi.mocked(databaseService.getChatMessages).mockResolvedValue(initialMessages);

      const { result } = renderHook(() => useChatMessagesRealtime(), {
        wrapper: createWrapper(),
      });

      // Wait for initial data
      await waitFor(() => {
        expect(result.current.messages).toEqual([]);
      });

      // Simulate multiple new messages
      const messages: ChatMessage[] = [
        {
          id: '1',
          sender_id: 'user1',
          message_text: 'Message 1',
          sent_at: '2024-01-01T12:00:00Z',
          is_read: false,
        },
        {
          id: '2',
          sender_id: 'user2',
          message_text: 'Message 2',
          sent_at: '2024-01-01T12:01:00Z',
          is_read: false,
        },
        {
          id: '3',
          sender_id: 'user3',
          message_text: 'Message 3',
          sent_at: '2024-01-01T12:02:00Z',
          is_read: false,
        },
      ];

      for (const message of messages) {
        const mockPayload: RealtimePostgresChangesPayload<ChatMessage> = {
          schema: 'public',
          table: 'chat_messages',
          commit_timestamp: message.sent_at,
          eventType: 'INSERT',
          new: message,
          old: {},
          errors: null,
        };

        eventHandler(mockPayload);
      }

      // Wait for all updates
      await waitFor(() => {
        expect(result.current.messages).toHaveLength(3);
      });

      // Messages should be in reverse order (newest first)
      expect(result.current.messages).toEqual([messages[2], messages[1], messages[0]]);
    });
  });

  describe('Callback functionality', () => {
    it('should call onNewMessage callback when new message is received', async () => {
      const mockMessages: ChatMessage[] = [];
      vi.mocked(databaseService.getChatMessages).mockResolvedValue(mockMessages);

      const onNewMessage = vi.fn();

      const { result } = renderHook(() => useChatMessagesRealtime({ onNewMessage }), {
        wrapper: createWrapper(),
      });

      // Wait for initial data
      await waitFor(() => {
        expect(result.current.messages).toEqual([]);
      });

      // Simulate a new message event
      const newMessage: ChatMessage = {
        id: '1',
        sender_id: 'user1',
        message_text: 'New message',
        sent_at: '2024-01-01T12:00:00Z',
        is_read: false,
      };

      const mockPayload: RealtimePostgresChangesPayload<ChatMessage> = {
        schema: 'public',
        table: 'chat_messages',
        commit_timestamp: '2024-01-01T12:00:00Z',
        eventType: 'INSERT',
        new: newMessage,
        old: {},
        errors: null,
      };

      eventHandler(mockPayload);

      // Wait for callback to be called
      await waitFor(() => {
        expect(onNewMessage).toHaveBeenCalledWith(newMessage);
      });
    });

    it('should not call onNewMessage callback when not provided', async () => {
      const mockMessages: ChatMessage[] = [];
      vi.mocked(databaseService.getChatMessages).mockResolvedValue(mockMessages);

      const { result } = renderHook(() => useChatMessagesRealtime(), {
        wrapper: createWrapper(),
      });

      // Wait for initial data
      await waitFor(() => {
        expect(result.current.messages).toEqual([]);
      });

      // Simulate a new message event
      const newMessage: ChatMessage = {
        id: '1',
        sender_id: 'user1',
        message_text: 'New message',
        sent_at: '2024-01-01T12:00:00Z',
        is_read: false,
      };

      const mockPayload: RealtimePostgresChangesPayload<ChatMessage> = {
        schema: 'public',
        table: 'chat_messages',
        commit_timestamp: '2024-01-01T12:00:00Z',
        eventType: 'INSERT',
        new: newMessage,
        old: {},
        errors: null,
      };

      // Should not throw error
      expect(() => eventHandler(mockPayload)).not.toThrow();

      // Cache should still be updated
      await waitFor(() => {
        expect(result.current.messages).toHaveLength(1);
      });
    });
  });

  describe('Control functions', () => {
    it('should provide reconnect function', async () => {
      const mockMessages: ChatMessage[] = [];
      vi.mocked(databaseService.getChatMessages).mockResolvedValue(mockMessages);
      const { supabase } = require('../lib/supabase');

      const { result } = renderHook(() => useChatMessagesRealtime(), {
        wrapper: createWrapper(),
      });

      await waitFor(() => {
        expect(result.current.connectionStatus).toBe('connected');
      });

      // Call reconnect
      result.current.reconnect();

      await waitFor(() => {
        expect(supabase.channel).toHaveBeenCalledTimes(2);
      });
    });

    it('should provide disconnect function', async () => {
      const mockMessages: ChatMessage[] = [];
      vi.mocked(databaseService.getChatMessages).mockResolvedValue(mockMessages);
      const { supabase } = require('../lib/supabase');

      const { result } = renderHook(() => useChatMessagesRealtime(), {
        wrapper: createWrapper(),
      });

      await waitFor(() => {
        expect(result.current.connectionStatus).toBe('connected');
      });

      // Call disconnect
      result.current.disconnect();

      await waitFor(() => {
        expect(result.current.connectionStatus).toBe('disconnected');
      });

      expect(supabase.removeChannel).toHaveBeenCalled();
    });
  });

  describe('Integration scenarios', () => {
    it('should handle initial load and real-time updates together', async () => {
      const initialMessages: ChatMessage[] = [
        {
          id: '1',
          sender_id: 'user1',
          message_text: 'Initial message',
          sent_at: '2024-01-01T12:00:00Z',
          is_read: false,
        },
      ];

      vi.mocked(databaseService.getChatMessages).mockResolvedValue(initialMessages);

      const onNewMessage = vi.fn();

      const { result } = renderHook(() => useChatMessagesRealtime({ onNewMessage }), {
        wrapper: createWrapper(),
      });

      // Wait for initial data and connection
      await waitFor(() => {
        expect(result.current.messages).toEqual(initialMessages);
        expect(result.current.connectionStatus).toBe('connected');
      });

      // Simulate new messages arriving
      const newMessage1: ChatMessage = {
        id: '2',
        sender_id: 'user2',
        message_text: 'Real-time message 1',
        sent_at: '2024-01-01T12:01:00Z',
        is_read: false,
      };

      const newMessage2: ChatMessage = {
        id: '3',
        sender_id: 'user3',
        message_text: 'Real-time message 2',
        sent_at: '2024-01-01T12:02:00Z',
        is_read: false,
      };

      eventHandler({
        schema: 'public',
        table: 'chat_messages',
        commit_timestamp: newMessage1.sent_at,
        eventType: 'INSERT',
        new: newMessage1,
        old: {},
        errors: null,
      });

      eventHandler({
        schema: 'public',
        table: 'chat_messages',
        commit_timestamp: newMessage2.sent_at,
        eventType: 'INSERT',
        new: newMessage2,
        old: {},
        errors: null,
      });

      // Wait for all updates
      await waitFor(() => {
        expect(result.current.messages).toHaveLength(3);
      });

      expect(result.current.messages).toEqual([newMessage2, newMessage1, ...initialMessages]);
      expect(onNewMessage).toHaveBeenCalledTimes(2);
      expect(onNewMessage).toHaveBeenCalledWith(newMessage1);
      expect(onNewMessage).toHaveBeenCalledWith(newMessage2);
    });

    it('should maintain state across reconnections', async () => {
      vi.useFakeTimers();

      const initialMessages: ChatMessage[] = [
        {
          id: '1',
          sender_id: 'user1',
          message_text: 'Initial message',
          sent_at: '2024-01-01T12:00:00Z',
          is_read: false,
        },
      ];

      vi.mocked(databaseService.getChatMessages).mockResolvedValue(initialMessages);

      let subscribeCallCount = 0;

      // Mock first connection fails, second succeeds
      mockSubscribe.mockImplementation((statusCallback: any) => {
        subscribeCallCount++;
        if (subscribeCallCount === 1) {
          statusCallback('CHANNEL_ERROR', new Error('Connection failed'));
        } else {
          statusCallback('SUBSCRIBED', null);
        }
      });

      const { result } = renderHook(() => useChatMessagesRealtime(), {
        wrapper: createWrapper(),
      });

      // Wait for initial data
      await waitFor(() => {
        expect(result.current.messages).toEqual(initialMessages);
      });

      // Should be disconnected due to error
      await waitFor(() => {
        expect(result.current.connectionStatus).toBe('disconnected');
      });

      // Fast-forward to trigger reconnection
      vi.advanceTimersByTime(1000);

      // Should reconnect successfully
      await waitFor(() => {
        expect(result.current.connectionStatus).toBe('connected');
      });

      // Messages should still be available
      expect(result.current.messages).toEqual(initialMessages);

      vi.useRealTimers();
    });
  });
});
