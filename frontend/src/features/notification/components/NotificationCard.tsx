import React from 'react';
import { Calendar, ClipboardList, RefreshCw, Bell, Trash2, Check, Heart } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { type NotificationDTO } from '../types/notification.types';
import { useNotificationStore } from '../../../store/useNotificationStore';
import { useNavigate } from 'react-router-dom';

interface NotificationCardProps {
  notification: NotificationDTO;
  onCloseDropdown?: () => void;
}

// eslint-disable-next-line no-control-regex
const UNSAFE_PATH_CHARS_REGEX = new RegExp('[\\\\\\u0000-\\u001f\\u007f]');
const isSafeInternalPath = (url: string): boolean => {
  const trimmedUrl = url.trim();
  return (
    trimmedUrl.startsWith('/') &&
    !trimmedUrl.startsWith('//') &&
    !UNSAFE_PATH_CHARS_REGEX.test(trimmedUrl)
  );
};

export const NotificationCard: React.FC<NotificationCardProps> = ({
  notification,
  onCloseDropdown,
}) => {
  const { t } = useTranslation();
  const { markAsRead, deleteNotification } = useNotificationStore();
  const navigate = useNavigate();

  const handleCardClick = (e: React.MouseEvent) => {
    // Avoid marking as read if user clicked delete button
    const target = e.target as HTMLElement;
    if (target.closest('.notification-card-delete-btn')) {
      return;
    }

    markAsRead(notification.id);
    if (notification.actionUrl && isSafeInternalPath(notification.actionUrl)) {
      navigate(notification.actionUrl.trim());
    }
    if (onCloseDropdown) {
      onCloseDropdown();
    }
  };

  const handleDelete = (e: React.MouseEvent) => {
    e.stopPropagation();
    deleteNotification(notification.id);
  };

  // Helper to format date into localized relative time
  const formatTime = (dateStr: string) => {
    try {
      const now = new Date();
      const date = new Date(dateStr);
      const diffMs = now.getTime() - date.getTime();
      const diffMins = Math.floor(diffMs / (60 * 1000));
      const diffHours = Math.floor(diffMs / (60 * 60 * 1000));
      const diffDays = Math.floor(diffMs / (24 * 60 * 60 * 1000));

      if (diffMins < 1) return t('notifications.time.justNow');
      if (diffMins < 60) return t('notifications.time.minsAgo', { count: diffMins });
      if (diffHours < 24) return t('notifications.time.hoursAgo', { count: diffHours });
      if (diffDays === 1) {
        const hh = String(date.getHours()).padStart(2, '0');
        const mm = String(date.getMinutes()).padStart(2, '0');
        return t('notifications.time.yesterdayAt', { time: `${hh}:${mm}` });
      }
      if (diffDays < 7) return t('notifications.time.daysAgo', { count: diffDays });

      // Standard format
      const dd = String(date.getDate()).padStart(2, '0');
      const mm = String(date.getMonth() + 1).padStart(2, '0');
      const yyyy = date.getFullYear();
      const hh = String(date.getHours()).padStart(2, '0');
      const min = String(date.getMinutes()).padStart(2, '0');
      return `${dd}/${mm}/${yyyy} ${t('notifications.time.at')} ${hh}:${min}`;
    } catch {
      return dateStr;
    }
  };

  // Render correct Lucide badge icon depending on type
  const getBadgeIcon = (type?: string) => {
    switch (type) {
      case 'SCHEDULE':
        return <Calendar className="notification-card-icon-badge schedule" size={10} />;
      case 'LEAVE_REQUEST':
        return <ClipboardList className="notification-card-icon-badge leave" size={10} />;
      case 'SHIFT_SWAP_REQUEST':
        return <RefreshCw className="notification-card-icon-badge swap" size={10} />;
      case 'DESIRED_SHIFT_REQUEST':
        return <Heart className="notification-card-icon-badge heart" />;
      default:
        return <Bell className="notification-card-icon-badge general" size={10} />;
    }
  };

  // Safe avatar rendering with initials fallback
  const renderAvatar = () => {
    if (notification.senderAvatarUrl) {
      return (
        <div className="notification-card-avatar">
          <img
            src={notification.senderAvatarUrl}
            alt={notification.senderName || 'Sender'}
            onError={(e) => {
              // Remove image URL to fallback on initials if load fails
              (e.target as HTMLElement).style.display = 'none';
            }}
          />
          {getBadgeIcon(notification.entityType)}
        </div>
      );
    }

    // Initials fallback
    const initials = (notification.senderName || 'HT')
      .split(' ')
      .map((w) => w[0])
      .join('')
      .slice(0, 2)
      .toUpperCase();

    return (
      <div
        className="notification-card-avatar"
        style={{
          background: 'rgba(99, 102, 241, 0.2)',
          color: '#a5b4fc',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          fontSize: '14px',
          fontWeight: 600,
          border: '1.5px dashed rgba(99, 102, 241, 0.4)',
        }}
      >
        {initials}
        {getBadgeIcon(notification.entityType)}
      </div>
    );
  };

  return (
    <div
      className={`notification-card ${!notification.readAt ? 'unread' : ''}`}
      onClick={handleCardClick}
      title={t('notifications.card.clickToView')}
    >
      <div className="notification-card-avatar-wrapper">
        {renderAvatar()}
        {/* {getBadgeIcon(notification.entityType)} */}
      </div>

      <div className="notification-card-content">
        <div className="notification-card-title">{notification.title}</div>
        <div className="notification-card-message">{notification.message}</div>
        <div className="notification-card-time">{formatTime(notification.createdAt)}</div>
      </div>

      <div className="notification-card-status">
        {!notification.readAt ? (
          <div className="notification-unread-dot" title={t('notifications.card.unread')} />
        ) : (
          <span title={t('notifications.card.read')}>
            <Check size={12} style={{ color: 'var(--text-muted)', opacity: 0.5 }} />
          </span>
        )}
      </div>

      <button
        className="notification-card-delete-btn"
        onClick={handleDelete}
        title={t('notifications.card.delete')}
      >
        <Trash2 size={13} />
      </button>
    </div>
  );
};
