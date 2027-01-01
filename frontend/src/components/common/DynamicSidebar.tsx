import {
  useState,
  useRef,
  useEffect,
  useLayoutEffect,
  useCallback,
  useSyncExternalStore,
  type PointerEvent as ReactPointerEvent,
} from 'react';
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
import { closeSchedulingSSEConnection, closeSSEConnection } from '@/sse';
import { useMenuStore } from '@/store/useMenuStore';
import { PORTAL_CONFIGS, type MenuItemConfig } from '@/config/menuConfig';
import { useNavigationGuard } from '@/store/useNavigationGuardStore';
import { showConfirm } from '@/components/common/ConfirmModal';

type ViewportMode = 'desktop' | 'tablet' | 'mobile';

interface PopupState {
  groupCode: string;
  portalCode: string | null;
  rawTop: number;
}

const POPUP_CLOSE_DELAY_MS = 1500;
const POPUP_VIEWPORT_MARGIN = 12;
const MOBILE_MEDIA_QUERY = '(max-width: 768px)';
const TABLET_RAIL_MEDIA_QUERY = '(min-width: 769px) and (max-width: 1200px)';

const getViewportMode = (): ViewportMode => {
  if (typeof window === 'undefined' || !window.matchMedia) return 'desktop';
  if (window.matchMedia(MOBILE_MEDIA_QUERY).matches) return 'mobile';
  if (window.matchMedia(TABLET_RAIL_MEDIA_QUERY).matches) return 'tablet';
  return 'desktop';
};

const subscribeViewportMode = (onStoreChange: () => void) => {
  if (typeof window === 'undefined' || !window.matchMedia) return () => {};
  const mobileMq = window.matchMedia(MOBILE_MEDIA_QUERY);
  const tabletMq = window.matchMedia(TABLET_RAIL_MEDIA_QUERY);
  mobileMq.addEventListener('change', onStoreChange);
  tabletMq.addEventListener('change', onStoreChange);
  return () => {
    mobileMq.removeEventListener('change', onStoreChange);
    tabletMq.removeEventListener('change', onStoreChange);
  };
};

const isRouteActive = (pathname: string, route?: string): boolean => {
  if (!route) return false;
  return pathname === route || pathname.startsWith(`${route}/`);
};

const hasActiveDescendant = (item: MenuItemConfig, pathname: string): boolean =>
  item.children?.some((child) =>
    child.type === 'MENU_GROUP'
      ? hasActiveDescendant(child, pathname)
      : isRouteActive(pathname, child.route)
  ) ?? false;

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

  const viewportMode = useSyncExternalStore(
    subscribeViewportMode,
    getViewportMode,
    () => 'desktop'
  );
  // Match layout.css breakpoints: mobile drawer always renders full tree, tablet rail is always collapsed.
  const isEffectivelyCollapsed =
    viewportMode === 'mobile' ? false : viewportMode === 'tablet' ? true : isSidebarCollapsed;

  const [isPortalMenuOpen, setIsPortalMenuOpen] = useState(false);
  const [popupState, setPopupState] = useState<PopupState | null>(null);

  const sidebarRef = useRef<HTMLElement>(null);
  const navRef = useRef<HTMLElement>(null);
  const popupRef = useRef<HTMLDivElement>(null);
  const portalSwitcherRef = useRef<HTMLDivElement>(null);
  const closeTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const activePortal = PORTAL_CONFIGS.find((p) => p.code === activePortalCode);
  const filteredMenuItems = getActivePortalMenuItems();

  const activePopupGroup =
    isEffectivelyCollapsed && popupState && popupState.portalCode === activePortalCode
      ? (filteredMenuItems.find(
          (item) => item.type === 'MENU_GROUP' && item.code === popupState.groupCode
        ) ?? null)
      : null;

  const clearCloseTimer = useCallback(() => {
    if (closeTimerRef.current !== null) {
      clearTimeout(closeTimerRef.current);
      closeTimerRef.current = null;
    }
  }, []);

  const closePopupImmediately = useCallback(() => {
    clearCloseTimer();
    setPopupState(null);
  }, [clearCloseTimer]);

  const scheduleClosePopup = useCallback(() => {
    clearCloseTimer();
    closeTimerRef.current = setTimeout(() => {
      setPopupState(null);
      closeTimerRef.current = null;
    }, POPUP_CLOSE_DELAY_MS);
  }, [clearCloseTimer]);

  const openGroupPopup = useCallback(
    (groupCode: string, triggerEl: HTMLElement) => {
      clearCloseTimer();
      setIsPortalMenuOpen(false);
      const sidebarTop = sidebarRef.current?.getBoundingClientRect().top ?? 0;
      setPopupState({
        groupCode,
        portalCode: activePortalCode,
        rawTop: triggerEl.getBoundingClientRect().top - sidebarTop,
      });
    },
    [activePortalCode, clearCloseTimer]
  );

  useEffect(() => {
    if (!isEffectivelyCollapsed) clearCloseTimer();
  }, [isEffectivelyCollapsed, clearCloseTimer]);

  useEffect(() => () => clearCloseTimer(), [clearCloseTimer]);

  useLayoutEffect(() => {
    const popupEl = popupRef.current;
    const sidebarEl = sidebarRef.current;
    if (!popupEl || !sidebarEl || !popupState || !activePopupGroup) return;

    const sidebarHeight = sidebarEl.getBoundingClientRect().height;
    const maxTop = Math.max(
      POPUP_VIEWPORT_MARGIN,
      sidebarHeight - popupEl.offsetHeight - POPUP_VIEWPORT_MARGIN
    );
    const clampedTop = Math.min(Math.max(POPUP_VIEWPORT_MARGIN, popupState.rawTop), maxTop);
    popupEl.style.top = `${clampedTop}px`;
  }, [popupState, activePopupGroup]);

  useEffect(() => {
    if (!activePopupGroup) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') closePopupImmediately();
    };
    const handleMouseDown = (e: MouseEvent) => {
      const target = e.target as Node;
      if (!popupRef.current?.contains(target) && !navRef.current?.contains(target)) {
        closePopupImmediately();
      }
    };
    const navEl = navRef.current;
    document.addEventListener('keydown', handleKeyDown);
    document.addEventListener('mousedown', handleMouseDown);
    navEl?.addEventListener('scroll', closePopupImmediately, { passive: true });
    return () => {
      document.removeEventListener('keydown', handleKeyDown);
      document.removeEventListener('mousedown', handleMouseDown);
      navEl?.removeEventListener('scroll', closePopupImmediately);
    };
  }, [activePopupGroup, closePopupImmediately]);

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

  const handleToggleSidebar = () => {
    closePopupImmediately();
    toggleSidebar();
  };

  const handleSwitchPortal = (portalCode: string) => {
    closePopupImmediately();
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
        closeSchedulingSSEConnection(userInfo.username);
      }
    } catch (error: any) {
      toast.error(t('sidebar.logoutError') + error.error?.message);
    } finally {
      clearMenu();
      logout();
      navigate('/login');
    }
  };

  const renderMenuItem = (menuItem: MenuItemConfig, inPopup = false) => {
    const IconComp = menuItem.icon;
    const label = t(menuItem.labelKey);

    return (
      <NavLink
        key={menuItem.code}
        to={menuItem.route || '#'}
        role={inPopup ? 'menuitem' : undefined}
        title={!inPopup && isEffectivelyCollapsed ? label : undefined}
        onClick={inPopup ? closePopupImmediately : undefined}
        className={({ isActive }) => `sidebar-nav-item ${isActive ? 'active' : ''}`}
      >
        <div className="sidebar-item-content">
          {IconComp && <IconComp className="icon-sm" size={18} />}
          <span className="sidebar-item-label">{label}</span>
        </div>
      </NavLink>
    );
  };

  const renderPopupChildren = (items?: MenuItemConfig[]) =>
    items?.map((child) => {
      if (child.type === 'MENU_GROUP') {
        const SubIcon = child.icon;
        const subLabel = t(child.labelKey);
        return (
          <div
            key={child.code}
            role="group"
            aria-label={subLabel}
            className="sidebar-group-popup-subgroup"
          >
            <div className="sidebar-group-popup-subtitle">
              {SubIcon && <SubIcon className="icon-sm" size={14} />}
              <span>{subLabel}</span>
            </div>
            <div className="sidebar-group-popup-sublist">
              {renderPopupChildren(child.children)}
            </div>
          </div>
        );
      }
      return renderMenuItem(child, true);
    });

  const renderMenuGroup = (menuGroup: MenuItemConfig) => {
    if (menuGroup.type !== 'MENU_GROUP') return null;

    const isActiveGroup = hasActiveDescendant(menuGroup, location.pathname);
    // Default to collapsed if group is NOT active. Use store value if user toggled.
    const isCollapsed = collapsedGroups[menuGroup.code] ?? !isActiveGroup;
    const isPopupOpen = activePopupGroup?.code === menuGroup.code;
    const IconComp = menuGroup.icon;
    const label = t(menuGroup.labelKey);

    const handleTriggerPointerEnter = (e: ReactPointerEvent<HTMLButtonElement>) => {
      if (!isEffectivelyCollapsed || e.pointerType !== 'mouse') return;
      openGroupPopup(menuGroup.code, e.currentTarget);
    };

    const handleTriggerPointerLeave = (e: ReactPointerEvent<HTMLButtonElement>) => {
      if (!isEffectivelyCollapsed || e.pointerType !== 'mouse') return;
      scheduleClosePopup();
    };

    const handleTriggerClick = (e: React.MouseEvent<HTMLButtonElement>) => {
      if (isEffectivelyCollapsed) {
        if (isPopupOpen) closePopupImmediately();
        else openGroupPopup(menuGroup.code, e.currentTarget);
        return;
      }
      setGroupCollapse(menuGroup.code, !isCollapsed);
    };

    return (
      <div key={menuGroup.code} className="sidebar-menu-group">
        <button
          type="button"
          aria-haspopup={isEffectivelyCollapsed ? 'menu' : undefined}
          aria-expanded={isEffectivelyCollapsed ? isPopupOpen : !isCollapsed}
          className={`sidebar-group-trigger ${isActiveGroup ? 'group-active' : ''} ${
            !isEffectivelyCollapsed && isCollapsed ? 'collapsed' : ''
          } ${isPopupOpen ? 'popup-open' : ''}`}
          onPointerEnter={handleTriggerPointerEnter}
          onPointerLeave={handleTriggerPointerLeave}
          onClick={handleTriggerClick}
        >
          <div className="sidebar-item-content">
            {IconComp && <IconComp className="icon-sm" size={18} />}
            <span className="sidebar-item-label">{label}</span>
          </div>
          <ChevronDown size={15} className="sidebar-group-chevron" />
        </button>

        {!isEffectivelyCollapsed && !isCollapsed && (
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
    <aside ref={sidebarRef} className="sidebar glass-panel">
      <button
        className="sidebar-toggle-btn"
        onClick={handleToggleSidebar}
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
              title={isEffectivelyCollapsed ? t(activePortal.labelKey) : undefined}
              onClick={() => {
                if (canSwitchPortal) {
                  closePopupImmediately();
                  setIsPortalMenuOpen((prev) => !prev);
                }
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

      <nav
        ref={navRef}
        className="sidebar-nav overflow-y-auto d-flex flex-column align-items-stretch w-100"
      >
        {filteredMenuItems.map((item) => {
          if (item.type === 'MENU_GROUP') {
            return renderMenuGroup(item);
          }
          return renderMenuItem(item);
        })}
      </nav>

      {activePopupGroup && popupState && (
        <div
          ref={popupRef}
          role="menu"
          aria-label={t(activePopupGroup.labelKey)}
          className="sidebar-group-popup"
          style={{ top: `${Math.max(POPUP_VIEWPORT_MARGIN, popupState.rawTop)}px` }}
          onPointerEnter={(e) => {
            if (e.pointerType === 'mouse') clearCloseTimer();
          }}
          onPointerLeave={(e) => {
            if (e.pointerType === 'mouse') scheduleClosePopup();
          }}
        >
          <div className="sidebar-group-popup-header">{t(activePopupGroup.labelKey)}</div>
          <div className="sidebar-group-popup-list">
            {renderPopupChildren(activePopupGroup.children)}
          </div>
        </div>
      )}

      <div className="sidebar-footer d-flex flex-column gap-2">
        <button
          onClick={handleLogout}
          className="logout-btn"
          title={isEffectivelyCollapsed ? t('sidebar.logout') : undefined}
        >
          <LogOut className="icon-sm" size={18} />
          <span>{t('sidebar.logout')}</span>
        </button>
      </div>
    </aside>
  );
};

export default DynamicSidebar;
