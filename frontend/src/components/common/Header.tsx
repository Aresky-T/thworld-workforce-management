import { useAuthStore } from '@/store/useAuthStore';
import { useStaffStore } from '@/store/useStaffStore';
import { useLayoutStore } from '@/store/useLayoutStore';
import { useEffect, useRef, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { Menu, X } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { NotificationDropdown } from '@/features/notification/components/NotificationDropdown';
import { UserDropdownMenu } from '@/components/ui/UserDropdownMenu';

export const Header = () => {
  const { t } = useTranslation();
  const { userInfo, activeRole } = useAuthStore();
  const { details: staff, branchCode } = useStaffStore();
  const { isMobileMenuOpen, toggleMobileMenu } = useLayoutStore();
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);
  const userMenuContainerRef = useRef<HTMLDivElement>(null);
  const isAdmin = activeRole?.includes('ADMIN') || activeRole === 'SUPER_ADMIN';

  const location = useLocation();

  // Helper to determine page title based on path
  const getPageTitle = () => {
    const path = location.pathname;
    if (path.startsWith('/admin')) {
      if (path.includes('users')) return t('navbar.admin.users');
      if (path.includes('groups')) return t('navbar.admin.groups');
      if (path.includes('apis')) return t('navbar.admin.apis');
      if (path.includes('branches')) return t('navbar.admin.branches');
      if (path.includes('staffs')) return t('navbar.admin.staffs');
      if (path.includes('positions')) return t('navbar.admin.positions');
      if (path.includes('skills')) return t('navbar.admin.skills');
      if (path.includes('locations')) return t('navbar.admin.locations');
      if (path.includes('notification-templates')) return t('navbar.admin.notification-templates');
      return t('navbar.admin.system');
    }
    if (path.startsWith('/manager')) {
      if (path.includes('schedule')) return t('navbar.manager.schedule');
      if (path.includes('staffs')) return t('navbar.manager.staffs');
      if (path.includes('shifts')) return t('navbar.manager.shifts');
      if (path.includes('zones')) return t('navbar.manager.zones');
      if (path.includes('skills')) return t('navbar.manager.skills');
      if (path.includes('positions')) return t('navbar.manager.positions');
      return t('navbar.manager.dashboard');
    }
    if (path.startsWith('/staff')) {
      if (path.includes('dashboard')) return t('navbar.staff.dashboard');
      if (path.includes('schedule')) return t('navbar.staff.schedule');
      if (path.includes('leave')) return t('navbar.staff.leave');
      if (path.includes('desired')) return t('navbar.staff.desired');
      if (path.includes('swap')) return t('navbar.staff.swap');
      if (path.includes('profile')) return t('navbar.staff.profile');
      return t('navbar.staff.system');
    }
    return '';
  };

  useEffect(() => {
    (function () {
      setIsDropdownOpen(false);
    })();
  }, [location.pathname]);

  return (
    <header className="navbar glass-panel">
      <div className="header-content">
        <button className="mobile-menu-toggle" onClick={toggleMobileMenu} aria-label="Toggle menu">
          {isMobileMenuOpen ? <X size={20} /> : <Menu size={20} />}
        </button>
        <h1>{getPageTitle()}</h1>
      </div>
      {userInfo && (
        <div className="user-profile-header">
          <NotificationDropdown />
          <div className="user-profile-header-container" ref={userMenuContainerRef}>
            <button
              type="button"
              className={`user-profile-header-trigger ${isDropdownOpen ? 'active' : ''}`}
              onClick={() => setIsDropdownOpen((prev) => !prev)}
              aria-expanded={isDropdownOpen}
              aria-haspopup="menu"
              aria-label="Toggle user menu"
            >
              <div className="user-info">
                <span className="username">{userInfo.fullName || userInfo.username}</span>
                <span className="branch-name">
                  {isAdmin
                    ? userInfo.groups.find((g) => g.code === activeRole)?.name
                    : staff?.branch?.name || branchCode}
                </span>
              </div>
              <div className="user-avatar-small">
                {isAdmin ? 'A' : (userInfo.fullName || userInfo.username).slice(0, 1).toUpperCase()}
              </div>
            </button>
            <UserDropdownMenu
              isOpen={isDropdownOpen}
              onClose={() => setIsDropdownOpen(false)}
              containerRef={userMenuContainerRef}
            />
          </div>
        </div>
      )}
    </header>
  );
};
