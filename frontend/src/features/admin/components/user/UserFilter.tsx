import React from 'react';
import FilterPanel from '@/components/common/FilterPanel';
import { useTranslation } from 'react-i18next';

interface FilterForm {
  username: string;
  email: string;
}

const UserFilter: React.FC<{
  initFormData: FilterForm;
  showReset?: boolean;
  onSearch: (filters: FilterForm) => void;
  onReset?: () => void;
}> = ({ initFormData, showReset, onSearch, onReset }) => {
  const { t } = useTranslation();
  return (
    <FilterPanel
      fields={[
        {
          name: 'username',
          label: t('admin.user.username'),
          placeholder: t('admin.user.usernameSearchPlaceholder'),
          defaultValue: initFormData.username,
        },
        {
          name: 'email',
          label: t('admin.user.email'),
          placeholder: t('admin.user.emailSearchPlaceholder'),
          defaultValue: initFormData.email,
        },
      ]}
      initialValues={initFormData}
      onSearch={onSearch}
      showReset={showReset}
      onReset={onReset}
    />
  );
};

export default UserFilter;
