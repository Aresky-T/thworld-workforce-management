import type { ActiveStatus } from './enumerate.types';
import type { Nullable } from '@/types/generic.type.ts';

// ==========================================
// AUTH & SESSION
// ==========================================

export interface LoginForm {
    username: string;
    password: string;
}

export interface LoginResponse {
    accessToken: string;
    refreshToken: string;
    expiresAt: string; // ISO 8601 string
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

export interface UserDetailsGroupInfo {
    id: string; // UUID string
    code: string;
    name: string;
    status: ActiveStatus;
}

export interface UserDetails {
    username?: string;
    fullName?: string;
    email?: string;
    phone?: string;
    avatarUrl?: string;
    status?: string;
    createdAt?: string;
    createdBy?: string;
    modifiedAt?: string;
    modifiedBy?: string;
    groups?: UserDetailsGroupInfo[];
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
    status?: string; // ActiveStatus string value
    permissionTrees?: GroupApiPermission[];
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
}

export interface GroupDetailsUserInfo {
    id?: string;
    username?: string;
    fullName?: string;
    email?: string;
    phone?: string;
    avatarUrl?: string;
    status?: string;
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
// VIEW FUNCTION
// ==========================================

export interface ViewFunctionCreateForm {
    code: string;
    name: string;
    detailUrl: string;
    status?: string;
    description?: string;
}

export interface ViewFunctionUpdateForm {
    name?: string;
    detailUrl?: string;
    status?: string;
    description?: string;
}

export interface ViewFunctionResponse {
    id?: string;
    code?: string;
    name?: string;
    detailUrl?: string;
    status?: string;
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
    name?: string;
    detailUrl?: string;
    status?: string;
    description?: string;
    groups?: ViewFunctionDetailsGroupInfo[];
}

export interface ViewFunctionFilter {
    code?: string;
    name?: string;
    status?: string;
}
