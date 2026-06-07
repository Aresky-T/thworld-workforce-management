import React, { useState, useEffect } from 'react';
import {
  Calendar,
  ClipboardList,
  Bell,
  Inbox,
  Trash2,
  CheckCheck,
  ToggleLeft,
  ToggleRight,
} from 'lucide-react';
import { useNotificationStore } from '../store/useNotificationStore';
import { NotificationCard } from '../components/NotificationCard';
import { type ViewMode } from '../types/notification.types';
import { showConfirm } from '@/components/common/ConfirmModal';

export const NotificationPage: React.FC = () => {
  const [activeTab, setActiveTab] = useState<ViewMode>('ALL');
  const {
    notifications,
    allowNotifications,
    markAllAsRead,
    deleteAllNotifications,
    toggleAllowNotifications,
    fetchNotifications,
    fetchUnreadCount,
  } = useNotificationStore();

  useEffect(() => {
    fetchNotifications(true);
    fetchUnreadCount();
    //eslint-disable-next-line
  }, []);

  const getFilteredNotifications = () => {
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
  };

  const filtered = getFilteredNotifications();

  const handleMarkAllRead = () => {
    markAllAsRead();
  };

  const handleDeleteAll = async () => {
    const confirm = await showConfirm('Bạn có chắc chắn muốn xóa toàn bộ thông báo?', {
      title: 'Xác nhận xóa',
      confirmText: 'Xóa tất cả',
      cancelText: 'Hủy',
      type: 'danger',
    });
    if (confirm) {
      deleteAllNotifications();
    }
  };

  return (
    <div className="notifications-page-container">
      <div className="notifications-page-header">
        <h2>Trung tâm thông báo</h2>
      </div>

      <div className="notifications-page-layout">
        {/* Sidebar Tabs */}
        <div className="notifications-page-sidebar">
          <button
            className={`notifications-page-sidebar-btn ${activeTab === 'ALL' ? 'active' : ''}`}
            onClick={() => setActiveTab('ALL')}
          >
            <Bell size={18} />
            <span>Tất cả thông báo ({notifications.length})</span>
          </button>

          <button
            className={`notifications-page-sidebar-btn ${activeTab === 'UNREAD' ? 'active' : ''}`}
            onClick={() => setActiveTab('UNREAD')}
          >
            <CheckCheck size={18} />
            <span>Chưa đọc ({notifications.filter((n) => !n.readAt).length})</span>
          </button>

          <button
            className={`notifications-page-sidebar-btn ${activeTab === 'SCHEDULE' ? 'active' : ''}`}
            onClick={() => setActiveTab('SCHEDULE')}
          >
            <Calendar size={18} />
            <span>
              Lịch làm việc ({notifications.filter((n) => n.entityType === 'SCHEDULE').length})
            </span>
          </button>

          <button
            className={`notifications-page-sidebar-btn ${activeTab === 'REQUEST' ? 'active' : ''}`}
            onClick={() => setActiveTab('REQUEST')}
          >
            <ClipboardList size={18} />
            <span>Yêu cầu & Đổi ca</span>
          </button>

          <div
            style={{
              marginTop: 'auto',
              paddingTop: '20px',
              borderTop: '1px solid var(--surface-border)',
            }}
          >
            <button
              className="notifications-page-sidebar-btn"
              onClick={toggleAllowNotifications}
              style={{ justifyContent: 'space-between', width: '100%' }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                <Bell size={18} />
                <span>Nhận thông báo</span>
              </div>
              {allowNotifications ? (
                <ToggleRight size={28} className="text-success" />
              ) : (
                <ToggleLeft size={28} style={{ color: 'var(--text-muted)' }} />
              )}
            </button>
          </div>
        </div>

        {/* Content List Panel */}
        <div className="notifications-page-content">
          <div className="notifications-page-toolbar">
            {notifications.length > 0 && (
              <div style={{ display: 'flex', gap: '12px' }}>
                <button className="btn btn-secondary btn-sm" onClick={handleMarkAllRead}>
                  <CheckCheck size={14} className="mr-1" />
                  Đánh dấu đã đọc tất cả
                </button>
                <button className="btn btn-danger btn-sm" onClick={handleDeleteAll}>
                  <Trash2 size={14} className="mr-1" />
                  Xóa tất cả
                </button>
              </div>
            )}
          </div>

          <div className="notifications-page-list">
            {filtered.length > 0 ? (
              filtered.map((notification) => (
                <div key={notification.id} className="notifications-page-item">
                  <NotificationCard notification={notification} />
                </div>
              ))
            ) : (
              <div className="notification-empty" style={{ minHeight: '300px' }}>
                <Inbox size={48} className="notification-empty-icon" />
                <p style={{ fontSize: '16px', fontWeight: 500 }}>Hộp thư thông báo trống</p>
                <p style={{ color: 'var(--text-muted)', fontSize: '14px', maxWidth: '280px' }}>
                  Bạn không có thông báo nào trong danh mục này. Các thông báo hệ thống mới sẽ xuất
                  hiện tại đây.
                </p>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
export default NotificationPage;
