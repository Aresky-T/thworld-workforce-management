import React from 'react';
import type { ActiveStatus } from '@/types/enumerate.types.ts';
import { useTranslation } from 'react-i18next';
import FilterPanel from '@/components/common/FilterPanel';

const GroupFilter: React.FC<{
  onSubmit: (form: { code: string; name: string; status: ActiveStatus | '' }) => void;
}> = ({ onSubmit }) => {
  const { t } = useTranslation();

  return (
    <FilterPanel
      onSearch={onSubmit}
      showReset
      collapsible
      onReset={() => onSubmit({ code: '', name: '', status: '' })}
      initialValues={{
        code: '',
        name: '',
        status: '',
      }}
      fields={[
        {
          label: t('admin.group.code'),
          name: 'code',
          placeholder: t('admin.group.codeSearchPlaceholder'),
        },
        {
          label: t('admin.group.name'),
          name: 'name',
          placeholder: t('admin.group.nameSearchPlaceholder'),
        },
        {
          label: t('common.table.status'),
          name: 'status',
          type: 'select',
          options: [
            { label: t('admin.staff.allStatus'), value: '' },
            { label: t('common.status.active'), value: 'A' },
            { label: t('common.status.inactive'), value: 'D' },
          ],
        },
      ]}
    />
  );
};

export default GroupFilter;
