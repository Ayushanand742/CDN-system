-- Migration: Create chat_messages table
-- Description: Creates the chat_messages table for storing support chat messages
-- Requirements: 1.4, 1.6, 1.7
-- Task: 2.4

-- Create chat_messages table
-- This table stores chat messages for the support chat system
CREATE TABLE chat_messages (
  -- Primary key - unique identifier for each message
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  
  -- Foreign key to users table - the sender of the message
  sender_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  
  -- The text content of the message
  message_text TEXT NOT NULL,
  
  -- Timestamp when message was sent
  sent_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  
  -- Boolean flag indicating if message has been read
  is_read BOOLEAN DEFAULT FALSE
);

-- Create index on sender_id for faster lookups of messages by sender
CREATE INDEX idx_chat_messages_sender ON chat_messages(sender_id);

-- Create index on sent_at for sorting messages by time (descending order)
CREATE INDEX idx_chat_messages_sent_at ON chat_messages(sent_at DESC);

-- Create composite index for filtering unread messages by sender
CREATE INDEX idx_chat_messages_sender_unread ON chat_messages(sender_id, is_read);

-- Add comment to table
COMMENT ON TABLE chat_messages IS 'Chat messages for the support chat system';

-- Add comments to columns
COMMENT ON COLUMN chat_messages.id IS 'Unique identifier for the message';
COMMENT ON COLUMN chat_messages.sender_id IS 'User ID of the message sender (references users table)';
COMMENT ON COLUMN chat_messages.message_text IS 'Text content of the message';
COMMENT ON COLUMN chat_messages.sent_at IS 'Timestamp when message was sent';
COMMENT ON COLUMN chat_messages.is_read IS 'Boolean flag indicating if message has been read';
