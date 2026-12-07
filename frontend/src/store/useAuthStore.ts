import { create } from 'zustand';
import type { AuthAction, LoginResponse, RoleInfo } from '@/types/auth.types';
import apis from '@/apis';
import { useMenuStore } from './useMenuStore';
import { useStaffStore } from './useStaffStore';

interface UserGroup {
  code: string;
  name: string;
  enableStaffQueries: boolean
}

export interface UserInfo {
  id: string;
  username: string;
  email: string;
  fullName?: string;
  phone?: string;
  avatarUrl?: string;
  roles: string[];
  groups: UserGroup[]
}

interface AuthState {
  accessToken: string | null;
  userInfo: UserInfo | null;
  userSession: LoginResponse | null;
  isAuthenticated: boolean;
  activeRole: string | null;
  isSessionInitialized: boolean;
  // Multi-step login state
  pendingUsername: string | null;
  pendingAction: AuthAction | null;
  pendingRoles: RoleInfo[] | null;
  login: (accessToken: string, userInfo: UserInfo, activeRole?: string | null) => void;
  logout: () => void;
  getActiveGroup: () => UserGroup | null;
  setSessionInitialized: (initialized: boolean) => void;
  setPendingChangePassword: (username: string) => void;
  setPendingSelectRole: (username: string, roles: RoleInfo[]) => void;
  clearPendingState: () => void;
}

const AUTH_STORAGE_KEYS = {
  USER_INFO: 'userInfo',
  ACTIVE_ROLE: 'activeRole',
} as const;

export const useAuthStore = create<AuthState>((set, get) => {
  const accessToken = apis.getAccessToken();
  const storedActiveRole = localStorage.getItem(AUTH_STORAGE_KEYS.ACTIVE_ROLE);

  return {
    accessToken: accessToken,
    userInfo: null,
    userSession: null,
    isAuthenticated: false,
    activeRole: storedActiveRole,
    isSessionInitialized: false,
    pendingUsername: null,
    pendingAction: null,
    pendingRoles: null,
    login: (accessToken, userInfo, activeRole) => {
      apis.setAccessToken(accessToken);
      // localStorage.setItem('userInfo', JSON.stringify(userInfo));

      if (activeRole) {
        localStorage.setItem('activeRole', activeRole);
      } else if (userInfo.roles && userInfo.roles.length > 0) {
        localStorage.setItem('activeRole', userInfo.roles[0]);
      }

      const mappedRoles = userInfo.roles.map((r) => ({ code: r, name: r }));
      const userSession: LoginResponse = {
        accessToken,
        username: userInfo.username,
        activeRole: activeRole || (userInfo.roles ? userInfo.roles[0] || null : null),
        roles: mappedRoles,
      };

      set({
        accessToken,
        userInfo,
        userSession,
        isAuthenticated: true,
        activeRole: activeRole || (userInfo.roles ? userInfo.roles[0] || null : null),
      });
    },
    logout: () => {
      Object.keys(AUTH_STORAGE_KEYS).forEach((key) => {
        localStorage.removeItem(AUTH_STORAGE_KEYS[key as keyof typeof AUTH_STORAGE_KEYS]);
      })
      apis.setAccessToken(null);
      useMenuStore.getState().clearMenu();
      useStaffStore.getState().clear();
      set({
        accessToken: null,
        userInfo: null,
        userSession: null,
        isAuthenticated: false,
        activeRole: null,
        pendingUsername: null,
        pendingAction: null,
        pendingRoles: null,
      });
    },
    getActiveGroup: () => {
      const { userInfo, activeRole } = get();
      if (!activeRole || !userInfo || !userInfo.groups) return null;
      return userInfo.groups.filter((group) => group.enableStaffQueries && group.code === activeRole)[0];
    },
    setPendingChangePassword: (username) => {
      set({ pendingUsername: username, pendingAction: 'CHANGE_PASSWORD', pendingRoles: null });
    },
    setPendingSelectRole: (username, roles) => {
      set({ pendingUsername: username, pendingAction: 'SELECT_ROLE', pendingRoles: roles });
    },
    clearPendingState: () => {
      set({ pendingUsername: null, pendingAction: null, pendingRoles: null });
    },
    setSessionInitialized: (initialized) => {
      set({ isSessionInitialized: initialized });
    },
  };
});
