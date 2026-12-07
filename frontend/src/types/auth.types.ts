import type { ActiveStatus } from './enumerate.types';
import type { Nullable } from '@/types/generic.type.ts';

// ==========================================
// AUTH & SESSION
// ==========================================

export interface LoginForm {
    username: string;
    password: string;
}

export type AuthAction = 'CHANGE_PASSWORD' | 'SELECT_ROLE';

export interface FirstLoginChangePasswordForm {
    username: string;
    newPassword: string;
    confirmPassword: string;
}

export interface SelectRoleForm {
    role: string;
}

export interface RoleInfo {
    code: string;
    name: string;
}

export interface LoginResponse {
    nextAction?: AuthAction | null;
    accessToken?: string | null;
    expiresAt?: string | null;
    roles?: RoleInfo[];
    username?: string | null;
    activeRole?: string | null;
}

export interface SignupForm {
    username: string;
    email: string;
    password: string;
}

export interface UpdatePasswordForm {
    currentPassword?: string;
    newPassword?: string;
    confirmPassword?: string;
}

export interface UserSessionCache {
    id?: string;
    username?: string;
    email?: string;
    role?: string;
    ipAddress?: string;
    userAgent?: string;
}

export interface AuthResponse {
    id?: number;
    username?: string;
    email?: string;
    role?: string;
    status?: string;
    createdTime?: string;
    updatedTime?: string;
}

// ==========================================
// USER
// ==========================================

export interface UserCreateForm {
    username: string;
    email: string;
    password: string;
    fullName?: string;
    phone?: string;
    avatarUrl?: string;
}

export interface UserUpdateForm {
    fullName?: string;
    phone?: string;
    avatarUrl?: string;
    status?: string; // ActiveStatus string value ('A' | 'D')
}

export interface UserResponse {
    id?: string;
    username?: string;
    fullName?: string;
    email?: string;
    phone?: string;
    avatarUrl?: string;
    status?: string; // ActiveStatus string value
    createdAt?: string; // ISO 8601 string
    createdBy?: string;
    modifiedAt?: string; // ISO 8601 string
    modifiedBy?: string;
}

export interface UserDetails {
    id?: string;
    username?: string;
    fullName?: Nullable<string>;
    email?: Nullable<string>;
    phone?: Nullable<string>;
    avatarUrl?: Nullable<string>;
    status?: string;
    createdAt?: string;
    createdBy?: string;
    modifiedAt?: Nullable<string>;
    modifiedBy?: Nullable<string>;
    groups?: {
        id: string; // UUID string
        code: string;
        name: string;
        status: ActiveStatus;
        enableStaffQueries: boolean;
    }[];
}

export interface UserFilter {
    username?: string;
    email?: string;
    branchCode?: string;
}

// ==========================================
// GROUP / ROLE
// ==========================================

export interface GroupCreateForm {
    code: string;
    name: string;
    fullAccessApi?: boolean;
    fullAccessView?: boolean;
    enableStaffQueries?: boolean;
    description?: string;
    userIds?: string[];
    apiConnectionIds?: string[];
    viewFunctionIds?: string[];
}

export interface GroupUpdateForm {
    name?: string;
    description?: string;
    fullAccessApi?: boolean;
    fullAccessView?: boolean;
    enableStaffQueries?: boolean;
    status?: string; // ActiveStatus string value
    userIds?: string[];
    permissionTrees?: { id: string; isMapped: boolean }[] | GroupApiPermission[];
    viewFuncPermissionTrees?: { id: string; isMapped: boolean }[] | GroupViewFuncPermission[];
}

export interface GroupResponse {
    id: string;
    code: string;
    name: string;
    status: string;
    createdAt: string;
    createdBy: string;
    modifiedAt: Nullable<string>;
    modifiedBy: Nullable<string>;
    fullAccessApi?: boolean;
    fullAccessView?: boolean;
    enableStaffQueries?: boolean;
}

export interface GroupDetailsUserInfo {
    id?: string;
    username?: string;
    fullName?: string;
    email?: string;
    phone?: string;
    avatarUrl?: string;
    status?: string;
    isNewlyAdded?: boolean;
}

export interface GroupDetailsApiConnectionInfo {
    id: string;
    endpoint: string;
    accessLevel: string;
    method: string;
    description?: string;
    service: string,
    controller: string
}

export interface GroupDetailsViewFunctionInfo {
    id?: string;
    code?: string;
    name?: string;
    detailUrl?: string;
    status?: string;
    description?: string;
}

export interface GroupDetails {
    id: string;
    code: string;
    name: string;
    description: Nullable<string>;
    status: ActiveStatus;
    createdAt: string;
    createdBy: string;
    modifiedAt: Nullable<string>;
    modifiedBy: Nullable<string>;
    users: GroupDetailsUserInfo[];
    apiConnections: GroupDetailsApiConnectionInfo[];
    viewFunctions: GroupDetailsViewFunctionInfo[];
    permissionTrees: GroupApiPermission[];
    viewFuncPermissionTrees: GroupViewFuncPermission[];
    fullAccessApi?: boolean;
    fullAccessView?: boolean;
    enableStaffQueries?: boolean;
}

export interface GroupApiPermission {
    id: string;
    apiConnectionId: null,
    endpoint: string;
    accessLevel: string;
    method: Nullable<string>;
    service: string,
    controller: string,
    description: Nullable<string>;
    mapped: boolean
}

export interface GroupViewFuncPermission {
    id: string;
    code: string;
    nameVi: string;
    nameEn: string;
    parentId: Nullable<string>;
    funcType: string;
    routePath: Nullable<string>;
    icon: Nullable<string>;
    sortOrder: number | null;
    accessLevel: string;
    portalId: string;
    portalCode: string;
    portalNameVi: string;
    portalNameEn: string;
    portalIcon: Nullable<string>;
    mapped: boolean;
}

export interface GroupFilter {
    code?: string;
    name?: string;
    status?: string;
}

export interface GroupUser {
    groupId: string;
    userId: string;
}

export interface GroupApiConnection {
    groupId: string;
    apiConnectionId: string;
}

export interface GroupViewFunction {
    groupId: string;
    viewFunctionId: string;
}

// ==========================================
// API CONNECTION
// ==========================================

export interface ApiConnectionCreateForm {
    service: string;
    controller: string;
    endpoint: string;
    accessLevel: string; // ApiAccessLevel e.g. 'P0', 'P1', 'P2'
    method?: string; // ApiMethod e.g. 'GET', 'POST'
    description?: string;
}

export interface ApiConnectionUpdateForm {
    service?: string;
    controller?: string;
    endpoint?: string;
    accessLevel?: string;
    method?: string;
    activeStatus?: string;
    description?: string;
}

export interface ApiConnectionResponse {
    id?: string;
    service?: string;
    controller?: string;
    endpoint?: string;
    accessLevel?: string;
    method?: string;
    activeStatus?: string;
}

export interface ApiConnectionDetailsGroupInfo {
    id?: string;
    code?: string;
    name?: string;
    status?: string;
}

export interface ApiConnectionDetails {
    id?: string;
    service?: string;
    controller?: string;
    endpoint?: string;
    accessLevel?: string;
    method?: string;
    description?: string;
    activeStatus?: string;
    groups?: ApiConnectionDetailsGroupInfo[];
}

export interface ApiConnectionFilter {
    service?: string;
    controller?: string;
    endpoint?: string;
    accessLevel?: string;
    method?: string;
    activeStatus?: string;
}

// ==========================================
// PORTAL
// ==========================================

export interface PortalResponse {
    id: string;
    code: string;
    nameVi: string;
    nameEn: string;
    titleVi?: string;
    titleEn?: string;
    description?: string;
    icon?: string;
    basePath: string;
    sortOrder?: number;
    status: string;
}

// ==========================================
// VIEW FUNCTION
// ==========================================

export interface ViewFunctionCreateForm {
    code: string;
    nameVi: string;
    nameEn: string;
    titleVi?: string;
    titleEn?: string;
    routePath?: string;
    accessLevel: string;
    status?: string;
    description?: string;
    parentId?: string;
    portalId?: string;
    icon?: string;
    sortOrder?: number;
    funcType?: string;
}

export interface ViewFunctionUpdateForm {
    nameVi?: string;
    nameEn?: string;
    titleVi?: string;
    titleEn?: string;
    routePath?: string;
    accessLevel?: string;
    status?: string;
    description?: string;
    parentId?: string;
    portalId?: string;
    icon?: string;
    sortOrder?: number;
    funcType?: string;
}

export interface ViewFunctionResponse {
    id?: string;
    code?: string;
    nameVi?: string;
    nameEn?: string;
    titleVi?: string;
    titleEn?: string;
    routePath?: string;
    accessLevel?: string;
    status?: string;
    portalCode?: string;
    icon?: string;
    sortOrder?: number;
    funcType?: string;
}

export interface ViewFunctionDetailsGroupInfo {
    id?: string;
    code?: string;
    name?: string;
    status?: string;
}

export interface ViewFunctionDetails {
    id?: string;
    code?: string;
    nameVi?: string;
    nameEn?: string;
    titleVi?: string;
    titleEn?: string;
    routePath?: string;
    accessLevel?: string;
    status?: string;
    description?: string;
    parentId?: string;
    portalId?: string;
    portalCode?: string;
    icon?: string;
    sortOrder?: number;
    funcType?: string;
    groups?: ViewFunctionDetailsGroupInfo[];
}

export interface ViewFunctionFilter {
    code?: string;
    nameVi?: string;
    nameEn?: string;
    routePath?: string;
    status?: string;
    accessLevel?: string;
    portalId?: string;
    funcType?: string;
    parentId?: string;
}

// ==========================================
// USER DEVICE
// ==========================================

export type DeviceType = 'DESKTOP' | 'MOBILE' | 'TABLET' | 'UNKNOWN';

export interface UserDeviceResponse {
    id: string;
    userId: string;
    deviceId: string;
    deviceName: string;
    isCustomName: boolean;
    deviceType: DeviceType;
    browser?: Nullable<string>;
    os?: Nullable<string>;
    lastIp?: Nullable<string>;
    isTrusted: boolean;
    isBlocked: boolean;
    firstLoginAt: string;
    lastActiveAt: string;
    isCurrentDevice: boolean;
    hasActiveSession: boolean;
}


