import { getTitleKeyByPath } from '@/config/routeTitles';
import React, { useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { useLocation } from 'react-router-dom';
import { useNotificationStore } from '@/store/useNotificationStore';
import { formatDocumentTitle } from '@/utils/title';

const DocumentTitleManager: React.FC<{ appName: string }> = ({ appName }) => {
  const { t, i18n } = useTranslation();
  const { pathname } = useLocation();
  const { allowNotifications, unseenCount } = useNotificationStore();

  useEffect(() => {
    const titleKey = getTitleKeyByPath(pathname);
    const pageTitle = titleKey ? t(titleKey) : null;
    document.title = formatDocumentTitle(pageTitle, unseenCount, allowNotifications, appName);
  }, [pathname, t, i18n.language, appName, unseenCount, allowNotifications]);

  return <></>;
};

export default DocumentTitleManager;
