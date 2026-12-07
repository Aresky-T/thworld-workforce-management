import LoadingSpinner from '@/components/ui/LoadingSpinner';
import { useAuthStore } from '@/store/useAuthStore';
import { useMenuStore } from '@/store/useMenuStore';
import { Navigate } from 'react-router-dom';

// Root redirect logic based on user role and permitted portals
const RootRedirect = () => {
  const { isAuthenticated, userInfo, pendingAction } = useAuthStore();
  const { config, permittedPortals, activePortalCode, isMenuLoaded, setActivePortalCode } =
    useMenuStore();

  if (pendingAction === 'SELECT_ROLE') {
    return <Navigate to="/select-role" replace />;
  }

  if (pendingAction === 'CHANGE_PASSWORD') {
    return <Navigate to="/change-password" replace />;
  }

  if (!isAuthenticated || !userInfo) {
    return <Navigate to="/login" replace />;
  }

  if (!isMenuLoaded) {
    return <LoadingSpinner fullPage={true} />;
  }

  if (activePortalCode) {
    const portal = config.find((p) => p.code === activePortalCode);
    if (portal) {
      return <Navigate to={portal.basePath} replace />;
    }
  }

  if (Object.keys(permittedPortals).length === 1) {
    const portalCode = Object.keys(permittedPortals)[0];
    setActivePortalCode(portalCode);
    const portal = config.find((p) => p.code === activePortalCode);
    if (portal) {
      return <Navigate to={portal?.basePath} replace />;
    }
  }

  return <Navigate to="/select-portal" replace />;
};

export default RootRedirect;
