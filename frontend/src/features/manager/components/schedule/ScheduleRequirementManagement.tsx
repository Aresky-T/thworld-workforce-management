import React, { useMemo } from 'react';
import { Edit2, Trash2 } from 'lucide-react';
import type {
  ScheduleDataState,
  ScheduleRequirementFilter,
} from '@/features/manager/types/schedule.types';
import { formatDate, formatDateTime } from '@/utils/dateHelper';
import { useTranslation } from 'react-i18next';
import RequirementFormModal from './RequirementFormModal';
import FilterPanel, { type FilterFieldConfig } from '@/components/common/FilterPanel';
import DataGrid from '@/components/common/DataGrid';
import AdminLayout from '@/layouts/AdminLayout';

interface ScheduleRequirementsProps {
  schedule: ScheduleDataState;
  req: any; // Return type of useScheduleRequirements
}

const ScheduleRequirementManagement: React.FC<ScheduleRequirementsProps> = ({ req, schedule }) => {
  const { t } = useTranslation();
  const searchFields = useMemo<FilterFieldConfig<ScheduleRequirementFilter>[]>(
    () => [
      {
        name: 'code',
        label: t('manager.schedule.requirementForm.codeLabel'),
      },
      {
        name: 'name',
        label: t('manager.schedule.requirementForm.nameLabel'),
      },
      {
        type: 'select',
        name: 'type',
        label: t('manager.schedule.requirementForm.typeLabel'),
        placeholder: t('manager.schedule.requirementForm.allTypes'),
        options: [
          { value: 'BY_POSITION', label: t('manager.schedule.requirementForm.typePosition') },
          { value: 'BY_SKILLS', label: t('manager.schedule.requirementForm.typeSkills') },
        ],
      },
      {
        type: 'select',
        name: 'zoneId',
        label: t('manager.schedule.configModal.zone'),
        placeholder: t('manager.schedule.configModal.allZones'),
        options: [...schedule.zonesCache.map((z: any) => ({ value: z.id, label: z.name }))],
      },
      {
        type: 'select',
        name: 'shiftId',
        label: t('manager.schedule.configModal.shift'),
        placeholder: t('manager.schedule.configModal.allShifts'),
        options: [
          ...schedule.shiftsCache.map((s: any) => ({
            value: s.id,
            label: `${s.name} (${s.startTime} - ${s.endTime})`,
          })),
        ],
      },
      {
        type: 'select',
        name: 'dayType',
        label: t('manager.schedule.configModal.dayType'),
        placeholder: t('manager.schedule.configModal.allDayTypes'),
        options: [
          {
            value: 'SPECIFIC_DATE',
            label: t('manager.schedule.configModal.dayTypeOption.SPECIFIC_DATE'),
          },
          {
            value: 'WEEKDAY',
            label: t('manager.schedule.configModal.dayTypeOption.WEEKDAY'),
          },
          {
            value: 'WEEKEND',
            label: t('manager.schedule.configModal.dayTypeOption.WEEKEND'),
          },
        ],
      },
    ],
    [schedule.shiftsCache, schedule.zonesCache, t]
  );

  return (
    <AdminLayout
      title={t('manager.schedule.configModal.requirementListTitle')}
      addLabel={t('manager.schedule.configModal.addRequirement')}
      onAdd={req.handleOpenCreateReq}
      filter={
        <FilterPanel<ScheduleRequirementFilter>
          collapsible
          initialValues={{
            code: '',
            name: '',
            type: '',
            zoneId: req.inputReqZoneId || '',
            shiftId: req.inputReqShiftId || '',
            dayType: req.inputReqDayType || '',
          }}
          showReset
          onSearch={({ code, name, type, zoneId, shiftId, dayType }) => {
            req.handleReqSearch({ code, name, type, zoneId, shiftId, dayType });
          }}
          onReset={() => {
            req.handleReqSearch({
              code: '',
              name: '',
              type: '',
              zoneId: '',
              shiftId: '',
              dayType: '',
            });
          }}
          fields={searchFields}
        />
      }
      modal={
        <RequirementFormModal
          isOpen={req.isReqFormOpen}
          onClose={() => req.setIsReqFormOpen(false)}
          req={req}
          schedule={schedule}
        />
      }
    >
      <DataGrid
        rows={req.requirementsList}
        showActionColumn
        loading={req.isReqLoading}
        loadingText={t('manager.schedule.configModal.loading')}
        emptyDataText={t('manager.schedule.configModal.noData')}
        onRowClick={(item) =>
          req.handleOpenEditReq(item, schedule.zonesCache, schedule.shiftsCache)
        }
        multiSort
        sorts={req.reqSorts}
        onSort={req.setReqSorts}
        columns={[
          {
            id: 'code',
            header: t('manager.schedule.configModal.code'),
            render: (item) => (
              <code>
                <strong>{item.code}</strong>
              </code>
            ),
          },
          {
            id: 'name',
            header: t('manager.schedule.configModal.name'),
            render: (item) => <span>{item.name}</span>,
          },
          {
            id: 'type',
            header: t('manager.schedule.configModal.type'),
            render: (item) => (
              <span
                className={`badge ${
                  item.type === 'BY_POSITION' ? 'badge-outline' : 'badge-warning'
                }`}
              >
                {item.type === 'BY_POSITION'
                  ? t('manager.schedule.configModal.typePosition')
                  : t('manager.schedule.configModal.typeSkills')}
              </span>
            ),
            sortable: true,
          },
          {
            id: 'minStaffCount',
            header: t('manager.schedule.configModal.minStaff'),
            render: (item) => <span className="badge badge-primary">{item.minStaffCount}</span>,
            sortable: true,
          },
          {
            id: 'dayType',
            header: t('manager.schedule.configModal.dayType'),
            render: (item) => {
              if (!item.dayType) return '-';
              let dayTypeDisplay = item.dayType;
              if (item.dayType === 'WEEKDAY')
                dayTypeDisplay = t('manager.schedule.configModal.dayTypeOption.WEEKDAY');
              else if (item.dayType === 'WEEKEND')
                dayTypeDisplay = t('manager.schedule.configModal.dayTypeOption.WEEKEND');
              else if (item.dayType === 'HOLIDAY')
                dayTypeDisplay = t('manager.schedule.requirementForm.holiday', 'Ngày lễ');
              else if (item.dayType === 'SPECIFIC_DATE') {
                dayTypeDisplay = item.specificDate
                  ? formatDate(item.specificDate)
                  : t('manager.schedule.configModal.dayTypeOption.SPECIFIC_DATE');
              }
              return <span className="badge badge-primary">{dayTypeDisplay}</span>;
            },
          },
          {
            id: 'zone',
            header: t('manager.schedule.configModal.zone'),
            render: (item) => {
              const zone = schedule.zonesCache.find((z: any) => z.id === item.zoneId);
              return <span className="text-nowrap">{zone ? zone.name : '-'}</span>;
            },
          },
          {
            id: 'shift',
            header: t('manager.schedule.configModal.shift'),
            render: (item) => {
              const shift = schedule.shiftsCache.find((s: any) => s.id === item.shiftId);
              return <span className="text-nowrap">{shift ? shift.name : '-'}</span>;
            },
          },
          {
            id: 'position',
            header: t('manager.schedule.configModal.position'),
            render: (item) => {
              const pos = req.positionsList.find((p: any) => p.id === item.positionId);
              return (
                <span className="text-nowrap">
                  {item.type === 'BY_POSITION'
                    ? pos?.name || t('manager.schedule.configModal.anyPosition')
                    : '-'}
                </span>
              );
            },
          },
          {
            id: 'skills',
            header: t('manager.schedule.configModal.skills'),
            render: (item) =>
              item.type !== 'BY_SKILLS' ? (
                '-'
              ) : (
                <ol>
                  {item.skillRequirements.map((sr: any) => {
                    const sk = req.activeSkillsList.find((s: any) => s.id === sr.skillId);
                    return (
                      <li key={sr.skillId}>
                        <span className="text-nowrap">
                          {sk ? sk.name : sr.skillId} {sr.mandatory ? '(*)' : ''}
                        </span>
                      </li>
                    );
                  })}
                </ol>
              ),
          },
          {
            id: 'validity',
            header: t('manager.schedule.configModal.validity'),
            render: (item) => {
              const effect = item.effectDate ? formatDate(item.effectDate) : 'N/A';
              const expiry = item.expiryDate
                ? formatDate(item.expiryDate)
                : t('manager.schedule.configModal.indefinite');
              return (
                <>
                  <div className="text-nowrap">{effect}</div>
                  <div className="text-nowrap">
                    {'->'} {expiry}
                  </div>
                </>
              );
            },
          },
          {
            id: 'createdAt',
            header: t('common.table.createdAt'),
            sortable: true,
            render: (item) => (
              <span className="badge badge-outline">{formatDateTime(item.createdAt || '')}</span>
            ),
          },
          {
            id: 'createdBy',
            header: t('common.table.createdBy'),
            render: (item) => item.createdBy || '-',
          },
          {
            id: 'modifiedAt',
            header: t('common.table.modifiedAt'),
            sortable: true,
            render: (item) =>
              item.modifiedAt && item.modifiedAt !== item.createdAt ? (
                <span className="badge badge-outline">{formatDateTime(item.modifiedAt)}</span>
              ) : (
                '-'
              ),
          },
          {
            id: 'modifiedBy',
            header: t('common.table.modifiedBy'),
            render: (item) => (item.modifiedAt !== item.createdAt ? item.modifiedBy : '-'),
          },
          {
            id: 'status',
            header: t('manager.schedule.configModal.status'),
            render: (item) => {
              const isActive = item.activeStatus === 'A' || item.activeStatus === 'ACTIVE';
              return (
                <span className={`badge ${isActive ? 'badge-success' : 'badge-error'}`}>
                  {isActive
                    ? t('manager.schedule.configModal.active')
                    : t('manager.schedule.configModal.inactive')}
                </span>
              );
            },
          },
        ]}
        actionColumnRender={(item) => (
          <div className="cell-actions">
            <button
              onClick={() => req.handleOpenEditReq(item, schedule.zonesCache, schedule.shiftsCache)}
              className="btn btn-outline btn-sm"
              title={t('manager.schedule.configModal.editBtn')}
              style={{ marginRight: '4px' }}
            >
              <Edit2 size={12} /> {t('manager.schedule.configModal.editBtn')}
            </button>
            <button
              onClick={() => req.handleDeleteReq(item.id, item.name)}
              className="btn btn-danger btn-sm"
              title={t('manager.schedule.configModal.deleteBtn')}
            >
              <Trash2 size={12} /> {t('manager.schedule.configModal.deleteBtn')}
            </button>
          </div>
        )}
        pagination={{
          show: req.totalElements > 0,
          page: req.reqPage,
          size: req.reqSize,
          setPage: req.setReqPage,
          setSize: req.setReqSize,
          totalPages: req.totalPages,
          totalElements: req.totalElements,
        }}
      />
    </AdminLayout>
  );
};

export default ScheduleRequirementManagement;
