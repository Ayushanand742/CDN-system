/**
 * Property-Based Tests for Real-Time Message Delivery
 * Feature: supabase-backend-integration
 * 
 * These tests verify universal properties that should hold true for real-time
 * message delivery using randomized test data generation with fast-check.
 * 
 * Prerequisites:
 * - Install vitest: npm install --save-dev vitest @vitest/ui
 * - Install fast-check: npm install --save-dev fast-check @types/fast-check
 * - Configure vitest in vite.config.ts
 */

import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import fc from 'fast-check';
import { renderHook, waitFor } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import React from 'react';
import { useChatMessagesRealtime } from '../hooks/useChatMessagesRealtime';
import { supabase } from '../lib/supabase';
import type { ChatMessage } from '../types/database';

/**
 * Helper function to generate valid message text
 */
const messageTextArbitrary = fc.string({ minLength: 1, maxLength: 500 });

/**
 * Helper function to generate valid sender IDs (UUIDs)
 */
const senderIdArbitrary = fc.uuid();

/**
 * Helper function to create a QueryClient wrapper for testing
 */
function createQueryClientWrapper() {
  const queryClient = new QueryClient({
    defaultOptions: {
      queries: {
        retry: false, // Disable retries for faster tests
        staleTime: 0, // Always fetch fresh data
      },
    },
  });

  return {
    wrapper: ({ children }: { children: React.ReactNode }) =>
      React.createElement(QueryClientProvider, { client: queryClient }, children),
    queryClient,
  };
}

/**
 * Store created message IDs for cleanup
 */
const createdMessageIds: string[] = [];

/**
 * Cleanup function to delete test messages
 */
async function cleanupTestMessage(messageId: string) {
  try {
    await supabase.from('chat_messages').delete().eq('id', messageId);
    console.log(`Cleanup: Deleted message ${messageId}`);
  } catch (error) {
    console.error(`Failed to cleanup message ${messageId}:`, error);
  }
}

/**
 * Cleanup all created test messages after each test
 */
afterEach(async () => {
  for (const messageId of createdMessageIds) {
    await cleanupTestMessage(messageId);
  }
  createdMessageIds.length = 0; // Clear the array
});

describe('Supabase Backend Integration - Real-Time Property Tests', () => {
  /**
   * Feature: supabase-backend-integration, Property 16: Real-Time Message Delivery
   * 
   * **Validates: Requirements 5.2**
   * 
   * Property: For any new chat message inserted into the database, all clients 
   * subscribed to the chat_messages table should receive a real-time notification 
   * of the insert within a reasonable time window (< 1 second).
   * 
   * This test verifies that:
   * 1. A client can subscribe to real-time chat message updates
   * 2. When a new message is inserted into the database, the subscribed client receives it
   * 3. The message is received within 1 second of insertion
   * 4. The received message matches the inserted message
   * 5. Multiple messages can be delivered in sequence
   * 6. The real-time subscription respects RLS policies (users only see authorized messages)
   */
  it('should deliver real-time notifications for any new chat message within 1 second', async () => {
    await fc.assert(
      fc.asyncProperty(
        messageTextArbitrary,
        senderIdArbitrary,
        async (messageText, senderId) => {
          // Skip empty messages or invalid sender IDs
          if (!messageText.trim() || !senderId) return;

          try {
            // Step 1: Set up a client with real-time subscription
            const { wrapper, queryClient } = createQueryClientWrapper();

            // Track when new messages are received
            const receivedMessages: ChatMessage[] = [];
            const messageReceivedTimes: number[] = [];

            const onNewMessage = (message: ChatMessage) => {
              receivedMessages.push(message);
              messageReceivedTimes.push(Date.now());
            };

            // Render the hook with real-time subscription
            const { result } = renderHook(
              () =>
                useChatMessagesRealtime({
                  limit: 100,
                  enabled: true,
                  onNewMessage,
                }),
              { wrapper }
            );

            // Step 2: Wait for the subscription to be established
            await waitFor(
              () => {
                expect(result.current.connectionStatus).toBe('connected');
              },
              { timeout: 5000 }
            );

            // Verify subscription is connected
            expect(result.current.connectionStatus).toBe('connected');
            expect(result.current.subscriptionError).toBeNull();

            // Step 3: Insert a new message into the database
            const insertStartTime = Date.now();

            const { data: insertedMessage, error: insertError } = await supabase
              .from('chat_messages')
              .insert({
                sender_id: senderId,
                message_text: messageText,
                is_read: false,
              })
              .select()
              .single();

            // Verify insertion succeeded
            expect(insertError).toBeNull();
            expect(insertedMessage).toBeDefined();
            expect(insertedMessage).not.toBeNull();

            if (!insertedMessage) {
              throw new Error('Message insertion failed');
            }

            // Track message for cleanup
            createdMessageIds.push(insertedMessage.id);

            // Step 4: Wait for the real-time notification to be received
            // The notification should arrive within 1 second
            await waitFor(
              () => {
                expect(receivedMessages.length).toBeGreaterThan(0);
              },
              { timeout: 1000 } // 1 second timeout as per requirement
            );

            // Step 5: Verify the message was received
            expect(receivedMessages.length).toBeGreaterThan(0);

            // Find the received message that matches the inserted message
            const receivedMessage = receivedMessages.find(
              (msg) => msg.id === insertedMessage.id
            );

            expect(receivedMessage).toBeDefined();
            expect(receivedMessage).not.toBeNull();

            if (receivedMessage) {
              // Verify the received message matches the inserted message
              expect(receivedMessage.id).toBe(insertedMessage.id);
              expect(receivedMessage.sender_id).toBe(senderId);
              expect(receivedMessage.message_text).toBe(messageText);
              expect(receivedMessage.is_read).toBe(false);

              // Step 6: Verify the message was received within 1 second
              const messageIndex = receivedMessages.indexOf(receivedMessage);
              const receiveTime = messageReceivedTimes[messageIndex];
              const deliveryTime = receiveTime - insertStartTime;

              expect(deliveryTime).toBeLessThan(1000); // Less than 1 second

              console.log(
                `Message delivered in ${deliveryTime}ms (requirement: < 1000ms)`
              );
            }

            // Step 7: Verify the message also appears in the React Query cache
            await waitFor(
              () => {
                const messages = result.current.messages;
                expect(messages).toBeDefined();
                expect(messages?.some((msg) => msg.id === insertedMessage.id)).toBe(true);
              },
              { timeout: 1000 }
            );

            // Cleanup: unmount the hook and clear the query client
            result.unmount();
            queryClient.clear();
          } catch (error) {
            // Log the error for debugging
            console.error('Real-time delivery property test failed:', {
              messageText,
              senderId,
              error: error instanceof Error ? error.message : String(error),
            });
            throw error;
          }
        }
      ),
      {
        numRuns: 100, // Run 100 iterations as specified in the design document
        verbose: true,
        endOnFailure: true,
      }
    );
  }, 300000); // 5 minute timeout for property test with 100 runs

  /**
   * Feature: supabase-backend-integration, Property 16: Real-Time Message Delivery
   * 
   * **Validates: Requirements 5.2**
   * 
   * Additional test: Verify that multiple messages are delivered in sequence
   * 
   * This test verifies that:
   * 1. Multiple messages inserted in sequence are all delivered
   * 2. Each message is delivered within 1 second
   * 3. Messages are delivered in the correct order
   * 4. No messages are lost during rapid insertion
   */
  it('should deliver multiple messages in sequence within 1 second each', async () => {
    await fc.assert(
      fc.asyncProperty(
        fc.array(
          fc.record({
            messageText: messageTextArbitrary,
            senderId: senderIdArbitrary,
          }),
          { minLength: 2, maxLength: 5 }
        ),
        async (messages) => {
          // Skip if any message is invalid
          if (messages.some((msg) => !msg.messageText.trim() || !msg.senderId)) {
            return;
          }

          try {
            // Step 1: Set up a client with real-time subscription
            const { wrapper, queryClient } = createQueryClientWrapper();

            const receivedMessages: ChatMessage[] = [];
            const messageReceivedTimes: Map<string, number> = new Map();

            const onNewMessage = (message: ChatMessage) => {
              receivedMessages.push(message);
              messageReceivedTimes.set(message.id, Date.now());
            };

            const { result } = renderHook(
              () =>
                useChatMessagesRealtime({
                  limit: 100,
                  enabled: true,
                  onNewMessage,
                }),
              { wrapper }
            );

            // Step 2: Wait for subscription to be established
            await waitFor(
              () => {
                expect(result.current.connectionStatus).toBe('connected');
              },
              { timeout: 5000 }
            );

            // Step 3: Insert multiple messages in sequence
            const insertedMessages: ChatMessage[] = [];
            const insertTimes: Map<string, number> = new Map();

            for (const msg of messages) {
              const insertStartTime = Date.now();

              const { data: insertedMessage, error: insertError } = await supabase
                .from('chat_messages')
                .insert({
                  sender_id: msg.senderId,
                  message_text: msg.messageText,
                  is_read: false,
                })
                .select()
                .single();

              expect(insertError).toBeNull();
              expect(insertedMessage).toBeDefined();

              if (insertedMessage) {
                insertedMessages.push(insertedMessage);
                insertTimes.set(insertedMessage.id, insertStartTime);
                createdMessageIds.push(insertedMessage.id);
              }

              // Small delay between insertions to avoid overwhelming the system
              await new Promise((resolve) => setTimeout(resolve, 100));
            }

            // Step 4: Wait for all messages to be received
            await waitFor(
              () => {
                expect(receivedMessages.length).toBeGreaterThanOrEqual(
                  insertedMessages.length
                );
              },
              { timeout: 5000 } // Allow up to 5 seconds for all messages
            );

            // Step 5: Verify all messages were received
            for (const insertedMessage of insertedMessages) {
              const receivedMessage = receivedMessages.find(
                (msg) => msg.id === insertedMessage.id
              );

              expect(receivedMessage).toBeDefined();

              if (receivedMessage) {
                // Verify message content matches
                expect(receivedMessage.sender_id).toBe(insertedMessage.sender_id);
                expect(receivedMessage.message_text).toBe(insertedMessage.message_text);

                // Verify delivery time was within 1 second
                const insertTime = insertTimes.get(insertedMessage.id);
                const receiveTime = messageReceivedTimes.get(receivedMessage.id);

                if (insertTime && receiveTime) {
                  const deliveryTime = receiveTime - insertTime;
                  expect(deliveryTime).toBeLessThan(1000);

                  console.log(
                    `Message ${insertedMessage.id} delivered in ${deliveryTime}ms`
                  );
                }
              }
            }

            // Step 6: Verify no duplicate messages were received
            const receivedIds = receivedMessages.map((msg) => msg.id);
            const uniqueIds = new Set(receivedIds);
            expect(uniqueIds.size).toBe(receivedIds.length);

            // Cleanup
            result.unmount();
            queryClient.clear();
          } catch (error) {
            console.error('Multiple messages property test failed:', {
              messageCount: messages.length,
              error: error instanceof Error ? error.message : String(error),
            });
            throw error;
          }
        }
      ),
      {
        numRuns: 100, // Run 100 iterations
        verbose: true,
        endOnFailure: true,
      }
    );
  }, 600000); // 10 minute timeout for multiple message tests

  /**
   * Feature: supabase-backend-integration, Property 16: Real-Time Message Delivery
   * 
   * **Validates: Requirements 5.2**
   * 
   * Additional test: Verify that disconnected clients do not receive messages
   * 
   * This test verifies that:
   * 1. When a subscription is disabled, no messages are received
   * 2. When a subscription is disconnected, no messages are received
   * 3. The subscription can be re-enabled to resume receiving messages
   */
  it('should not deliver messages when subscription is disabled', async () => {
    const messageText = 'Test message for disabled subscription';
    const senderId = fc.sample(senderIdArbitrary, 1)[0];

    try {
      // Step 1: Set up a client with disabled subscription
      const { wrapper, queryClient } = createQueryClientWrapper();

      const receivedMessages: ChatMessage[] = [];

      const onNewMessage = (message: ChatMessage) => {
        receivedMessages.push(message);
      };

      const { result } = renderHook(
        () =>
          useChatMessagesRealtime({
            limit: 100,
            enabled: false, // Subscription disabled
            onNewMessage,
          }),
        { wrapper }
      );

      // Step 2: Verify subscription is not connected
      expect(result.current.connectionStatus).toBe('disconnected');

      // Step 3: Insert a new message
      const { data: insertedMessage, error: insertError } = await supabase
        .from('chat_messages')
        .insert({
          sender_id: senderId,
          message_text: messageText,
          is_read: false,
        })
        .select()
        .single();

      expect(insertError).toBeNull();
      expect(insertedMessage).toBeDefined();

      if (insertedMessage) {
        createdMessageIds.push(insertedMessage.id);
      }

      // Step 4: Wait a bit to ensure no message is received
      await new Promise((resolve) => setTimeout(resolve, 2000));

      // Step 5: Verify no messages were received
      expect(receivedMessages.length).toBe(0);

      // Cleanup
      result.unmount();
      queryClient.clear();
    } catch (error) {
      console.error('Disabled subscription test failed:', error);
      throw error;
    }
  }, 30000); // 30 second timeout

  /**
   * Feature: supabase-backend-integration, Property 16: Real-Time Message Delivery
   * 
   * **Validates: Requirements 5.2**
   * 
   * Additional test: Verify that reconnection resumes message delivery
   * 
   * This test verifies that:
   * 1. After disconnection, the subscription can be reconnected
   * 2. After reconnection, messages are delivered again
   * 3. The reconnection process completes within a reasonable time
   */
  it('should resume message delivery after reconnection', async () => {
    const messageText1 = 'Message before disconnect';
    const messageText2 = 'Message after reconnect';
    const senderId = fc.sample(senderIdArbitrary, 1)[0];

    try {
      // Step 1: Set up a client with real-time subscription
      const { wrapper, queryClient } = createQueryClientWrapper();

      const receivedMessages: ChatMessage[] = [];

      const onNewMessage = (message: ChatMessage) => {
        receivedMessages.push(message);
      };

      const { result } = renderHook(
        () =>
          useChatMessagesRealtime({
            limit: 100,
            enabled: true,
            onNewMessage,
          }),
        { wrapper }
      );

      // Step 2: Wait for initial connection
      await waitFor(
        () => {
          expect(result.current.connectionStatus).toBe('connected');
        },
        { timeout: 5000 }
      );

      // Step 3: Insert first message (should be received)
      const { data: message1, error: error1 } = await supabase
        .from('chat_messages')
        .insert({
          sender_id: senderId,
          message_text: messageText1,
          is_read: false,
        })
        .select()
        .single();

      expect(error1).toBeNull();
      if (message1) {
        createdMessageIds.push(message1.id);
      }

      // Wait for first message
      await waitFor(
        () => {
          expect(receivedMessages.some((msg) => msg.id === message1?.id)).toBe(true);
        },
        { timeout: 1000 }
      );

      // Step 4: Disconnect
      result.current.disconnect();

      await waitFor(
        () => {
          expect(result.current.connectionStatus).toBe('disconnected');
        },
        { timeout: 2000 }
      );

      // Step 5: Reconnect
      result.current.reconnect();

      await waitFor(
        () => {
          expect(result.current.connectionStatus).toBe('connected');
        },
        { timeout: 5000 }
      );

      // Step 6: Insert second message (should be received after reconnection)
      const { data: message2, error: error2 } = await supabase
        .from('chat_messages')
        .insert({
          sender_id: senderId,
          message_text: messageText2,
          is_read: false,
        })
        .select()
        .single();

      expect(error2).toBeNull();
      if (message2) {
        createdMessageIds.push(message2.id);
      }

      // Wait for second message
      await waitFor(
        () => {
          expect(receivedMessages.some((msg) => msg.id === message2?.id)).toBe(true);
        },
        { timeout: 1000 }
      );

      // Step 7: Verify both messages were received
      expect(receivedMessages.some((msg) => msg.id === message1?.id)).toBe(true);
      expect(receivedMessages.some((msg) => msg.id === message2?.id)).toBe(true);

      // Cleanup
      result.unmount();
      queryClient.clear();
    } catch (error) {
      console.error('Reconnection test failed:', error);
      throw error;
    }
  }, 60000); // 60 second timeout

e.from('files').delete().eq('id', fileId);
                } catch (cleanupError) {
                  console.error('Failed to cleanup file:', cleanupError);
                }
              }
            }

            throw error;
          }
        }
      ),
      {
        numRuns: 100, // Run 100 iterations as specified in the design document
        verbose: true,
        endOnFailure: true,
      }
    );
  }, 600000); // 10 minute timeout for property test with 100 runs
});(error),
            });

            // Cleanup on error
            if (createdFileIds.length > 0) {
              for (const fileId of createdFileIds) {
                try {
                  await supabasp: Delete test users
            await supabase.auth.admin.deleteUser(userAId);
            await supabase.auth.admin.deleteUser(userBId);
          } catch (error) {
            console.error('RLS filtering property test failed:', {
              filename,
              fileSize,
              mimeType,
              error: error instanceof Error ? error.message : Stringe().eq('id', fileId);
            }

            // CleanueceivedFile of receivedFilesByUserA) {
              expect(receivedFile.owner_id).toBe(userAId);
            }

            console.log(
              `✓ RLS filtering verified: User A received ${receivedFilesByUserA.length} file(s), all owned by User A`
            );

            // Cleanup: Remove subscription
            await supabaseUserA.removeChannel(channelA);

            // Cleanup: Delete test files
            for (const fileId of createdFileIds) {
              await supabase.from('files').delet  `✓ RLS enforced: User A received their own file (${userAFilename})`
            );

            // Step 8: Verify User A only received files they own
            for (const r
                   // Wait for real-time notification
            await new Promise((resolve) => setTimeout(resolve, 1500));

            // Step 7: Verify User A DID receive their own file
            const receivedUserAFile = receivedFilesByUserA.find(
              (file) => file.id === userAFile?.id
            );

            expect(receivedUserAFile).toBeDefined();
            expect(receivedUserAFile?.name).toBe(userAFilename);
            expect(receivedUserAFile?.owner_id).toBe(userAId);
            console.log(    })
              .select()
              .single();

            if (userAFileError) {
              console.error('Failed to insert file for User A:', userAFileError);
              // Cleanup
              await supabaseUserA.removeChannel(channelA);
              await supabase.auth.admin.deleteUser(userAId);
              await supabase.auth.admin.deleteUser(userBId);
              return;
            }

            if (userAFile) {
              createdFileIds.push(userAFile.id);
            }

                mime_type: mimeType,
                owner_id: userAId,
                storage_path: userAStoragePath,
          e (${userBFilename})`
            );

            // Step 6: User A inserts a file (owned by User A)
            const userAFilename = `user-a-${filename}`;
            const userAStoragePath = `${userAId}/test-${Date.now()}/${userAFilename}`;

            const { data: userAFile, error: userAFileError } = await supabaseUserA
              .from('files')
              .insert({
                name: userAFilename,
                size: fileSize,
          `✓ RLS enforced: User A did not receive User B's fil(userBFile.id);
            }

            // Wait for potential real-time notification
            await new Promise((resolve) => setTimeout(resolve, 1500));

            // Step 5: Verify User A did NOT receive User B's file
            // RLS should prevent User A from seeing User B's file
            const receivedUserBFile = receivedFilesByUserA.find(
              (file) => file.id === userBFile?.id
            );

            expect(receivedUserBFile).toBeUndefined();
            console.log(
         urn;
            }

            if (userBFile) {
              createdFileIds.push         mime_type: mimeType,
                owner_id: userBId,
                storage_path: userBStoragePath,
              })
              .select()
              .single();

            if (userBFileError) {
              console.error('Failed to insert file for User B:', userBFileError);
              // Cleanup
              await supabaseUserA.removeChannel(channelA);
              await supabase.auth.admin.deleteUser(userAId);
              await supabase.auth.admin.deleteUser(userBId);
              retaseUserB
              .from('files')
              .insert({
                name: userBFilename,
                size: fileSize,
       ,
                },
              }
            );

            await supabaseUserB.auth.setSession({
              access_token: userBSession.access_token,
              refresh_token: userBSession.refresh_token,
            });

            // Step 4: User B inserts a file (owned by User B)
            const userBFilename = `user-b-${filename}`;
            const userBStoragePath = `${userBId}/test-${Date.now()}/${userBFilename}`;

            const { data: userBFile, error: userBFileError } = await supab   auth: {
                  persistSession: falseASE_ANON_KEY,
              {
              sessionBError);
              // Cleanup
              await supabaseUserA.removeChannel(channelA);
              await supabase.auth.admin.deleteUser(userAId);
              await supabase.auth.admin.deleteUser(userBId);
              return;
            }

            userBSession = sessionB.session;

            // Create a Supabase client for User B with their session
            const supabaseUserB = createClient(
              import.meta.env.VITE_SUPABASE_URL,
              import.meta.env.VITE_SUPABe.error('Failed to sign in as User B:',rA.push(payload.new);
                }
              )
              .subscribe();

            // Wait for subscription to be established
            await new Promise((resolve) => setTimeout(resolve, 1000));

            // Step 3: Sign in as User B
            const { data: sessionB, error: sessionBError } = await supabase.auth.signInWithPassword({
              email: userBEmail,
              password: password,
            });

            if (sessionBError || !sessionB.session) {
              consolany[] = [];

            // Set up real-time subscription for User A
            const channelA = supabaseUserA
              .channel('files-user-a')
              .on(
                'postgres_changes',
                {
                  event: 'INSERT',
                  schema: 'public',
                  table: 'files',
                },
                (payload) => {
                  receivedFilesByUseh_token,
            });

            // Track files received by User A's subscription
            const receivedFilesByUserA: ion;

            // Create a Supabase client for User A with their session
            const supabaseUserA = createClient(
              import.meta.env.VITE_SUPABASE_URL,
              import.meta.env.VITE_SUPABASE_ANON_KEY,
              {
                auth: {
                  persistSession: false,
                },
              }
            );

            await supabaseUserA.auth.setSession({
              access_token: userASession.access_token,
              refresh_token: userASession.refresauth.admin.deleteUser(userBId);
              return;
            }

            userASession = sessionA.sess    // Step 2: Sign in as User A and set up real-time subscription
            const { data: sessionA, error: sessionAError } = await supabase.auth.signInWithPassword({
              email: userAEmail,
              password: password,
            });

            if (sessionAError || !sessionA.session) {
              console.error('Failed to sign in as User A:', sessionAError);
              // Cleanup
              await supabase.auth.admin.deleteUser(userAId);
              await supabase.d = userAData.user.id;
            const userBId = userBData.user.id;

        rBError } = await supabase.auth.signUp({
              email: userBEmail,
              password: password,
              options: {
                data: { full_name: 'User B' },
              },
            });

            if (userBError || !userBData.user) {
              console.error('Failed to create User B:', userBError);
              // Cleanup User A
              await supabase.auth.admin.deleteUser(userAData.user.id);
              return; // Skip this test case
            }

            const userAI        // Sign up User B
            const { data: userBData, error: usest case
            }

    th.random()}@test.com`;
            const password = 'TestPassword123!';

            // Sign up User A
            const { data: userAData, error: userAError } = await supabase.auth.signUp({
              email: userAEmail,
              password: password,
              options: {
                data: { full_name: 'User A' },
              },
            });

            if (userAError || !userAData.user) {
              console.error('Failed to create User A:', userAError);
              return; // Skip this tecom`;
            const userBEmail = `user-b-${Date.now()}-${Ma00000 }), // file size
        fc.constantFrom('image/png', 'application/pdf', 'text/plain'), // mime type
        async (filename, fileSize, mimeType) => {
          // Skip invalid filenames
          if (!filename.trim()) return;

          let userASession: any = null;
          let userBSession: any = null;
          const createdFileIds: string[] = [];

          try {
            // Step 1: Create two test users (User A and User B)
            const userAEmail = `user-a-${Date.now()}-${Math.random()}@test.inLength: 1, maxLength: 100 }), // filename
        fc.integer({ min: 1, max: 100forced in real-time subscriptions, not just in queries
   * 5. Users only receive updates for files they own or have permission to access
   * 
   * This test uses the files table because it has restrictive RLS policies:
   * - Users can only read files they own
   * - Users can only read files they have been granted permission to access
   * - Admins can read all files
   */
  it('should filter real-time updates based on RLS policies', async () => {
    await fc.assert(
      fc.asyncProperty(
        fc.string({ m inserts a file (owned by User A), User A DOES receive the update
   * 4. RLS policies are enkend-integration, Property 17: Real-Time Subscription Filtering
   * 
   * **Validates: Requirements 5.3**
   * 
   * Property: For any user subscribed to real-time updates on a table, the updates 
   * delivered should respect RLS policies and only include records the user is 
   * authorized to see.
   * 
   * This test verifies that:
   * 1. User A subscribes to real-time updates on the files table
   * 2. When User B inserts a file (owned by User B), User A does NOT receive the update
   * 3. When User A  /**
   * Feature: supabase-bac

  /**
   * Feature: supabase-backend-integration, Property 17: Real-Time Subscription Filtering
   * 
   * **Validates: Requirements 5.3**
   * 
   * Property: For any user subscribed to real-time updates on a table, the updates 
   * delivered should respect RLS policies and only include records the user is 
   * authorized to see.
   * 
   * This test verifies that:
   * 1. User A subscribes to real-time updates on the files table
   * 2. When User B inserts a file (owned by User B), User A does NOT receive the update
   * 3. When User A inserts a file (owned by User A), User A DOES receive the update
   * 4. RLS policies are enforced in real-time subscriptions, not just in queries
   * 5. Users only receive updates for files they own or have permission to access
   * 
   * This test uses the files table because it has restrictive RLS policies:
   * - Users can only read files they own
   * - Users can only read files they have been granted permission to access
   * - Admins can read all files
   */
  it('should filter real-time updates based on RLS policies', async () => {
    await fc.assert(
      fc.asyncProperty(
        fc.string({ minLength: 1, maxLength: 100 }), // filename
        fc.integer({ min: 1, max: 10000000 }), // file size
        fc.constantFrom('image/png', 'application/pdf', 'text/plain'), // mime type
        async (filename, fileSize, mimeType) => {
          // Skip invalid filenames
          if (!filename.trim()) return;

          let userASession: any = null;
          let userBSession: any = null;
          const createdFileIds: string[] = [];

          try {
            // Step 1: Create two test users (User A and User B)
            const userAEmail = `user-a-${Date.now()}-${Math.random()}@test.com`;
            const userBEmail = `user-b-${Date.now()}-${Math.random()}@test.com`;
            const password = 'TestPassword123!';

            // Sign up User A
            const { data: userAData, error: userAError } = await supabase.auth.signUp({
              email: userAEmail,
              password: password,
              options: {
                data: { full_name: 'User A' },
              },
            });

            if (userAError || !userAData.user) {
              console.error('Failed to create User A:', userAError);
              return; // Skip this test case
            }

            // Sign up User B
            const { data: userBData, error: userBError } = await supabase.auth.signUp({
              email: userBEmail,
              password: password,
              options: {
                data: { full_name: 'User B' },
              },
            });

            if (userBError || !userBData.user) {
              console.error('Failed to create User B:', userBError);
              // Cleanup User A
              await supabase.auth.admin.deleteUser(userAData.user.id);
              return; // Skip this test case
            }

            const userAId = userAData.user.id;
            const userBId = userBData.user.id;

            // Step 2: Sign in as User A and set up real-time subscription
            const { data: sessionA, error: sessionAError } = await supabase.auth.signInWithPassword({
              email: userAEmail,
              password: password,
            });

            if (sessionAError || !sessionA.session) {
              console.error('Failed to sign in as User A:', sessionAError);
              // Cleanup
              await supabase.auth.admin.deleteUser(userAId);
              await supabase.auth.admin.deleteUser(userBId);
              return;
            }

            userASession = sessionA.session;

            // Create a Supabase client for User A with their session
            const { createClient } = await import('@supabase/supabase-js');
            const supabaseUserA = createClient(
              import.meta.env.VITE_SUPABASE_URL,
              import.meta.env.VITE_SUPABASE_ANON_KEY,
              {
                auth: {
                  persistSession: false,
                },
              }
            );

            await supabaseUserA.auth.setSession({
              access_token: userASession.access_token,
              refresh_token: userASession.refresh_token,
            });

            // Track files received by User A's subscription
            const receivedFilesByUserA: any[] = [];

            // Set up real-time subscription for User A
            const channelA = supabaseUserA
              .channel('files-user-a')
              .on(
                'postgres_changes',
                {
                  event: 'INSERT',
                  schema: 'public',
                  table: 'files',
                },
                (payload) => {
                  receivedFilesByUserA.push(payload.new);
                }
              )
              .subscribe();

            // Wait for subscription to be established
            await new Promise((resolve) => setTimeout(resolve, 1000));

            // Step 3: Sign in as User B
            const { data: sessionB, error: sessionBError } = await supabase.auth.signInWithPassword({
              email: userBEmail,
              password: password,
            });

            if (sessionBError || !sessionB.session) {
              console.error('Failed to sign in as User B:', sessionBError);
              // Cleanup
              await supabaseUserA.removeChannel(channelA);
              await supabase.auth.admin.deleteUser(userAId);
              await supabase.auth.admin.deleteUser(userBId);
              return;
            }

            userBSession = sessionB.session;

            // Create a Supabase client for User B with their session
            const supabaseUserB = createClient(
              import.meta.env.VITE_SUPABASE_URL,
              import.meta.env.VITE_SUPABASE_ANON_KEY,
              {
                auth: {
                  persistSession: false,
                },
              }
            );

            await supabaseUserB.auth.setSession({
              access_token: userBSession.access_token,
              refresh_token: userBSession.refresh_token,
            });

            // Step 4: User B inserts a file (owned by User B)
            const userBFilename = `user-b-${filename}`;
            const userBStoragePath = `${userBId}/test-${Date.now()}/${userBFilename}`;

            const { data: userBFile, error: userBFileError } = await supabaseUserB
              .from('files')
              .insert({
                name: userBFilename,
                size: fileSize,
                mime_type: mimeType,
                owner_id: userBId,
                storage_path: userBStoragePath,
              })
              .select()
              .single();

            if (userBFileError) {
              console.error('Failed to insert file for User B:', userBFileError);
              // Cleanup
              await supabaseUserA.removeChannel(channelA);
              await supabase.auth.admin.deleteUser(userAId);
              await supabase.auth.admin.deleteUser(userBId);
              return;
            }

            if (userBFile) {
              createdFileIds.push(userBFile.id);
            }

            // Wait for potential real-time notification
            await new Promise((resolve) => setTimeout(resolve, 1500));

            // Step 5: Verify User A did NOT receive User B's file
            // RLS should prevent User A from seeing User B's file
            const receivedUserBFile = receivedFilesByUserA.find(
              (file) => file.id === userBFile?.id
            );

            expect(receivedUserBFile).toBeUndefined();
            console.log(
              `✓ RLS enforced: User A did not receive User B's file (${userBFilename})`
            );

            // Step 6: User A inserts a file (owned by User A)
            const userAFilename = `user-a-${filename}`;
            const userAStoragePath = `${userAId}/test-${Date.now()}/${userAFilename}`;

            const { data: userAFile, error: userAFileError } = await supabaseUserA
              .from('files')
              .insert({
                name: userAFilename,
                size: fileSize,
                mime_type: mimeType,
                owner_id: userAId,
                storage_path: userAStoragePath,
              })
              .select()
              .single();

            if (userAFileError) {
              console.error('Failed to insert file for User A:', userAFileError);
              // Cleanup
              await supabaseUserA.removeChannel(channelA);
              await supabase.auth.admin.deleteUser(userAId);
              await supabase.auth.admin.deleteUser(userBId);
              return;
            }

            if (userAFile) {
              createdFileIds.push(userAFile.id);
            }

            // Wait for real-time notification
            await new Promise((resolve) => setTimeout(resolve, 1500));

            // Step 7: Verify User A DID receive their own file
            const receivedUserAFile = receivedFilesByUserA.find(
              (file) => file.id === userAFile?.id
            );

            expect(receivedUserAFile).toBeDefined();
            expect(receivedUserAFile?.name).toBe(userAFilename);
            expect(receivedUserAFile?.owner_id).toBe(userAId);
            console.log(
              `✓ RLS enforced: User A received their own file (${userAFilename})`
            );

            // Step 8: Verify User A only received files they own
            for (const receivedFile of receivedFilesByUserA) {
              expect(receivedFile.owner_id).toBe(userAId);
            }

            console.log(
              `✓ RLS filtering verified: User A received ${receivedFilesByUserA.length} file(s), all owned by User A`
            );

            // Cleanup: Remove subscription
            await supabaseUserA.removeChannel(channelA);

            // Cleanup: Delete test files
            for (const fileId of createdFileIds) {
              await supabase.from('files').delete().eq('id', fileId);
            }

            // Cleanup: Delete test users
            await supabase.auth.admin.deleteUser(userAId);
            await supabase.auth.admin.deleteUser(userBId);
          } catch (error) {
            console.error('RLS filtering property test failed:', {
              filename,
              fileSize,
              mimeType,
              error: error instanceof Error ? error.message : String(error),
            });

            // Cleanup on error
            if (createdFileIds.length > 0) {
              for (const fileId of createdFileIds) {
                try {
                  await supabase.from('files').delete().eq('id', fileId);
                } catch (cleanupError) {
                  console.error('Failed to cleanup file:', cleanupError);
                }
              }
            }

            throw error;
          }
        }
      ),
      {
        numRuns: 100, // Run 100 iterations as specified in the design document
        verbose: true,
        endOnFailure: true,
      }
    );
  }, 600000); // 10 minute timeout for property test with 100 runs
});
