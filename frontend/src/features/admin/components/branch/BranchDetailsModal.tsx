import React, { useEffect, useMemo, useState } from 'react';
import BranchZoneFormModal from './BranchZoneFormModal';
import BranchShiftFormModal from './BranchShiftFormModal';
import toast from 'react-hot-toast';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import apis from '@/apis';
import BranchShiftFilter from './BranchShiftFilter';
import BranchShiftGrid from './BranchShiftGrid';
import BranchZoneFilter from './BranchZoneFilter';
import BranchZoneGrid from './BranchZoneGrid';
import { Calendar, Layers } from 'lucide-react';
import type { BranchResponse, ShiftCreateForm, ZoneCreateForm } from '@/types/common.types';
import type { ActiveStatus, BranchLevel } from '@/types/enumerate.types';
import Modal from '@/components/common/Modal';
import { useTranslation } from 'react-i18next';
import CommonForm, { type FormFieldConfig } from '@/components/common/CommonForm';
import { CODE_PATTERN } from '@/utils/validate';
import useForm, { useFormModalGuard } from '@/hooks/useForm';

type BranchForm = {
  code: string;
  name: string;
  level: BranchLevel;
  locationId: string | null;
  status: ActiveStatus;
};

type BranchDetailsModalProps = {
  open: boolean;
  branch: BranchResponse | null;
  saveButtonDisabled: boolean;
  onClose: () => void;
  onSubmit: (formData: BranchForm) => void;
};

const BRANCH_DETAILS_FORM_GUARD_ID = 'branch-details-form-guard';

const BranchDetailsModal: React.FC<BranchDetailsModalProps> = ({
  open,
  branch,
  saveButtonDisabled,
  onClose,
  onSubmit,
}) => {
  const { t } = useTranslation();
  const queryClient = useQueryClient();
  const isEditMode = Boolean(branch);

  // Sub-resource Modal states (for creating/editing shifts or zones inside branch config)
  const [isSubModalOpen, setIsSubModalOpen] = useState<'shift' | 'zone' | null>(null);
  const [editingSubResource, setEditingSubResource] = useState<any>(null);

  // Local filter states for Branch Shift tab
  const [shiftPage, setShiftPage] = useState(0);
  const [shiftSize, setShiftSize] = useState(5);
  const [shiftFilterCode, setShiftFilterCode] = useState('');
  const [shiftFilterName, setShiftFilterName] = useState('');
  const [shiftFilterShiftType, setShiftFilterShiftType] = useState('');
  const [shiftFilterStatus, setShiftFilterStatus] = useState('');

  // Local filter states for Branch Zone tab
  const [zonePage, setZonePage] = useState(0);
  const [zoneSize, setZoneSize] = useState(5);
  const [zoneFilterCode, setZoneFilterCode] = useState('');
  const [zoneFilterName, setZoneFilterName] = useState('');
  const [zoneFilterStatus, setZoneFilterStatus] = useState('');

  // Fetch Locations for dropdown
  const { data: locationsRes } = useQuery({
    queryKey: ['locationsAll'],
    queryFn: () => apis.common.getAllLocationsWithFilter({}, { page: 0, size: 100 }),
    enabled: open,
  });

  const locationsResData = locationsRes?.data?.data;
  const locations = useMemo(() => locationsResData?.content || [], [locationsResData]);

  const initialValues = useMemo<BranchForm>(
    () => ({
      code: branch?.code || '',
      name: branch?.name || '',
      level: branch?.level || 'BRA',
      locationId: branch?.locationId ? String(branch.locationId) : '',
      status: branch?.status || 'A',
    }),
    [branch]
  );

  const form = useForm<BranchForm>({
    initialValues,
    normalize: (v) => ({
      code: v.code.trim().toUpperCase(),
      name: v.name.trim(),
      level: v.level,
      locationId: v.locationId ? String(v.locationId) : '',
      status: v.status || 'A',
    }),
    onSubmit,
  });

  const modalGuard = useFormModalGuard({
    form,
    guardId: BRANCH_DETAILS_FORM_GUARD_ID,
    onClose,
  });

  const fields = useMemo<FormFieldConfig<BranchForm>[]>(
    () => [
      {
        name: 'code',
        label: t('admin.branch.codeLabel'),
        placeholder: t('admin.branch.codePlaceholder') || '',
        disabled: isEditMode,
        clearable: true,
        colSpan: 2,
        transform: (v) => String(v).toUpperCase().replace(/\s+/g, '_'),
        rules: [
          { rule: 'REQUIRED' },
          { rule: 'NOT_EMPTY' },
          { rule: 'MAX_LENGTH', value: 50 },
          { rule: 'PATTERN', value: CODE_PATTERN },
        ],
      },
      {
        name: 'name',
        label: t('admin.branch.nameLabel'),
        placeholder: t('admin.branch.namePlaceholder') || '',
        clearable: true,
        colSpan: 2,
        rules: [{ rule: 'REQUIRED' }, { rule: 'NOT_EMPTY' }, { rule: 'MAX_LENGTH', value: 150 }],
      },
      {
        type: 'select',
        name: 'locationId',
        label: t('admin.branch.locationLabel'),
        placeholder: t('admin.branch.locationSelectPlaceholder'),
        colSpan: 1,
        options: locations
          .filter((l) => l.id && l.nameVn)
          .map((l) => ({
            value: String(l.id || ''),
            label: l.nameVn || 'Unknown Location',
          })),
      },
      {
        type: 'select',
        name: 'level',
        label: t('admin.branch.levelLabel'),
        colSpan: 1,
        options: [
          { value: 'HQT', label: t('admin.branch.levelOption.HQT') },
          { value: 'REG', label: t('admin.branch.levelOption.REG') },
          { value: 'BRA', label: t('admin.branch.levelOption.BRA') },
          { value: 'DEP', label: t('admin.branch.levelOption.DEP') },
        ],
        rules: [{ rule: 'REQUIRED' }],
      },
      {
        type: 'select',
        name: 'status',
        label: t('admin.branch.statusLabel'),
        colSpan: 2,
        options: [
          { value: 'A', label: t('common.status.active') },
          { value: 'D', label: t('common.status.inactive') },
        ],
        rules: [{ rule: 'REQUIRED' }],
        hidden: !branch && !isEditMode,
      },
    ],
    [branch, isEditMode, locations, t]
  );

  // Fetch branch shifts (sub-resource)
  const { data: shiftsRes, isLoading: isShiftsLoading } = useQuery({
    queryKey: [
      'branchShifts',
      branch?.id,
      shiftPage,
      shiftSize,
      shiftFilterCode,
      shiftFilterName,
      shiftFilterShiftType,
      shiftFilterStatus,
    ],
    queryFn: () =>
      apis.common.getAllShiftsWithFilter(
        {
          branchId: branch?.id,
          code: shiftFilterCode || undefined,
          name: shiftFilterName || undefined,
          shiftType: shiftFilterShiftType || undefined,
          status: shiftFilterStatus || undefined,
        },
        { page: shiftPage, size: shiftSize, sort: ['createdAt,desc'] }
      ),
    enabled: !!branch?.id,
  });
  const shiftsResData = shiftsRes?.data?.data;
  const branchShifts = shiftsResData?.content || [];
  const shiftPageData = {
    totalPages: shiftsResData?.totalPages || 1,
    totalElements: shiftsResData?.totalElements || 0,
  };

  // Fetch branch zones (sub-resource)
  const { data: zonesRes, isLoading: isZonesLoading } = useQuery({
    queryKey: [
      'branchZones',
      branch?.id,
      zonePage,
      zoneSize,
      zoneFilterCode,
      zoneFilterName,
      zoneFilterStatus,
    ],
    queryFn: () =>
      apis.common.getAllZonesWithFilter(
        {
          branchId: branch?.id,
          code: zoneFilterCode || undefined,
          name: zoneFilterName || undefined,
          status: zoneFilterStatus || undefined,
        },
        { page: zonePage, size: zoneSize, sort: ['createdAt,desc'] }
      ),
    enabled: !!branch?.id,
  });
  const zonesResData = zonesRes?.data?.data;
  const branchZones = zonesResData?.content || [];
  const zonePageData = {
    totalPages: zonesResData?.totalPages || 1,
    totalElements: zonesResData?.totalElements || 0,
  };

  // Shift Sub-resource Mutations
  const createShiftMutation = useMutation({
    mutationFn: (payload: ShiftCreateForm) => apis.common.createShift(payload),
    onSuccess: () => {
      toast.success(t('admin.branch.shift.createSuccess'));
      queryClient.invalidateQueries({ queryKey: ['branchShifts', branch?.id] });
      setIsSubModalOpen(null);
    },
    onError: (err: any) => {
      const errorMsg = err?.error?.message || err.message || t('admin.branch.shift.createError');
      toast.error(`${t('common.operationFailed')}: ${errorMsg}`);
    },
  });

  const updateShiftMutation = useMutation({
    mutationFn: ({ id, payload }: { id: string; payload: any }) =>
      apis.common.updateShift(id, payload),
    onSuccess: () => {
      toast.success(t('admin.branch.shift.updateSuccess'));
      queryClient.invalidateQueries({ queryKey: ['branchShifts', branch?.id] });
      setIsSubModalOpen(null);
    },
    onError: (err: any) => {
      const errorMsg = err?.error?.message || err.message || t('admin.branch.shift.updateError');
      toast.error(`${t('common.operationFailed')}: ${errorMsg}`);
    },
  });

  const deleteShiftMutation = useMutation({
    mutationFn: (shiftId: string) => apis.common.deleteShift(shiftId),
    onSuccess: () => {
      toast.success(t('admin.branch.shift.deleteSuccess'));
      queryClient.invalidateQueries({ queryKey: ['branchShifts', branch?.id] });
    },
    onError: (err: any) => {
      const errorMsg = err?.error?.message || err.message || t('admin.branch.shift.deleteError');
      toast.error(`${t('common.operationFailed')}: ${errorMsg}`);
    },
  });

  // Zone Sub-resource Mutations
  const createZoneMutation = useMutation({
    mutationFn: (payload: ZoneCreateForm) => apis.common.createZone(payload),
    onSuccess: () => {
      toast.success(t('admin.branch.zone.createSuccess'));
      queryClient.invalidateQueries({ queryKey: ['branchZones', branch?.id] });
      setIsSubModalOpen(null);
    },
    onError: (err: any) => {
      const errorMsg = err?.error?.message || err.message || t('admin.branch.zone.createError');
      toast.error(`${t('common.operationFailed')}: ${errorMsg}`);
    },
  });

  const updateZoneMutation = useMutation({
    mutationFn: ({ id, payload }: { id: string; payload: any }) =>
      apis.common.updateZone(id, payload),
    onSuccess: () => {
      toast.success(t('admin.branch.zone.updateSuccess'));
      queryClient.invalidateQueries({ queryKey: ['branchZones', branch?.id] });
      setIsSubModalOpen(null);
    },
    onError: (err: any) => {
      const errorMsg = err?.error?.message || err.message || t('admin.branch.zone.updateError');
      toast.error(`${t('common.operationFailed')}: ${errorMsg}`);
    },
  });

  const deleteZoneMutation = useMutation({
    mutationFn: (zoneId: string) => apis.common.deleteZone(zoneId),
    onSuccess: () => {
      toast.success(t('admin.branch.zone.deleteSuccess'));
      queryClient.invalidateQueries({ queryKey: ['branchZones', branch?.id] });
    },
    onError: (err: any) => {
      const errorMsg = err?.error?.message || err.message || t('admin.branch.zone.deleteError');
      toast.error(`${t('common.operationFailed')}: ${errorMsg}`);
    },
  });

  const branchLevelName = useMemo(() => {
    switch (branch?.level) {
      case 'BRA':
        return t('admin.branch.level.BRA');
      case 'DEP':
        return t('admin.branch.level.DEP');
      case 'HQT':
        return t('admin.branch.level.HQT');
      case 'REG':
        return t('admin.branch.level.REG');
      default:
        return t('admin.branch.level.unknown');
    }
  }, [branch, t]);

  useEffect(() => {
    (function () {
      setShiftPage(0);
      setShiftFilterCode('');
      setShiftFilterName('');
      setShiftFilterShiftType('');
      setShiftFilterStatus('');

      setZonePage(0);
      setZoneFilterCode('');
      setZoneFilterName('');
      setZoneFilterStatus('');
    })();
  }, [branch]);

  return (
    <>
      <Modal
        isOpen={open}
        title={
          branch
            ? t('admin.branch.modalUpdateTitle', {
                level: branchLevelName,
                code: form.values.code,
              })
            : t('admin.branch.modalCreateTitle')
        }
        size="xl"
        closeOnOverlayClick={false}
        isSubmitDisabled={saveButtonDisabled}
        multipleTabs
        tabItems={[
          {
            id: 'shifts',
            name: t('admin.branch.tabShifts', { count: shiftPageData.totalElements }),
            icon: <Calendar size={14} />,
            show: isEditMode && form.values.level === 'BRA',
            component: (
              <div>
                <div className="d-flex justify-content-between align-items-center mb-3">
                  <span className="fw-semibold">{t('admin.branch.shiftsTitle')}</span>
                  <button
                    type="button"
                    onClick={() => {
                      setEditingSubResource(null);
                      setIsSubModalOpen('shift');
                    }}
                    className="btn btn-primary btn-sm"
                  >
                    {t('admin.branch.shift.addNew')}
                  </button>
                </div>

                {/* Search filters for Shifts */}
                <BranchShiftFilter
                  onSubmit={(filterForm) => {
                    setShiftFilterCode(filterForm.shiftCode);
                    setShiftFilterName(filterForm.shiftName);
                    setShiftFilterShiftType(filterForm.shiftType);
                    setShiftFilterStatus(filterForm.shiftStatus);
                    setShiftPage(0);
                  }}
                />

                <BranchShiftGrid
                  isLoading={isShiftsLoading}
                  data={{
                    shifts: branchShifts,
                    pagination: {
                      show: shiftPageData.totalElements > 0,
                      page: shiftPage,
                      size: shiftSize,
                      totalPages: shiftPageData.totalPages,
                      totalElements: shiftPageData.totalElements,
                      setPage: setShiftPage,
                      setSize: setShiftSize,
                    },
                  }}
                  deleteButtonDisabled={deleteShiftMutation.isPending}
                  onEdit={(shift) => {
                    setEditingSubResource(shift);
                    setIsSubModalOpen('shift');
                  }}
                  onDelete={(shiftId) => deleteShiftMutation.mutate(shiftId)}
                />
              </div>
            ),
          },
          {
            id: 'zones',
            name: t('admin.branch.tabZones', { count: zonePageData.totalElements }),
            icon: <Layers size={14} />,
            show: isEditMode && form.values.level === 'BRA',
            component: (
              <div>
                <div className="d-flex justify-content-between align-items-center mb-3">
                  <span className="fw-semibold">{t('admin.branch.zonesTitle')}</span>
                  <button
                    type="button"
                    onClick={() => {
                      setEditingSubResource(null);
                      setIsSubModalOpen('zone');
                    }}
                    className="btn btn-primary btn-sm"
                  >
                    {t('admin.branch.zone.addNew')}
                  </button>
                </div>

                {/* Search filters for Zones */}
                <BranchZoneFilter
                  onSubmit={(filterForm) => {
                    setZoneFilterCode(filterForm.zoneCode);
                    setZoneFilterName(filterForm.zoneName);
                    setZoneFilterStatus(filterForm.zoneStatus);
                    setZonePage(0);
                  }}
                />

                <BranchZoneGrid
                  isLoading={isZonesLoading}
                  data={{
                    zones: branchZones,
                    pagination: {
                      show: zonePageData.totalElements > 0,
                      page: zonePage,
                      size: zoneSize,
                      totalPages: zonePageData.totalPages,
                      totalElements: zonePageData.totalElements,
                      setPage: setZonePage,
                      setSize: setZoneSize,
                    },
                  }}
                  deleteButtonDisabled={deleteZoneMutation.isPending}
                  onEdit={(zone) => {
                    setEditingSubResource(zone);
                    setIsSubModalOpen('zone');
                  }}
                  onDelete={(zoneId) => deleteZoneMutation.mutate(zoneId)}
                />
              </div>
            ),
          },
        ]}
        {...modalGuard}
      >
        <CommonForm<BranchForm> id="branchDetailsModalId" form={form} columns={2} fields={fields} />
      </Modal>

      {form.values.level === 'BRA' && (
        <>
          {/* Sub-modal for creating/editing Branch Shifts */}
          <BranchShiftFormModal
            open={isSubModalOpen === 'shift'}
            shift={editingSubResource}
            isPending={createShiftMutation.isPending || updateShiftMutation.isPending}
            onClose={() => setIsSubModalOpen(null)}
            onSubmit={(formData) => {
              const payload: any = {
                code: formData.shiftCode,
                name: formData.shiftName,
                startTime:
                  formData.startTime.length === 5 ? `${formData.startTime}:00` : formData.startTime,
                endTime:
                  formData.endTime.length === 5 ? `${formData.endTime}:00` : formData.endTime,
                durationHours: Number(formData.durationHours),
                shiftType: formData.shiftType,
                breakMinutes: Number(formData.breakMinutes),
                colorCode: formData.colorCode,
                status: formData.shiftStatus,
                branchId: branch?.id || '',
              };

              if (editingSubResource) {
                delete payload['code'];
                updateShiftMutation.mutate({ id: editingSubResource.id, payload });
              } else {
                delete payload['status'];
                createShiftMutation.mutate(payload);
              }
            }}
          />

          {/* Sub-modal for creating/editing Branch Zones */}
          {form.values.level === 'BRA' && (
            <BranchZoneFormModal
              open={isSubModalOpen === 'zone'}
              zone={editingSubResource}
              isPending={createZoneMutation.isPending || updateZoneMutation.isPending}
              onClose={() => setIsSubModalOpen(null)}
              onSubmit={(formData) => {
                const payload: any = {
                  code: formData.zoneCode,
                  name: formData.zoneName,
                  capacity: Number(formData.zoneCapacity),
                  description: formData.zoneDescription,
                  status: formData.zoneStatus,
                  branchId: branch?.id || '',
                };

                if (editingSubResource) {
                  delete payload.code;
                  updateZoneMutation.mutate({ id: editingSubResource.id, payload });
                } else {
                  delete payload.status;
                  createZoneMutation.mutate(payload);
                }
              }}
            />
          )}
        </>
      )}
    </>
  );
};

export default BranchDetailsModal;
