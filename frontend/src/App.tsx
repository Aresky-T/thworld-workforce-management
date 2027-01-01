import { useEffect } from 'react';
import toast from 'react-hot-toast';
import { AppRoutes } from './router/AppRoutes';
import events, { AUTH_EVENTS } from './events';
import { useAuthStore } from './store/useAuthStore';
import apis from './apis';
import { closeSchedulingSSEConnection, closeSSEConnection } from './sse';
import { useSchedulingStream } from './sse/hooks/useSchedulingStream';
import { useNotificationStream } from './sse/hooks/useNotificationStream';
import { useStaffStore } from './store/useStaffStore';
import { useNavigationGuard } from './store/useNavigationGuardStore';
import { initThemeSync } from './utils/theme';

function App() {
  const { userInfo, activeRole, accessToken, getActiveGroup, logout } = useAuthStore();
  const username = userInfo?.username;
  const activeGroup = getActiveGroup();
  const enableStaffQueries = activeGroup?.enableStaffQueries;

  const { details: staff, branchId, branchCode, loadDetailsByAccountId } = useStaffStore();

  useNotificationStream(); // Kết nối common-service SSE
  useSchedulingStream(); // Kết nối scheduling-service SSE

  // Synchronize light/dark/system theme on boot, OS preference change, and cross-tab storage updates
  useEffect(() => {
    return initThemeSync();
  }, []);

  useEffect(() => {
    function fetchStaffInfo() {
      if (!staff && accessToken && activeRole && userInfo?.id && enableStaffQueries) {
        loadDetailsByAccountId(userInfo.id);
      }
    }
    fetchStaffInfo();
  }, [userInfo, staff, accessToken, activeRole, enableStaffQueries, loadDetailsByAccountId]);

  useEffect(() => {
    const handleRateLimited = (payload: any) => {
      const msg = payload?.message || 'Bạn thao tác quá nhanh. Vui lòng thử lại sau ít giây.';
      toast.error(msg, { id: 'rate-limit-toast', duration: 4000 });
    };

    events.on(AUTH_EVENTS.RATE_LIMITED, handleRateLimited);
    events.on(AUTH_EVENTS.REFRESH_TOKEN_FAILED, async () => {
      try {
        await useNavigationGuard.getState().executeLeaveHandlers();
      } catch (err) {
        console.error('Error executing leave handlers on token refresh failure:', err);
      }

      try {
        await apis.auth.logout();
        toast.error('Phiên đăng nhập đã hết hạn, vui lòng đăng nhập lại.');
      } catch (error: any) {
        toast.error('Đăng xuất thất bại: ' + error.error?.message);
      } finally {
        if (username) {
          closeSSEConnection(username);
          closeSchedulingSSEConnection(username);
        }
        logout();
      }
    });
    return () => {
      // events.off(AUTH_EVENTS.REFRESH_TOKEN_SUCCESS);
      // events.off(AUTH_EVENTS.PERMISSION_DENIED);
      events.off(AUTH_EVENTS.RATE_LIMITED, handleRateLimited);
      events.off(AUTH_EVENTS.MISSING_ACCESS_TOKEN);
      events.off(AUTH_EVENTS.REFRESH_TOKEN_FAILED);
    };
  }, [logout, username]);

  // Listen to storage events to handle external changes (e.g. from dev tools or other tabs)
  useEffect(() => {
    const handleStorageChange = async (e: StorageEvent) => {
      try {
        // 1. Nếu accessToken bị xóa khỏi localStorage
        if (e.key === 'accessToken' && !e.newValue) {
          if (accessToken) {
            toast.error('Mã truy cập (accessToken) đã bị xóa. Đang đăng xuất...');
            await useNavigationGuard.getState().executeLeaveHandlers();
            await apis.auth.logout();
            logout();
          }
          return;
        }

        // 2. Nếu userInfo bị xóa nhưng accessToken vẫn tồn tại trong localStorage hoặc store
        if (e.key === 'userInfo' && !e.newValue) {
          if (userInfo) {
            toast.error('Thông tin người dùng đã bị xóa. Đang đăng xuất...');
            await useNavigationGuard.getState().executeLeaveHandlers();
            await apis.auth.logout();
            logout();
          }
        }

        // 3. Nếu các tùy chọn chi nhánh/vai trò bị xóa
        if (
          (e.key === 'activeBranch' || e.key === 'activeBranchId' || e.key === 'activeRole') &&
          !e.newValue
        ) {
          if (userInfo) {
            toast.success('Đang khôi phục cài đặt chi nhánh / vai trò mặc định...', {
              duration: 2000,
            });
            if (e.key === 'activeRole') {
              const defaultRole = userInfo.roles?.[0] || null;
              localStorage.setItem('activeRole', defaultRole || '');
              useAuthStore.setState({ activeRole: defaultRole });
            }
          }
        }
      } catch {
        toast.error('Đăng xuất thất bại!');
      }
    };

    window.addEventListener('storage', handleStorageChange);
    return () => {
      window.removeEventListener('storage', handleStorageChange);
    };
  }, [accessToken, userInfo, branchId, branchCode, logout]);

  return <AppRoutes />;
}

export default App;
