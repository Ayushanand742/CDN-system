// User Roles
export type UserRole = 'owner' | 'admin' | 'moderator' | 'support';

export interface User {
  id: string;
  name: string;
  email: string;
  avatar?: string;
  role: UserRole;
  storageUsed: number;
  storageLimit: number;
  status: 'active' | 'banned';
  createdAt: string;
  lastActive: string;
}

// Files
export type FileStatus = 'uploading' | 'processing' | 'ready' | 'failed' | 'disabled';

export interface FileItem {
  id: string;
  name: string;
  size: number;
  type: string;
  status: FileStatus;
  uploadedBy: string;
  uploadedAt: string;
  downloads: number;
  views: number;
  isPublic: boolean;
  expiresAt?: string;
  url?: string;
}

// Chat
export type ConversationType = 'admin' | 'support';
export type ConversationStatus = 'open' | 'pending' | 'closed';

export interface Message {
  id: string;
  conversationId: string;
  senderId: string;
  senderName: string;
  senderRole: UserRole;
  content: string;
  timestamp: string;
  isRead: boolean;
  attachments?: { name: string; url: string }[];
  isDeleted?: boolean;
}

export interface Conversation {
  id: string;
  type: ConversationType;
  participants: { id: string; name: string; role: UserRole; isOnline: boolean }[];
  lastMessage?: Message;
  unreadCount: number;
  status: ConversationStatus;
  isLocked: boolean;
  createdAt: string;
}

// System
export interface SystemSettings {
  uploadsEnabled: boolean;
  maxUploadSize: number; // in MB
  fileExpiryDays: number;
  signedUrlExpiry: number; // in hours
  rateLimit: number; // requests per minute
}

export interface SystemStats {
  totalFiles: number;
  totalStorage: number;
  bandwidthUsed: number;
  activeUsers: number;
  uploadsToday: number;
  uploadsChange: number;
  storageChange: number;
  bandwidthChange: number;
}

// Permissions
export interface Permission {
  viewDashboard: boolean;
  manageFiles: boolean;
  deleteFiles: boolean;
  manageUsers: boolean;
  assignRoles: boolean;
  systemControls: boolean;
  securitySettings: boolean;
  viewChat: boolean;
  moderateChat: boolean;
}

export const rolePermissions: Record<UserRole, Permission> = {
  owner: {
    viewDashboard: true,
    manageFiles: true,
    deleteFiles: true,
    manageUsers: true,
    assignRoles: true,
    systemControls: true,
    securitySettings: true,
    viewChat: true,
    moderateChat: true,
  },
  admin: {
    viewDashboard: true,
    manageFiles: true,
    deleteFiles: true,
    manageUsers: true,
    assignRoles: true, // Can assign moderator/support roles
    systemControls: true,
    securitySettings: false,
    viewChat: true,
    moderateChat: true,
  },
  moderator: {
    viewDashboard: true,
    manageFiles: true,
    deleteFiles: false,
    manageUsers: false,
    assignRoles: false,
    systemControls: false,
    securitySettings: false,
    viewChat: true,
    moderateChat: true,
  },
  support: {
    viewDashboard: true,
    manageFiles: false,
    deleteFiles: false,
    manageUsers: false,
    assignRoles: false,
    systemControls: false,
    securitySettings: false,
    viewChat: true,
    moderateChat: false,
  },
};
