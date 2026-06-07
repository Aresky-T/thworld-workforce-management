import type { ReactNode } from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { useAuthStore } from '@/store/useAuthStore';

interface ProtectedRouteProps {
  children: ReactNode;
  allowedRoles?: string[];
}

export const ProtectedRoute = ({ children, allowedRoles }: ProtectedRouteProps) => {
  const { isAuthenticated, userInfo } = useAuthStore();
  const location = useLocation();

  if (!isAuthenticated) {
    // Redirect to login page and keep track of original location
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  if (allowedRoles && userInfo) {
    // Normalize roles to uppercase and check for standard strings
    const userRoles = userInfo.roles.map((r) => r.toUpperCase());
    const hasRequiredRole = allowedRoles.some(
      (role) =>
        userRoles.includes(role.toUpperCase()) || userRoles.includes(`ROLE_${role.toUpperCase()}`)
    );

    if (!hasRequiredRole) {
      // User is authenticated but doesn't have the permission -> Redirect to their respective home screen
      if (
        userRoles.includes('SUPER_ADMIN') ||
        userRoles.includes('ROLE_SUPER_ADMIN') ||
        userRoles.includes('ADMIN') ||
        userRoles.includes('GR_ADMIN')
      ) {
        return <Navigate to="/admin" replace />;
      }
      if (
        userRoles.includes('MANAGER') ||
        userRoles.includes('ROLE_MANAGER') ||
        userRoles.includes('SM') ||
        userRoles.includes('GR_SM') ||
        userRoles.includes('SUP') ||
        userRoles.includes('GR_SUP')
      ) {
        return <Navigate to="/manager" replace />;
      }
      return <Navigate to="/staff" replace />;
    }
  }

  return <>{children}</>;
};
