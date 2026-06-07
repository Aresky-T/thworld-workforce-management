import { useCallback, useEffect } from 'react';
import { BrowserRouter } from 'react-router-dom';
import toast, { Toaster } from 'react-hot-toast';
import { AppRoutes } from './router/AppRoutes';
import events, { AUTH_EVENTS, SCHEDULE_EVENTS } from './events';
import { useAuthStore } from './store/useAuthStore';
import apis from './apis';
import { closeSSEConnection, connectToSseStream } from './sse';
import { useNotificationStore } from './features/notification/store/useNotificationStore';
// import { type ApiError } from './types/api.types';

function App() {
  const { userInfo, accessToken, logout } = useAuthStore();

  const connectSSE = useCallback(() => {
    if (!userInfo || !accessToken) return;
    const { username } = userInfo;
    connectToSseStream(
      username,
      accessToken,
      (data) => {
        // Dispatch to notification store
        useNotificationStore.getState().addSseNotification(data);

        // Check if schedule is updated and staff is on /staff/schedule page
        const templateCode = data?.templateCode;
        const isScheduleEvent =
          templateCode === 'NEW_SCHEDULE_PUBLISHED' || templateCode === 'STAFF_SCHEDULE_UPDATED';
        if (isScheduleEvent && window.location.pathname.startsWith('/staff/schedule')) {
          events.emit(SCHEDULE_EVENTS.SCHEDULE_UPDATED);
        }
      },
      (error) => {
        console.log(error);
      }
    );
  }, [userInfo, accessToken]);

  useEffect(() => {
    connectSSE();
  }, [connectSSE]);

  useEffect(() => {
    return () => {
      if (userInfo?.username) {
        closeSSEConnection(userInfo.username);
      }
    };
  }, [userInfo, accessToken]);

  useEffect(() => {
    events.on(AUTH_EVENTS.PERMISSION_DENIED, (api: any) => {
      console.log(api);
    });
    events.on(AUTH_EVENTS.MISSING_ACCESS_TOKEN, () => {
      toast.error('Access token is missing.');
    });
    events.on(AUTH_EVENTS.REFRESH_TOKEN_FAILED, async () => {
      try {
        await apis.auth.logout();
        toast.error('Phiên đăng nhập đã hết hạn, vui lòng đăng nhập lại.');
      } catch (error: any) {
        toast.error('Đăng xuất thất bại: ' + error.error?.message);
      } finally {
        if (userInfo?.username) {
          closeSSEConnection(userInfo.username);
        }
        logout();
      }
    });
    return () => {
      events.off(AUTH_EVENTS.PERMISSION_DENIED);
      events.off(AUTH_EVENTS.MISSING_ACCESS_TOKEN);
      events.off(AUTH_EVENTS.REFRESH_TOKEN_FAILED);
    };
  }, [logout, userInfo?.username]);

  return (
    <BrowserRouter>
      <AppRoutes />
      <Toaster
        position="top-center"
        toastOptions={{
          duration: 3000,
          style: {
            background: 'var(--surface)',
            color: 'var(--text-main)',
            border: '1px solid var(--surface-border)',
            backdropFilter: 'blur(10px)',
            borderRadius: '8px',
            boxShadow: '0 4px 12px rgba(0, 0, 0, 0.15)',
            padding: '12px 24px',
            fontSize: '14px',
            fontWeight: 500,
          },
          success: {
            style: {
              borderLeft: '4px solid var(--success)',
            },
          },
          error: {
            style: {
              borderLeft: '4px solid var(--danger)',
            },
          },
        }}
        containerStyle={{ zIndex: 99999 }}
      />
    </BrowserRouter>
  );
}

export default App;
