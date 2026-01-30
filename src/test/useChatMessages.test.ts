import { describe, it, expect, beforeEach, vi } from 'vitest';
import { renderHook, waitFor } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { useChatMessages, useSendMessage, useMarkMessageRead } from '../hooks/useChatMessages';
import * as databaseService from '../services/database';
import type { ChatMessage } from '../types/database';
import React from 'react';

// Mock the database service
vi.mock('../services/database', () => ({
  getChatMessages: vi.fn(),
  sendChatMessage: vi.fn(),
  markMessageRead: vi.fn(),
}));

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

describe('useChatMessages hooks', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('useChatMessages', () => {
    it('should fetch and return a list of chat messages', async () => {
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

      const { result } = renderHook(() => useChatMessages(100), {
        wrapper: createWrapper(),
      });

      // Initially loading
      expect(result.current.isLoading).toBe(true);

      // Wait for the query to complete
      await waitFor(() => expect(result.current.isSuccess).toBe(true));

      // Check the data
      expect(result.current.data).toEqual(mockMessages);
      expect(result.current.error).toBeNull();
      expect(databaseService.getChatMessages).toHaveBeenCalledWith(100);
    });

    it('should handle errors when fetching messages', async () => {
      const mockError = new Error('Failed to fetch messages');
      vi.mocked(databaseService.getChatMessages).mockRejectedValue(mockError);

      const { result } = renderHook(() => useChatMessages(), {
        wrapper: createWrapper(),
      });

      // Wait for the query to fail
      await waitFor(() => expect(result.current.isError).toBe(true));

      expect(result.current.error).toEqual(mockError);
      expect(result.current.data).toBeUndefined();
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

      const { result } = renderHook(() => useChatMessages(50), {
        wrapper: createWrapper(),
      });

      await waitFor(() => expect(result.current.isSuccess).toBe(true));

      expect(databaseService.getChatMessages).toHaveBeenCalledWith(50);
    });

    it('should use default limit of 100 when not specified', async () => {
      const mockMessages: ChatMessage[] = [];
      vi.mocked(databaseService.getChatMessages).mockResolvedValue(mockMessages);

      const { result } = renderHook(() => useChatMessages(), {
        wrapper: createWrapper(),
      });

      await waitFor(() => expect(result.current.isSuccess).toBe(true));

      expect(databaseService.getChatMessages).toHaveBeenCalledWith(100);
    });
  });

  describe('useSendMessage', () => {
    it('should send a message successfully', async () => {
      const mockMessage: ChatMessage = {
        id: '1',
        sender_id: 'user1',
        message_text: 'Hello!',
        sent_at: '2024-01-01T12:00:00Z',
        is_read: false,
      };

      vi.mocked(databaseService.sendChatMessage).mockResolvedValue(mockMessage);

      const { result } = renderHook(() => useSendMessage(), {
        wrapper: createWrapper(),
      });

      // Trigger the mutation
      result.current.mutate({ senderId: 'user1', text: 'Hello!' });

      // Wait for the mutation to complete
      await waitFor(() => expect(result.current.isSuccess).toBe(true));

      expect(result.current.data).toEqual(mockMessage);
      expect(databaseService.sendChatMessage).toHaveBeenCalledWith('user1', 'Hello!');
    });

    it('should handle errors when sending a message', async () => {
      const mockError = new Error('Failed to send message');
      vi.mocked(databaseService.sendChatMessage).mockRejectedValue(mockError);

      const { result } = renderHook(() => useSendMessage(), {
        wrapper: createWrapper(),
      });

      // Trigger the mutation
      result.current.mutate({ senderId: 'user1', text: 'Hello!' });

      // Wait for the mutation to fail
      await waitFor(() => expect(result.current.isError).toBe(true));

      expect(result.current.error).toEqual(mockError);
    });

    it('should invalidate queries on successful send', async () => {
      const mockMessage: ChatMessage = {
        id: '1',
        sender_id: 'user1',
        message_text: 'Hello!',
        sent_at: '2024-01-01T12:00:00Z',
        is_read: false,
      };

      vi.mocked(databaseService.sendChatMessage).mockResolvedValue(mockMessage);

      const queryClient = new QueryClient({
        defaultOptions: {
          queries: { retry: false },
          mutations: { retry: false },
        },
      });

      const wrapper = ({ children }: { children: React.ReactNode }) => (
        <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
      );

      const { result } = renderHook(() => useSendMessage(), { wrapper });

      const invalidateSpy = vi.spyOn(queryClient, 'invalidateQueries');

      // Trigger the mutation
      result.current.mutate({ senderId: 'user1', text: 'Hello!' });

      await waitFor(() => expect(result.current.isSuccess).toBe(true));

      // Verify that queries were invalidated
      expect(invalidateSpy).toHaveBeenCalled();
    });

    it('should implement optimistic updates', async () => {
      const mockMessage: ChatMessage = {
        id: '1',
        sender_id: 'user1',
        message_text: 'Hello!',
        sent_at: '2024-01-01T12:00:00Z',
        is_read: false,
      };

      vi.mocked(databaseService.sendChatMessage).mockResolvedValue(mockMessage);

      const queryClient = new QueryClient({
        defaultOptions: {
          queries: { retry: false },
          mutations: { retry: false },
        },
      });

      const wrapper = ({ children }: { children: React.ReactNode }) => (
        <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
      );

      const { result } = renderHook(() => useSendMessage(), { wrapper });

      const cancelQueriesSpy = vi.spyOn(queryClient, 'cancelQueries');
      const setQueriesDataSpy = vi.spyOn(queryClient, 'setQueriesData');

      // Trigger the mutation
      result.current.mutate({ senderId: 'user1', text: 'Hello!' });

      await waitFor(() => expect(result.current.isSuccess).toBe(true));

      // Verify optimistic update behavior
      expect(cancelQueriesSpy).toHaveBeenCalled();
      expect(setQueriesDataSpy).toHaveBeenCalled();
    });
  });

  describe('useMarkMessageRead', () => {
    it('should mark a message as read successfully', async () => {
      vi.mocked(databaseService.markMessageRead).mockResolvedValue(undefined);

      const { result } = renderHook(() => useMarkMessageRead(), {
        wrapper: createWrapper(),
      });

      // Trigger the mutation
      result.current.mutate('message-id-1');

      // Wait for the mutation to complete
      await waitFor(() => expect(result.current.isSuccess).toBe(true));

      expect(databaseService.markMessageRead).toHaveBeenCalledWith('message-id-1');
    });

    it('should handle errors when marking message as read', async () => {
      const mockError = new Error('Failed to mark message as read');
      vi.mocked(databaseService.markMessageRead).mockRejectedValue(mockError);

      const { result } = renderHook(() => useMarkMessageRead(), {
        wrapper: createWrapper(),
      });

      // Trigger the mutation
      result.current.mutate('message-id-1');

      // Wait for the mutation to fail
      await waitFor(() => expect(result.current.isError).toBe(true));

      expect(result.current.error).toEqual(mockError);
    });

    it('should invalidate queries on successful mark as read', async () => {
      vi.mocked(databaseService.markMessageRead).mockResolvedValue(undefined);

      const queryClient = new QueryClient({
        defaultOptions: {
          queries: { retry: false },
          mutations: { retry: false },
        },
      });

      const wrapper = ({ children }: { children: React.ReactNode }) => (
        <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
      );

      const { result } = renderHook(() => useMarkMessageRead(), { wrapper });

      const invalidateSpy = vi.spyOn(queryClient, 'invalidateQueries');

      // Trigger the mutation
      result.current.mutate('message-id-1');

      await waitFor(() => expect(result.current.isSuccess).toBe(true));

      // Verify that queries were invalidated
      expect(invalidateSpy).toHaveBeenCalled();
    });

    it('should implement optimistic updates', async () => {
      vi.mocked(databaseService.markMessageRead).mockResolvedValue(undefined);

      const queryClient = new QueryClient({
        defaultOptions: {
          queries: { retry: false },
          mutations: { retry: false },
        },
      });

      const wrapper = ({ children }: { children: React.ReactNode }) => (
        <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
      );

      const { result } = renderHook(() => useMarkMessageRead(), { wrapper });

      const cancelQueriesSpy = vi.spyOn(queryClient, 'cancelQueries');
      const setQueriesDataSpy = vi.spyOn(queryClient, 'setQueriesData');

      // Trigger the mutation
      result.current.mutate('message-id-1');

      await waitFor(() => expect(result.current.isSuccess).toBe(true));

      // Verify optimistic update behavior
      expect(cancelQueriesSpy).toHaveBeenCalled();
      expect(setQueriesDataSpy).toHaveBeenCalled();
    });
  });
});
