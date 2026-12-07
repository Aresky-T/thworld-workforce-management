import type { ActiveStatus } from '@/types/enumerate.types';
import React from 'react';
import { useTranslation } from 'react-i18next';
import FilterPanel from '@/components/common/FilterPanel';

const BranchZoneFilter: React.FC<{
  onSubmit: (form: { zoneCode: string; zoneName: string; zoneStatus: ActiveStatus | '' }) => void;
}> = ({ onSubmit }) => {
  const { t } = useTranslation();
  return (
    <FilterPanel
      initialValues={{
        zoneCode: '',
        zoneName: '',
        zoneStatus: '',
      }}
      onSearch={onSubmit}
      showReset
      collapsible
      defaultCollapsed={true}
      onReset={() => onSubmit({ zoneCode: '', zoneName: '', zoneStatus: '' })}
      title={t('admin.branch.zone.filterTitle')}
      fields={[
        {
          name: 'zoneCode',
          type: 'text',
          label: t('admin.branch.zone.code'),
          placeholder: t('admin.branch.zone.codePlaceholder') || '',
        },
        {
          name: 'zoneName',
          type: 'text',
          label: t('admin.branch.zone.name'),
          placeholder: t('admin.branch.zone.namePlaceholder') || '',
        },
        {
          name: 'zoneStatus',
          type: 'select',
          label: t('common.table.status'),
          options: [
            { value: '', label: t('admin.branch.allStatus') },
            { value: 'A', label: t('common.status.active') },
            { value: 'D', label: t('common.status.inactive') },
          ],
        },
      ]}
    />
  );
};

export default BranchZoneFilter;
