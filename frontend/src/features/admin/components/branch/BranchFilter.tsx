import type { ActiveStatus } from '@/types/enumerate.types';
import React from 'react';
import { useTranslation } from 'react-i18next';
import FilterPanel from '@/components/common/FilterPanel';

const BranchFilter: React.FC<{
  onSubmit: (form: { code: string; name: string; status: ActiveStatus | '' }) => void;
}> = ({ onSubmit }) => {
  const { t } = useTranslation();
  return (
    <FilterPanel
      fields={[
        {
          name: 'code',
          label: t('admin.branch.code'),
          placeholder: t('admin.branch.codeSearchPlaceholder') || '',
        },
        {
          name: 'name',
          label: t('admin.branch.name'),
          placeholder: t('admin.branch.nameSearchPlaceholder') || '',
        },
        {
          name: 'status',
          label: t('common.table.status'),
          type: 'select',
          options: [
            { label: t('admin.branch.allStatus'), value: '' },
            { label: t('common.status.active'), value: 'A' },
            { label: t('common.status.inactive'), value: 'D' },
          ],
        },
      ]}
      initialValues={{
        code: '',
        name: '',
        status: '',
      }}
      onSearch={onSubmit}
      showReset
      onReset={() => onSubmit({ code: '', name: '', status: '' })}
    />
  );
};

export default BranchFilter;
