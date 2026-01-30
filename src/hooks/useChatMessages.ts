import {
  useQuery,
  useMutation,
  useQueryClient,
  type UseQueryResult,
  type UseMutationResult,
} from '@tanstack/react-query';
import {
  getChatMessages,
  sendChatMessage,
  markMessageRead,
} from '../services/database';
import type { ChatMessage } from '../types/database';

/**
 * Query key factory for chat messages
 */
const chatMessageKeys = {
  all: ['chatMessages'] as const,
  lists: () => [...chatMessageKeys.all, 'list'] as const,
  list: (limit: number) => [...chatMessageKeys.lists(), limit] as const,
};

/**
 * Hook to fetch chat messages
 * @param limit - Maximum number of messages to fetch (default: 100)
 * @returns Query result with chat messages array, loading state, and error
 *
 * @example
 * ```tsx
 * const { data: messages, isLoading, error } = useChatMessages(50);
 *
 * if (isLoading) return <div>Loading messages...</div>;
 * if (error) return <div>Error: {error.message}</div>;
 * return <MessageList messages={messages} />;
 * ```
 */
export function useChatMessages(limit: number = 100): UseQueryResult<ChatMessage[], Error> {
  return useQuery({
    queryKey: chatMessageKeys.list(limit),
    queryFn: () => getChatMessages(limit),
    staleTime: 30 * 1000, // 30 seconds (chat messages are real-time, so shorter stale time)
    gcTime: 2 * 60 * 1000, // 2 minutes
  });
}

/**
 * Hook to send a new chat message
 * Implements optimistic updates for better UX
 * Automatically invalidates relevant queries on success
 * @returns Mutation result with mutate function, loading state, and error
 *
 * @example
 * ```tsx
 * const sendMessageMutation = useSendMessage();
 *
 * const handleSend = async (text: string) => {
 *   try {
 *     await sendMessageMutation.mutateAsync({
 *       senderId: currentUser.id,
 *       text
 *     });
 *     toast.success('Message sent');
 *   } catch (error) {
 *     toast.error('Failed to send message');
 *   }
 * };
 * ```
 */
export function useSendMessage(): UseMutationResult<
  ChatMessage,
  Error,
  { senderId: string; text: string }
> {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ senderId, text }: { senderId: string; text: string }) =>
      sendChatMessage(senderId, text),
    onMutate: async ({ senderId, text }) => {
      // Cancel any outgoing refetches to avoid overwriting optimistic update
      await queryClient.cancelQueries({ queryKey: chatMessageKeys.lists() });

      // Snapshot the previous value
      const previousMessages = queryClient.getQueriesData({ queryKey: chatMessageKeys.lists() });

      // Optimistically update to the new value
      queryClient.setQueriesData<ChatMessage[]>(
        { queryKey: chatMessageKeys.lists() },
        (old) => {
          if (!old) return old;

          // Create optimistic message with temporary ID
          const optimisticMessage: ChatMessage = {
            id: `temp-${Date.now()}`,
            sender_id: senderId,
            message_text: text,
            sent_at: new Date().toISOString(),
            is_read: false,
          };

          // Add to the beginning of the array (messages are ordered by sent_at descending)
          return [optimisticMessage, ...old];
        }
      );

      // Return context with previous data for rollback
      return { previousMessages };
    },
    onError: (error, variables, context) => {
      // Rollback to previous state on error
      if (context?.previousMessages) {
        context.previousMessages.forEach(([queryKey, data]) => {
          queryClient.setQueryData(queryKey, data);
        });
      }
      console.error('Error sending message:', error);
    },
    onSuccess: () => {
      // Invalidate and refetch message lists to get accurate data
      queryClient.invalidateQueries({ queryKey: chatMessageKeys.lists() });
    },
  });
}

/**
 * Hook to mark a chat message as read
 * Automatically invalidates relevant queries on success
 * @returns Mutation result with mutate function, loading state, and error
 *
 * @example
 * ```tsx
 * const markReadMutation = useMarkMessageRead();
 *
 * const handleMarkRead = async (messageId: string) => {
 *   try {
 *     await markReadMutation.mutateAsync(messageId);
 *   } catch (error) {
 *     console.error('Failed to mark message as read');
 *   }
 * };
 * ```
 */
export function useMarkMessageRead(): UseMutationResult<void, Error, string> {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id: string) => markMessageRead(id),
    onMutate: async (messageId) => {
      // Cancel any outgoing refetches
      await queryClient.cancelQueries({ queryKey: chatMessageKeys.lists() });

      // Snapshot the previous values
      const previousMessages = queryClient.getQueriesData({ queryKey: chatMessageKeys.lists() });

      // Optimistically update the message
      queryClient.setQueriesData<ChatMessage[]>(
        { queryKey: chatMessageKeys.lists() },
        (old) => {
          if (!old) return old;
          return old.map((message) =>
            message.id === messageId ? { ...message, is_read: true } : message
          );
        }
      );

      // Return context for rollback
      return { previousMessages };
    },
    onError: (error, messageId, context) => {
      // Rollback to previous state on error
      if (context?.previousMessages) {
        context.previousMessages.forEach(([queryKey, data]) => {
          queryClient.setQueryData(queryKey, data);
        });
      }
      console.error('Error marking message as read:', error);
    },
    onSuccess: () => {
      // Invalidate and refetch message lists
      queryClient.invalidateQueries({ queryKey: chatMessageKeys.lists() });
    },
  });
}
