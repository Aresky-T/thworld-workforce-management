import { Suspense } from 'react';
import { Outlet } from 'react-router-dom';
import { LoadingSpinner } from '@/components/ui/LoadingSpinner';

export const AuthLayout = () => {
  return (
    <div className="auth-layout">
      <Suspense fallback={<LoadingSpinner fullPage={true} />}>
        <Outlet />
      </Suspense>
    </div>
  );
};
