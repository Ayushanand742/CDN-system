import { useState, useRef, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Cloud,
  ArrowLeft,
  Send,
  Paperclip,
  Check,
  CheckCheck,
  HelpCircle,
  Wifi,
  WifiOff,
  Loader,
  AlertCircle,
} from 'lucide-react';
import { toast, Toaster } from 'sonner';
import { useAuth } from '@/contexts/AuthContext';
import { useChatMessagesRealtime } from '@/hooks/useChatMessagesRealtime';
import { useSendMessage } from '@/hooks/useChatMessages';
import type { ChatMessage } from '@/types/database';

const formatTime = (dateString: string) => {
  const date = new Date(dateString);
  return date.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' });
};

export default function SupportChatPage() {
  const { user } = useAuth();
  const [newMessage, setNewMessage] = useState('');
  const [status] = useState<'open' | 'pending' | 'closed'>('open');
  const messagesEndRef = useRef<HTMLDivElement>(null);

  // Use real-time chat messages hook
  const {
    messages: chatMessages,
    isLoading,
    error,
    connectionStatus,
  } = useChatMessagesRealtime({
    limit: 100,
    onNewMessage: (message) => {
      // Show toast notification for new messages from others
      if (user && message.sender_id !== user.id) {
        toast.info('New message received');
      }
    },
  });

  // Use send message mutation
  const sendMessageMutation = useSendMessage();

  // Scroll to bottom when messages change
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [chatMessages]);

  const handleSendMessage = async () => {
    if (!newMessage.trim()) return;
    
    if (!user?.id) {
      toast.error('You must be signed in to send messages');
      return;
    }

    try {
      await sendMessageMutation.mutateAsync({
        senderId: user.id,
        text: newMessage,
      });
      setNewMessage('');
    } catch (error) {
      console.error('Failed to send message:', error);
      toast.error('Failed to send message. Please try again.');
    }
  };

  const statusColors = {
    open: { bg: 'bg-green-500/10', text: 'text-green-500', dot: 'bg-green-500' },
    pending: { bg: 'bg-yellow-500/10', text: 'text-yellow-500', dot: 'bg-yellow-500' },
    closed: { bg: 'bg-gray-500/10', text: 'text-gray-400', dot: 'bg-gray-500' },
  };

  return (
    <div className="min-h-screen bg-[#030304] flex flex-col">
      <Toaster 
        position="top-right" 
        toastOptions={{
          style: {
            background: '#0d0d12',
            border: '1px solid rgba(255, 45, 146, 0.2)',
            color: '#f0f0f5',
          },
        }}
      />

      {/* Navigation */}
      <nav className="border-b border-[#FF2D92]/20 bg-[#030304]">
        <div className="mx-auto max-w-3xl px-6 py-4">
          <div className="flex items-center justify-between">
            <Link to="/" className="flex items-center gap-2">
              <Cloud className="h-8 w-8 text-[#FF2D92]" />
              <span className="text-xl font-bold text-[#f0f0f5]">CloudVault</span>
            </Link>
            <Link
              to="/"
              className="flex items-center gap-2 text-[#8b8b9e] hover:text-[#f0f0f5] transition-default"
            >
              <ArrowLeft className="w-4 h-4" />
              Back to Home
            </Link>
          </div>
        </div>
      </nav>

      {/* Chat Container */}
      <div className="flex-1 flex flex-col mx-auto w-full max-w-3xl px-6 py-8">
        {/* Chat Header */}
        <motion.div
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          className="flex items-center justify-between p-4 bg-[#0d0d12] border border-[#FF2D92]/20 rounded-t-lg"
        >
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 flex items-center justify-center bg-[#FF2D92]/10 rounded-full">
              <HelpCircle className="w-5 h-5 text-[#FF2D92]" />
            </div>
            <div>
              <h1 className="text-lg font-semibold text-[#f0f0f5]">Support Chat</h1>
              <p className="text-xs text-[#8b8b9e]">We typically reply within minutes</p>
            </div>
          </div>
          <div className="flex items-center gap-3">
            {/* Connection Status Indicator */}
            <div className="flex items-center gap-2">
              {connectionStatus === 'connected' ? (
                <>
                  <Wifi className="w-4 h-4 text-green-500" />
                  <span className="text-xs text-green-500">Live</span>
                </>
              ) : connectionStatus === 'connecting' ? (
                <>
                  <Wifi className="w-4 h-4 text-yellow-500 animate-pulse" />
                  <span className="text-xs text-yellow-500">Connecting...</span>
                </>
              ) : (
                <>
                  <WifiOff className="w-4 h-4 text-red-500" />
                  <span className="text-xs text-red-500">Offline</span>
                </>
              )}
            </div>
            <div className={`flex items-center gap-2 px-3 py-1.5 rounded ${statusColors[status].bg}`}>
              <div className={`w-2 h-2 rounded-full ${statusColors[status].dot}`} />
              <span className={`text-xs font-medium capitalize ${statusColors[status].text}`}>
                {status}
              </span>
            </div>
          </div>
        </motion.div>

        {/* Messages */}
        <div className="flex-1 overflow-y-auto p-4 bg-[#0d0d12]/50 border-x border-[#FF2D92]/20 space-y-4">
          {isLoading ? (
            <div className="flex items-center justify-center h-full">
              <div className="text-center">
                <Loader className="w-8 h-8 text-[#FF2D92] animate-spin mx-auto mb-2" />
                <p className="text-sm text-[#8b8b9e]">Loading messages...</p>
              </div>
            </div>
          ) : error ? (
            <div className="flex items-center justify-center h-full">
              <div className="text-center">
                <AlertCircle className="w-8 h-8 text-red-500 mx-auto mb-2" />
                <p className="text-sm text-red-500">Failed to load messages</p>
                <p className="text-xs text-[#8b8b9e] mt-1">{error.message}</p>
              </div>
            </div>
          ) : chatMessages && chatMessages.length > 0 ? (
            // Reverse messages to show oldest first (they come from DB newest first)
            [...chatMessages].reverse().map((message) => {
              const isCurrentUser = user?.id === message.sender_id;
              
              return (
                <motion.div
                  key={message.id}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  className={`flex ${isCurrentUser ? 'justify-end' : 'justify-start'}`}
                >
                  <div className={`max-w-[80%] ${isCurrentUser ? 'order-1' : 'order-2'}`}>
                    <div
                      className={`px-4 py-2.5 rounded-lg ${
                        isCurrentUser
                          ? 'bg-[#FF2D92] text-white'
                          : 'bg-[#1a1a24] text-[#f0f0f5]'
                      }`}
                    >
                      <p className="text-sm">{message.message_text}</p>
                    </div>
                    <div className={`flex items-center gap-1 mt-1 text-[10px] text-[#8b8b9e] ${
                      isCurrentUser ? 'justify-end' : 'justify-start'
                    }`}>
                      <span>{formatTime(message.sent_at)}</span>
                      {isCurrentUser && (
                        message.is_read ? (
                          <CheckCheck className="w-3 h-3 text-[#FF2D92]" />
                        ) : (
                          <Check className="w-3 h-3" />
                        )
                      )}
                    </div>
                  </div>
                </motion.div>
              );
            })
          ) : (
            <div className="flex items-center justify-center h-full">
              <div className="text-center">
                <HelpCircle className="w-12 h-12 text-[#8b8b9e] mx-auto mb-3" />
                <p className="text-sm text-[#8b8b9e]">No messages yet</p>
                <p className="text-xs text-[#8b8b9e] mt-1">Start a conversation!</p>
              </div>
            </div>
          )}

          <div ref={messagesEndRef} />
        </div>

        {/* Message Input */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="p-4 bg-[#0d0d12] border border-[#FF2D92]/20 border-t-0 rounded-b-lg"
        >
          <div className="flex items-center gap-3">
            <button className="p-2 text-[#8b8b9e] hover:text-[#FF2D92] hover:bg-[#FF2D92]/10 rounded transition-default">
              <Paperclip className="w-5 h-5" />
            </button>
            <input
              type="text"
              placeholder="Type a message..."
              value={newMessage}
              onChange={(e) => setNewMessage(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && !sendMessageMutation.isPending && handleSendMessage()}
              disabled={sendMessageMutation.isPending || !user}
              className="flex-1 px-4 py-2.5 bg-[#1a1a24] border border-[#FF2D92]/20 rounded text-sm text-[#f0f0f5] placeholder-[#8b8b9e] focus:outline-none focus:border-[#FF2D92] transition-default disabled:opacity-50 disabled:cursor-not-allowed"
            />
            <button
              onClick={handleSendMessage}
              disabled={!newMessage.trim() || sendMessageMutation.isPending || !user}
              className="p-2.5 bg-[#FF2D92] text-white rounded hover:bg-[#FF2D92]/90 transition-default btn-press disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {sendMessageMutation.isPending ? (
                <Loader className="w-5 h-5 animate-spin" />
              ) : (
                <Send className="w-5 h-5" />
              )}
            </button>
          </div>
          {!user && (
            <p className="text-xs text-[#8b8b9e] mt-2">
              Please <Link to="/signin" className="text-[#FF2D92] hover:underline">sign in</Link> to send messages
            </p>
          )}
        </motion.div>
      </div>
    </div>
  );
}
