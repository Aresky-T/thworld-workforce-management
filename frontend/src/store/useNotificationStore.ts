import { create } from 'zustand';
import toast from 'react-hot-toast';
import api from '@/apis';
import i18n from '@/config/i18n';
import type { NotificationDTO, NotificationPreferenceDTO, UpdatePreferenceRequest } from '@/features/notification/types/notification.types';

interface NotificationState {
  notifications: NotificationDTO[];
  allowNotifications: boolean;
  preferences: NotificationPreferenceDTO[];
  isPreferencesLoading: boolean;
  isLoading: boolean;
  viewMode?: 'dropdown' | 'page';
  hasMore: boolean;
  page: number;
  unreadCount: number;
  unseenCount: number;
  senderTypes?: string[];

  // Actions
  fetchNotifications: (reset?: boolean, senderTypes?: string[]) => Promise<void>;
  fetchUnreadCount: () => Promise<void>;
  fetchUnseenCount: () => Promise<void>;
  seenNotifications: () => Promise<void>;
  markAllAsRead: () => Promise<void>;
  markAsRead: (id: string) => Promise<void>;
  deleteAllNotifications: () => Promise<void>;
  deleteNotification: (id: string) => Promise<void>;
  toggleAllowNotifications: () => void;
  fetchPreferences: () => Promise<void>;
  updatePreferences: (requests: UpdatePreferenceRequest[]) => Promise<void>;
  addSseNotification: (payload: any) => void;
  receiveMockNotification: (customNotification?: Partial<NotificationDTO>) => void;
  setViewMode: (viewMode?: 'dropdown' | 'page') => void;
}

export const useNotificationStore = create<NotificationState>((set, get) => {
  return {
    viewMode: undefined,
    notifications: [],
    allowNotifications: true,
    preferences: [],
    isPreferencesLoading: false,
    isLoading: false,
    hasMore: true,
    page: 0,
    unreadCount: 0,
    unseenCount: 0,
    senderTypes: undefined,


    fetchNotifications: async (reset = false, senderTypes) => {
      if (get().isLoading) return;
      set({ isLoading: true });
      try {
        const pageToFetch = reset ? 0 : get().page;
        const currentSenderTypes = senderTypes !== undefined ? senderTypes : get().senderTypes;
        const response = await api.common.getNotifications(pageToFetch, 10, false, currentSenderTypes);

        const paginatedData = response.data?.data;
        const newNotifications = paginatedData?.content || [];
        const isLastPage = paginatedData ? (paginatedData.number + 1 >= paginatedData.totalPages) : true;

        set((state) => {
          const merged = reset ? newNotifications : [...state.notifications, ...newNotifications];
          return {
            notifications: merged,
            page: pageToFetch + 1,
            hasMore: !isLastPage,
            senderTypes: currentSenderTypes,
          };
        });
      } catch (error) {
        console.error('Failed to fetch notifications:', error);
      } finally {
        set({ isLoading: false });
      }
    },

    fetchUnseenCount: async () => {
      try {
        const response = await api.common.getUnseenCount();
        const count = response.data?.data?.count ?? 0;
        set({ unseenCount: count });
        // updateBrowserTabTitle(count, get().allowNotifications);
      } catch (error) {
        console.error('Failed to fetch unseen count:', error);
      }
    },

    fetchUnreadCount: async () => {
      try {
        const response = await api.common.getUnreadCount();
        const count = response.data?.data?.count ?? 0;
        set({ unreadCount: count });
        // updateBrowserTabTitle(count, get().allowNotifications);
      } catch (error) {
        console.error('Failed to fetch unread count:', error);
      }
    },

    seenNotifications: async () => {
      try {
        const { notifications, unseenCount } = get();
        if (!notifications) return;
        const unseenNotifications = notifications.filter(item => !item.seenAt);
        const unseenIds = unseenNotifications.map(item => item.id);
        const response = await api.common.seenNotification(unseenIds);
        const count = response.data?.data ?? 0;
        set(({
          unseenCount: Number(unseenCount - count),
          notifications: notifications.map(item => {
            const toSeen = unseenNotifications.find(unseen => unseen.id === item.id);
            if (toSeen) {
              toSeen.seenAt = new Date().toISOString();
              return toSeen;
            }
            return item;
          })
        }));
        // updateBrowserTabTitle(Number(unseenCount - count), get().allowNotifications);
      } catch (error) {
        console.error('Failed to fetch unread count:', error);
      }
    },

    markAllAsRead: async () => {
      try {
        await api.common.markAllNotificationsRead();
        const now = new Date().toISOString();
        const updated = get().notifications.map(n => ({
          ...n,
          seenAt: n.seenAt || now,
          readAt: n.readAt || now
        }));
        set({ notifications: updated, unseenCount: 0, unreadCount: 0 });
        // updateBrowserTabTitle(0, get().allowNotifications);
        toast.success(i18n.t('notificationStore.markAllReadSuccess'));
      } catch (err) {
        console.error('Failed to mark all notifications as read:', err);
        toast.error(i18n.t('notificationStore.markAllReadError'));
      }
    },

    markAsRead: async (id) => {
      const target = get().notifications.find(n => n.id === id);
      if (target?.readAt) return; // already read
      try {
        await api.common.markNotificationRead(id);
        const now = new Date().toISOString();
        const updated = get().notifications.map(n =>
          n.id === id ? { ...n, seenAt: n.seenAt || now, readAt: n.readAt || now } : n
        );
        const nextUnreadCount = Math.max(0, get().unreadCount - 1);
        set({
          notifications: updated,
          unreadCount: nextUnreadCount
        });
        // updateBrowserTabTitle(nextUnreadCount, get().allowNotifications);
      } catch (err) {
        console.error('Failed to mark notification as read:', err);
      }
    },

    deleteAllNotifications: async () => {
      try {
        const activeIds = get().notifications.map(n => n.id);
        await Promise.all(activeIds.map(id => api.common.deleteNotification(id)));
        set({ notifications: [], unseenCount: 0, unreadCount: 0 });
        // updateBrowserTabTitle(0, get().allowNotifications);
        toast.success(i18n.t('notificationStore.deleteAllSuccess'));
      } catch (err) {
        console.error('Failed to delete all notifications:', err);
        toast.error(i18n.t('notificationStore.deleteAllError'));
      }
    },

    deleteNotification: async (id) => {
      try {
        await api.common.deleteNotification(id);
        const target = get().notifications.find(n => n.id === id);
        const wasUnread = target && !target.readAt;
        const updated = get().notifications.filter(n => n.id !== id);
        const nextUnreadCount = wasUnread ? Math.max(0, get().unreadCount - 1) : get().unreadCount;

        set({
          notifications: updated,
          unreadCount: nextUnreadCount
        });
        // updateBrowserTabTitle(nextUnreadCount, get().allowNotifications);
        toast.success(i18n.t('notificationStore.deleteOneSuccess'));
      } catch (err) {
        console.error('Failed to delete notification:', err);
        toast.error(i18n.t('notificationStore.deleteOneError'));
      }
    },

    toggleAllowNotifications: () => {
      const current = get().allowNotifications;
      const next = !current;
      set({ allowNotifications: next });
    },

    fetchPreferences: async () => {
      set({ isPreferencesLoading: true });
      try {
        const response = await api.common.getNotificationPreferences();
        const prefs = response.data?.data || [];
        const hasAnyEnabled = prefs.length === 0 || prefs.some(p => p.enabled);
        set({ preferences: prefs, allowNotifications: hasAnyEnabled });
      } catch (err) {
        console.error('Failed to fetch notification preferences:', err);
      } finally {
        set({ isPreferencesLoading: false });
      }
    },

    updatePreferences: async (requests: UpdatePreferenceRequest[]) => {
      try {
        await api.common.updateNotificationPreferences(requests);
        const updated = get().preferences.map(pref => {
          const req = requests.find(r => r.templateId === pref.templateId);
          return req ? { ...pref, enabled: req.enabled } : pref;
        });
        const hasAnyEnabled = updated.length === 0 || updated.some(p => p.enabled);
        set({ preferences: updated, allowNotifications: hasAnyEnabled });
        toast.success(i18n.t('notifications.page.settingsUpdateSuccess'));
      } catch (err) {
        console.error('Failed to update notification preferences:', err);
        toast.error(i18n.t('notifications.page.settingsUpdateError'));
        throw err;
      }
    },


    addSseNotification: (payload: any) => {
      const isAllowed = get().allowNotifications;
      const newNotification: NotificationDTO = {
        id: payload.id,
        receiverId: '', // placeholder
        title: payload.title,
        message: payload.message,
        actionUrl: payload.actionUrl,
        entityType: payload.entityType,
        entityId: payload.entityId,
        senderType: 'SYSTEM',
        senderName: 'Hệ thống WFM',
        senderAvatarUrl: payload.senderAvatarUrl,
        priority: payload.priority,
        status: payload.status === 'ACTIVE' ? 'ACTIVE' : 'EXPIRED',
        seenAt: null,
        readAt: null,
        createdAt: payload.createdAt || new Date().toISOString(),
      };

      const updated = [newNotification, ...get().notifications];
      const nextUnreadCount = get().unreadCount + 1;
      const nextUnseenCount = get().unseenCount + 1;

      set({
        notifications: updated,
        unreadCount: nextUnreadCount,
        unseenCount: nextUnseenCount,
      });

      // updateBrowserTabTitle(nextUnseenCount, isAllowed);

      if (isAllowed) {
        toast(`${newNotification.title} - ${newNotification.message.slice(0, 50)}...`, {
          duration: 5000,
          icon: '🔔',
          style: {
            borderLeft: '4px solid var(--primary)',
          }
        });
      }
    },

    receiveMockNotification: (customNotification) => {
      const id = crypto.randomUUID ? crypto.randomUUID() : 'rand-' + Math.random().toString(36).substring(2);

      const types = ['SCHEDULE', 'LEAVE', 'SWAP', 'GENERAL'];
      const randomType = types[Math.floor(Math.random() * types.length)];

      const titles: Record<string, string> = {
        SCHEDULE: 'Có cập nhật lịch làm việc mới',
        LEAVE: 'Đơn nghỉ phép của bạn đã có thay đổi',
        SWAP: 'Lời mời đổi ca từ đồng nghiệp mới',
        GENERAL: 'Thông báo khảo sát chất lượng'
      };

      const messages: Record<string, string> = {
        SCHEDULE: 'Quản lý vừa thay đổi giờ làm việc của bạn vào ngày mai từ 08:00 thành 09:00.',
        LEAVE: 'Trạng thái đơn xin nghỉ phép ngày 15/06/2026 chuyển sang: ĐÃ DUYỆT.',
        SWAP: 'Nhân viên Lê Văn C muốn thương lượng đổi ca chiều nay. Vui lòng bấm để xem chi tiết.',
        GENERAL: 'Vui lòng hoàn thành khảo sát sức khỏe và an toàn lao động trước 17:00 ngày mai.'
      };

      const type = customNotification?.entityType || randomType;

      const newNotification: NotificationDTO = {
        id,
        receiverId: 'user-id-123',
        title: customNotification?.title || titles[type],
        message: customNotification?.message || messages[type],
        entityType: type,
        entityId: 'entity-' + Math.random().toString(36).substring(2),
        senderType: 'SYSTEM',
        senderName: customNotification?.senderName || 'Hệ thống WFM',
        senderAvatarUrl: customNotification?.senderAvatarUrl || 'https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?auto=format&fit=crop&w=100&h=100&q=80',
        priority: 1,
        status: 'ACTIVE',
        seenAt: null,
        readAt: null,
        createdAt: new Date().toISOString(),
      };

      const isAllowed = get().allowNotifications;
      const updated = [newNotification, ...get().notifications];
      const nextUnreadCount = get().unreadCount + 1;

      set({
        notifications: updated,
        unreadCount: nextUnreadCount
      });

      // updateBrowserTabTitle(nextUnreadCount, isAllowed);

      if (isAllowed) {
        toast(`${newNotification.senderName || 'Hệ thống'}: ${newNotification.title} - ${newNotification.message.slice(0, 50)}...`, {
          duration: 4000,
          icon: '🔔',
          style: {
            borderLeft: '4px solid var(--primary)',
          }
        });
      }
    },

    setViewMode: (viewMode) => set({ viewMode })
  };
});
