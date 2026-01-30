import { useState, useRef, useEffect, useMemo } from 'react';
import { motion } from 'framer-motion';
import {
  Search,
  Send,
  Paperclip,
  MoreVertical,
  Trash2,
  VolumeX,
  Lock,
  Unlock,
  Check,
  CheckCheck,
  File,
} from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { Conversation, Message, UserRole, ConversationStatus } from '@/types';
import { toast } from 'sonner';

const roleColors: Record<UserRole, string> = {
  owner: 'bg-[#FF2D92] text-white',
  admin: 'bg-blue-500 text-white',
  moderator: 'bg-purple-500 text-white',
  support: 'bg-gray-500 text-white',
};

const statusColors: Record<ConversationStatus, { bg: string; text: string }> = {
  open: { bg: 'bg-green-500/10', text: 'text-green-500' },
  pending: { bg: 'bg-yellow-500/10', text: 'text-yellow-500' },
  closed: { bg: 'bg-gray-500/10', text: 'text-gray-400' },
};

const formatTime = (dateString: string) => {
  const date = new Date(dateString);
  return date.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' });
};

const formatDate = (dateString: string) => {
  const date = new Date(dateString);
  const today = new Date();
  const diffDays = Math.floor((today.getTime() - date.getTime()) / 86400000);
  
  if (diffDays === 0) return 'Today';
  if (diffDays === 1) return 'Yesterday';
  return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
};

export default function ChatPage() {
  const { user, hasPermission } = useAuth();
  const [conversations, setConversations] = useState<Conversation[]>(mockConversations);
  const [messages, setMessages] = useState<Message[]>(mockMessages);
  const [selectedConversation, setSelectedConversation] = useState<Conversation | null>(null);
  const [newMessage, setNewMessage] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [showMessageMenu, setShowMessageMenu] = useState<string | null>(null);
  const [showConvMenu, setShowConvMenu] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const canModerate = hasPermission('moderateChat');

  const filteredConversations = conversations.filter((conv) =>
    conv.participants.some((p) =>
      p.name.toLowerCase().includes(searchQuery.toLowerCase())
    )
  );

  const conversationMessages = useMemo(() => {
    return selectedConversation
      ? messages.filter((m) => m.conversationId === selectedConversation.id)
      : [];
  }, [selectedConversation, messages]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [conversationMessages]);

  const handleSendMessage = () => {
    if (!newMessage.trim() || !selectedConversation || !user) return;

    const message: Message = {
      id: `msg-${Date.now()}`,
      conversationId: selectedConversation.id,
      senderId: user.id,
      senderName: user.name,
      senderRole: user.role,
      content: newMessage,
      timestamp: new Date().toISOString(),
      isRead: false,
    };

    setMessages([...messages, message]);
    setNewMessage('');
  };

  const handleDeleteMessage = (messageId: string) => {
    if (!canModerate) return;
    setMessages(messages.map((m) =>
      m.id === messageId ? { ...m, isDeleted: true, content: '[Message deleted]' } : m
    ));
    setShowMessageMenu(null);
    toast.success('Message deleted');
  };

  const handleToggleLock = () => {
    if (!selectedConversation || !canModerate) return;
    const newLockStatus = !selectedConversation.isLocked;
    setConversations(conversations.map((c) =>
      c.id === selectedConversation.id ? { ...c, isLocked: newLockStatus } : c
    ));
    setSelectedConversation({ ...selectedConversation, isLocked: newLockStatus });
    toast.success(`Conversation ${newLockStatus ? 'locked' : 'unlocked'}`);
    setShowConvMenu(false);
  };

  const getOtherParticipant = (conv: Conversation) => {
    return conv.participants.find((p) => p.id !== user?.id) || conv.participants[0];
  };

  return (
    <div className="flex h-[calc(100vh-8rem)] gap-6">
      {/* Conversation List */}
      <motion.div
        initial={{ opacity: 0, x: -20 }}
        animate={{ opacity: 1, x: 0 }}
        className="w-80 flex flex-col bg-[#0d0d12] border border-[#FF2D92]/20 rounded-lg overflow-hidden"
      >
        <div className="p-4 border-b border-[#FF2D92]/10">
          <h2 className="text-lg font-semibold text-[#f0f0f5] mb-4">Messages</h2>
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-[#8b8b9e]" />
            <input
              type="text"
              placeholder="Search conversations..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-10 pr-4 py-2 bg-[#1a1a24] border border-[#FF2D92]/20 rounded text-sm text-[#f0f0f5] placeholder-[#8b8b9e] focus:outline-none focus:border-[#FF2D92] transition-default"
            />
          </div>
        </div>

        <div className="flex-1 overflow-y-auto">
          {filteredConversations.map((conv) => {
            const other = getOtherParticipant(conv);
            const isSelected = selectedConversation?.id === conv.id;

            return (
              <button
                key={conv.id}
                onClick={() => setSelectedConversation(conv)}
                className={`w-full p-4 flex items-start gap-3 border-b border-[#FF2D92]/5 transition-default ${
                  isSelected ? 'bg-[#FF2D92]/10' : 'hover:bg-[#1a1a24]'
                }`}
              >
                <div className="relative">
                  <div className="w-10 h-10 rounded-full bg-[#FF2D92]/20 flex items-center justify-center">
                    <span className="text-sm font-medium text-[#FF2D92]">
                      {other.name.charAt(0).toUpperCase()}
                    </span>
                  </div>
                  <div
                    className={`absolute -bottom-0.5 -right-0.5 w-3 h-3 rounded-full border-2 border-[#0d0d12] ${
                      other.isOnline ? 'bg-green-500' : 'bg-gray-500'
                    }`}
                  />
                </div>
                <div className="flex-1 min-w-0 text-left">
                  <div className="flex items-center justify-between mb-1">
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-medium text-[#f0f0f5] truncate">
                        {other.name}
                      </span>
                      <span className={`px-1.5 py-0.5 text-[10px] font-medium rounded capitalize ${roleColors[other.role]}`}>
                        {other.role}
                      </span>
                    </div>
                    {conv.unreadCount > 0 && (
                      <span className="w-5 h-5 flex items-center justify-center text-[10px] font-bold bg-[#FF2D92] text-white rounded-full">
                        {conv.unreadCount}
                      </span>
                    )}
                  </div>
                  <div className="flex items-center justify-between">
                    <span className={`text-xs truncate ${statusColors[conv.status].text}`}>
                      {conv.type === 'support' ? `[${conv.status}]` : ''} 
                      {conv.isLocked && <Lock className="inline w-3 h-3 ml-1" />}
                    </span>
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      </motion.div>

      {/* Chat Window */}
      <motion.div
        initial={{ opacity: 0, x: 20 }}
        animate={{ opacity: 1, x: 0 }}
        className="flex-1 flex flex-col bg-[#0d0d12] border border-[#FF2D92]/20 rounded-lg overflow-hidden"
      >
        {selectedConversation ? (
          <>
            {/* Chat Header */}
            <div className="flex items-center justify-between p-4 border-b border-[#FF2D92]/10">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-full bg-[#FF2D92]/20 flex items-center justify-center">
                  <span className="text-sm font-medium text-[#FF2D92]">
                    {getOtherParticipant(selectedConversation).name.charAt(0).toUpperCase()}
                  </span>
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-medium text-[#f0f0f5]">
                      {getOtherParticipant(selectedConversation).name}
                    </span>
                    <span className={`px-1.5 py-0.5 text-[10px] font-medium rounded capitalize ${
                      roleColors[getOtherParticipant(selectedConversation).role]
                    }`}>
                      {getOtherParticipant(selectedConversation).role}
                    </span>
                    {selectedConversation.type === 'support' && (
                      <span className={`px-2 py-0.5 text-[10px] font-medium rounded capitalize ${
                        statusColors[selectedConversation.status].bg
                      } ${statusColors[selectedConversation.status].text}`}>
                        {selectedConversation.status}
                      </span>
                    )}
                  </div>
                  <span className="text-xs text-[#8b8b9e]">
                    {getOtherParticipant(selectedConversation).isOnline ? 'Online' : 'Offline'}
                  </span>
                </div>
              </div>
              
              {canModerate && (
                <div className="relative">
                  <button
                    onClick={() => setShowConvMenu(!showConvMenu)}
                    className="p-2 text-[#8b8b9e] hover:text-[#f0f0f5] hover:bg-[#1a1a24] rounded transition-default"
                  >
                    <MoreVertical className="w-5 h-5" />
                  </button>

                  {showConvMenu && (
                    <motion.div
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      className="absolute right-0 top-full mt-2 w-48 bg-[#0d0d12] border border-[#FF2D92]/20 rounded-lg shadow-lg overflow-hidden z-10"
                    >
                      <button
                        onClick={handleToggleLock}
                        className="w-full flex items-center gap-2 px-4 py-2 text-sm text-[#8b8b9e] hover:bg-[#1a1a24] hover:text-[#f0f0f5] transition-default"
                      >
                        {selectedConversation.isLocked ? (
                          <>
                            <Unlock className="w-4 h-4" />
                            Unlock Conversation
                          </>
                        ) : (
                          <>
                            <Lock className="w-4 h-4" />
                            Lock Conversation
                          </>
                        )}
                      </button>
                      <button className="w-full flex items-center gap-2 px-4 py-2 text-sm text-[#8b8b9e] hover:bg-[#1a1a24] hover:text-[#f0f0f5] transition-default">
                        <VolumeX className="w-4 h-4" />
                        Mute User
                      </button>
                    </motion.div>
                  )}
                </div>
              )}
            </div>

            {/* Messages */}
            <div className="flex-1 overflow-y-auto p-4 space-y-4">
              {conversationMessages.map((message, index) => {
                const isMe = message.senderId === user?.id;
                const showDate =
                  index === 0 ||
                  formatDate(conversationMessages[index - 1].timestamp) !==
                    formatDate(message.timestamp);

                return (
                  <div key={message.id}>
                    {showDate && (
                      <div className="flex justify-center my-4">
                        <span className="px-3 py-1 text-xs text-[#8b8b9e] bg-[#1a1a24] rounded-full">
                          {formatDate(message.timestamp)}
                        </span>
                      </div>
                    )}
                    <motion.div
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      className={`flex ${isMe ? 'justify-end' : 'justify-start'} group`}
                    >
                      <div className={`relative max-w-[70%] ${isMe ? 'order-1' : 'order-2'}`}>
                        <div
                          className={`px-4 py-2.5 rounded-lg ${
                            message.isDeleted
                              ? 'bg-[#1a1a24] text-[#8b8b9e] italic'
                              : isMe
                              ? 'bg-[#FF2D92] text-white'
                              : 'bg-[#1a1a24] text-[#f0f0f5]'
                          }`}
                        >
                          {!isMe && (
                            <div className="flex items-center gap-2 mb-1">
                              <span className="text-xs font-medium">{message.senderName}</span>
                              <span className={`px-1 py-0.5 text-[8px] font-medium rounded capitalize ${roleColors[message.senderRole]}`}>
                                {message.senderRole}
                              </span>
                            </div>
                          )}
                          <p className="text-sm">{message.content}</p>
                          
                          {message.attachments && message.attachments.length > 0 && (
                            <div className="mt-2 space-y-1">
                              {message.attachments.map((att, i) => (
                                <div
                                  key={i}
                                  className={`flex items-center gap-2 px-2 py-1.5 rounded text-xs ${
                                    isMe ? 'bg-white/10' : 'bg-[#FF2D92]/10'
                                  }`}
                                >
                                  <File className="w-3 h-3" />
                                  <span>{att.name}</span>
                                </div>
                              ))}
                            </div>
                          )}
                        </div>
                        <div className={`flex items-center gap-1 mt-1 text-[10px] text-[#8b8b9e] ${
                          isMe ? 'justify-end' : 'justify-start'
                        }`}>
                          <span>{formatTime(message.timestamp)}</span>
                          {isMe && (
                            message.isRead ? (
                              <CheckCheck className="w-3 h-3 text-[#FF2D92]" />
                            ) : (
                              <Check className="w-3 h-3" />
                            )
                          )}
                        </div>

                        {/* Message Actions */}
                        {canModerate && !message.isDeleted && !isMe && (
                          <div className="absolute top-0 right-0 translate-x-full pl-2 opacity-0 group-hover:opacity-100 transition-opacity">
                            <button
                              onClick={() => setShowMessageMenu(showMessageMenu === message.id ? null : message.id)}
                              className="p-1 text-[#8b8b9e] hover:text-red-500 hover:bg-red-500/10 rounded transition-default"
                            >
                              <MoreVertical className="w-4 h-4" />
                            </button>

                            {showMessageMenu === message.id && (
                              <motion.div
                                initial={{ opacity: 0, scale: 0.95 }}
                                animate={{ opacity: 1, scale: 1 }}
                                className="absolute left-full top-0 ml-1 w-40 bg-[#0d0d12] border border-[#FF2D92]/20 rounded-lg shadow-lg overflow-hidden z-10"
                              >
                                <button
                                  onClick={() => handleDeleteMessage(message.id)}
                                  className="w-full flex items-center gap-2 px-3 py-2 text-sm text-red-500 hover:bg-red-500/10 transition-default"
                                >
                                  <Trash2 className="w-4 h-4" />
                                  Delete Message
                                </button>
                              </motion.div>
                            )}
                          </div>
                        )}
                      </div>
                    </motion.div>
                  </div>
                );
              })}
              <div ref={messagesEndRef} />
            </div>

            {/* Message Input */}
            <div className="p-4 border-t border-[#FF2D92]/10">
              {selectedConversation.isLocked ? (
                <div className="flex items-center justify-center gap-2 py-3 text-sm text-[#8b8b9e]">
                  <Lock className="w-4 h-4" />
                  This conversation is locked
                </div>
              ) : (
                <div className="flex items-center gap-3">
                  <button className="p-2 text-[#8b8b9e] hover:text-[#FF2D92] hover:bg-[#FF2D92]/10 rounded transition-default">
                    <Paperclip className="w-5 h-5" />
                  </button>
                  <input
                    type="text"
                    placeholder="Type a message..."
                    value={newMessage}
                    onChange={(e) => setNewMessage(e.target.value)}
                    onKeyDown={(e) => e.key === 'Enter' && handleSendMessage()}
                    className="flex-1 px-4 py-2.5 bg-[#1a1a24] border border-[#FF2D92]/20 rounded text-sm text-[#f0f0f5] placeholder-[#8b8b9e] focus:outline-none focus:border-[#FF2D92] transition-default"
                  />
                  <button
                    onClick={handleSendMessage}
                    disabled={!newMessage.trim()}
                    className="p-2.5 bg-[#FF2D92] text-white rounded hover:bg-[#FF2D92]/90 transition-default btn-press disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    <Send className="w-5 h-5" />
                  </button>
                </div>
              )}
            </div>
          </>
        ) : (
          <div className="flex-1 flex items-center justify-center text-[#8b8b9e]">
            <div className="text-center">
              <div className="w-16 h-16 flex items-center justify-center bg-[#1a1a24] rounded-full mx-auto mb-4">
                <Search className="w-8 h-8 text-[#8b8b9e]" />
              </div>
              <p className="text-lg font-medium text-[#f0f0f5] mb-2">Select a conversation</p>
              <p className="text-sm">Choose a conversation from the list to start chatting</p>
            </div>
          </div>
        )}
      </motion.div>
    </div>
  );
}
