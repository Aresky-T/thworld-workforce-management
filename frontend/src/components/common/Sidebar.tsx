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
} from 'lucide-react';
import toast from 'react-hot-toast';
import apis from '@/apis';
import { closeSSEConnection } from '@/sse';

export const Sidebar = () => {
  const { userInfo, logout } = useAuthStore();
  const { isSidebarCollapsed, toggleSidebar } = useLayoutStore();
  const navigate = useNavigate();

  const handleLogout = async () => {
    try {
      await apis.auth.logout();
      closeSSEConnection(userInfo?.username || '');
      toast.success('Đăng xuất thành công!');
    } catch (error: any) {
      toast.error('Đăng xuất thất bại: ' + error.error?.message);
    } finally {
      logout();
      navigate('/login');
    }
  };

  const userRoles = userInfo?.roles.map((r) => r.toUpperCase()) || [];
  const isAdmin = userRoles.includes('ADMIN') || userRoles.includes('SUPER_ADMIN');
  const isManager = userRoles.includes('SUP') || userRoles.includes('GR_SUP');
  const isStaff = userRoles.includes('STAFF') || userRoles.includes('GR_STAFF');

  return (
    <aside className="sidebar glass-panel">
      <button
        className="sidebar-toggle-btn"
        onClick={toggleSidebar}
        title={isSidebarCollapsed ? 'Mở rộng' : 'Thu nhỏ'}
      >
        {isSidebarCollapsed ? <ChevronRight size={14} /> : <ChevronLeft size={14} />}
      </button>
      <div className="sidebar-logo">
        <h1 className="logo-full">TH WORLD WFM</h1>
        {/* <h1 className="logo-short">TH</h1> */}
        {isAdmin && <div className="sidebar-section-title">ADMIN PORTAL</div>}
        {isManager && <div className="sidebar-section-title">MANAGER PORTAL</div>}
        {isStaff && <div className="sidebar-section-title">STAFF PORTAL</div>}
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
              <span>Tài khoản</span>
            </NavLink>
            <NavLink
              to="/admin/groups"
              className={({ isActive }) => `tab-btn ${isActive ? 'active' : ''}`}
            >
              <Users className="icon-sm" />
              <span>Nhóm quyền</span>
            </NavLink>
            <NavLink
              to="/admin/apis"
              className={({ isActive }) => `tab-btn ${isActive ? 'active' : ''}`}
            >
              <ShieldCheck className="icon-sm" />
              <span>Kết nối API</span>
            </NavLink>
            <NavLink
              to="/admin/branches"
              className={({ isActive }) => `tab-btn ${isActive ? 'active' : ''}`}
            >
              <Building2 className="icon-sm" />
              <span>Chi nhánh</span>
            </NavLink>
            <NavLink
              to="/admin/staffs"
              className={({ isActive }) => `tab-btn ${isActive ? 'active' : ''}`}
            >
              <Users className="icon-sm" />
              <span>Nhân sự</span>
            </NavLink>
            <NavLink
              to="/admin/positions"
              className={({ isActive }) => `tab-btn ${isActive ? 'active' : ''}`}
            >
              <Briefcase className="icon-sm" />
              <span>Chức vụ</span>
            </NavLink>
            <NavLink
              to="/admin/skills"
              className={({ isActive }) => `tab-btn ${isActive ? 'active' : ''}`}
            >
              <Award className="icon-sm" />
              <span>Kỹ năng</span>
            </NavLink>
            <NavLink
              to="/admin/locations"
              className={({ isActive }) => `tab-btn ${isActive ? 'active' : ''}`}
            >
              <MapPin className="icon-sm" />
              <span>Địa điểm</span>
            </NavLink>
            <NavLink
              to="/admin/notification-templates"
              className={({ isActive }) => `tab-btn ${isActive ? 'active' : ''}`}
            >
              <Bell className="icon-sm" />
              <span>Mẫu thông báo</span>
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
              <span>Lịch làm việc</span>
            </NavLink>
            <NavLink
              to="/manager/staffs"
              className={({ isActive }) => `tab-btn ${isActive ? 'active' : ''}`}
            >
              <Users className="icon-sm" />
              <span>Nhân sự</span>
            </NavLink>
            <NavLink
              to="/manager/shifts"
              className={({ isActive }) => `tab-btn ${isActive ? 'active' : ''}`}
            >
              <Clock className="icon-sm" />
              <span>Ca làm việc</span>
            </NavLink>
            <NavLink
              to="/manager/zones"
              className={({ isActive }) => `tab-btn ${isActive ? 'active' : ''}`}
            >
              <Layers className="icon-sm" />
              <span>Khu vực</span>
            </NavLink>
            <NavLink
              to="/manager/skills"
              className={({ isActive }) => `tab-btn ${isActive ? 'active' : ''}`}
            >
              <Award className="icon-sm" />
              <span>Kỹ năng</span>
            </NavLink>
            <NavLink
              to="/manager/positions"
              className={({ isActive }) => `tab-btn ${isActive ? 'active' : ''}`}
            >
              <Briefcase className="icon-sm" />
              <span>Chức vụ</span>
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
              <span>Bảng điều khiển</span>
            </NavLink>
            <NavLink
              to="/staff/schedule"
              className={({ isActive }) => `tab-btn ${isActive ? 'active' : ''}`}
            >
              <Calendar className="icon-sm" />
              <span>Lịch của tôi</span>
            </NavLink>
            <NavLink
              to="/staff/leave"
              className={({ isActive }) => `tab-btn ${isActive ? 'active' : ''}`}
            >
              <Layers className="icon-sm" />
              <span>Nghỉ phép</span>
            </NavLink>
            <NavLink
              to="/staff/desired"
              className={({ isActive }) => `tab-btn ${isActive ? 'active' : ''}`}
            >
              <Heart className="icon-sm" />
              <span>Đăng ký ca</span>
            </NavLink>
            <NavLink
              to="/staff/swap"
              className={({ isActive }) => `tab-btn ${isActive ? 'active' : ''}`}
            >
              <GitPullRequest className="icon-sm" />
              <span>Đổi/Nhường ca</span>
            </NavLink>
            <NavLink
              to="/staff/profile"
              className={({ isActive }) => `tab-btn ${isActive ? 'active' : ''}`}
            >
              <User className="icon-sm" />
              <span>Hồ sơ</span>
            </NavLink>
          </>
        )}
      </nav>
      <div className="sidebar-footer">
        <button onClick={handleLogout} className="logout-btn" title="Đăng xuất">
          <LogOut className="icon-sm" />
          <span>Đăng xuất</span>
        </button>
      </div>
    </aside>
  );
};
export default Sidebar;
