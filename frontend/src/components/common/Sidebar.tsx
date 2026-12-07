import { NavLink, useNavigate } from 'react-router-dom';
import { useAuthStore } from '@/store/useAuthStore';
import { useLayoutStore } from '@/store/useLayoutStore';
import {
  Calendar,
  Users,
  Clock,
  Layers,
  LogOut,
  ShieldAlert,
  ShieldCheck,
  Building2,
  MapPin,
  LayoutDashboard,
  Heart,
  GitPullRequest,
  User,
  Award,
  Briefcase,
  ChevronLeft,
  ChevronRight,
  Bell,
  AppWindow,
  UserGroup,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { useTranslation } from 'react-i18next';
import apis from '@/apis';
import { closeSSEConnection } from '@/sse';
import { useNavigationGuard } from '@/store/useNavigationGuardStore';
import { showConfirm } from '@/components/common/ConfirmModal';

export const Sidebar = () => {
  const { t } = useTranslation();
  const { userInfo, activeRole, logout } = useAuthStore();
  const { isSidebarCollapsed, toggleSidebar } = useLayoutStore();
  const navigate = useNavigate();

  const handleLogout = async () => {
    const { isAnyGuardDirty, getDirtyGuards, executeLeaveHandlers } = useNavigationGuard.getState();

    if (isAnyGuardDirty()) {
      const dirtyGuards = getDirtyGuards();
      const customMessage = dirtyGuards.find((g) => g.message)?.message;
      const message =
        customMessage ||
        t(
          'navigationGuard.logoutWarning',
          'Bạn đang có dữ liệu chưa lưu hoặc tác vụ đang thực thi. Nếu đăng xuất, dữ liệu/tác vụ có thể bị hủy. Bạn có muốn tiếp tục?'
        );

      const confirmed = await showConfirm(message, {
        title: t('navigationGuard.title', 'Cảnh báo rời trang'),
        confirmText: t('navigationGuard.leave', 'Rời khỏi'),
        cancelText: t('navigationGuard.stay', 'Ở lại'),
        type: 'warning',
      });

      if (!confirmed) return;

      try {
        await executeLeaveHandlers();
      } catch (err) {
        console.error('Error executing leave handlers on logout:', err);
      }
    }

    try {
      await apis.auth.logout();
      closeSSEConnection(userInfo?.username || '');
    } catch (error: any) {
      toast.error(t('sidebar.logoutError') + error.error?.message);
    } finally {
      logout();
      navigate('/login');
    }
  };

  const currentRole = (activeRole || userInfo?.roles[0] || '').toUpperCase();
  const isAdmin = currentRole.includes('ADMIN');
  const isManager =
    currentRole.includes('GR_SUP') || currentRole.includes('SM') || currentRole.includes('MANAGER');
  const isStaff = currentRole.includes('STAFF');
  return (
    <aside className="sidebar glass-panel">
      <button
        className="sidebar-toggle-btn"
        onClick={toggleSidebar}
        title={isSidebarCollapsed ? t('sidebar.expand') : t('sidebar.collapse')}
      >
        {isSidebarCollapsed ? <ChevronRight size={14} /> : <ChevronLeft size={14} />}
      </button>
      <div className="sidebar-logo">
        <h1 className="logo-full">WFM</h1>
        {/* <h1 className="logo-short">TH</h1> */}
        {isAdmin && <div className="sidebar-section-title">{t('sidebar.adminPortal')}</div>}
        {isManager && <div className="sidebar-section-title">{t('sidebar.managerPortal')}</div>}
        {isStaff && <div className="sidebar-section-title">{t('sidebar.staffPortal')}</div>}
      </div>
      <nav className="sidebar-nav">
        {/* === ADMIN PORTAL LINKS === */}
        {isAdmin && (
          <>
            <NavLink
              to="/admin/users"
              className={({ isActive }) => `tab-btn ${isActive ? 'active' : ''}`}
            >
              <ShieldAlert className="icon-sm" />
              <span>{t('sidebar.users')}</span>
            </NavLink>
            <NavLink
              to="/admin/groups"
              className={({ isActive }) => `tab-btn ${isActive ? 'active' : ''}`}
            >
              <UserGroup className="icon-sm" />
              <span>{t('sidebar.groups')}</span>
            </NavLink>
            <NavLink
              to="/admin/apis"
              className={({ isActive }) => `tab-btn ${isActive ? 'active' : ''}`}
            >
              <ShieldCheck className="icon-sm" />
              <span>{t('sidebar.apis')}</span>
            </NavLink>
            <NavLink
              to="/admin/views"
              className={({ isActive }) => `tab-btn ${isActive ? 'active' : ''}`}
            >
              <AppWindow className="icon-sm" />
              <span>{t('sidebar.viewFunctions')}</span>
            </NavLink>
            <NavLink
              to="/admin/branches"
              className={({ isActive }) => `tab-btn ${isActive ? 'active' : ''}`}
            >
              <Building2 className="icon-sm" />
              <span>{t('sidebar.branches')}</span>
            </NavLink>
            <NavLink
              to="/admin/staffs"
              className={({ isActive }) => `tab-btn ${isActive ? 'active' : ''}`}
            >
              <Users className="icon-sm" />
              <span>{t('sidebar.staffs')}</span>
            </NavLink>
            <NavLink
              to="/admin/positions"
              className={({ isActive }) => `tab-btn ${isActive ? 'active' : ''}`}
            >
              <Briefcase className="icon-sm" />
              <span>{t('sidebar.positions')}</span>
            </NavLink>
            <NavLink
              to="/admin/skills"
              className={({ isActive }) => `tab-btn ${isActive ? 'active' : ''}`}
            >
              <Award className="icon-sm" />
              <span>{t('sidebar.skills')}</span>
            </NavLink>
            <NavLink
              to="/admin/locations"
              className={({ isActive }) => `tab-btn ${isActive ? 'active' : ''}`}
            >
              <MapPin className="icon-sm" />
              <span>{t('sidebar.locations')}</span>
            </NavLink>
            <NavLink
              to="/admin/notification-templates"
              className={({ isActive }) => `tab-btn ${isActive ? 'active' : ''}`}
            >
              <Bell className="icon-sm" />
              <span>{t('sidebar.notificationTemplates')}</span>
            </NavLink>
          </>
        )}
        {/* === MANAGER PORTAL LINKS === */}
        {isManager && (
          <>
            <NavLink
              to="/manager/schedule"
              className={({ isActive }) => `tab-btn ${isActive ? 'active' : ''}`}
            >
              <Calendar className="icon-sm" />
              <span>{t('sidebar.schedule')}</span>
            </NavLink>
            <NavLink
              to="/manager/staffs"
              className={({ isActive }) => `tab-btn ${isActive ? 'active' : ''}`}
            >
              <Users className="icon-sm" />
              <span>{t('sidebar.staffs')}</span>
            </NavLink>
            <NavLink
              to="/manager/shifts"
              className={({ isActive }) => `tab-btn ${isActive ? 'active' : ''}`}
            >
              <Clock className="icon-sm" />
              <span>{t('sidebar.shifts')}</span>
            </NavLink>
            <NavLink
              to="/manager/zones"
              className={({ isActive }) => `tab-btn ${isActive ? 'active' : ''}`}
            >
              <Layers className="icon-sm" />
              <span>{t('sidebar.zones')}</span>
            </NavLink>
            <NavLink
              to="/manager/skills"
              className={({ isActive }) => `tab-btn ${isActive ? 'active' : ''}`}
            >
              <Award className="icon-sm" />
              <span>{t('sidebar.skills')}</span>
            </NavLink>
            <NavLink
              to="/manager/positions"
              className={({ isActive }) => `tab-btn ${isActive ? 'active' : ''}`}
            >
              <Briefcase className="icon-sm" />
              <span>{t('sidebar.positions')}</span>
            </NavLink>
          </>
        )}
        {/* === STAFF PORTAL LINKS === */}
        {isStaff && (
          <>
            <NavLink
              to="/staff/dashboard"
              className={({ isActive }) => `tab-btn ${isActive ? 'active' : ''}`}
            >
              <LayoutDashboard className="icon-sm" />
              <span>{t('sidebar.dashboard')}</span>
            </NavLink>
            <NavLink
              to="/staff/schedule"
              className={({ isActive }) => `tab-btn ${isActive ? 'active' : ''}`}
            >
              <Calendar className="icon-sm" />
              <span>{t('sidebar.mySchedule')}</span>
            </NavLink>
            <NavLink
              to="/staff/leave"
              className={({ isActive }) => `tab-btn ${isActive ? 'active' : ''}`}
            >
              <Layers className="icon-sm" />
              <span>{t('sidebar.leave')}</span>
            </NavLink>
            <NavLink
              to="/staff/desired"
              className={({ isActive }) => `tab-btn ${isActive ? 'active' : ''}`}
            >
              <Heart className="icon-sm" />
              <span>{t('sidebar.desired')}</span>
            </NavLink>
            <NavLink
              to="/staff/swap"
              className={({ isActive }) => `tab-btn ${isActive ? 'active' : ''}`}
            >
              <GitPullRequest className="icon-sm" />
              <span>{t('sidebar.swap')}</span>
            </NavLink>
            <NavLink
              to="/staff/profile"
              className={({ isActive }) => `tab-btn ${isActive ? 'active' : ''}`}
            >
              <User className="icon-sm" />
              <span>{t('sidebar.profile')}</span>
            </NavLink>
          </>
        )}
      </nav>
      <div className="sidebar-footer">
        <button onClick={handleLogout} className="logout-btn">
          <LogOut className="icon-sm" />
          <span>{t('sidebar.logout')}</span>
        </button>
      </div>
    </aside>
  );
};

export default Sidebar;
