import FilterPanel from '@/components/common/FilterPanel';
import React from 'react';
import { useTranslation } from 'react-i18next';

const ApiConnectionFilter: React.FC<{
  onSearch: (filters: {
    service: string;
    controller: string;
    endpoint: string;
    method: string;
    accessLevel: string;
  }) => void;
  onReset: () => void;
}> = ({ onSearch, onReset }) => {
  const { t } = useTranslation();
  return (
    <FilterPanel
      fields={[
        {
          name: 'service',
          label: t('admin.api.service'),
          placeholder: t('admin.api.serviceSearchPlaceholder'),
        },
        {
          name: 'controller',
          label: t('admin.api.controller'),
          placeholder: t('admin.api.controllerSearchPlaceholder'),
        },
        {
          name: 'endpoint',
          label: t('admin.api.endpoint'),
          placeholder: t('admin.api.endpointSearchPlaceholder'),
        },
        {
          name: 'method',
          label: t('admin.api.method'),
          type: 'select',
          options: [
            { label: t('admin.api.allMethods'), value: '' },
            { label: 'GET', value: 'GET' },
            { label: 'POST', value: 'POST' },
            { label: 'PUT', value: 'PUT' },
            { label: 'DELETE', value: 'DELETE' },
            { label: 'PATCH', value: 'PATCH' },
          ],
        },
        {
          name: 'accessLevel',
          label: t('admin.api.accessLevel'),
          type: 'select',
          options: [
            { label: t('admin.api.allLevels'), value: '' },
            { label: 'P0 - Public', value: 'P0' },
            { label: 'P1 - Authenticated', value: 'P1' },
            { label: 'P2 - Role-based', value: 'P2' },
          ],
        },
      ]}
      initialValues={{
        service: '',
        controller: '',
        endpoint: '',
        method: '',
        accessLevel: '',
      }}
      onSearch={onSearch}
      showReset
      onReset={onReset}
    />
  );
};

export default ApiConnectionFilter;
