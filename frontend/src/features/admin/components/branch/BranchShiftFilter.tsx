import type { ActiveStatus } from '@/types/enumerate.types';
import React from 'react';
import { useTranslation } from 'react-i18next';
import FilterPanel from '@/components/common/FilterPanel';

type BranchShiftFilterProps = {
  onSubmit: (filterForm: {
    shiftCode: string;
    shiftName: string;
    shiftType: string;
    shiftStatus: ActiveStatus | '';
  }) => void;
};

const BranchShiftFilter: React.FC<BranchShiftFilterProps> = ({ onSubmit }) => {
  const { t } = useTranslation();
  return (
    <FilterPanel
      title={t('admin.branch.shift.filterTitle')}
      initialValues={{
        shiftCode: '',
        shiftName: '',
        shiftType: '',
        shiftStatus: '',
      }}
      onSearch={onSubmit}
      showReset
      collapsible
      defaultCollapsed={true}
      onReset={() => onSubmit({ shiftCode: '', shiftName: '', shiftType: '', shiftStatus: '' })}
      fields={[
        {
          type: 'text',
          name: 'shiftCode',
          label: t('admin.branch.shift.code'),
          placeholder: t('admin.branch.shift.codePlaceholder') || '',
        },
        {
          type: 'text',
          name: 'shiftName',
          label: t('admin.branch.shift.name'),
          placeholder: t('admin.branch.shift.namePlaceholder') || '',
        },
        {
          type: 'select',
          name: 'shiftType',
          label: t('admin.branch.shift.type'),
          options: [
            { value: '', label: t('admin.branch.shift.allTypes') },
            { value: 'MORNING', label: t('admin.branch.shift.typeOption.MORNING') },
            { value: 'AFTERNOON', label: t('admin.branch.shift.typeOption.AFTERNOON') },
            { value: 'NIGHT', label: t('admin.branch.shift.typeOption.NIGHT') },
          ],
        },
        {
          type: 'select',
          name: 'shiftStatus',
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

export default BranchShiftFilter;
