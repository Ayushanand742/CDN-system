// DEPRECATED: This file contains mock data that has been replaced with Supabase backend integration
// All imports from this file should be removed from components
// This file is kept for reference only and should not be used in production

/*
import { User, FileItem, Conversation, Message, SystemStats, SystemSettings } from '@/types';

// Mock Users
export const mockUsers: User[] = [
  {
    id: 'user-1',
    name: 'Alex Chen',
    email: 'alex.chen@company.com',
    avatar: 'https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?w=100&q=80',
    role: 'owner',
    storageUsed: 45.2,
    storageLimit: 100,
    status: 'active',
    createdAt: '2024-01-15',
    lastActive: '2024-12-20T14:30:00',
  },
  {
    id: 'user-2',
    name: 'Sarah Johnson',
    email: 'sarah.j@company.com',
    avatar: 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=100&q=80',
    role: 'admin',
    storageUsed: 32.8,
    storageLimit: 50,
    status: 'active',
    createdAt: '2024-02-20',
    lastActive: '2024-12-19T10:15:00',
  },
  {
    id: 'user-3',
    name: 'Mike Wilson',
    email: 'mike.w@company.com',
    avatar: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=100&q=80',
    role: 'moderator',
    storageUsed: 12.5,
    storageLimit: 25,
    status: 'active',
    createdAt: '2024-03-10',
    lastActive: '2024-12-20T09:00:00',
  },
  {
    id: 'user-4',
    name: 'Emily Davis',
    email: 'emily.d@company.com',
    avatar: 'https://images.unsplash.com/photo-1438761681033-6461ffad8d80?w=100&q=80',
    role: 'support',
    storageUsed: 5.2,
    storageLimit: 10,
    status: 'active',
    createdAt: '2024-04-05',
    lastActive: '2024-12-20T11:45:00',
  },
  {
    id: 'user-5',
    name: 'James Brown',
    email: 'james.b@example.com',
    role: 'support',
    storageUsed: 8.7,
    storageLimit: 10,
    status: 'banned',
    createdAt: '2024-05-15',
    lastActive: '2024-12-10T16:20:00',
  },
];

// Mock Files
export const mockFiles: FileItem[] = [
  {
    id: 'file-1',
    name: 'project-demo.mp4',
    size: 256000000,
    type: 'video/mp4',
    status: 'ready',
    uploadedBy: 'user-1',
    uploadedAt: '2024-12-20T10:30:00',
    downloads: 142,
    views: 1250,
    isPublic: true,
    url: 'https://example.com/files/project-demo.mp4',
  },
  {
    id: 'file-2',
    name: 'presentation-slides.pdf',
    size: 15000000,
    type: 'application/pdf',
    status: 'ready',
    uploadedBy: 'user-2',
    uploadedAt: '2024-12-19T14:20:00',
    downloads: 89,
    views: 320,
    isPublic: true,
    url: 'https://example.com/files/presentation-slides.pdf',
  },
  {
    id: 'file-3',
    name: 'marketing-video-final.mov',
    size: 1280000000,
    type: 'video/quicktime',
    status: 'processing',
    uploadedBy: 'user-1',
    uploadedAt: '2024-12-20T12:00:00',
    downloads: 0,
    views: 0,
    isPublic: false,
  },
  {
    id: 'file-4',
    name: 'dataset-2024.csv',
    size: 45000000,
    type: 'text/csv',
    status: 'ready',
    uploadedBy: 'user-3',
    uploadedAt: '2024-12-18T09:15:00',
    downloads: 56,
    views: 180,
    isPublic: false,
    expiresAt: '2025-01-18T09:15:00',
  },
  {
    id: 'file-5',
    name: 'corrupted-upload.zip',
    size: 0,
    type: 'application/zip',
    status: 'failed',
    uploadedBy: 'user-4',
    uploadedAt: '2024-12-20T08:00:00',
    downloads: 0,
    views: 0,
    isPublic: false,
  },
  {
    id: 'file-6',
    name: 'company-logo.svg',
    size: 24000,
    type: 'image/svg+xml',
    status: 'disabled',
    uploadedBy: 'user-2',
    uploadedAt: '2024-12-15T16:45:00',
    downloads: 234,
    views: 890,
    isPublic: true,
    url: 'https://example.com/files/company-logo.svg',
  },
];

// Mock Conversations
export const mockConversations: Conversation[] = [
  {
    id: 'conv-1',
    type: 'admin',
    participants: [
      { id: 'user-1', name: 'Alex Chen', role: 'owner', isOnline: true },
      { id: 'user-2', name: 'Sarah Johnson', role: 'admin', isOnline: true },
    ],
    unreadCount: 2,
    status: 'open',
    isLocked: false,
    createdAt: '2024-12-18T10:00:00',
  },
  {
    id: 'conv-2',
    type: 'support',
    participants: [
      { id: 'user-4', name: 'Emily Davis', role: 'support', isOnline: true },
      { id: 'ext-user-1', name: 'John Customer', role: 'support', isOnline: false },
    ],
    unreadCount: 0,
    status: 'pending',
    isLocked: false,
    createdAt: '2024-12-19T14:30:00',
  },
  {
    id: 'conv-3',
    type: 'admin',
    participants: [
      { id: 'user-2', name: 'Sarah Johnson', role: 'admin', isOnline: true },
      { id: 'user-3', name: 'Mike Wilson', role: 'moderator', isOnline: false },
    ],
    unreadCount: 5,
    status: 'open',
    isLocked: false,
    createdAt: '2024-12-20T08:15:00',
  },
  {
    id: 'conv-4',
    type: 'support',
    participants: [
      { id: 'user-3', name: 'Mike Wilson', role: 'moderator', isOnline: false },
      { id: 'ext-user-2', name: 'Jane Doe', role: 'support', isOnline: true },
    ],
    unreadCount: 1,
    status: 'closed',
    isLocked: true,
    createdAt: '2024-12-17T11:00:00',
  },
];

// Mock Messages
export const mockMessages: Message[] = [
  {
    id: 'msg-1',
    conversationId: 'conv-1',
    senderId: 'user-1',
    senderName: 'Alex Chen',
    senderRole: 'owner',
    content: 'Hey Sarah, can you review the new file upload feature?',
    timestamp: '2024-12-20T10:30:00',
    isRead: true,
  },
  {
    id: 'msg-2',
    conversationId: 'conv-1',
    senderId: 'user-2',
    senderName: 'Sarah Johnson',
    senderRole: 'admin',
    content: 'Sure! I\'ll take a look at it now and get back to you.',
    timestamp: '2024-12-20T10:32:00',
    isRead: true,
  },
  {
    id: 'msg-3',
    conversationId: 'conv-1',
    senderId: 'user-2',
    senderName: 'Sarah Johnson',
    senderRole: 'admin',
    content: 'The chunked upload is working great. Here\'s the test report.',
    timestamp: '2024-12-20T11:15:00',
    isRead: false,
    attachments: [{ name: 'test-report.pdf', url: '#' }],
  },
  {
    id: 'msg-4',
    conversationId: 'conv-2',
    senderId: 'ext-user-1',
    senderName: 'John Customer',
    senderRole: 'support',
    content: 'Hi, I\'m having trouble downloading my files. They keep timing out.',
    timestamp: '2024-12-19T14:35:00',
    isRead: true,
  },
  {
    id: 'msg-5',
    conversationId: 'conv-2',
    senderId: 'user-4',
    senderName: 'Emily Davis',
    senderRole: 'support',
    content: 'I\'ll look into this for you. Can you share which files you\'re trying to download?',
    timestamp: '2024-12-19T14:40:00',
    isRead: true,
  },
];

// System Stats
export const mockSystemStats: SystemStats = {
  totalFiles: 12847,
  totalStorage: 2.4, // TB
  bandwidthUsed: 8.7, // TB
  activeUsers: 573,
  uploadsToday: 234,
  uploadsChange: 12.5,
  storageChange: 8.2,
  bandwidthChange: -2.4,
};

// System Settings
export const mockSystemSettings: SystemSettings = {
  uploadsEnabled: true,
  maxUploadSize: 5000, // MB
  fileExpiryDays: 30,
  signedUrlExpiry: 24, // hours
  rateLimit: 100, // requests per minute
};

// IP Blocklist
export const mockBlockedIPs: string[] = [
  '192.168.1.100',
  '10.0.0.55',
  '172.16.0.23',
];

// Upload stats for graph
export const mockUploadStats = [
  { date: 'Mon', uploads: 145 },
  { date: 'Tue', uploads: 189 },
  { date: 'Wed', uploads: 156 },
  { date: 'Thu', uploads: 234 },
  { date: 'Fri', uploads: 198 },
  { date: 'Sat', uploads: 87 },
  { date: 'Sun', uploads: 92 },
];
*/
