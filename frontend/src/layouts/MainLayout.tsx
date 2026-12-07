import { Suspense, useEffect } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
// import { Sidebar } from '@/components/common/Sidebar';
import { Header } from '@/components/common/Header';
import { LoadingSpinner } from '@/components/ui/LoadingSpinner';
import { useLayoutStore } from '@/store/useLayoutStore';
import DynamicSidebar from '@/components/common/DynamicSidebar';
// import { NotificationSimulator } from '@/features/notification/components/NotificationSimulator';

export const MainLayout = () => {
  const { isSidebarCollapsed, isMobileMenuOpen, setMobileMenuOpen } = useLayoutStore();
  const location = useLocation();

  useEffect(() => {
    setMobileMenuOpen(false);
  }, [location.pathname, setMobileMenuOpen]);

  return (
    <div
      className={`app-container${isSidebarCollapsed ? ' sidebar-collapsed' : ''}${isMobileMenuOpen ? ' mobile-menu-open' : ''}`}
    >
      {isMobileMenuOpen && (
        <div className="sidebar-backdrop" onClick={() => setMobileMenuOpen(false)} />
      )}
      {/* <Sidebar /> */}
      <DynamicSidebar />
      <Header />
      <div className="main-layout">
        <main className="main-content">
          <Suspense fallback={<LoadingSpinner fullPage={false} />}>
            <Outlet />
          </Suspense>
        </main>
      </div>
      {/* <NotificationSimulator /> */}
    </div>
  );
};
