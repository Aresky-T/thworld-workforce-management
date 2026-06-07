import React, { useState, useRef, useEffect, useMemo } from 'react';
import { Bell, MoreVertical, Inbox } from 'lucide-react';
import { useNotificationStore } from '../store/useNotificationStore';
import { NotificationCard } from './NotificationCard';
import { NotificationSettingsPopup } from './NotificationSettingsPopup';
import { type ViewMode } from '../types/notification.types';
import SegmentedControl from '@/components/common/SegmentedControl';
import '../styles/notification.css';

export const NotificationDropdown: React.FC = () => {
  const [isOpen, setIsOpen] = useState(false);
  const [showSettings, setShowSettings] = useState(false);
  const [activeTab, setActiveTab] = useState<ViewMode>('ALL');
  const [isFirstFetch, setIsFirstFetch] = useState(true);

  const dropdownRef = useRef<HTMLDivElement>(null);

  const {
    unseenCount,
    notifications,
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
        return notifications.filter((n) => n.entityType === 'SCHEDULE');
      case 'REQUEST':
        return notifications.filter((n) => n.entityType === 'LEAVE' || n.entityType === 'SWAP');
      case 'ALL':
      default:
        return notifications;
    }
  }, [activeTab, notifications]);

  const handleToggleDropdown = () => {
    setIsOpen(!isOpen);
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
  }, [isOpen, notifications, isFirstFetch]);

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
        aria-label="Xem thông báo"
        title={allowNotifications ? `${unseenCount} thông báo mới` : 'Thông báo đã tắt nhận'}
      >
        <Bell size={21} />
        {allowNotifications && unseenCount > 0 && (
          <span className="notification-badge">{unseenCount > 99 ? '99+' : unseenCount}</span>
        )}
        {!allowNotifications && <span className="notification-disabled-dot" />}
      </button>

      {/* Backdrop for click away (redundant but helps styling overlays) */}
      {isOpen && <div className="dropdown-backdrop" onClick={handleToggleDropdown} />}

      {/* Dropdown Window */}
      {isOpen && (
        <div className="notification-dropdown">
          {/* Header */}
          <div className="notification-header">
            <h3>Thông báo</h3>
            <div className="notification-settings-wrapper">
              <button
                className="notification-settings-btn"
                onClick={handleToggleSettings}
                title="Cài đặt thông báo"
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
                { value: 'ALL', label: 'Tất cả' },
                { value: 'UNREAD', label: 'Chưa đọc' },
                { value: 'SCHEDULE', label: 'Lịch' },
                { value: 'REQUEST', label: 'Yêu cầu' },
              ]}
              value={activeTab}
              onChange={(value) => setActiveTab(value as ViewMode)}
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
                <p>Không có thông báo nào trong mục này</p>
              </div>
            )}
          </div>

          {/* Footer */}
          <div className="notification-footer">
            <button className="notification-footer-btn" onClick={handleLoadOlder}>
              Xem thông báo cũ hơn
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
