import React, { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ToggleLeft, ToggleRight, Loader2, Bell } from 'lucide-react';
import { useNotificationStore } from '@/store/useNotificationStore';

export const NotificationPreferences: React.FC = () => {
  const { t } = useTranslation();
  const { preferences, isPreferencesLoading, fetchPreferences, updatePreferences } =
    useNotificationStore();
  const [updatingId, setUpdatingId] = useState<string | null>(null);

  useEffect(() => {
    fetchPreferences();
  }, [fetchPreferences]);

  const handleToggle = async (templateId: string, currentEnabled: boolean) => {
    if (updatingId) return;
    setUpdatingId(templateId);
    try {
      await updatePreferences([{ templateId, enabled: !currentEnabled }]);
    } catch {
      // Error handled in store toast
    } finally {
      setUpdatingId(null);
    }
  };

  return (
    <div className="notification-preferences">
      <div className="notification-preferences-header">
        <div className="notification-preferences-title-group">
          <Bell size={22} className="notification-preferences-icon" />
          <div>
            <h2 className="notification-preferences-title">{t('notifications.page.settings')}</h2>
            <p className="notification-preferences-subtitle">
              {t('notifications.page.settingsDescription')}
            </p>
          </div>
        </div>
      </div>

      {isPreferencesLoading && preferences.length === 0 ? (
        <div className="notification-preferences-loading">
          <Loader2 className="animate-spin" size={24} />
          <span>{t('notifications.page.settingsLoading')}</span>
        </div>
      ) : preferences.length === 0 ? (
        <div className="notification-preferences-empty">
          <p>{t('notifications.page.settingsEmpty')}</p>
        </div>
      ) : (
        <div className="notification-preferences-list">
          {preferences.map((item) => (
            <div key={item.templateId} className="notification-preference-item">
              <div className="notification-preference-info">
                <h4 className="notification-preference-name">{item.templateName}</h4>
                {item.templateDescription && (
                  <p className="notification-preference-desc">{item.templateDescription}</p>
                )}
              </div>
              <button
                type="button"
                className={`notification-preference-toggle-btn ${item.enabled ? 'enabled' : 'disabled'}`}
                onClick={() => handleToggle(item.templateId, item.enabled)}
                disabled={updatingId === item.templateId}
                title={item.enabled ? 'Tắt' : 'Bật'}
              >
                {updatingId === item.templateId ? (
                  <Loader2 className="animate-spin" size={26} />
                ) : item.enabled ? (
                  <ToggleRight size={32} className="toggle-icon-active" />
                ) : (
                  <ToggleLeft size={32} className="toggle-icon-inactive" />
                )}
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
