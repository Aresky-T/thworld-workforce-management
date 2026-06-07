import React from 'react';
import { useNavigate } from 'react-router-dom';
import { CheckCheck, Trash2, ExternalLink, Bell, BellOff } from 'lucide-react';
import { useNotificationStore } from '../store/useNotificationStore';
import { showConfirm } from '@/components/common/ConfirmModal';

interface NotificationSettingsPopupProps {
  onClose: () => void;
  onCloseDropdown: () => void;
}

export const NotificationSettingsPopup: React.FC<NotificationSettingsPopupProps> = ({
  onClose,
  onCloseDropdown
}) => {
  const navigate = useNavigate();
  const {
    allowNotifications,
    markAllAsRead,
    deleteAllNotifications,
    toggleAllowNotifications
  } = useNotificationStore();

  const handleMarkAllRead = () => {
    markAllAsRead();
    onClose();
  };

  const handleDeleteAll = async () => {
    const confirm = await showConfirm('Bạn có chắc chắn muốn xóa toàn bộ thông báo?', {
      title: 'Xác nhận xóa',
      confirmText: 'Xóa tất cả',
      cancelText: 'Hủy',
      type: 'danger'
    });
    if (confirm) {
      deleteAllNotifications();
      onClose();
    }
  };

  const handleGoToPage = () => {
    navigate('/notifications');
    onCloseDropdown();
    onClose();
  };

  const handleToggle = (e: React.MouseEvent) => {
    e.stopPropagation();
    toggleAllowNotifications();
  };

  return (
    <div className="notification-settings-menu">
      <button className="notification-settings-item" onClick={handleMarkAllRead}>
        <div className="notification-settings-item-content">
          <CheckCheck size={16} />
          <span>Đánh dấu tất cả là đã đọc</span>
        </div>
      </button>

      <button className="notification-settings-item" onClick={handleDeleteAll}>
        <div className="notification-settings-item-content">
          <Trash2 size={16} />
          <span>Xóa tất cả thông báo</span>
        </div>
      </button>

      <button className="notification-settings-item" onClick={handleGoToPage}>
        <div className="notification-settings-item-content">
          <ExternalLink size={16} />
          <span>Tới trang thông báo</span>
        </div>
      </button>

      <button className="notification-settings-item" onClick={handleToggle}>
        <div className="notification-settings-item-content">
          {allowNotifications ? <Bell size={16} /> : <BellOff size={16} />}
          <span>Nhận thông báo</span>
        </div>
        <div className={`notification-switch ${allowNotifications ? 'active' : ''}`}>
          <div className="notification-switch-handle" />
        </div>
      </button>
    </div>
  );
};
