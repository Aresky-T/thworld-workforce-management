import React from 'react';
import { Calendar, ClipboardList, RefreshCw, Bell, Trash2, Check } from 'lucide-react';
import { type NotificationDTO } from '../types/notification.types';
import { useNotificationStore } from '../store/useNotificationStore';
import { Link } from 'react-router-dom';

interface NotificationCardProps {
  notification: NotificationDTO;
  onCloseDropdown?: () => void;
}

export const NotificationCard: React.FC<NotificationCardProps> = ({
  notification,
  onCloseDropdown,
}) => {
  const { markAsRead, deleteNotification } = useNotificationStore();

  const handleCardClick = (e: React.MouseEvent) => {
    // Avoid marking as read if user clicked delete button
    const target = e.target as HTMLElement;
    if (target.closest('.notification-card-delete-btn')) {
      return;
    }

    markAsRead(notification.id);
    if (onCloseDropdown) {
      onCloseDropdown();
    }
  };

  const handleDelete = (e: React.MouseEvent) => {
    e.stopPropagation();
    deleteNotification(notification.id);
  };

  // Helper to format date into Vietnamese relative time
  const formatTimeVietnamese = (dateStr: string) => {
    try {
      const now = new Date();
      const date = new Date(dateStr);
      const diffMs = now.getTime() - date.getTime();
      const diffMins = Math.floor(diffMs / (60 * 1000));
      const diffHours = Math.floor(diffMs / (60 * 60 * 1000));
      const diffDays = Math.floor(diffMs / (24 * 60 * 60 * 1000));

      if (diffMins < 1) return 'Vừa xong';
      if (diffMins < 60) return `${diffMins} phút trước`;
      if (diffHours < 24) return `${diffHours} giờ trước`;
      if (diffDays === 1) {
        const hh = String(date.getHours()).padStart(2, '0');
        const mm = String(date.getMinutes()).padStart(2, '0');
        return `Hôm qua lúc ${hh}:${mm}`;
      }
      if (diffDays < 7) return `${diffDays} ngày trước`;

      // Standard format
      const dd = String(date.getDate()).padStart(2, '0');
      const mm = String(date.getMonth() + 1).padStart(2, '0');
      const yyyy = date.getFullYear();
      const hh = String(date.getHours()).padStart(2, '0');
      const min = String(date.getMinutes()).padStart(2, '0');
      return `${dd}/${mm}/${yyyy} lúc ${hh}:${min}`;
    } catch {
      return dateStr;
    }
  };

  // Render correct Lucide badge icon depending on type
  const getBadgeIcon = (type?: string) => {
    switch (type) {
      case 'SCHEDULE':
        return <Calendar className="notification-card-icon-badge schedule" size={10} />;
      case 'LEAVE':
        return <ClipboardList className="notification-card-icon-badge leave" size={10} />;
      case 'SWAP':
        return <RefreshCw className="notification-card-icon-badge swap" size={10} />;
      default:
        return <Bell className="notification-card-icon-badge general" size={10} />;
    }
  };

  // Safe avatar rendering with initials fallback
  const renderAvatar = () => {
    if (notification.senderAvatarUrl) {
      return (
        <img
          src={notification.senderAvatarUrl}
          alt={notification.senderName || 'Sender'}
          className="notification-card-avatar"
          onError={(e) => {
            // Remove image URL to fallback on initials if load fails
            (e.target as HTMLElement).style.display = 'none';
          }}
        />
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
      </div>
    );
  };

  return (
    <Link
      to={notification.actionUrl || ''}
      className={`notification-card ${!notification.readAt ? 'unread' : ''}`}
      onClick={handleCardClick}
      title="Click để xem thông báo"
    >
      <div className="notification-card-avatar-wrapper">
        {renderAvatar()}
        {getBadgeIcon(notification.entityType)}
      </div>

      <div className="notification-card-content">
        <div className="notification-card-title">{notification.title}</div>
        <div className="notification-card-message">{notification.message}</div>
        <div className="notification-card-time">{formatTimeVietnamese(notification.createdAt)}</div>
      </div>

      <div className="notification-card-status">
        {!notification.readAt ? (
          <div className="notification-unread-dot" title="Chưa đọc" />
        ) : (
          <span title="Đã đọc">
            <Check size={12} style={{ color: 'var(--text-muted)', opacity: 0.5 }} />
          </span>
        )}
      </div>

      <button
        className="notification-card-delete-btn"
        onClick={handleDelete}
        title="Xóa thông báo này"
      >
        <Trash2 size={13} />
      </button>
    </Link>
  );
};
