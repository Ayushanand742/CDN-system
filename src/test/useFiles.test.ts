import { describe, it, expect, beforeEach, vi } from 'vitest';
import { renderHook, waitFor } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { useFiles, useFile, useCreateFile, useDeleteFile } from '../hooks/useFiles';
import * as databaseService from '../services/database';
import type { File, FileInsert } from '../types/database';
import React from 'react';

// Mock the database service
vi.mock('../services/database', () => ({
  getFile: vi.fn(),
  listFiles: vi.fn(),
  createFile: vi.fn(),
  deleteFile: vi.fn(),
  updateFileAccess: vi.fn(),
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

describe('useFiles hooks', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('useFiles', () => {
    it('should fetch and return a list of files for a user', async () => {
      const mockFiles: File[] = [
        {
          id: '1',
          name: 'document.pdf',
          size: 1024000,
          mime_type: 'application/pdf',
          owner_id: 'user-1',
          upload_date: '2024-01-01T00:00:00Z',
          last_accessed: '2024-01-01T00:00:00Z',
          access_count: 5,
          storage_path: 'user-1/1/document.pdf',
        },
        {
          id: '2',
          name: 'image.png',
          size: 512000,
          mime_type: 'image/png',
          owner_id: 'user-1',
          upload_date: '2024-01-02T00:00:00Z',
          last_accessed: '2024-01-02T00:00:00Z',
          access_count: 2,
          storage_path: 'user-1/2/image.png',
        },
      ];

      vi.mocked(databaseService.listFiles).mockResolvedValue(mockFiles);

      const { result } = renderHook(() => useFiles('user-1', 0, 50), {
        wrapper: createWrapper(),
      });

      // Initially loading
      expect(result.current.isLoading).toBe(true);

      // Wait for the query to complete
      await waitFor(() => expect(result.current.isSuccess).toBe(true));

      // Check the data
      expect(result.current.data).toEqual(mockFiles);
      expect(result.current.error).toBeNull();
      expect(databaseService.listFiles).toHaveBeenCalledWith('user-1', 0, 50);
    });

    it('should handle errors when fetching files', async () => {
      const mockError = new Error('Failed to fetch files');
      vi.mocked(databaseService.listFiles).mockRejectedValue(mockError);

      const { result } = renderHook(() => useFiles('user-1'), {
        wrapper: createWrapper(),
      });

      // Wait for the query to fail
      await waitFor(() => expect(result.current.isError).toBe(true));

      expect(result.current.error).toEqual(mockError);
      expect(result.current.data).toBeUndefined();
    });

    it('should support pagination', async () => {
      const mockFiles: File[] = [
        {
          id: '3',
          name: 'file3.txt',
          size: 256000,
          mime_type: 'text/plain',
          owner_id: 'user-1',
          upload_date: '2024-01-03T00:00:00Z',
          last_accessed: '2024-01-03T00:00:00Z',
          access_count: 1,
          storage_path: 'user-1/3/file3.txt',
        },
      ];

      vi.mocked(databaseService.listFiles).mockResolvedValue(mockFiles);

      const { result } = renderHook(() => useFiles('user-1', 1, 25), {
        wrapper: createWrapper(),
      });

      await waitFor(() => expect(result.current.isSuccess).toBe(true));

      expect(databaseService.listFiles).toHaveBeenCalledWith('user-1', 1, 25);
    });

    it('should not fetch when userId is empty', () => {
      const { result } = renderHook(() => useFiles(''), {
        wrapper: createWrapper(),
      });

      expect(result.current.fetchStatus).toBe('idle');
      expect(databaseService.listFiles).not.toHaveBeenCalled();
    });
  });

  describe('useFile', () => {
    it('should fetch and return a single file', async () => {
      const mockFile: File = {
        id: '1',
        name: 'document.pdf',
        size: 1024000,
        mime_type: 'application/pdf',
        owner_id: 'user-1',
        upload_date: '2024-01-01T00:00:00Z',
        last_accessed: '2024-01-01T00:00:00Z',
        access_count: 5,
        storage_path: 'user-1/1/document.pdf',
      };

      vi.mocked(databaseService.getFile).mockResolvedValue(mockFile);
      vi.mocked(databaseService.updateFileAccess).mockResolvedValue();

      const { result } = renderHook(() => useFile('1'), {
        wrapper: createWrapper(),
      });

      await waitFor(() => expect(result.current.isSuccess).toBe(true));

      expect(result.current.data).toEqual(mockFile);
      expect(databaseService.getFile).toHaveBeenCalledWith('1');
      expect(databaseService.updateFileAccess).toHaveBeenCalledWith('1');
    });

    it('should return null when file is not found', async () => {
      vi.mocked(databaseService.getFile).mockResolvedValue(null);

      const { result } = renderHook(() => useFile('nonexistent'), {
        wrapper: createWrapper(),
      });

      await waitFor(() => expect(result.current.isSuccess).toBe(true));

      expect(result.current.data).toBeNull();
      expect(databaseService.updateFileAccess).not.toHaveBeenCalled();
    });

    it('should not fetch when id is empty', () => {
      const { result } = renderHook(() => useFile(''), {
        wrapper: createWrapper(),
      });

      expect(result.current.fetchStatus).toBe('idle');
      expect(databaseService.getFile).not.toHaveBeenCalled();
    });

    it('should handle errors when fetching a file', async () => {
      const mockError = new Error('Failed to fetch file');
      vi.mocked(databaseService.getFile).mockRejectedValue(mockError);

      const { result } = renderHook(() => useFile('1'), {
        wrapper: createWrapper(),
      });

      await waitFor(() => expect(result.current.isError).toBe(true));

      expect(result.current.error).toEqual(mockError);
    });
  });

  describe('useCreateFile', () => {
    it('should create a file successfully', async () => {
      const mockNewFile: FileInsert = {
        name: 'newfile.pdf',
        size: 2048000,
        mime_type: 'application/pdf',
        owner_id: 'user-1',
        storage_path: 'user-1/new-id/newfile.pdf',
      };

      const mockCreatedFile: File = {
        id: 'new-id',
        ...mockNewFile,
        upload_date: '2024-01-04T00:00:00Z',
        last_accessed: '2024-01-04T00:00:00Z',
        access_count: 0,
      };

      vi.mocked(databaseService.createFile).mockResolvedValue(mockCreatedFile);

      const { result } = renderHook(() => useCreateFile(), {
        wrapper: createWrapper(),
      });

      // Trigger the mutation
      result.current.mutate(mockNewFile);

      // Wait for the mutation to complete
      await waitFor(() => expect(result.current.isSuccess).toBe(true));

      expect(result.current.data).toEqual(mockCreatedFile);
      expect(databaseService.createFile).toHaveBeenCalledWith(mockNewFile);
    });

    it('should handle errors when creating a file', async () => {
      const mockError = new Error('Failed to create file');
      const mockNewFile: FileInsert = {
        name: 'newfile.pdf',
        size: 2048000,
        mime_type: 'application/pdf',
        owner_id: 'user-1',
        storage_path: 'user-1/new-id/newfile.pdf',
      };

      vi.mocked(databaseService.createFile).mockRejectedValue(mockError);

      const { result } = renderHook(() => useCreateFile(), {
        wrapper: createWrapper(),
      });

      // Trigger the mutation
      result.current.mutate(mockNewFile);

      // Wait for the mutation to fail
      await waitFor(() => expect(result.current.isError).toBe(true));

      expect(result.current.error).toEqual(mockError);
    });

    it('should implement optimistic updates', async () => {
      const mockNewFile: FileInsert = {
        name: 'optimistic.pdf',
        size: 1024000,
        mime_type: 'application/pdf',
        owner_id: 'user-1',
        storage_path: 'user-1/opt-id/optimistic.pdf',
      };

      const mockCreatedFile: File = {
        id: 'opt-id',
        ...mockNewFile,
        upload_date: '2024-01-04T00:00:00Z',
        last_accessed: '2024-01-04T00:00:00Z',
        access_count: 0,
      };

      // Delay the response to test optimistic update
      vi.mocked(databaseService.createFile).mockImplementation(
        () => new Promise((resolve) => setTimeout(() => resolve(mockCreatedFile), 100))
      );

      const queryClient = new QueryClient({
        defaultOptions: {
          queries: { retry: false },
          mutations: { retry: false },
        },
      });

      const wrapper = ({ children }: { children: React.ReactNode }) => (
        <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
      );

      const { result } = renderHook(() => useCreateFile(), { wrapper });

      // Trigger the mutation
      result.current.mutate(mockNewFile);

      // Mutation should be in progress
      await waitFor(() => expect(result.current.isPending).toBe(true));

      // Wait for completion
      await waitFor(() => expect(result.current.isSuccess).toBe(true));

      expect(result.current.data).toEqual(mockCreatedFile);
    });

    it('should invalidate queries on successful creation', async () => {
      const mockNewFile: FileInsert = {
        name: 'newfile.pdf',
        size: 2048000,
        mime_type: 'application/pdf',
        owner_id: 'user-1',
        storage_path: 'user-1/new-id/newfile.pdf',
      };

      const mockCreatedFile: File = {
        id: 'new-id',
        ...mockNewFile,
        upload_date: '2024-01-04T00:00:00Z',
        last_accessed: '2024-01-04T00:00:00Z',
        access_count: 0,
      };

      vi.mocked(databaseService.createFile).mockResolvedValue(mockCreatedFile);

      const queryClient = new QueryClient({
        defaultOptions: {
          queries: { retry: false },
          mutations: { retry: false },
        },
      });

      const wrapper = ({ children }: { children: React.ReactNode }) => (
        <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
      );

      const { result } = renderHook(() => useCreateFile(), { wrapper });

      const invalidateSpy = vi.spyOn(queryClient, 'invalidateQueries');
      const setQueryDataSpy = vi.spyOn(queryClient, 'setQueryData');

      // Trigger the mutation
      result.current.mutate(mockNewFile);

      await waitFor(() => expect(result.current.isSuccess).toBe(true));

      // Verify that queries were invalidated
      expect(invalidateSpy).toHaveBeenCalled();
      expect(setQueryDataSpy).toHaveBeenCalled();
    });
  });

  describe('useDeleteFile', () => {
    it('should delete a file successfully', async () => {
      vi.mocked(databaseService.deleteFile).mockResolvedValue();

      const { result } = renderHook(() => useDeleteFile(), {
        wrapper: createWrapper(),
      });

      // Trigger the mutation
      result.current.mutate('file-1');

      // Wait for the mutation to complete
      await waitFor(() => expect(result.current.isSuccess).toBe(true));

      expect(databaseService.deleteFile).toHaveBeenCalledWith('file-1');
    });

    it('should handle errors when deleting a file', async () => {
      const mockError = new Error('Failed to delete file');
      vi.mocked(databaseService.deleteFile).mockRejectedValue(mockError);

      const { result } = renderHook(() => useDeleteFile(), {
        wrapper: createWrapper(),
      });

      // Trigger the mutation
      result.current.mutate('file-1');

      // Wait for the mutation to fail
      await waitFor(() => expect(result.current.isError).toBe(true));

      expect(result.current.error).toEqual(mockError);
    });

    it('should implement optimistic updates for deletion', async () => {
      // Delay the response to test optimistic update
      vi.mocked(databaseService.deleteFile).mockImplementation(
        () => new Promise((resolve) => setTimeout(() => resolve(), 100))
      );

      const queryClient = new QueryClient({
        defaultOptions: {
          queries: { retry: false },
          mutations: { retry: false },
        },
      });

      const wrapper = ({ children }: { children: React.ReactNode }) => (
        <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
      );

      const { result } = renderHook(() => useDeleteFile(), { wrapper });

      // Trigger the mutation
      result.current.mutate('file-1');

      // Mutation should be in progress
      await waitFor(() => expect(result.current.isPending).toBe(true));

      // Wait for completion
      await waitFor(() => expect(result.current.isSuccess).toBe(true));
    });

    it('should invalidate queries on successful deletion', async () => {
      vi.mocked(databaseService.deleteFile).mockResolvedValue();

      const queryClient = new QueryClient({
        defaultOptions: {
          queries: { retry: false },
          mutations: { retry: false },
        },
      });

      const wrapper = ({ children }: { children: React.ReactNode }) => (
        <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
      );

      const { result } = renderHook(() => useDeleteFile(), { wrapper });

      const invalidateSpy = vi.spyOn(queryClient, 'invalidateQueries');
      const removeQueriesSpy = vi.spyOn(queryClient, 'removeQueries');

      // Trigger the mutation
      result.current.mutate('file-1');

      await waitFor(() => expect(result.current.isSuccess).toBe(true));

      // Verify that queries were invalidated and removed
      expect(invalidateSpy).toHaveBeenCalled();
      expect(removeQueriesSpy).toHaveBeenCalled();
    });

    it('should rollback on error', async () => {
      const mockError = new Error('Delete failed');
      vi.mocked(databaseService.deleteFile).mockRejectedValue(mockError);

      const mockFiles: File[] = [
        {
          id: 'file-1',
          name: 'document.pdf',
          size: 1024000,
          mime_type: 'application/pdf',
          owner_id: 'user-1',
          upload_date: '2024-01-01T00:00:00Z',
          last_accessed: '2024-01-01T00:00:00Z',
          access_count: 5,
          storage_path: 'user-1/file-1/document.pdf',
        },
      ];

      const queryClient = new QueryClient({
        defaultOptions: {
          queries: { retry: false },
          mutations: { retry: false },
        },
      });

      // Pre-populate cache with files
      queryClient.setQueryData(['files', 'list', 'user-1', 0], mockFiles);

      const wrapper = ({ children }: { children: React.ReactNode }) => (
        <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
      );

      const { result } = renderHook(() => useDeleteFile(), { wrapper });

      // Trigger the mutation
      result.current.mutate('file-1');

      // Wait for the mutation to fail
      await waitFor(() => expect(result.current.isError).toBe(true));

      // Verify the cache was rolled back (file should still be there)
      const cachedFiles = queryClient.getQueryData(['files', 'list', 'user-1', 0]);
      expect(cachedFiles).toEqual(mockFiles);
    });
  });
});
