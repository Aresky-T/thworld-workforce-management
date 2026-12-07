import React from 'react';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { CheckCheck, Trash2, ExternalLink } from 'lucide-react';
import { useNotificationStore } from '../../../store/useNotificationStore';
import { showConfirm } from '@/components/common/ConfirmModal';

interface NotificationSettingsPopupProps {
  onClose: () => void;
  onCloseDropdown: () => void;
}

export const NotificationSettingsPopup: React.FC<NotificationSettingsPopupProps> = ({
  onClose,
  onCloseDropdown,
}) => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { markAllAsRead, deleteAllNotifications } = useNotificationStore();

  const handleMarkAllRead = () => {
    markAllAsRead();
    onClose();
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
      onClose();
    }
  };

  const handleGoToPage = () => {
    navigate('/notifications');
    onCloseDropdown();
    onClose();
  };


  return (
    <div className="notification-settings-menu">
      <button className="notification-settings-item" onClick={handleMarkAllRead}>
        <div className="notification-settings-item-content">
          <CheckCheck size={16} />
          <span>{t('notifications.settings.markAllRead')}</span>
        </div>
      </button>

      <button className="notification-settings-item" onClick={handleDeleteAll}>
        <div className="notification-settings-item-content">
          <Trash2 size={16} />
          <span>{t('notifications.settings.deleteAll')}</span>
        </div>
      </button>

      <button className="notification-settings-item" onClick={handleGoToPage}>
        <div className="notification-settings-item-content">
          <ExternalLink size={16} />
          <span>{t('notifications.settings.goToPage')}</span>
        </div>
      </button>
    </div>
  );
};

