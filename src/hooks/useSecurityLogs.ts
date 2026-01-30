import { useQuery } from '@tanstack/react-query';
import { getSecurityLogs } from '../services/database';
import type { SecurityLog } from '../types/database';

/**
 * Hook to fetch security logs with pagination
 * @param page - Page number (0-indexed)
 * @param pageSize - Number of records per page
 * @returns Query result with security logs data
 */
export function useSecurityLogs(page: number = 0, pageSize: number = 50) {
  return useQuery<SecurityLog[], Error>({
    queryKey: ['security-logs', page, pageSize],
    queryFn: () => getSecurityLogs(page, pageSize),
    staleTime: 30000, // Consider data fresh for 30 seconds
    retry: 2,
  });
}
