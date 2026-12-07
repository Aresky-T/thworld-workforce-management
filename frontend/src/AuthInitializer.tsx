import { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useCompleteLogin } from './features/auth/hooks/useCompleteLogin';
import { useAuthStore } from './store/useAuthStore';
import apis from './apis';
import LoadingSpinner from './components/ui/LoadingSpinner';

const ACTIONS = {
  CHANGE_PASSWORD: 'CHANGE_PASSWORD',
  SELECT_ROLE: 'SELECT_ROLE',
};

let isSessionCheckStarted = false;

const AuthInitializer: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { isSessionInitialized, setSessionInitialized } = useAuthStore();
  const { completeLogin } = useCompleteLogin();
  const navigate = useNavigate();

  useEffect(() => {
    if (isSessionCheckStarted) return;
    isSessionCheckStarted = true;

    const initializeSession = async () => {
      try {
        const res = await apis.auth.checkSession();
        const data = res.data?.data;
        if (data) {
          if (data.nextAction === ACTIONS.CHANGE_PASSWORD) {
            useAuthStore.setState({
              pendingUsername: data.username || '',
              pendingAction: ACTIONS.CHANGE_PASSWORD,
            });
            navigate('/change-password');
          } else if (data.nextAction === ACTIONS.SELECT_ROLE) {
            useAuthStore.setState({
              pendingUsername: data.username || '',
              pendingAction: ACTIONS.SELECT_ROLE,
              pendingRoles: data.roles || [],
            });
            navigate('/select-role');
          } else if (data.accessToken && data.username) {
            await completeLogin(data.accessToken, data.username, data.activeRole, true);
          }
        }
      } catch {
        // console.warn('Initial session check failed:', err);
      } finally {
        setSessionInitialized(true);
      }
    };

    initializeSession();
  }, [completeLogin, setSessionInitialized, navigate]);

  if (!isSessionInitialized) {
    return <LoadingSpinner fullPage={true} />;
  }

  return <>{children}</>;
};

export default AuthInitializer;
