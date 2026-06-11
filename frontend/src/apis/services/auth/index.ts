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
    LoginForm
} from "@/types/auth.types";

export default class AuthServiceApi extends BaseServiceApi {
  constructor() {
    super();
  }

  signin(payload: LoginForm): ApiPromise<string> {
    return this.post('/api/v1/auth/signin', payload, {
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
}

export const authServiceApi = new AuthServiceApi();