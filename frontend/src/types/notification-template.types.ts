export type EntityType = 'SCHEDULE' | 'SHIFT' | 'LEAVE_REQUEST' | 'SHIFT_SWAP_REQUEST';

export type PermissionType = 'SENDER' | 'RECEIVER';

export interface NotificationTemplateFilter {
  code?: string;
  name?: string;
  entityType?: string;
  actionUrlTemplate?: string;
}

export interface NotificationPermissionRequest {
  permissionType: PermissionType;
  groupCode: string
}

export interface NotificationTemplateResponse {
  id: string;
  code: string;
  name: string;
  description?: string;
  titleTemplate: string;
  bodyTemplate: string;
  entityType: 'SCHEDULE' | 'SHIFT' | 'LEAVE_REQUEST' | 'SHIFT_SWAP_REQUEST';
  actionUrlTemplate?: string;
  scope?: string;
  supportsInApp: boolean;
  supportsEmail: boolean;
  keywords: string[];
  createdAt?: string;
  modifiedAt?: string;
  permissions?: {
    id: string,
    groupCode: string,
    templateId: string,
    templateCode: string,
    templateName: string,
    permissionType: PermissionType,
  }[],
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
  scope: string;
  keywords: string[];
  permissions?: {
      groupCode: string,
      permissionType: string,
    }[]
}
