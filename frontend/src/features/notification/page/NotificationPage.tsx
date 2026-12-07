import React, { useState, useEffect, useMemo } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { Calendar, ClipboardList, Bell, Inbox, Trash2, CheckCheck, Settings } from 'lucide-react';
import { useNotificationStore } from '../../../store/useNotificationStore';
import { NotificationCard } from '../components/NotificationCard';
import { NotificationPreferences } from '../components/NotificationPreferences';
import { type ViewMode } from '../types/notification.types';
import { showConfirm } from '@/components/common/ConfirmModal';

export const NotificationPage: React.FC = () => {
  const { t } = useTranslation();
  const [activeTab, setActiveTab] = useState<ViewMode>('all');
  const [searchParams, setSearchParams] = useSearchParams();

  const {
    hasMore,
    setViewMode,
    notifications,
    markAllAsRead,
    deleteAllNotifications,
    fetchNotifications,
    fetchUnreadCount,
  } = useNotificationStore();

  useEffect(() => {
    setViewMode('page');
    fetchNotifications(true);
    fetchUnreadCount();
    return () => {
      setViewMode(undefined);
    };
  }, [fetchNotifications, fetchUnreadCount, setViewMode]);

  const filtered = useMemo(() => {
    switch (activeTab) {
      case 'unread':
        return notifications.filter((n) => !n.readAt);
      case 'schedule':
        return notifications.filter((n) => n.entityType?.includes('SCHEDULE'));
      case 'request':
        return notifications.filter((n) => n.entityType?.includes('REQUEST'));
      case 'all':
      default:
        return notifications;
    }
  }, [activeTab, notifications]);

  const handleMarkAllRead = () => {
    markAllAsRead();
  };

  const handleDeleteAll = async () => {
    const confirm = await showConfirm(t('notifications.confirmDeleteAll.message'), {
      title: t('notifications.confirmDeleteAll.title'),
      confirmText: t('notifications.confirmDeleteAll.confirmText'),
      cancelText: t('notifications.confirmDeleteAll.cancelText'),
      type: 'danger',
    });
    if (confirm) {
      deleteAllNotifications();
    }
  };

  useEffect(() => {
    (function () {
      if (searchParams.has('tab')) {
        const tab = searchParams.get('tab') as ViewMode;
        if (tab) setActiveTab(tab);
      }
    })();
  }, [searchParams]);

  useEffect(() => {
    (function () {
      setSearchParams((prev) => {
        if (activeTab !== prev.get('tab')) {
          prev.set('tab', activeTab);
        }
        return prev;
      });
    })();
  }, [activeTab, setSearchParams]);

  return (
    <div className="notifications-page-container">
      <div className="notifications-page-header">
        <h2>{t('notifications.page.title')}</h2>
      </div>

      <div className="notifications-page-layout">
        {/* Sidebar Tabs */}
        <div className="notifications-page-sidebar">
          <div>
            <button
              className={`notifications-page-sidebar-btn ${activeTab === 'all' ? 'active' : ''}`}
              onClick={() => setActiveTab('all')}
            >
              <Bell size={18} />
              <span>{t('notifications.page.allCount', { count: notifications.length })}</span>
            </button>

            <button
              className={`notifications-page-sidebar-btn ${activeTab === 'unread' ? 'active' : ''}`}
              onClick={() => setActiveTab('unread')}
            >
              <CheckCheck size={18} />
              <span>
                {t('notifications.page.unreadCount', {
                  count: notifications.filter((n) => !n.readAt).length,
                })}
              </span>
            </button>

            <button
              className={`notifications-page-sidebar-btn ${activeTab === 'schedule' ? 'active' : ''}`}
              onClick={() => setActiveTab('schedule')}
            >
              <Calendar size={18} />
              <span>
                {t('notifications.page.scheduleCount', {
                  count: notifications.filter((n) => n.entityType?.includes('SCHEDULE')).length,
                })}
              </span>
            </button>

            <button
              className={`notifications-page-sidebar-btn ${activeTab === 'request' ? 'active' : ''}`}
              onClick={() => setActiveTab('request')}
            >
              <ClipboardList size={18} />
              <span>
                {t('notifications.page.requestCount', {
                  count: notifications.filter((n) => n.entityType?.includes('REQUEST')).length,
                })}
              </span>
            </button>
          </div>

          <div
            style={{
              paddingTop: '20px',
              borderTop: '1px solid var(--surface-border)',
            }}
          >
            <button
              className={`notifications-page-sidebar-btn ${activeTab === 'settings' ? 'active' : ''}`}
              onClick={() => setActiveTab('settings')}
            >
              <Settings size={18} />
              <span>{t('notifications.page.settings')}</span>
            </button>
          </div>
        </div>

        {/* Content List Panel */}
        <div className="notifications-page-content">
          {activeTab === 'settings' ? (
            <NotificationPreferences />
          ) : (
            <>
              <div
                className="notifications-page-toolbar"
                style={{
                  display: 'flex',
                  flexDirection: 'row-reverse',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                }}
              >
                {notifications.length > 0 && (
                  <div style={{ display: 'flex', gap: '12px' }}>
                    <button className="btn btn-secondary btn-sm" onClick={handleMarkAllRead}>
                      <CheckCheck size={14} className="mr-1" />
                      {t('notifications.page.markAllRead')}
                    </button>
                    <button className="btn btn-danger btn-sm" onClick={handleDeleteAll}>
                      <Trash2 size={14} className="mr-1" />
                      {t('notifications.page.deleteAll')}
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
                    <p style={{ fontSize: '16px', fontWeight: 500 }}>
                      {t('notifications.page.emptyTitle')}
                    </p>
                    <p style={{ color: 'var(--text-muted)', fontSize: '14px', maxWidth: '280px' }}>
                      {t('notifications.page.emptyDescription')}
                    </p>
                  </div>
                )}
                {hasMore && (
                  <div className="notification-footer">
                    <button
                      className="notification-footer-btn"
                      onClick={() => fetchNotifications(false)}
                    >
                      {t('notifications.dropdown.older')}
                    </button>
                  </div>
                )}
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
};
export default NotificationPage;
