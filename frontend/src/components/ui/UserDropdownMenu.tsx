import React, { useState, useEffect, useRef } from 'react';
import { useTranslation } from 'react-i18next';
import { useAuthStore } from '@/store/useAuthStore';
import { useStaffStore } from '@/store/useStaffStore';
import { sseManager } from '@/sse/manager';
import {
  ChevronRight,
  ChevronLeft,
  Sun,
  Moon,
  Monitor,
  Languages,
  Settings,
  Smile,
  ShieldAlert,
  Activity,
  Check,
  MonitorSmartphone,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { Link } from 'react-router-dom';
import {
  applyThemeToDocument,
  getStoredTheme,
  THEME_CHANGE_EVENT,
  type ThemeMode,
} from '@/utils/theme';

interface UserDropdownMenuProps {
  isOpen?: boolean;
  onClose: () => void;
  containerRef?: React.RefObject<HTMLDivElement | null>;
}

type SubmenuType = 'main' | 'status' | 'theme' | 'language' | 'settings';

export const UserDropdownMenu: React.FC<UserDropdownMenuProps> = ({
  isOpen = false,
  onClose,
  containerRef,
}) => {
  const { t, i18n } = useTranslation();
  const { userInfo } = useAuthStore();
  const { details: staff } = useStaffStore();

  const dropdownRef = useRef<HTMLDivElement>(null);

  // Navigation state
  const [activeSubmenu, setActiveSubmenu] = useState<SubmenuType>('main');

  // Local settings states
  const [theme, setTheme] = useState<ThemeMode>(() => getStoredTheme());
  const [isOnline, setIsOnline] = useState(false);

  // Status state
  const [currentStatusPreset, setCurrentStatusPreset] = useState<string>(
    () => localStorage.getItem('user-custom-status') || ''
  );
  const [selectedStatusPreset, setSelectedStatusPreset] = useState<string>(
    () => localStorage.getItem('user-custom-status') || ''
  );

  const userRoles = userInfo?.roles.map((r) => r.toUpperCase()) || [];
  const isAdmin = userRoles.includes('ADMIN') || userRoles.includes('SUPER_ADMIN');

  const displayName = isAdmin
    ? 'Admin'
    : staff?.fullName || userInfo?.fullName || userInfo?.username || 'User';
  const displayCode = isAdmin
    ? userInfo?.username || 'admin'
    : staff?.code || userInfo?.username || 'N/A';
  const displayPosition = isAdmin ? 'System Administrator' : staff?.position?.name || 'Staff';

  // Keep DOM theme & cross-component theme events synced
  useEffect(() => {
    applyThemeToDocument(getStoredTheme(), false);

    const handleThemeEvent = (e: Event) => {
      const detail = (e as CustomEvent<{ mode: ThemeMode }>).detail;
      if (detail?.mode) {
        setTheme(detail.mode);
      }
    };
    window.addEventListener(THEME_CHANGE_EVENT, handleThemeEvent);
    return () => window.removeEventListener(THEME_CHANGE_EVENT, handleThemeEvent);
  }, []);

  // Monitor SSE Connection
  useEffect(() => {
    if (!userInfo?.username) return;

    const checkConnection = () => {
      const connected = sseManager.isConnected(`sse-stream-${userInfo.username}`);
      setIsOnline(connected);
    };

    checkConnection();
    const interval = setInterval(checkConnection, 2000);

    return () => clearInterval(interval);
  }, [userInfo?.username]);

  // Click outside listener (ignore clicks on header trigger container so toggle works cleanly)
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      const target = event.target as Node;
      const boundary = containerRef?.current || dropdownRef.current;
      if (boundary && !boundary.contains(target)) {
        onClose();
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [onClose, containerRef]);

  // Keyboard Escape listener
  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onClose();
      }
    };
    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [onClose]);

  // Apply Theme Function
  const applyTheme = (newTheme: ThemeMode) => {
    setTheme(newTheme);
    applyThemeToDocument(newTheme, true);
  };

  // Change Language
  const changeLanguage = (lang: 'vi' | 'en') => {
    void i18n.changeLanguage(lang);
    toast.success(lang === 'vi' ? 'Đã đổi sang Tiếng Việt' : 'Changed language to English');
  };

  // Save Status Preset
  const handleSaveStatus = () => {
    setCurrentStatusPreset(selectedStatusPreset);
    if (selectedStatusPreset) {
      localStorage.setItem('user-custom-status', selectedStatusPreset);
      toast.success(t('presence.busy') + ': ' + t(`statusPresets.${selectedStatusPreset}`));
    } else {
      localStorage.removeItem('user-custom-status');
      toast.success('Đã xóa dòng trạng thái');
    }
    setActiveSubmenu('main');
  };

  // Get active translation keys helper
  const getThemeLabel = (themeVal: string) => {
    if (themeVal === 'light') return t('theme.light');
    if (themeVal === 'dark') return t('theme.dark');
    return t('theme.system');
  };

  const getLanguageLabel = (langVal: string) => {
    return langVal === 'vi' ? 'Tiếng Việt' : 'English';
  };

  const getPresenceLabel = () => {
    return isOnline ? t('presence.online') : t('presence.offline');
  };

  return (
    <div
      className={`user-dropdown-wrapper ${isOpen ? 'active' : ''}`}
      ref={dropdownRef}
      onClick={(e) => e.stopPropagation()}
    >
      <div className="user-dropdown-slider">
        <div className={`user-dropdown-slides ${activeSubmenu !== 'main' ? 'slid' : ''}`}>
          {/* ── Slide 1: Main Menu ── */}
          <div className="user-dropdown-slide">
            {/* Header info */}
            <div className="user-dropdown-header">
              <div className="user-dropdown-avatar-large">
                {displayName.slice(0, 1).toUpperCase()}
                <div
                  className={`user-dropdown-presence-dot ${isOnline ? 'presence-online' : 'presence-offline'}`}
                />
              </div>
              <div className="user-dropdown-name">{displayName}</div>
              <div className="user-dropdown-subtext">
                {displayCode} | {displayPosition}
              </div>
            </div>

            <div className="user-dropdown-divider" />

            {/* Main actions */}
            <button className="user-dropdown-item" onClick={() => setActiveSubmenu('status')}>
              <div className="user-dropdown-item-left">
                <Smile size={18} />
                <span>{t('userDropdown.status')}</span>
              </div>
              <div className="user-dropdown-item-right">
                <span>{currentStatusPreset ? t(`statusPresets.${currentStatusPreset}`) : ''}</span>
                <ChevronRight size={16} />
              </div>
            </button>

            <div className="user-dropdown-item" style={{ cursor: 'default' }}>
              <div className="user-dropdown-item-left">
                <Activity size={18} />
                <span>{t('userDropdown.presence')}</span>
              </div>
              <div
                className="user-dropdown-item-right"
                style={{
                  color: isOnline ? 'var(--success)' : 'var(--text-muted)',
                  fontWeight: isOnline ? 600 : 400,
                }}
              >
                <span>{getPresenceLabel()}</span>
              </div>
            </div>

            <div className="user-dropdown-divider" />

            {/* WFM shortcuts */}
            {/* {!isAdmin && (
              <>
                <a href="/staff/schedule" className="user-dropdown-item" onClick={onClose}>
                  <div className="user-dropdown-item-left">
                    <Calendar size={18} />
                    <span>{t('userDropdown.mySchedule')}</span>
                  </div>
                  <ChevronRight size={16} />
                </a>
                <a href="/staff/leave" className="user-dropdown-item" onClick={onClose}>
                  <div className="user-dropdown-item-left">
                    <ClipboardList size={18} />
                    <span>{t('userDropdown.myRequests')}</span>
                  </div>
                  <ChevronRight size={16} />
                </a>
                <div className="user-dropdown-divider" />
              </>
            )} */}

            {/* Settings */}
            <button className="user-dropdown-item" onClick={() => setActiveSubmenu('theme')}>
              <div className="user-dropdown-item-left">
                {theme === 'light' ? (
                  <Sun size={18} />
                ) : theme === 'dark' ? (
                  <Moon size={18} />
                ) : (
                  <Monitor size={18} />
                )}
                <span>{t('userDropdown.theme')}</span>
              </div>
              <div className="user-dropdown-item-right">
                <span>{getThemeLabel(theme)}</span>
                <ChevronRight size={16} />
              </div>
            </button>

            <button className="user-dropdown-item" onClick={() => setActiveSubmenu('language')}>
              <div className="user-dropdown-item-left">
                <Languages size={18} />
                <span>{t('userDropdown.language')}</span>
              </div>
              <div className="user-dropdown-item-right">
                <span>{getLanguageLabel(i18n.language)}</span>
                <ChevronRight size={16} />
              </div>
            </button>

            <button className="user-dropdown-item" onClick={() => setActiveSubmenu('settings')}>
              <div className="user-dropdown-item-left">
                <Settings size={18} />
                <span>{t('userDropdown.settings')}</span>
              </div>
              <ChevronRight size={16} />
            </button>
          </div>

          {/* ── Slide 2: Submenus ── */}
          <div className="user-dropdown-slide">
            {/* Submenu Header */}
            <div className="submenu-header">
              <button
                className="submenu-back-btn"
                onClick={() => setActiveSubmenu('main')}
                aria-label="Go back"
              >
                <ChevronLeft size={18} />
              </button>
              <h4 className="submenu-title">
                {activeSubmenu === 'status' && t('userDropdown.status')}
                {activeSubmenu === 'theme' && t('theme.title')}
                {activeSubmenu === 'language' && t('language.title')}
                {activeSubmenu === 'settings' && t('settings.title')}
              </h4>
            </div>

            {/* Submenu Content: Status Presets */}
            {activeSubmenu === 'status' && (
              <>
                <div className="status-presets-list">
                  <button
                    className={`user-dropdown-item ${selectedStatusPreset === '' ? 'active' : ''}`}
                    onClick={() => setSelectedStatusPreset('')}
                  >
                    <span>Không đặt trạng thái</span>
                    {selectedStatusPreset === '' && <Check size={16} />}
                  </button>
                  {['away', 'focus', 'busy', 'meeting', 'wfh', 'sick', 'vacation'].map((preset) => (
                    <button
                      key={preset}
                      className={`user-dropdown-item ${selectedStatusPreset === preset ? 'active' : ''}`}
                      onClick={() => setSelectedStatusPreset(preset)}
                    >
                      <div style={{ display: 'flex', flexDirection: 'column' }}>
                        <span>{t(`statusPresets.${preset}`).split(' (')[0]}</span>
                        <span className="status-preset-item-desc">
                          {t(`statusPresets.${preset}`).includes('(')
                            ? '(' + t(`statusPresets.${preset}`).split(' (')[1]
                            : ''}
                        </span>
                      </div>
                      {selectedStatusPreset === preset && <Check size={16} />}
                    </button>
                  ))}
                </div>
                <div className="submenu-save-container">
                  <button className="btn-submenu-save" onClick={handleSaveStatus}>
                    {t('userDropdown.save')}
                  </button>
                </div>
              </>
            )}

            {/* Submenu Content: Theme Switcher */}
            {activeSubmenu === 'theme' && (
              <div style={{ display: 'flex', flexDirection: 'column' }}>
                <button
                  type="button"
                  className={`user-dropdown-item ${theme === 'light' ? 'active' : ''}`}
                  onClick={() => applyTheme('light')}
                >
                  <div className="user-dropdown-item-left">
                    <Sun size={18} />
                    <span>{t('theme.light')}</span>
                  </div>
                  {theme === 'light' && <Check size={16} />}
                </button>

                <button
                  type="button"
                  className={`user-dropdown-item ${theme === 'dark' ? 'active' : ''}`}
                  onClick={() => applyTheme('dark')}
                >
                  <div className="user-dropdown-item-left">
                    <Moon size={18} />
                    <span>{t('theme.dark')}</span>
                  </div>
                  {theme === 'dark' && <Check size={16} />}
                </button>

                <button
                  type="button"
                  className={`user-dropdown-item ${theme === 'system' ? 'active' : ''}`}
                  onClick={() => applyTheme('system')}
                >
                  <div className="user-dropdown-item-left">
                    <Monitor size={18} />
                    <span>{t('theme.system')}</span>
                  </div>
                  {theme === 'system' && <Check size={16} />}
                </button>
              </div>
            )}

            {/* Submenu Content: Language Selector */}
            {activeSubmenu === 'language' && (
              <div style={{ display: 'flex', flexDirection: 'column' }}>
                <button
                  className={`user-dropdown-item ${i18n.language.startsWith('vi') ? 'active' : ''}`}
                  onClick={() => changeLanguage('vi')}
                >
                  <span>{t('language.vi')}</span>
                  {i18n.language.startsWith('vi') && <Check size={16} />}
                </button>

                <button
                  className={`user-dropdown-item ${i18n.language.startsWith('en') ? 'active' : ''}`}
                  onClick={() => changeLanguage('en')}
                >
                  <span>{t('language.en')}</span>
                  {i18n.language.startsWith('en') && <Check size={16} />}
                </button>
              </div>
            )}

            {/* Submenu Content: Account Settings */}
            {activeSubmenu === 'settings' && (
              <div style={{ display: 'flex', flexDirection: 'column' }}>
                {/* <Link
                  to={isAdmin ? '/admin/users' : '/staff/profile'}
                  className="user-dropdown-item"
                  onClick={onClose}
                >
                  <div className="user-dropdown-item-left">
                    <User size={18} />
                    <span>{t('settings.general')}</span>
                  </div>
                  <ChevronRight size={16} />
                </Link> */}

                <Link to="/change-password" className="user-dropdown-item" onClick={onClose}>
                  <div className="user-dropdown-item-left">
                    <ShieldAlert size={18} />
                    <span>{t('settings.changePassword')}</span>
                  </div>
                  <ChevronRight size={16} />
                </Link>
                <Link to="/my-devices" className="user-dropdown-item" onClick={onClose}>
                  <div className="user-dropdown-item-left">
                    <MonitorSmartphone size={18} />
                    <span>{t('settings.myDevices')}</span>
                  </div>
                  <ChevronRight size={16} />
                </Link>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
