export interface NotificationDTO {
  id: string; // UUID
  receiverId: string; // UUID
  title: string;
  message: string;
  actionUrl?: string;
  entityType?: string; // e.g., 'SCHEDULE', 'LEAVE', 'SWAP', 'GENERAL'
  entityId?: string; // UUID
  senderType?: string; // 'STAFF' | 'SYSTEM'
  senderId?: string; // UUID
  senderName?: string;
  senderAvatarUrl?: string;
  groupKey?: string;
  priority: number;
  status: 'ACTIVE' | 'EXPIRED' | 'WITHDRAWN';
  seenAt?: string | null; // ISO DateTime
  readAt?: string | null; // ISO DateTime
  createdAt: string; // ISO DateTime
}

export type ViewMode = 'all' | 'unread' | 'schedule' | 'request' | 'settings';

export interface NotificationPreferenceDTO {
  templateId: string;
  templateCode: string;
  templateName: string;
  templateDescription: string;
  enabled: boolean;
}

export interface UpdatePreferenceRequest {
  templateId: string;
  enabled: boolean;
}

