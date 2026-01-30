-- Migration: Create RLS policies for chat_messages table
-- Description: Creates policies for users to read all messages, insert their own messages, and update their own messages
-- Requirements: 3.6
-- Task: 3.5

-- Policy: Users can read all chat messages
-- Allows authenticated users to SELECT all chat messages (for support chat purposes)
CREATE POLICY "Users can read all chat messages"
  ON chat_messages
  FOR SELECT
  USING (true);

-- Policy: Users can insert own messages
-- Allows authenticated users to INSERT messages only with themselves as the sender
CREATE POLICY "Users can insert own messages"
  ON chat_messages
  FOR INSERT
  WITH CHECK (sender_id = auth.uid());

-- Policy: Users can update own messages
-- Allows authenticated users to UPDATE only messages they sent
CREATE POLICY "Users can update own messages"
  ON chat_messages
  FOR UPDATE
  USING (sender_id = auth.uid());

-- Add comments for documentation
COMMENT ON POLICY "Users can read all chat messages" ON chat_messages IS 
  'Allows all authenticated users to read all chat messages for support purposes (Requirement 3.6)';

COMMENT ON POLICY "Users can insert own messages" ON chat_messages IS 
  'Allows users to insert messages only with themselves as the sender (Requirement 3.6)';

COMMENT ON POLICY "Users can update own messages" ON chat_messages IS 
  'Allows users to update only their own messages (Requirement 3.6)';
