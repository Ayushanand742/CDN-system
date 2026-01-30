import { describe, it, expect, beforeEach, vi } from 'vitest';
import { renderHook, waitFor } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { useUsers, useUser, useUpdateUser } from '../hooks/useUsers';
import * as databaseService from '../services/database';
import type { User, UserUpdate } from '../types/database';
import React from 'react';

// Mock the database service
vi.mock('../services/database', () => ({
  getUser: vi.fn(),
  updateUser: vi.fn(),
  listUsers: vi.fn(),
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

describe('useUsers hooks', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('useUsers', () => {
    it('should fetch and return a list of users', async () => {
      const mockUsers: User[] = [
        {
          id: '1',
          email: 'user1@example.com',
          full_name: 'User One',
          role: 'user',
          created_at: '2024-01-01T00:00:00Z',
          updated_at: '2024-01-01T00:00:00Z',
        },
        {
          id: '2',
          email: 'admin@example.com',
          full_name: 'Admin User',
          role: 'admin',
          created_at: '2024-01-01T00:00:00Z',
          updated_at: '2024-01-01T00:00:00Z',
        },
      ];

      vi.mocked(databaseService.listUsers).mockResolvedValue(mockUsers);

      const { result } = renderHook(() => useUsers(0, 50), {
        wrapper: createWrapper(),
      });

      // Initially loading
      expect(result.current.isLoading).toBe(true);

      // Wait for the query to complete
      await waitFor(() => expect(result.current.isSuccess).toBe(true));

      // Check the data
      expect(result.current.data).toEqual(mockUsers);
      expect(result.current.error).toBeNull();
      expect(databaseService.listUsers).toHaveBeenCalledWith(0, 50);
    });

    it('should handle errors when fetching users', async () => {
      const mockError = new Error('Failed to fetch users');
      vi.mocked(databaseService.listUsers).mockRejectedValue(mockError);

      const { result } = renderHook(() => useUsers(), {
        wrapper: createWrapper(),
      });

      // Wait for the query to fail
      await waitFor(() => expect(result.current.isError).toBe(true));

      expect(result.current.error).toEqual(mockError);
      expect(result.current.data).toBeUndefined();
    });

    it('should support pagination', async () => {
      const mockUsers: User[] = [
        {
          id: '3',
          email: 'user3@example.com',
          full_name: 'User Three',
          role: 'user',
          created_at: '2024-01-01T00:00:00Z',
          updated_at: '2024-01-01T00:00:00Z',
        },
      ];

      vi.mocked(databaseService.listUsers).mockResolvedValue(mockUsers);

      const { result } = renderHook(() => useUsers(1, 25), {
        wrapper: createWrapper(),
      });

      await waitFor(() => expect(result.current.isSuccess).toBe(true));

      expect(databaseService.listUsers).toHaveBeenCalledWith(1, 25);
    });
  });

  describe('useUser', () => {
    it('should fetch and return a single user', async () => {
      const mockUser: User = {
        id: '1',
        email: 'user@example.com',
        full_name: 'Test User',
        role: 'user',
        created_at: '2024-01-01T00:00:00Z',
        updated_at: '2024-01-01T00:00:00Z',
      };

      vi.mocked(databaseService.getUser).mockResolvedValue(mockUser);

      const { result } = renderHook(() => useUser('1'), {
        wrapper: createWrapper(),
      });

      await waitFor(() => expect(result.current.isSuccess).toBe(true));

      expect(result.current.data).toEqual(mockUser);
      expect(databaseService.getUser).toHaveBeenCalledWith('1');
    });

    it('should return null when user is not found', async () => {
      vi.mocked(databaseService.getUser).mockResolvedValue(null);

      const { result } = renderHook(() => useUser('nonexistent'), {
        wrapper: createWrapper(),
      });

      await waitFor(() => expect(result.current.isSuccess).toBe(true));

      expect(result.current.data).toBeNull();
    });

    it('should not fetch when id is empty', () => {
      const { result } = renderHook(() => useUser(''), {
        wrapper: createWrapper(),
      });

      expect(result.current.fetchStatus).toBe('idle');
      expect(databaseService.getUser).not.toHaveBeenCalled();
    });

    it('should handle errors when fetching a user', async () => {
      const mockError = new Error('Failed to fetch user');
      vi.mocked(databaseService.getUser).mockRejectedValue(mockError);

      const { result } = renderHook(() => useUser('1'), {
        wrapper: createWrapper(),
      });

      await waitFor(() => expect(result.current.isError).toBe(true));

      expect(result.current.error).toEqual(mockError);
    });
  });

  describe('useUpdateUser', () => {
    it('should update a user successfully', async () => {
      const mockUpdatedUser: User = {
        id: '1',
        email: 'user@example.com',
        full_name: 'Updated Name',
        role: 'admin',
        created_at: '2024-01-01T00:00:00Z',
        updated_at: '2024-01-02T00:00:00Z',
      };

      vi.mocked(databaseService.updateUser).mockResolvedValue(mockUpdatedUser);

      const { result } = renderHook(() => useUpdateUser(), {
        wrapper: createWrapper(),
      });

      const updates: UserUpdate = {
        full_name: 'Updated Name',
        role: 'admin',
      };

      // Trigger the mutation
      result.current.mutate({ id: '1', updates });

      // Wait for the mutation to complete
      await waitFor(() => expect(result.current.isSuccess).toBe(true));

      expect(result.current.data).toEqual(mockUpdatedUser);
      expect(databaseService.updateUser).toHaveBeenCalledWith('1', updates);
    });

    it('should handle errors when updating a user', async () => {
      const mockError = new Error('Failed to update user');
      vi.mocked(databaseService.updateUser).mockRejectedValue(mockError);

      const { result } = renderHook(() => useUpdateUser(), {
        wrapper: createWrapper(),
      });

      const updates: UserUpdate = {
        role: 'admin',
      };

      // Trigger the mutation
      result.current.mutate({ id: '1', updates });

      // Wait for the mutation to fail
      await waitFor(() => expect(result.current.isError).toBe(true));

      expect(result.current.error).toEqual(mockError);
    });

    it('should invalidate queries on successful update', async () => {
      const mockUpdatedUser: User = {
        id: '1',
        email: 'user@example.com',
        full_name: 'Updated Name',
        role: 'user',
        created_at: '2024-01-01T00:00:00Z',
        updated_at: '2024-01-02T00:00:00Z',
      };

      vi.mocked(databaseService.updateUser).mockResolvedValue(mockUpdatedUser);

      const queryClient = new QueryClient({
        defaultOptions: {
          queries: { retry: false },
          mutations: { retry: false },
        },
      });

      const wrapper = ({ children }: { children: React.ReactNode }) => (
        <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
      );

      const { result } = renderHook(() => useUpdateUser(), { wrapper });

      const invalidateSpy = vi.spyOn(queryClient, 'invalidateQueries');
      const setQueryDataSpy = vi.spyOn(queryClient, 'setQueryData');

      // Trigger the mutation
      result.current.mutate({ id: '1', updates: { full_name: 'Updated Name' } });

      await waitFor(() => expect(result.current.isSuccess).toBe(true));

      // Verify that queries were invalidated
      expect(invalidateSpy).toHaveBeenCalled();
      expect(setQueryDataSpy).toHaveBeenCalled();
    });
  });
});
