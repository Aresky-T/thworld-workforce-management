import React, { useState, useRef, useEffect, useMemo } from 'react';
import { Bell, MoreVertical, Inbox } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useNotificationStore } from '../../../store/useNotificationStore';
import { NotificationCard } from './NotificationCard';
import { NotificationSettingsPopup } from './NotificationSettingsPopup';
import SegmentedControl from '@/components/common/SegmentedControl';
import '../styles/notification.css';

type DropdownTab = 'ALL' | 'UNREAD' | 'SCHEDULE' | 'REQUEST';

export const NotificationDropdown: React.FC = () => {
  const { t } = useTranslation();
  const [isOpen, setIsOpen] = useState(false);
  const [showSettings, setShowSettings] = useState(false);
  const [activeTab, setActiveTab] = useState<DropdownTab>('ALL');
  const [isFirstFetch, setIsFirstFetch] = useState(true);

  const dropdownRef = useRef<HTMLDivElement>(null);

  const {
    viewMode,
    unseenCount,
    notifications,
    hasMore,
    setViewMode,
    allowNotifications,
    fetchNotifications,
    fetchUnseenCount,
    seenNotifications,
  } = useNotificationStore();

  // Filter notifications based on tab
  const filteredNotifications = useMemo(() => {
    switch (activeTab) {
      case 'UNREAD':
        return notifications.filter((n) => !n.readAt);
      case 'SCHEDULE':
        return notifications.filter((n) => n.entityType?.includes('SCHEDULE'));
      case 'REQUEST':
        return notifications.filter((n) => n.entityType?.includes('REQUEST'));
      case 'ALL':
      default:
        return notifications;
    }
  }, [activeTab, notifications]);

  const handleToggleDropdown = () => {
    if (viewMode === 'page') return;
    setIsOpen(!isOpen);
    setViewMode(!isOpen ? 'dropdown' : undefined);
    setShowSettings(false);
  };

  const handleToggleSettings = (e: React.MouseEvent) => {
    e.stopPropagation();
    setShowSettings(!showSettings);
  };

  const handleLoadOlder = () => {
    fetchNotifications(false);
  };

  useEffect(() => {
    fetchUnseenCount();
  }, [fetchUnseenCount]);

  useEffect(() => {
    if (isOpen && unseenCount > 0) {
      seenNotifications();
    }
  }, [isOpen, unseenCount, seenNotifications]);

  useEffect(() => {
    (() => {
      if (!isOpen && isFirstFetch) {
        fetchNotifications(true);
        setIsFirstFetch(false);
      }
    })();
    //eslint-disable-next-line
  }, [isOpen, isFirstFetch]);

  // Close dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsOpen(false);
        setShowSettings(false);
      }
    };

    if (isOpen) {
      document.addEventListener('mousedown', handleClickOutside);
    }
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [isOpen]);

  return (
    <div className="notification-container" ref={dropdownRef}>
      {/* Trigger Bell Button */}
      <button
        className="notification-bell-btn"
        onClick={handleToggleDropdown}
        aria-label={t('notifications.dropdown.viewNotifications')}
        disabled={viewMode === 'page'}
        title={
          allowNotifications
            ? t('notifications.dropdown.newNotifications', { count: unseenCount })
            : t('notifications.dropdown.disabled')
        }
      >
        <Bell size={21} />
        {allowNotifications && unseenCount > 0 && (
          <span className="notification-badge">{unseenCount > 99 ? '99+' : unseenCount}</span>
        )}
        {!allowNotifications && <span className="notification-disabled-dot" />}
      </button>

      {/* Backdrop for click away (redundant but helps styling overlays) */}
      {isOpen && viewMode !== 'page' && (
        <div className="dropdown-backdrop" onClick={handleToggleDropdown} />
      )}

      {/* Dropdown Window */}
      {isOpen && viewMode === 'dropdown' && (
        <div className="notification-dropdown">
          {/* Header */}
          <div className="notification-header">
            <h3>{t('notifications.dropdown.title')}</h3>
            <div className="notification-settings-wrapper">
              <button
                className="notification-settings-btn"
                onClick={handleToggleSettings}
                title={t('notifications.dropdown.settings')}
              >
                <MoreVertical size={18} />
              </button>

              {showSettings && (
                <NotificationSettingsPopup
                  onClose={() => setShowSettings(false)}
                  onCloseDropdown={() => setIsOpen(false)}
                />
              )}
            </div>
          </div>

          {/* View Mode Tabs */}
          <div className="notification-tabs">
            <SegmentedControl
              name="notificationViewMode"
              options={[
                { value: 'ALL', label: t('notifications.tabs.all') },
                { value: 'UNREAD', label: t('notifications.tabs.unread') },
                { value: 'SCHEDULE', label: t('notifications.tabs.schedule') },
                { value: 'REQUEST', label: t('notifications.tabs.request') },
              ]}
              value={activeTab}
              onChange={(value) => setActiveTab(value as DropdownTab)}
            />
          </div>

          {/* Body List */}
          <div className="notification-body">
            {filteredNotifications.length > 0 ? (
              filteredNotifications.map((notification) => (
                <NotificationCard
                  key={notification.id}
                  notification={notification}
                  onCloseDropdown={() => setIsOpen(false)}
                />
              ))
            ) : (
              <div className="notification-empty">
                <Inbox size={36} className="notification-empty-icon" />
                <p>{t('notifications.dropdown.empty')}</p>
              </div>
            )}
          </div>

          {/* Footer */}
          {hasMore && (
            <div className="notification-footer">
              <button className="notification-footer-btn" onClick={handleLoadOlder}>
                {t('notifications.dropdown.older')}
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
