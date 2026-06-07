import { create } from 'zustand';

export interface UserInfo {
  id: string;
  username: string;
  email: string;
  fullName?: string;
  phone?: string;
  avatarUrl?: string;
  roles: string[];
  branchCode?: string;
  branchId?: string;
}

interface AuthState {
  accessToken: string | null;
  refreshToken: string | null;
  userInfo: UserInfo | null;
  isAuthenticated: boolean;
  activeBranch: string | null;
  activeBranchId: string | null;
  login: (accessToken: string, refreshToken: string, userInfo: UserInfo) => void;
  logout: () => void;
  setActiveBranch: (branchCode: string, branchId?: string) => void;
}

export const useAuthStore = create<AuthState>((set) => {
  // Load initial state from localStorage if available
  const accessToken = localStorage.getItem('accessToken');
  const refreshToken = localStorage.getItem('refreshToken');
  const storedUserInfo = localStorage.getItem('userInfo');
  const storedActiveBranch = localStorage.getItem('activeBranch');
  const storedActiveBranchId = localStorage.getItem('activeBranchId');

  let userInfo: UserInfo | null = null;
  if (storedUserInfo) {
    try {
      userInfo = JSON.parse(storedUserInfo);
    } catch (e) {
      console.error('Failed to parse stored userInfo', e);
    }
  }

  return {
    accessToken,
    refreshToken,
    userInfo,
    isAuthenticated: !!accessToken,
    activeBranch: storedActiveBranch || (userInfo ? userInfo.branchCode || null : null),
    activeBranchId: storedActiveBranchId || (userInfo ? userInfo.branchId || null : null),
    login: (accessToken, refreshToken, userInfo) => {
      localStorage.setItem('accessToken', accessToken);
      localStorage.setItem('refreshToken', refreshToken);
      localStorage.setItem('userInfo', JSON.stringify(userInfo));
      if (userInfo.branchCode) {
        localStorage.setItem('activeBranch', userInfo.branchCode);
      }
      if (userInfo.branchId !== undefined) {
        localStorage.setItem('activeBranchId', String(userInfo.branchId));
      }
      set({
        accessToken,
        refreshToken,
        userInfo,
        isAuthenticated: true,
        activeBranch: userInfo.branchCode || null,
        activeBranchId: userInfo.branchId || null,
      });
    },
    logout: () => {
      localStorage.clear();
      set({
        accessToken: null,
        refreshToken: null,
        userInfo: null,
        isAuthenticated: false,
        activeBranch: null,
        activeBranchId: null,
      });
    },
    setActiveBranch: (branchCode, branchId) => {
      localStorage.setItem('activeBranch', branchCode);
      if (branchId !== undefined) {
        localStorage.setItem('activeBranchId', String(branchId));
      }
      set((state) => ({
        activeBranch: branchCode,
        activeBranchId: branchId !== undefined ? branchId : state.activeBranchId,
      }));
    },
  };
});
