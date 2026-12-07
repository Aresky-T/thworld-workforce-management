import BaseServiceApi from "@/apis/services";
import type { ApiPromise, PageableParams, PaginatedResponse } from "@/types/api.types";
import type {
  UserResponse,
  UserDetails,
  UserCreateForm,
  UserUpdateForm,
  UserFilter,
  GroupResponse,
  GroupDetails,
  GroupCreateForm,
  GroupUpdateForm,
  GroupFilter,
  ApiConnectionResponse,
  ApiConnectionDetails,
  ApiConnectionCreateForm,
  ApiConnectionUpdateForm,
  ApiConnectionFilter,
  LoginForm,
  LoginResponse,
  FirstLoginChangePasswordForm,
  SelectRoleForm,
  UpdatePasswordForm,
  ViewFunctionFilter,
  ViewFunctionResponse,
  ViewFunctionUpdateForm,
  ViewFunctionCreateForm,
  ViewFunctionDetails,
  PortalResponse,
  UserDeviceResponse
} from "@/types/auth.types";

export default class AuthServiceApi extends BaseServiceApi {
  constructor() {
    super();
  }

  signin(payload: LoginForm): ApiPromise<LoginResponse> {
    return this.post('/api/v1/auth/signin', payload, {
      withCredentials: true,
    });
  }

  firstLoginChangePassword(payload: FirstLoginChangePasswordForm): ApiPromise<LoginResponse> {
    return this.post('/api/v1/auth/change-password/first-login', payload, {
      withCredentials: true,
    });
  }

  changePassword(payload: UpdatePasswordForm): ApiPromise<void> {
    return this.postWithAuth('/api/v1/auth/change-password', payload, {
      withCredentials: true,
    });
  }

  selectRole(payload: SelectRoleForm): ApiPromise<LoginResponse> {
    return this.post('/api/v1/auth/select-role', payload, {
      withCredentials: true,
    });
  }

  checkSession(): ApiPromise<LoginResponse> {
    return this.get('/api/v1/auth/check-session', {
      withCredentials: true,
    });
  }

  logout(): ApiPromise<void> {
    return this.post('/api/v1/auth/sign-out', null, {
      withCredentials: true,
    });
  }

  refreshToken(): ApiPromise<string> {
    return this.post('/api/v1/auth/refresh-token', null, {
      withCredentials: true,
    });
  }

  forgotPassword(email: string): ApiPromise<void> {
    return this.post('/api/v1/auth/forgot-password', { email });
  }

  resetPassword(payload: any): ApiPromise<void> {
    return this.post('/api/v1/auth/reset-password', payload);
  }

  // --- USERS ---
  getUserByUsername(username: string): ApiPromise<UserDetails> {
    return this.getWithAuth(`/api/v1/users/username/${username}`);
  }

  getAllUsers(
    filters: UserFilter = {},
    pageable?: PageableParams
  ): ApiPromise<PaginatedResponse<UserResponse>> {
    return this.getWithAuth(`/api/v1/users`, { params: { ...filters, ...pageable } });
  }

  createUser(payload: UserCreateForm): ApiPromise<UserResponse> {
    return this.postWithAuth('/api/v1/users', payload);
  }

  getUserById(id: string): ApiPromise<UserDetails> {
    return this.getWithAuth(`/api/v1/users/${id}`);
  }

  updateUser(id: string, payload: UserUpdateForm): ApiPromise<UserResponse> {
    return this.putWithAuth(`/api/v1/users/${id}`, payload);
  }

  deleteUser(id: string): ApiPromise<void> {
    return this.deleteWithAuth(`/api/v1/users/${id}`);
  }

  sendOnboardEmail(id: string): ApiPromise<void> {
    return this.postWithAuth(`/api/v1/users/${id}/send-onboard-email`, null);
  }

  regeneratePassword(id: string): ApiPromise<string> {
    return this.postWithAuth(`/api/v1/users/${id}/regenerate-password`, null);
  }

  // --- GROUPS ---
  getAllGroups(
    filters: GroupFilter = {},
    pageable?: PageableParams
  ): ApiPromise<PaginatedResponse<GroupResponse>> {
    return this.getWithAuth(`/api/v1/groups`, { params: { ...filters, ...pageable } });
  }

  createGroup(payload: GroupCreateForm): ApiPromise<GroupResponse> {
    return this.postWithAuth('/api/v1/groups', payload);
  }

  getGroupById(id: string): ApiPromise<GroupDetails> {
    return this.getWithAuth(`/api/v1/groups/${id}`);
  }

  updateGroup(id: string, payload: GroupUpdateForm): ApiPromise<GroupResponse> {
    return this.putWithAuth(`/api/v1/groups/${id}`, payload);
  }

  deleteGroup(id: string): ApiPromise<void> {
    return this.deleteWithAuth(`/api/v1/groups/${id}`);
  }

  assignUserToGroup(groupId: string, userId: string): ApiPromise<GroupResponse> {
    return this.postWithAuth('/api/v1/groups/users', { groupId, userId });
  }

  assignUsersToGroup(groupId: string, userIds: string[]): ApiPromise<GroupResponse> {
    return this.postWithAuth('/api/v1/groups/users', { groupId, userIds });
  }

  removeUserFromGroup(groupId: string, userId: string): ApiPromise<GroupResponse> {
    return this.deleteWithAuth('/api/v1/groups/users', { data: { groupId, userId } });
  }

  removeUsersFromGroup(groupId: string, userIds: string[]): ApiPromise<GroupResponse> {
    return this.deleteWithAuth('/api/v1/groups/users', { data: { groupId, userIds } });
  }

  assignApiConnectionsToGroup(
    groupId: string,
    apiConnectionIds: string[]
  ): ApiPromise<GroupResponse> {
    return this.postWithAuth('/api/v1/groups/api-connections', { groupId, apiConnectionIds });
  }

  removeApiConnectionsFromGroup(
    groupId: string,
    apiConnectionIds: string[]
  ): ApiPromise<GroupResponse> {
    return this.deleteWithAuth('/api/v1/groups/api-connections', {
      data: { groupId, apiConnectionIds },
    });
  }

  // --- API CONNECTIONS ---
  getApiConnectionById(connectionId: string): ApiPromise<ApiConnectionDetails> {
    return this.getWithAuth(`/api/v1/api-connections/${connectionId}`);
  }

  getAllApiConnectionsWithFilter(
    filters: ApiConnectionFilter = {},
    pageable?: PageableParams
  ): ApiPromise<PaginatedResponse<ApiConnectionResponse>> {
    return this.getWithAuth(`/api/v1/api-connections`, { params: { ...filters, ...pageable } });
  }

  createApiConnection(data: ApiConnectionCreateForm): ApiPromise<ApiConnectionResponse> {
    return this.postWithAuth('/api/v1/api-connections', data);
  }

  updateApiConnection(
    connectionId: string,
    data: ApiConnectionUpdateForm
  ): ApiPromise<ApiConnectionResponse> {
    return this.putWithAuth(`/api/v1/api-connections/${connectionId}`, data);
  }

  deleteApiConnection(connectionId: string): ApiPromise<void> {
    return this.deleteWithAuth(`/api/v1/api-connections/${connectionId}`);
  }

  // --- VIEW FUNCTIONS ---
  getMyPermittedViewFunctionCodes(role?: string): ApiPromise<Record<string, string[]>> {
    return this.getWithAuth('/api/v1/view-functions/permitted-codes', { params: { role } });
  }

  getViewFunctionById(viewFunctionId: string): ApiPromise<ViewFunctionDetails> {
    return this.getWithAuth(`/api/v1/view-functions/${viewFunctionId}`);
  }

  getAllViewFunctionsWithFilter(
    filters: ViewFunctionFilter = {},
    pageable?: PageableParams
  ): ApiPromise<PaginatedResponse<ViewFunctionResponse>> {
    return this.getWithAuth(`/api/v1/view-functions`, { params: { ...filters, ...pageable } });
  }

  createViewFunction(data: ViewFunctionCreateForm): ApiPromise<ViewFunctionDetails> {
    return this.postWithAuth(`/api/v1/view-functions`, data);
  }

  updateViewFunction(
    viewFunctionId: string,
    data: ViewFunctionUpdateForm
  ): ApiPromise<ViewFunctionDetails> {
    return this.putWithAuth(`/api/v1/view-functions/${viewFunctionId}`, data);
  }

  deleteViewFunctionById(viewFunctionId: string): ApiPromise<void> {
    return this.deleteWithAuth(`/api/v1/view-functions/${viewFunctionId}`);
  }

  // --- PORTALS ---
  getActivePortals(): ApiPromise<PortalResponse[]> {
    return this.getWithAuth('/api/v1/portals/active');
  }

  getAllPortals(pageable?: PageableParams): ApiPromise<PaginatedResponse<PortalResponse>> {
    return this.getWithAuth('/api/v1/portals', { params: pageable });
  }

  // --- USER DEVICES (Self-Service & Admin) ---
  getMyDevices(): ApiPromise<UserDeviceResponse[]> {
    return this.getWithAuth('/api/v1/devices/me');
  }

  renameMyDevice(deviceId: string, deviceName: string): ApiPromise<UserDeviceResponse> {
    return this.patchWithAuth(`/api/v1/devices/me/${deviceId}/name`, { deviceName });
  }

  updateMyDeviceTrust(deviceId: string, isTrusted: boolean): ApiPromise<UserDeviceResponse> {
    return this.patchWithAuth(`/api/v1/devices/me/${deviceId}/trust`, { isTrusted });
  }

  revokeMyDevice(deviceId: string): ApiPromise<void> {
    return this.postWithAuth(`/api/v1/devices/me/${deviceId}/revoke`);
  }

  revokeOtherDevices(): ApiPromise<number> {
    return this.postWithAuth('/api/v1/devices/me/revoke-others');
  }

  deleteMyDevice(deviceId: string): ApiPromise<void> {
    return this.deleteWithAuth(`/api/v1/devices/me/${deviceId}`);
  }

  getUserDevices(userId: string): ApiPromise<UserDeviceResponse[]> {
    return this.getWithAuth(`/api/v1/users/${userId}/devices`);
  }

  updateUserDeviceBlockStatus(
    userId: string,
    deviceId: string,
    isBlocked: boolean
  ): ApiPromise<UserDeviceResponse> {
    return this.patchWithAuth(`/api/v1/users/${userId}/devices/${deviceId}/block`, { isBlocked });
  }

  revokeUserDeviceByAdmin(userId: string, deviceId: string): ApiPromise<void> {
    return this.postWithAuth(`/api/v1/users/${userId}/devices/${deviceId}/revoke`);
  }
}

export const authServiceApi = new AuthServiceApi();