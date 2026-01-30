import { useQuery, useMutation, useQueryClient, type UseQueryResult, type UseMutationResult } from '@tanstack/react-query';
import { getUser, updateUser, listUsers } from '../services/database';
import type { User, UserUpdate } from '../types/database';

/**
 * Query key factory for users
 */
const userKeys = {
  all: ['users'] as const,
  lists: () => [...userKeys.all, 'list'] as const,
  list: (page: number) => [...userKeys.lists(), page] as const,
  details: () => [...userKeys.all, 'detail'] as const,
  detail: (id: string) => [...userKeys.details(), id] as const,
};

/**
 * Hook to fetch a paginated list of users
 * @param page - Page number (0-indexed)
 * @param pageSize - Number of records per page (default: 50)
 * @returns Query result with users array, loading state, and error
 * 
 * @example
 * ```tsx
 * const { data: users, isLoading, error } = useUsers(0);
 * 
 * if (isLoading) return <div>Loading...</div>;
 * if (error) return <div>Error: {error.message}</div>;
 * return <UserList users={users} />;
 * ```
 */
export function useUsers(page: number = 0, pageSize: number = 50): UseQueryResult<User[], Error> {
  return useQuery({
    queryKey: userKeys.list(page),
    queryFn: () => listUsers(page, pageSize),
    staleTime: 5 * 60 * 1000, // 5 minutes
    gcTime: 10 * 60 * 1000, // 10 minutes (formerly cacheTime)
  });
}

/**
 * Hook to fetch a single user by ID
 * @param id - User ID
 * @returns Query result with user object, loading state, and error
 * 
 * @example
 * ```tsx
 * const { data: user, isLoading, error } = useUser(userId);
 * 
 * if (isLoading) return <div>Loading...</div>;
 * if (error) return <div>Error: {error.message}</div>;
 * if (!user) return <div>User not found</div>;
 * return <UserProfile user={user} />;
 * ```
 */
export function useUser(id: string): UseQueryResult<User | null, Error> {
  return useQuery({
    queryKey: userKeys.detail(id),
    queryFn: () => getUser(id),
    enabled: !!id, // Only run query if id is provided
    staleTime: 5 * 60 * 1000, // 5 minutes
    gcTime: 10 * 60 * 1000, // 10 minutes
  });
}

/**
 * Hook to update a user's information
 * Automatically invalidates relevant queries on success
 * @returns Mutation result with mutate function, loading state, and error
 * 
 * @example
 * ```tsx
 * const updateUserMutation = useUpdateUser();
 * 
 * const handleUpdateRole = async () => {
 *   try {
 *     await updateUserMutation.mutateAsync({
 *       id: userId,
 *       updates: { role: 'admin' }
 *     });
 *     toast.success('User updated successfully');
 *   } catch (error) {
 *     toast.error('Failed to update user');
 *   }
 * };
 * ```
 */
export function useUpdateUser(): UseMutationResult<
  User,
  Error,
  { id: string; updates: UserUpdate }
> {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, updates }: { id: string; updates: UserUpdate }) =>
      updateUser(id, updates),
    onSuccess: (updatedUser) => {
      // Invalidate and refetch user lists
      queryClient.invalidateQueries({ queryKey: userKeys.lists() });
      
      // Update the specific user in cache
      queryClient.setQueryData(userKeys.detail(updatedUser.id), updatedUser);
    },
    onError: (error) => {
      console.error('Error updating user:', error);
    },
  });
}
