import type { ReactNode } from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { useAuthStore } from '@/store/useAuthStore';

interface ProtectedRouteProps {
  children: ReactNode;
  allowedRoles?: string[];
}

export const ProtectedRoute = ({ children, allowedRoles }: ProtectedRouteProps) => {
  const { isAuthenticated, userInfo, activeRole } = useAuthStore();
  const location = useLocation();

  if (!isAuthenticated) {
    // Redirect to login page and keep track of original location
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  if (allowedRoles && userInfo) {
    const currentRole = (activeRole || userInfo.roles[0] || '').toUpperCase();
    const hasRequiredRole = allowedRoles.some(
      (role) =>
        currentRole === role.toUpperCase() || 
        currentRole === `ROLE_${role.toUpperCase()}` ||
        (role.toUpperCase() === 'ADMIN' && currentRole.includes('ADMIN')) ||
        (role.toUpperCase() === 'MANAGER' && (currentRole.includes('SUP') || currentRole.includes('SM') || currentRole.includes('MANAGER'))) ||
        (role.toUpperCase() === 'STAFF' && currentRole.includes('STAFF'))
    );

    if (!hasRequiredRole) {
      // User is authenticated but doesn't have the permission -> Redirect to their respective home screen
      if (currentRole.includes('ADMIN')) {
        return <Navigate to="/admin" replace />;
      }
      if (
        currentRole.includes('MANAGER') ||
        currentRole.includes('SM') ||
        currentRole.includes('SUP')
      ) {
        return <Navigate to="/manager" replace />;
      }
      return <Navigate to="/staff" replace />;
    }
  }

  return <>{children}</>;
};
