import {
  useQuery,
  useMutation,
  useQueryClient,
  type UseQueryResult,
  type UseMutationResult,
} from '@tanstack/react-query';
import {
  getFile,
  listFiles,
  listAllFiles,
  createFile,
  deleteFile,
  updateFileAccess,
} from '../services/database';
import type { File, FileInsert } from '../types/database';

/**
 * Query key factory for files
 */
const fileKeys = {
  all: ['files'] as const,
  lists: () => [...fileKeys.all, 'list'] as const,
  list: (userId: string, page: number) => [...fileKeys.lists(), userId, page] as const,
  details: () => [...fileKeys.all, 'detail'] as const,
  detail: (id: string) => [...fileKeys.details(), id] as const,
};

/**
 * Hook to fetch a paginated list of files for a user
 * @param userId - User ID to filter files by owner
 * @param page - Page number (0-indexed)
 * @param pageSize - Number of records per page (default: 50)
 * @returns Query result with files array, loading state, and error
 *
 * @example
 * ```tsx
 * const { data: files, isLoading, error } = useFiles(userId, 0);
 *
 * if (isLoading) return <div>Loading...</div>;
 * if (error) return <div>Error: {error.message}</div>;
 * return <FileList files={files} />;
 * ```
 */
export function useFiles(
  userId: string,
  page: number = 0,
  pageSize: number = 50
): UseQueryResult<File[], Error> {
  return useQuery({
    queryKey: fileKeys.list(userId, page),
    queryFn: () => listFiles(userId, page, pageSize),
    enabled: !!userId, // Only run query if userId is provided
    staleTime: 2 * 60 * 1000, // 2 minutes (files change more frequently)
    gcTime: 5 * 60 * 1000, // 5 minutes
  });
}

/**
 * Hook to fetch all files (admin only) with pagination
 * @param page - Page number (0-indexed)
 * @param pageSize - Number of records per page (default: 50)
 * @returns Query result with files array, loading state, and error
 *
 * @example
 * ```tsx
 * const { data: files, isLoading, error } = useAllFiles(0);
 *
 * if (isLoading) return <div>Loading...</div>;
 * if (error) return <div>Error: {error.message}</div>;
 * return <FileList files={files} />;
 * ```
 */
export function useAllFiles(
  page: number = 0,
  pageSize: number = 50
): UseQueryResult<File[], Error> {
  return useQuery({
    queryKey: [...fileKeys.all, 'all', page],
    queryFn: () => listAllFiles(page, pageSize),
    staleTime: 2 * 60 * 1000, // 2 minutes
    gcTime: 5 * 60 * 1000, // 5 minutes
  });
}

/**
 * Hook to fetch a single file by ID
 * @param id - File ID
 * @returns Query result with file object, loading state, and error
 *
 * @example
 * ```tsx
 * const { data: file, isLoading, error } = useFile(fileId);
 *
 * if (isLoading) return <div>Loading...</div>;
 * if (error) return <div>Error: {error.message}</div>;
 * if (!file) return <div>File not found</div>;
 * return <FileDetails file={file} />;
 * ```
 */
export function useFile(id: string): UseQueryResult<File | null, Error> {
  return useQuery({
    queryKey: fileKeys.detail(id),
    queryFn: async () => {
      const file = await getFile(id);
      // Update access tracking when file is fetched
      if (file) {
        await updateFileAccess(id);
      }
      return file;
    },
    enabled: !!id, // Only run query if id is provided
    staleTime: 2 * 60 * 1000, // 2 minutes
    gcTime: 5 * 60 * 1000, // 5 minutes
  });
}

/**
 * Hook to create a new file record
 * Implements optimistic updates for better UX
 * Automatically invalidates relevant queries on success
 * @returns Mutation result with mutate function, loading state, and error
 *
 * @example
 * ```tsx
 * const createFileMutation = useCreateFile();
 *
 * const handleUpload = async (fileData: FileInsert) => {
 *   try {
 *     const newFile = await createFileMutation.mutateAsync(fileData);
 *     toast.success('File uploaded successfully');
 *     return newFile;
 *   } catch (error) {
 *     toast.error('Failed to upload file');
 *   }
 * };
 * ```
 */
export function useCreateFile(): UseMutationResult<File, Error, FileInsert> {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (file: FileInsert) => createFile(file),
    onMutate: async (newFile) => {
      // Cancel any outgoing refetches to avoid overwriting optimistic update
      await queryClient.cancelQueries({ queryKey: fileKeys.lists() });

      // Snapshot the previous value
      const previousFiles = queryClient.getQueriesData({ queryKey: fileKeys.lists() });

      // Optimistically update to the new value
      queryClient.setQueriesData<File[]>(
        { queryKey: fileKeys.lists() },
        (old) => {
          if (!old) return old;
          
          // Create optimistic file with temporary ID
          const optimisticFile: File = {
            id: `temp-${Date.now()}`,
            name: newFile.name,
            size: newFile.size,
            mime_type: newFile.mime_type,
            owner_id: newFile.owner_id,
            storage_path: newFile.storage_path,
            upload_date: new Date().toISOString(),
            last_accessed: new Date().toISOString(),
            access_count: 0,
          };
          
          return [optimisticFile, ...old];
        }
      );

      // Return context with previous data for rollback
      return { previousFiles };
    },
    onError: (error, newFile, context) => {
      // Rollback to previous state on error
      if (context?.previousFiles) {
        context.previousFiles.forEach(([queryKey, data]) => {
          queryClient.setQueryData(queryKey, data);
        });
      }
      console.error('Error creating file:', error);
    },
    onSuccess: (createdFile) => {
      // Invalidate and refetch file lists to get accurate data
      queryClient.invalidateQueries({ queryKey: fileKeys.lists() });
      
      // Set the specific file in cache
      queryClient.setQueryData(fileKeys.detail(createdFile.id), createdFile);
    },
  });
}

/**
 * Hook to delete a file record
 * Implements optimistic updates for better UX
 * Automatically invalidates relevant queries on success
 * @returns Mutation result with mutate function, loading state, and error
 *
 * @example
 * ```tsx
 * const deleteFileMutation = useDeleteFile();
 *
 * const handleDelete = async (fileId: string) => {
 *   if (confirm('Are you sure you want to delete this file?')) {
 *     try {
 *       await deleteFileMutation.mutateAsync(fileId);
 *       toast.success('File deleted successfully');
 *     } catch (error) {
 *       toast.error('Failed to delete file');
 *     }
 *   }
 * };
 * ```
 */
export function useDeleteFile(): UseMutationResult<void, Error, string> {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id: string) => deleteFile(id),
    onMutate: async (deletedId) => {
      // Cancel any outgoing refetches
      await queryClient.cancelQueries({ queryKey: fileKeys.lists() });
      await queryClient.cancelQueries({ queryKey: fileKeys.detail(deletedId) });

      // Snapshot the previous values
      const previousFiles = queryClient.getQueriesData({ queryKey: fileKeys.lists() });
      const previousFile = queryClient.getQueryData(fileKeys.detail(deletedId));

      // Optimistically remove the file from all lists
      queryClient.setQueriesData<File[]>(
        { queryKey: fileKeys.lists() },
        (old) => {
          if (!old) return old;
          return old.filter((file) => file.id !== deletedId);
        }
      );

      // Remove the specific file from cache
      queryClient.removeQueries({ queryKey: fileKeys.detail(deletedId) });

      // Return context for rollback
      return { previousFiles, previousFile, deletedId };
    },
    onError: (error, deletedId, context) => {
      // Rollback to previous state on error
      if (context?.previousFiles) {
        context.previousFiles.forEach(([queryKey, data]) => {
          queryClient.setQueryData(queryKey, data);
        });
      }
      if (context?.previousFile) {
        queryClient.setQueryData(fileKeys.detail(context.deletedId), context.previousFile);
      }
      console.error('Error deleting file:', error);
    },
    onSuccess: (_, deletedId) => {
      // Invalidate and refetch file lists
      queryClient.invalidateQueries({ queryKey: fileKeys.lists() });
      
      // Ensure the deleted file is removed from cache
      queryClient.removeQueries({ queryKey: fileKeys.detail(deletedId) });
    },
  });
}
