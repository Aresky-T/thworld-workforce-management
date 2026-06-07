import { useAuthStore } from '@/store/useAuthStore';
import { useStaffStore } from '@/store/useStaffStore';
import { useLayoutStore } from '@/store/useLayoutStore';
import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import { Menu, X } from 'lucide-react';
import { NotificationDropdown } from '@/features/notification/components/NotificationDropdown';

export const Header = () => {
  const { userInfo, activeBranch } = useAuthStore();
  const { details: staff, loadDetailsByCode } = useStaffStore();
  const { isMobileMenuOpen, toggleMobileMenu } = useLayoutStore();

  const userRoles = userInfo?.roles.map((r) => r.toUpperCase()) || [];
  const isAdmin = userRoles.includes('ADMIN') || userRoles.includes('SUPER_ADMIN');

  const location = useLocation();

  // Helper to determine page title based on path
  const getPageTitle = () => {
    const path = location.pathname;
    if (path.startsWith('/admin')) {
      if (path.includes('users')) return 'Quản lý Người dùng';
      if (path.includes('groups')) return 'Quản lý Nhóm quyền';
      if (path.includes('apis')) return 'Quản lý Kết nối API';
      if (path.includes('branches')) return 'Quản lý Chi nhánh';
      if (path.includes('locations')) return 'Quản lý Địa điểm';
      return 'Quản trị Hệ thống';
    }
    if (path.startsWith('/manager')) {
      if (path.includes('schedule')) return 'Lập lịch Nhân sự';
      if (path.includes('staffs')) return 'Quản lý Nhân sự';
      if (path.includes('shifts')) return 'Quản lý Ca làm việc';
      if (path.includes('zones')) return 'Quản lý Khu vực';
      if (path.includes('skills')) return 'Quản lý Kỹ năng';
      if (path.includes('positions')) return 'Quản lý Chức vụ';
      return 'Bảng Quản Lý';
    }
    if (path.startsWith('/staff')) {
      if (path.includes('dashboard')) return 'Bảng điều khiển';
      if (path.includes('schedule')) return 'Lịch của tôi';
      if (path.includes('leave')) return 'Yêu cầu nghỉ phép';
      if (path.includes('desired')) return 'Ca mong muốn';
      if (path.includes('swap')) return 'Đổi/Nhường ca';
      if (path.includes('profile')) return 'Hồ sơ cá nhân';
      return 'Trang Nhân Viên';
    }
    return 'TH WORLD WFM';
  };

  useEffect(() => {
    if (!isAdmin && userInfo?.username) {
      loadDetailsByCode(userInfo?.username);
    }
  }, [isAdmin, userInfo?.username, loadDetailsByCode]);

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
          <div className="user-info">
            <span className="username">
              {isAdmin ? 'Admin' : userInfo.fullName || userInfo.username}
            </span>
            {!isAdmin && (
              <span className="branch-name">{staff?.branch?.name || activeBranch || 'N/A'}</span>
            )}
          </div>
          <div className="user-avatar-small">
            {isAdmin ? 'A' : (userInfo.fullName || userInfo.username).slice(0, 1).toUpperCase()}
          </div>
        </div>
      )}
    </header>
  );
};
