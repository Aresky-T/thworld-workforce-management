import FilterPanel from '@/components/common/FilterPanel';
import type { PortalResponse } from '@/types/auth.types';
import React from 'react';
import { useTranslation } from 'react-i18next';

const ViewFuncFilter: React.FC<{
  portals: PortalResponse[];
  onSearch: (filters: {
    code: string;
    nameVi: string;
    routePath: string;
    portalId: string;
    funcType: string;
    accessLevel: string;
    status: string;
  }) => void;
  onReset: () => void;
}> = ({ portals, onSearch, onReset }) => {
  const { t } = useTranslation();

  return (
    <FilterPanel
      fields={[
        {
          name: 'code',
          label: t('admin.viewFunction.codeLabel'),
          placeholder: t('admin.viewFunction.codeSearchPlaceholder'),
        },
        {
          name: 'nameVi',
          label: 'Tên Chức Năng (VI)',
          placeholder: 'Nhập tên VI...',
        },
        {
          name: 'routePath',
          label: 'Route Path',
          placeholder: 'VD: /admin/users',
        },
        {
          name: 'portalId',
          label: 'Portal',
          type: 'select',
          options: [
            { label: 'Tất cả Portal', value: '' },
            ...portals.map((portal) => ({
              label: `${portal.nameVi} (${portal.code})`,
              value: portal.id || '',
            })),
          ],
        },
        {
          name: 'funcType',
          label: 'Loại Chức Năng',
          type: 'select',
          options: [
            { label: 'Tất cả loại', value: '' },
            { label: 'MENU_ITEM (Mục menu)', value: 'MENU_ITEM' },
            { label: 'MENU_GROUP (Nhóm menu)', value: 'MENU_GROUP' },
          ],
        },
        {
          name: 'accessLevel',
          label: t('admin.viewFunction.accessLevelLabel'),
          type: 'select',
          options: [
            { label: t('admin.viewFunction.allLevels'), value: '' },
            { label: t('admin.viewFunction.accessLevel.P0'), value: 'P0' },
            { label: t('admin.viewFunction.accessLevel.P1'), value: 'P1' },
            { label: t('admin.viewFunction.accessLevel.P2'), value: 'P2' },
          ],
        },
        {
          name: 'status',
          label: t('admin.viewFunction.statusLabel'),
          type: 'select',
          options: [
            { label: t('admin.viewFunction.allStatuses'), value: '' },
            { label: t('admin.viewFunction.status.A'), value: 'A' },
            { label: t('admin.viewFunction.status.M'), value: 'M' },
            { label: t('admin.viewFunction.status.D1'), value: 'D1' },
            { label: t('admin.viewFunction.status.D2'), value: 'D2' },
            { label: t('admin.viewFunction.status.B'), value: 'B' },
          ],
        },
      ]}
      initialValues={{
        code: '',
        nameVi: '',
        routePath: '',
        portalId: '',
        funcType: '',
        accessLevel: '',
        status: '',
      }}
      onSearch={onSearch}
      showReset
      onReset={onReset}
    />
  );
};

export default ViewFuncFilter;
