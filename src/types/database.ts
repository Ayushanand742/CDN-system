// Database types matching Supabase schema

export interface User {
  id: string;
  email: string;
  full_name: string;
  role: 'admin' | 'user';
  created_at: string;
  updated_at: string;
}

export interface UserInsert {
  id: string;
  email: string;
  full_name: string;
  role?: 'admin' | 'user';
}

export interface UserUpdate {
  full_name?: string;
  role?: 'admin' | 'user';
  updated_at?: string;
}

export interface File {
  id: string;
  name: string;
  size: number;
  mime_type: string;
  owner_id: string;
  upload_date: string;
  last_accessed: string;
  access_count: number;
  storage_path: string;
}

export interface FileInsert {
  name: string;
  size: number;
  mime_type: string;
  owner_id: string;
  storage_path: string;
}

export interface FileUpdate {
  name?: string;
  last_accessed?: string;
  access_count?: number;
}

export interface FilePermission {
  id: string;
  file_id: string;
  user_id: string;
  permission_type: 'read' | 'write' | 'admin';
  granted_at: string;
}

export interface ChatMessage {
  id: string;
  sender_id: string;
  message_text: string;
  sent_at: string;
  is_read: boolean;
}

export interface ChatMessageInsert {
  sender_id: string;
  message_text: string;
}

export interface SecurityLog {
  id: string;
  user_id: string | null;
  action_type: string;
  ip_address: string | null;
  timestamp: string;
  details: Record<string, any> | null;
}

export interface SecurityLogInsert {
  user_id?: string | null;
  action_type: string;
  ip_address?: string | null;
  details?: Record<string, any> | null;
}
