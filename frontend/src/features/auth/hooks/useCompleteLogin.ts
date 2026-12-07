import { useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import { useTranslation } from 'react-i18next';
import { useAuthStore } from '@/store/useAuthStore';
import apis from '@/apis';
import { useMenuStore } from '@/store/useMenuStore';

export const useCompleteLogin = () => {
  const { login } = useAuthStore();
  const navigate = useNavigate();
  const { t } = useTranslation();

  const completeLogin = useCallback(async (accessToken: string, username: string, activeRole?: string | null, skipRedirect = false) => {
    // Temporarily store token in localStorage for subsequent API requests
    apis.setAccessToken(accessToken);

    // 2. Fetch User Profile
    const userRes = await apis.auth.getUserByUsername(username);
    const user = userRes.data.data;

    if (!user) {
      throw new Error(t('auth.completeLogin.fetchUserError'));
    }

    // 3. Save into Zustand State Store
    const userInfo = {
      id: user.id || '',
      username: user.username || '',
      email: user.email || '',
      fullName: user.fullName || undefined,
      roles: (user.groups || []).map((gr: any) => gr.code.toUpperCase()),
      avatarUrl: user.avatarUrl || undefined,
      phone: user.phone || undefined,
      groups: user.groups || [],
    };

    login(accessToken, userInfo, activeRole);

    // 4. Fetch permitted view function codes
    const { setPermittedPortals, setActivePortalCode } = useMenuStore.getState();

    if (user) {
      const menuRes = await apis.auth.getMyPermittedViewFunctionCodes(activeRole || undefined);
      const permittedPortals: Record<string, string[]> = menuRes.data?.data || {};
      setPermittedPortals(permittedPortals);
      const savedPortal = localStorage.getItem('activePortalCode');
      if (savedPortal) {
        useMenuStore.setState({ activePortalCode: savedPortal });
      }
    }

    if (!skipRedirect) {
      const permittedPortals = useMenuStore.getState().permittedPortals;
      if (typeof permittedPortals === 'object' && Object.keys(permittedPortals).length === 0) {
        toast.error(t('auth.completeLogin.noPermissionError'));
        try {
          await apis.auth.logout();
        } catch {
          // ignore
        }
        useMenuStore.getState().clearMenu();
        useAuthStore.getState().logout();
        navigate('/login');
      } else if (typeof permittedPortals === 'object' && Object.keys(permittedPortals).length === 1) {
        const portalCode = Object.keys(permittedPortals)[0];
        const portal = useMenuStore.getState().config.find((p) => p.code === portalCode);
        if (portal) {
          setActivePortalCode(portal.code);
          navigate(portal.basePath);
        }
      } else {
        navigate('/select-portal');
      }
    }
  }, [login, navigate, t]);

  return { completeLogin };
};
