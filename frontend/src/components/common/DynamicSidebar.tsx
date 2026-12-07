import { useState, useRef, useEffect } from 'react';
import { NavLink, useNavigate, useLocation } from 'react-router-dom';
import { useAuthStore } from '@/store/useAuthStore';
import { useLayoutStore } from '@/store/useLayoutStore';
import {
  LogOut,
  ChevronLeft,
  ChevronRight,
  ChevronDown,
  ChevronsUpDown,
  Check,
  LayoutGrid,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { useTranslation } from 'react-i18next';
import apis from '@/apis';
import { closeSSEConnection } from '@/sse';
import { useMenuStore } from '@/store/useMenuStore';
import { PORTAL_CONFIGS, type MenuItemConfig } from '@/config/menuConfig';
import { useNavigationGuard } from '@/store/useNavigationGuardStore';
import { showConfirm } from '@/components/common/ConfirmModal';

export const DynamicSidebar = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { t } = useTranslation();
  const { userInfo, logout } = useAuthStore();
  const { isSidebarCollapsed, toggleSidebar } = useLayoutStore();
  const {
    collapsedGroups,
    activePortalCode,
    permittedPortals,
    setActivePortalCode,
    getActivePortalMenuItems,
    setGroupCollapse,
    clearMenu,
  } = useMenuStore();

  const [isPortalMenuOpen, setIsPortalMenuOpen] = useState(false);
  const portalSwitcherRef = useRef<HTMLDivElement>(null);

  const activePortal = PORTAL_CONFIGS.find((p) => p.code === activePortalCode);
  const filteredMenuItems = getActivePortalMenuItems();

  const availablePortals = PORTAL_CONFIGS.filter(
    (p) => permittedPortals[p.code] && permittedPortals[p.code].length > 0
  );
  const canSwitchPortal = availablePortals.length > 1;

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (portalSwitcherRef.current && !portalSwitcherRef.current.contains(e.target as Node)) {
        setIsPortalMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleSwitchPortal = (portalCode: string) => {
    const targetPortal = PORTAL_CONFIGS.find((p) => p.code === portalCode);
    if (!targetPortal || portalCode === activePortalCode) {
      setIsPortalMenuOpen(false);
      return;
    }
    setActivePortalCode(targetPortal.code);
    setIsPortalMenuOpen(false);
    toast.success(
      t('auth.selectPortal.switchSuccess', `Đã chuyển sang portal: ${t(targetPortal.labelKey)}`)
    );
    navigate(targetPortal.basePath);
  };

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

      if (!confirmed) return; // User chose stay

      try {
        await executeLeaveHandlers();
      } catch (err) {
        console.error('Error executing leave handlers on logout:', err);
      }
    }

    try {
      await apis.auth.logout();
      if (userInfo?.username) {
        closeSSEConnection(userInfo.username);
      }
    } catch (error: any) {
      toast.error(t('sidebar.logoutError') + error.error?.message);
    } finally {
      clearMenu();
      logout();
      navigate('/login');
    }
  };

  const renderMenuItem = (menuItem: MenuItemConfig) => {
    const IconComp = menuItem.icon;
    const label = t(menuItem.labelKey);

    return (
      <NavLink
        key={menuItem.code}
        to={menuItem.route || '#'}
        title={isSidebarCollapsed ? label : undefined}
        className={({ isActive }) => `sidebar-nav-item ${isActive ? 'active' : ''}`}
      >
        <div className="sidebar-item-content">
          {IconComp && <IconComp className="icon-sm" size={18} />}
          <span className="sidebar-item-label">{label}</span>
        </div>
      </NavLink>
    );
  };

  const renderMenuGroup = (menuGroup: MenuItemConfig) => {
    if (menuGroup.type !== 'MENU_GROUP') return null;

    // Check if any child menu item is currently active based on the URL path
    const isActiveGroup =
      menuGroup.children?.some(
        (child) =>
          child.route &&
          (location.pathname === child.route || location.pathname.startsWith(`${child.route}/`))
      ) || false;

    // Default to collapsed if group is NOT active. Use store value if user toggled.
    const isCollapsed = collapsedGroups[menuGroup.code] ?? !isActiveGroup;
    const IconComp = menuGroup.icon;
    const label = t(menuGroup.labelKey);

    return (
      <div key={menuGroup.code} className="sidebar-menu-group">
        <button
          type="button"
          title={isSidebarCollapsed ? label : undefined}
          className={`sidebar-group-trigger ${isActiveGroup ? 'group-active' : ''} ${
            isCollapsed ? 'collapsed' : ''
          }`}
          onClick={() => setGroupCollapse(menuGroup.code, !isCollapsed)}
        >
          <div className="sidebar-item-content">
            {IconComp && <IconComp className="icon-sm" size={18} />}
            <span className="sidebar-item-label">{label}</span>
          </div>
          <ChevronDown size={15} className="sidebar-group-chevron" />
        </button>

        {!isCollapsed && (
          <div className="sidebar-group-children">
            {menuGroup.children?.map((child) =>
              child.type === 'MENU_GROUP' ? renderMenuGroup(child) : renderMenuItem(child)
            )}
          </div>
        )}
      </div>
    );
  };

  const ActivePortalIcon = activePortal?.icon || LayoutGrid;

  return (
    <aside className="sidebar glass-panel">
      <button
        className="sidebar-toggle-btn"
        onClick={toggleSidebar}
        title={isSidebarCollapsed ? t('sidebar.expand') : t('sidebar.collapse')}
      >
        {isSidebarCollapsed ? <ChevronRight size={14} /> : <ChevronLeft size={14} />}
      </button>

      <div className="sidebar-header">
        <div className="sidebar-logo sidebar-brand mb-0 p-0">
          <div className="sidebar-brand-badge">W</div>
          <h1 className="logo-full mb-0">WFM</h1>
        </div>

        {activePortal && (
          <div ref={portalSwitcherRef} className="portal-switcher-wrapper">
            <div
              className={`portal-switcher-card ${canSwitchPortal ? 'interactive' : ''}`}
              title={isSidebarCollapsed ? t(activePortal.labelKey) : undefined}
              onClick={() => {
                if (canSwitchPortal) setIsPortalMenuOpen((prev) => !prev);
              }}
            >
              <div className="portal-switcher-left">
                <div className="portal-switcher-icon">
                  <ActivePortalIcon size={16} />
                </div>
                <div className="portal-switcher-info">
                  <span className="portal-switcher-label">Portal</span>
                  <span className="portal-switcher-name">{t(activePortal.labelKey)}</span>
                </div>
              </div>
              {canSwitchPortal && (
                <ChevronsUpDown size={15} className="portal-switcher-chevron text-muted" />
              )}
            </div>

            {isPortalMenuOpen && canSwitchPortal && (
              <div className="portal-dropdown-menu">
                {availablePortals.map((portal) => {
                  const PIcon = portal.icon || LayoutGrid;
                  const isCurrent = portal.code === activePortalCode;
                  return (
                    <button
                      key={portal.code}
                      type="button"
                      className={`portal-dropdown-item ${isCurrent ? 'active' : ''}`}
                      onClick={() => handleSwitchPortal(portal.code)}
                    >
                      <div className="portal-dropdown-item-left">
                        <PIcon size={16} />
                        <span>{t(portal.labelKey)}</span>
                      </div>
                      {isCurrent && <Check size={14} />}
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        )}
      </div>

      <nav className="sidebar-nav overflow-y-auto d-flex flex-column align-items-stretch w-100">
        {filteredMenuItems.map((item) => {
          if (item.type === 'MENU_GROUP') {
            return renderMenuGroup(item);
          }
          return renderMenuItem(item);
        })}
      </nav>

      <div className="sidebar-footer d-flex flex-column gap-2">
        <button
          onClick={handleLogout}
          className="logout-btn"
          title={isSidebarCollapsed ? t('sidebar.logout') : undefined}
        >
          <LogOut className="icon-sm" size={18} />
          <span>{t('sidebar.logout')}</span>
        </button>
      </div>
    </aside>
  );
};

export default DynamicSidebar;
