import { lazy } from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import { useAuthStore } from '@/store/useAuthStore';

// Layouts
import { MainLayout } from '@/layouts/MainLayout';
import { AuthLayout } from '@/layouts/AuthLayout';

// Auth Pages
const LoginPage = lazy(() => import('@/features/auth/pages/LoginPage').then(m => ({ default: m.LoginPage })));

// Admin Pages
const UserManagementPage = lazy(() => import('@/features/admin/pages/UserManagementPage').then(m => ({ default: m.UserManagementPage })));
const GroupManagementPage = lazy(() => import('@/features/admin/pages/GroupManagementPage').then(m => ({ default: m.GroupManagementPage })));
const ApiConnectionPage = lazy(() => import('@/features/admin/pages/ApiConnectionPage').then(m => ({ default: m.ApiConnectionPage })));
const BranchManagementPage = lazy(() => import('@/features/admin/pages/BranchManagementPage').then(m => ({ default: m.BranchManagementPage })));
const LocationManagementPage = lazy(() => import('@/features/admin/pages/LocationManagementPage').then(m => ({ default: m.LocationManagementPage })));
const NotificationTemplateManagementPage = lazy(() => import('@/features/admin/pages/NotificationTemplateManagementPage').then(m => ({ default: m.NotificationTemplateManagementPage })));
const StaffManagementPageAdmin = lazy(() => import('@/features/admin/pages/StaffManagementPage').then(m => ({ default: m.StaffManagementPage })));
const PositionManagementPageAdmin = lazy(() => import('@/features/admin/pages/PositionManagementPage').then(m => ({ default: m.PositionManagementPage })));
const SkillManagementPageAdmin = lazy(() => import('@/features/admin/pages/SkillManagementPage').then(m => ({ default: m.SkillManagementPage })));

// Manager Pages
const ScheduleManagementPage = lazy(() => import('@/features/manager/pages/ScheduleManagementPage').then(m => ({ default: m.ScheduleManagementPage })));
const StaffManagementPage = lazy(() => import('@/features/manager/pages/StaffManagementPage').then(m => ({ default: m.StaffManagementPage })));
const ShiftManagementPage = lazy(() => import('@/features/manager/pages/ShiftManagementPage').then(m => ({ default: m.ShiftManagementPage })));
const ZoneManagementPage = lazy(() => import('@/features/manager/pages/ZoneManagementPage').then(m => ({ default: m.ZoneManagementPage })));
const SkillManagementPage = lazy(() => import('@/features/manager/pages/SkillManagementPage').then(m => ({ default: m.SkillManagementPage })));
const PositionManagementPage = lazy(() => import('@/features/manager/pages/PositionManagementPage').then(m => ({ default: m.PositionManagementPage })));

// Staff Pages
const DashboardPage = lazy(() => import('@/features/staff/pages/DashboardPage').then(m => ({ default: m.DashboardPage })));
const MySchedulePage = lazy(() => import('@/features/staff/pages/MySchedulePage').then(m => ({ default: m.MySchedulePage })));
const LeaveRequestPage = lazy(() => import('@/features/staff/pages/LeaveRequestPage').then(m => ({ default: m.LeaveRequestPage })));
const DesiredShiftPage = lazy(() => import('@/features/staff/pages/DesiredShiftPage').then(m => ({ default: m.DesiredShiftPage })));
const ShiftSwapPage = lazy(() => import('@/features/staff/pages/ShiftSwapPage').then(m => ({ default: m.ShiftSwapPage })));
const ProfilePage = lazy(() => import('@/features/staff/pages/ProfilePage').then(m => ({ default: m.ProfilePage })));
const NotificationPage = lazy(() => import('@/features/notification/page/NotificationPage').then(m => ({ default: m.NotificationPage })));

// Route Guard
import { ProtectedRoute } from './ProtectedRoute';

// Root redirect logic based on user role
const RootRedirect = () => {
  const { isAuthenticated, userInfo } = useAuthStore();

  if (!isAuthenticated || !userInfo) {
    return <Navigate to="/login" replace />;
  }

  const userRoles = userInfo.roles.map((r) => r.toUpperCase());
  if (
    userRoles.includes('ADMIN') ||
    userRoles.includes('GR_ADMIN') ||
    userRoles.includes('SUPER_ADMIN')
  ) {
    return <Navigate to="/admin/users" replace />;
  }
  if (
    userRoles.includes('MANAGER') ||
    userRoles.includes('ROLE_MANAGER') ||
    userRoles.includes('SM') ||
    userRoles.includes('GR_SM') ||
    userRoles.includes('SUP') ||
    userRoles.includes('GR_SUP')
  ) {
    return <Navigate to="/manager/schedule" replace />;
  }
  return <Navigate to="/staff/dashboard" replace />;
};

export const AppRoutes = () => {
  return (
    <Routes>
      {/* Root Route */}
      <Route path="/" element={<RootRedirect />} />

      {/* Auth Routes */}
      <Route element={<AuthLayout />}>
        <Route path="/login" element={<LoginPage />} />
      </Route>

      {/* Admin Portal (Protected) */}
      <Route
        path="/admin"
        element={
          <ProtectedRoute allowedRoles={['ADMIN', 'GR_ADMIN', 'SUPER_ADMIN']}>
            <MainLayout />
          </ProtectedRoute>
        }
      >
        <Route index element={<Navigate to="/admin/users" replace />} />
        <Route path="users" element={<UserManagementPage />} />
        <Route path="groups" element={<GroupManagementPage />} />
        <Route path="apis" element={<ApiConnectionPage />} />
        <Route path="branches" element={<BranchManagementPage />} />
        <Route path="locations" element={<LocationManagementPage />} />
        <Route path="notification-templates" element={<NotificationTemplateManagementPage />} />
        <Route path="staffs" element={<StaffManagementPageAdmin />} />
        <Route path="positions" element={<PositionManagementPageAdmin />} />
        <Route path="skills" element={<SkillManagementPageAdmin />} />
      </Route>

      {/* Manager Portal (Protected) */}
      <Route
        path="/manager"
        element={
          <ProtectedRoute allowedRoles={['MANAGER', 'SM', 'GR_SM', 'SUP', 'GR_SUP']}>
            <MainLayout />
          </ProtectedRoute>
        }
      >
        <Route index element={<Navigate to="/manager/schedule" replace />} />
        <Route path="schedule" element={<ScheduleManagementPage />} />
        <Route path="staffs" element={<StaffManagementPage />} />
        <Route path="shifts" element={<ShiftManagementPage />} />
        <Route path="zones" element={<ZoneManagementPage />} />
        <Route path="skills" element={<SkillManagementPage />} />
        <Route path="positions" element={<PositionManagementPage />} />
      </Route>

      {/* Staff Portal (Protected) */}
      <Route
        path="/staff"
        element={
          <ProtectedRoute allowedRoles={['STAFF', 'GR_STAFF']}>
            <MainLayout />
          </ProtectedRoute>
        }
      >
        <Route index element={<Navigate to="/staff/dashboard" replace />} />
        <Route path="dashboard" element={<DashboardPage />} />
        <Route path="schedule" element={<MySchedulePage />} />
        <Route path="leave" element={<LeaveRequestPage />} />
        <Route path="desired" element={<DesiredShiftPage />} />
        <Route path="swap" element={<ShiftSwapPage />} />
        <Route path="profile" element={<ProfilePage />} />
      </Route>

      {/* Notifications Portal */}
      <Route
        path="/notifications"
        element={
          <ProtectedRoute>
            <MainLayout />
          </ProtectedRoute>
        }
      >
        <Route index element={<NotificationPage />} />
      </Route>

      {/* Fallback Catch-all Route */}
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
};
