import React, { useEffect, useMemo } from 'react';
import type { StaffCreateForm, StaffResponse } from '@/types/staff.types';
import apis from '@/apis';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import { useTranslation } from 'react-i18next';
import type { ActiveStatus, Gender } from '@/types/enumerate.types';
import Modal from '@/components/common/Modal';
import StaffContractsGrid from './StaffContractsGrid';
import StaffAccountTab from './StaffAccountTab';
import useForm, { useFormModalGuard } from '@/hooks/useForm';
import type { Nullable } from '@/types/generic.type';
import CommonForm, { type FormFieldConfig } from '@/components/common/CommonForm';

// type ModalTab = 'general' | 'contracts' | 'account';

type StaffDetailsModalProps = {
  open: boolean;
  staff: StaffResponse | null;
  onClose: () => void;
  onSubmitSuccess?: () => void;
};

interface StaffForm {
  code?: string;
  fullName: string;
  fullNameNormalized: string;
  email: string;
  phone: string;
  gender: Gender | '';
  dateOfBirth: string;
  address: string;
  positionId?: Nullable<string>;
  branchId?: Nullable<string>;
  status?: ActiveStatus;
}

const STAFF_DETAILS_MODAL_GUARD_ID = 'staff-details-modal-guard';

const StaffDetailsModal: React.FC<StaffDetailsModalProps> = ({
  open,
  staff,
  onClose,
  onSubmitSuccess = () => {},
}) => {
  const queryClient = useQueryClient();
  const { t } = useTranslation();

  // Fetch Staff Details
  const { data: staffDetailsRes, refetch: refetchStaffDetails } = useQuery({
    queryKey: ['staffDetailsById', staff?.id],
    queryFn: () => staff && apis.common.getStaffById(staff.id),
    enabled: staff != null,
  });
  const staffDetails = staffDetailsRes?.data.data ?? null;

  // Fetch Branches for dropdown
  const { data: branchesRes } = useQuery({
    queryKey: ['activeBranchesAllForStaff'],
    queryFn: () =>
      apis.common.getAllBranchesWithFilter({ level: 'BRA', status: 'A' }, { page: 0, size: 1000 }),
  });
  const branches = useMemo(() => branchesRes?.data?.data?.content || [], [branchesRes]);

  // Fetch Positions for dropdown
  const { data: positionsRes } = useQuery({
    queryKey: ['positionsAllForStaff'],
    queryFn: () => apis.common.getAllPositionsWithFilter({}, { page: 0, size: 1000 }),
  });
  const positions = useMemo(() => positionsRes?.data?.data?.content || [], [positionsRes]);

  // Fetch contracts of editing staff
  // const { data: contractsRes, refetch: refetchContracts } = useQuery({
  //   queryKey: ['staffContractsById', staff?.id],
  //   queryFn: () => apis.common.getStaffContracts(staff?.id || ''),
  //   enabled: !!staff?.id && activeModalTab === 'contracts',
  // });
  // const contracts = contractsRes?.data?.data?.content || [];

  // Staff Mutations
  const createMutation = useMutation({
    mutationFn: (data: StaffCreateForm) => apis.common.createStaff(data),
    onSuccess: () => {
      toast.success(t('admin.staff.createSuccess'));
      queryClient.invalidateQueries({ queryKey: ['adminStaffsList'] });
      if (onSubmitSuccess) onSubmitSuccess();
      onClose();
    },
    onError: (err: any) => {
      const errorMsg = err?.error?.message || err.message || t('admin.staff.createError');
      toast.error(`${t('common.operationFailed')}: ${errorMsg}`);
    },
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, payload }: { id: string; payload: any }) =>
      apis.common.updateStaff(id, payload),
    onSuccess: () => {
      toast.success(t('admin.staff.updateSuccess'));
      queryClient.invalidateQueries({ queryKey: ['adminStaffsList'] });
      if (onSubmitSuccess) onSubmitSuccess();
      onClose();
    },
    onError: (err: any) => {
      const errorMsg = err?.error?.message || err.message || t('admin.staff.updateError');
      toast.error(`${t('common.operationFailed')}: ${errorMsg}`);
    },
  });

  const initialValues = useMemo<StaffForm>(
    () => ({
      code: staffDetails?.code || '',
      fullName: staffDetails?.fullName || '',
      fullNameNormalized: staffDetails?.fullNameNormalized || '',
      email: staffDetails?.email || '',
      phone: staffDetails?.phone || '',
      gender: staffDetails?.gender || '',
      dateOfBirth: staffDetails?.dateOfBirth || '',
      address: staffDetails?.address || '',
      positionId: staffDetails?.position?.id || '',
      branchId: staffDetails?.branch?.id || '',
      status: staffDetails?.status,
    }),
    [staffDetails]
  );

  const handleSubmit = (formData: StaffForm) => {
    const {
      fullName,
      fullNameNormalized,
      email,
      phone,
      gender,
      dateOfBirth,
      address,
      branchId,
      positionId,
      status,
    } = formData;
    if (!fullName || !email) {
      toast.error(t('admin.staff.account.validationError'));
      return;
    }

    if (!branchId) {
      toast.error(t('admin.staff.branchSelectPlaceholder'));
      return;
    }

    const payload = {
      fullName,
      fullNameNormalized,
      email,
      phone,
      gender,
      dateOfBirth,
      address,
      positionId: positionId || null,
      status: status,
      branchId,
    };

    if (staffDetails) {
      updateMutation.mutate({ id: staffDetails.id, payload });
    } else {
      delete payload.status; // Remove status when creating new staff
      createMutation.mutate(payload);
    }
  };

  const form = useForm<StaffForm>({
    initialValues,
    normalize: (values) => ({
      ...values,
      code: values.code?.trim(),
      fullName: values.fullName.trim(),
      fullNameNormalized: values.fullNameNormalized.trim(),
    }),
    onSubmit: handleSubmit,
  });

  const modalGuard = useFormModalGuard({
    form,
    guardId: STAFF_DETAILS_MODAL_GUARD_ID,
    onClose,
  });

  const isCreateMode = useMemo(() => !staff || !staffDetails, [staff, staffDetails]);
  const fields = useMemo<FormFieldConfig<StaffForm>[]>(
    () => [
      {
        name: 'code',
        label: t('admin.staff.code'),
        placeholder: t('admin.staff.codePlaceholder') || '',
        hint: t('admin.staff.codeHint') || '',
        clearable: true,
        colSpan: 2,
        disabled: !isCreateMode,
        hidden: isCreateMode,
        rules: [{ rule: 'REQUIRED' }, { rule: 'NOT_EMPTY' }],
      },
      {
        name: 'fullName',
        label: t('admin.staff.fullNameLabel'),
        placeholder: t('admin.staff.fullNamePlaceholderForm') || '',
        clearable: true,
        colSpan: 1,
        rules: [{ rule: 'REQUIRED' }, { rule: 'NOT_EMPTY' }, { rule: 'MAX_LENGTH', value: 100 }],
      },
      {
        name: 'fullNameNormalized',
        label: t('admin.staff.fullNameNormalizedLabel'),
        placeholder: t('admin.staff.fullNameNormalizedPlaceholder') || '',
        clearable: true,
        colSpan: 1,
        transform: (fullNameNormalized) => String(fullNameNormalized).toUpperCase(),
        rules: [
          { rule: 'REQUIRED' },
          { rule: 'NOT_EMPTY' },
          { rule: 'MAX_LENGTH', value: 100 },
          { rule: 'PATTERN', value: /^[A-Z]+( [A-Z]+)*$/ },
        ],
      },
      {
        name: 'email',
        label: t('common.table.email'),
        placeholder: t('admin.staff.emailPlaceholderForm') || '',
        clearable: true,
        colSpan: 1,
        rules: [{ rule: 'REQUIRED' }, { rule: 'NOT_EMPTY' }, { rule: 'EMAIL' }],
      },
      {
        name: 'phone',
        label: t('admin.staff.phoneLabel'),
        placeholder: t('admin.staff.phonePlaceholderForm') || '',
        clearable: true,
        colSpan: 1,
        rules: [{ rule: 'REQUIRED' }, { rule: 'NOT_EMPTY' }, { rule: 'PHONE' }],
      },
      {
        name: 'gender',
        type: 'select',
        label: t('admin.staff.genderLabel'),
        placeholder: t('admin.staff.genderSelectPlaceholder') || '',
        clearable: true,
        colSpan: 1,
        options: [
          // { value: '', label: t('admin.staff.genderSelectPlaceholder') },
          { value: 'M', label: t('admin.staff.genderOption.MALE') },
          { value: 'F', label: t('admin.staff.genderOption.FEMALE') },
          { value: 'O', label: t('admin.staff.genderOption.OTHER') },
        ],
        rules: [{ rule: 'REQUIRED' }],
      },
      {
        name: 'dateOfBirth',
        type: 'date',
        label: t('admin.staff.dateOfBirthLabel'),
        colSpan: 1,
        rules: [{ rule: 'REQUIRED' }],
      },
      {
        name: 'address',
        label: t('admin.staff.addressLabel'),
        placeholder: t('admin.staff.addressPlaceholder') || '',
        clearable: true,
        colSpan: 2,
        rules: [{ rule: 'REQUIRED' }, { rule: 'NOT_EMPTY' }, { rule: 'MAX_LENGTH', value: 200 }],
      },
      {
        name: 'branchId',
        type: 'select',
        label: t('admin.staff.branchLabel'),
        placeholder: t('admin.staff.branchSelectPlaceholder') || '',
        colSpan: 2,
        options: branches.map((b) => ({ value: b.id, label: `${b.name} (${b.code})` })),
      },
      {
        name: 'positionId',
        type: 'select',
        label: t('admin.staff.positionLabel'),
        placeholder: t('admin.staff.positionSelectPlaceholder') || '',
        colSpan: 2,
        options: positions
          .filter((pos) => !!pos.id || !pos.name || !pos.code)
          .map((pos) => ({ value: pos.id || '', label: `${pos.name} (${pos.code})` })),
      },
      {
        name: 'status',
        type: 'select',
        label: t('admin.staff.statusLabel'),
        colSpan: 2,
        options: [
          { value: 'A', label: t('common.status.active') },
          { value: 'D', label: t('common.status.inactive') },
        ],
        rules: [{ rule: 'REQUIRED' }],
        hidden: isCreateMode,
      },
    ],
    [branches, positions, isCreateMode, t]
  );

  useEffect(() => {
    (function () {
      if (!staff) {
        queryClient.removeQueries({
          queryKey: ['staffDetailsById', 'staffContractsById', 'staffAccountDetails'],
        });
        return;
      }
    })();

    //eslint-disable-next-line
  }, [staff, staffDetails]);

  return (
    <Modal
      size="xl"
      isOpen={open}
      title={
        staff
          ? t('admin.staff.modalUpdateTitle', { name: staff.fullName })
          : t('admin.staff.modalCreateTitle')
      }
      closeOnOverlayClick={false}
      multipleTabs
      tabItems={[
        {
          id: 'contracts',
          name: t('admin.staff.tabContracts', { count: (staffDetails?.contracts || []).length }),
          component: <StaffContractsGrid staff={staff} />,
          show: !isCreateMode,
        },
        {
          id: 'account',
          name: t('admin.staff.tabAccount'),
          component: (
            <StaffAccountTab
              staffDetails={staffDetails}
              refetchStaffDetails={refetchStaffDetails}
            />
          ),
          show: !isCreateMode,
        },
      ]}
      {...modalGuard}
    >
      <CommonForm<StaffForm> id="staffDetailsModalId" columns={2} form={form} fields={fields} />
    </Modal>
  );
};

export default StaffDetailsModal;
