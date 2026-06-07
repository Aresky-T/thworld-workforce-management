export interface NotificationTemplateResponse {
  id: string;
  code: string;
  name: string;
  description?: string;
  titleTemplate: string;
  bodyTemplate: string;
  entityType: 'SCHEDULE' | 'SHIFT' | 'LEAVE_REQUEST' | 'SHIFT_SWAP_REQUEST';
  actionUrlTemplate?: string;
  supportsInApp: boolean;
  supportsEmail: boolean;
  keywords: string[];
  createdAt?: string;
  modifiedAt?: string;
}

export interface NotificationTemplateRequest {
  code: string;
  name: string;
  description?: string;
  titleTemplate: string;
  bodyTemplate: string;
  entityType: 'SCHEDULE' | 'SHIFT' | 'LEAVE_REQUEST' | 'SHIFT_SWAP_REQUEST';
  actionUrlTemplate?: string;
  supportsInApp: boolean;
  supportsEmail: boolean;
  keywords: string[];
}
