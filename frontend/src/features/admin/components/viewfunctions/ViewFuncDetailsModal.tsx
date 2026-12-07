import apis from '@/apis';
import { CommonForm, type FormItemConfig } from '@/components/common/CommonForm';
import Modal from '@/components/common/Modal';
import useForm, { useFormModalGuard } from '@/hooks/useForm';
import type {
  PortalResponse,
  ViewFunctionCreateForm,
  ViewFunctionDetails,
  ViewFunctionResponse,
  ViewFunctionUpdateForm,
} from '@/types/auth.types';
import { CODE_PATTERN } from '@/utils/validate';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import React, { useEffect, useMemo, useState } from 'react';
import toast from 'react-hot-toast';
import { useTranslation } from 'react-i18next';

interface ViewFuncFormState {
  code: string;
  nameVi: string;
  nameEn: string;
  titleVi: string;
  titleEn: string;
  routePath: string;
  accessLevel: string;
  status?: string;
  description?: string;
  parentId?: string;
  portalId: string;
  icon?: string;
  sortOrder?: number | string;
  funcType?: string;
}

const ViewFuncDetailsModal: React.FC<{
  isOpen: boolean;
  viewFunction: ViewFunctionResponse | null;
  portals: PortalResponse[];
  onClose: () => void;
}> = ({ isOpen, viewFunction, portals, onClose }) => {
  const queryClient = useQueryClient();
  const { t } = useTranslation();

  // Details state
  const [viewFunctionDetails, setViewFunctionDetails] = useState<ViewFunctionDetails | null>(null);

  // Query all view functions for parent dropdown selection
  const { data: allFunctionsDataRes } = useQuery({
    queryKey: ['allViewFunctionsList'],
    queryFn: () => apis.auth.getAllViewFunctionsWithFilter({}, { page: 0, size: 500 }),
  });
  const allFunctions = useMemo(
    () => allFunctionsDataRes?.data.data?.content || [],
    [allFunctionsDataRes]
  );

  const initialValues = useMemo<ViewFuncFormState>(
    () => ({
      code: viewFunctionDetails?.code || '',
      nameVi: viewFunctionDetails?.nameVi || '',
      nameEn: viewFunctionDetails?.nameEn || '',
      titleVi: viewFunctionDetails?.titleVi || '',
      titleEn: viewFunctionDetails?.titleEn || '',
      routePath: viewFunctionDetails?.routePath || '',
      funcType: viewFunctionDetails?.funcType || 'MENU_ITEM',
      portalId: viewFunctionDetails?.portalId || '',
      parentId: viewFunctionDetails?.parentId || '',
      icon: viewFunctionDetails?.icon || '',
      sortOrder:
        viewFunctionDetails?.sortOrder !== undefined && viewFunctionDetails?.sortOrder !== null
          ? viewFunctionDetails?.sortOrder
          : '',
      accessLevel: viewFunctionDetails?.accessLevel || 'P0',
      status: viewFunctionDetails?.status || 'A',
      description: viewFunctionDetails?.description || '',
    }),
    [viewFunctionDetails]
  );

  const form = useForm<ViewFuncFormState>({
    initialValues,
    onSubmit: (formData) => {
      const payload: ViewFunctionCreateForm & ViewFunctionUpdateForm = {
        ...formData,
        titleVi: formData.titleVi || undefined,
        titleEn: formData.titleEn || undefined,
        routePath: formData.routePath || undefined,
        portalId: formData.portalId || undefined,
        parentId: formData.parentId || undefined,
        icon: formData.icon || undefined,
        sortOrder: formData.sortOrder !== '' ? Number(formData.sortOrder) : undefined,
        description: formData.description || undefined,
      };

      if (viewFunction && viewFunction.id) {
        updateMutation.mutate({ id: viewFunction.id, formData: payload });
      } else {
        delete payload.status;
        createMutation.mutate(payload);
      }
    },
  });

  const modalGuard = useFormModalGuard<ViewFuncFormState>({
    guardId: 'view-function-details-guard',
    form,
    onClose,
  });

  const fields = useMemo<FormItemConfig<ViewFuncFormState>[]>(
    () => [
      {
        name: 'code',
        label: t('admin.viewFunction.codeLabel'),
        placeholder: t('admin.viewFunction.codePlaceholder', 'VD: ADMIN_USERS'),
        transform: (code) => String(code).toUpperCase().replace(/\s+/g, '_'),
        rules: [{ rule: 'PATTERN', value: CODE_PATTERN }],
        readOnly: !!viewFunction,
        required: true,
      },
      {
        type: 'select',
        name: 'funcType',
        label: t('admin.viewFunction.funcTypeLabel', 'Loại Chức Năng'),
        required: true,
        options: [
          { value: 'MENU_ITEM', label: 'MENU_ITEM (Mục menu lá)' },
          { value: 'MENU_GROUP', label: 'MENU_GROUP (Nhóm menu)' },
        ],
      },
      {
        type: 'select',
        name: 'portalId',
        label: t('admin.viewFunction.portalIdLabel', 'Cổng chức năng'),
        options: [...portals.map((p) => ({ value: p.id, label: `${p.nameVi} (${p.code})` }))],
        required: true,
      },
      {
        type: 'select',
        name: 'parentId',
        label: t('admin.viewFunction.parentLabel', 'Chức Năng Cha (Parent)'),
        placeholder: t('admin.viewFunction.parentPlaceholder', '-- Không có (Root Level) --'),
        options: [
          ...allFunctions
            .filter((item) => item.id !== viewFunction?.id)
            .map((item) => ({
              value: item.id || '',
              label: `${item.nameVi || item.code} (${item.code})`,
            })),
        ],
      },
      {
        name: 'nameVi',
        label: t('admin.viewFunction.nameViLabel', 'Tên bằng Tiếng Việt'),
        placeholder: t('admin.viewFunction.nameViPlaceholder', 'VD: Quản lý nhân viên"'),
        rules: [{ rule: 'NOT_EMPTY' }, { rule: 'MAX_LENGTH', value: 100 }],
        required: true,
      },
      {
        name: 'nameEn',
        label: t('admin.viewFunction.nameEnLabel', 'Tên bằng Tiếng Anh'),
        placeholder: t('admin.viewFunction.nameViPlaceholder', 'VD: Staff Management"'),
        rules: [{ rule: 'NOT_EMPTY' }, { rule: 'MAX_LENGTH', value: 100 }],
        required: true,
      },
      {
        name: 'titleVi',
        label: t('admin.viewFunction.titleViLabel', 'Tiêu Đề Trang Tiếng Việt'),
        placeholder: t('admin.viewFunction.titleViPlaceholder', 'VD: Quản lý Danh sách Nhân viên'),
        rules: [{ rule: 'NOT_EMPTY' }, { rule: 'MAX_LENGTH', value: 200 }],
        required: true,
      },
      {
        name: 'titleEn',
        label: t('admin.viewFunction.titleEnLabel', 'Tiêu Đề Trang Tiếng Anh'),
        placeholder: t('admin.viewFunction.titleEnPlaceholder', 'VD: Staff List Management"'),
        rules: [{ rule: 'NOT_EMPTY' }, { rule: 'MAX_LENGTH', value: 200 }],
        required: true,
      },
      {
        name: 'routePath',
        label: t('admin.viewFunction.routePathLabel', 'Route Path (Chỉ cho MENU_ITEM)'),
        placeholder: t('admin.viewFunction.routePathPlaceholder', 'VD: /admin/users'),
        rules: [{ rule: 'MAX_LENGTH', value: 200 }],
        required: ({ funcType }) => funcType === 'MENU_ITEM',
      },
      {
        name: 'icon',
        label: t('admin.viewFunction.iconLabel', 'Icon (Tên Lucide Icon)'),
        placeholder: t('admin.viewFunction.iconPlaceholder', 'VD: Users, Clock, Shield'),
      },
      {
        name: 'sortOrder',
        label: t('admin.viewFunction.sortOrderLabel', 'Thứ Tự Sắp Xếp (Sort Order)'),
        placeholder: t('admin.viewFunction.sortOrderPlaceholder', 'VD: 1, 2, 3...'),
        required: true,
      },
      {
        type: 'select',
        name: 'accessLevel',
        label: t('admin.viewFunction.accessLevelLabel'),
        options: ['P0', 'P1', 'P2'].map((p) => ({
          value: p,
          label: t(`admin.viewFunction.accessLevel.${p}`),
        })),
        required: true,
      },
      {
        type: 'select',
        name: 'status',
        label: t('admin.viewFunction.statusLabel'),
        options: ['A', 'M', 'D1', 'D2', 'B'].map((s) => ({
          value: s,
          label: t(`admin.viewFunction.status.${s}`),
        })),
        rules: [{ rule: 'NOT_EMPTY' }],
        hidden: !viewFunction,
        colSpan: 2,
        required: true,
      },
      {
        type: 'textarea',
        name: 'description',
        label: t('admin.viewFunction.descriptionLabel'),
        placeholder: t('admin.viewFunction.descriptionPlaceholder'),
        rules: [{ rule: 'MAX_LENGTH', value: 200 }],
        rows: 3,
        colSpan: 2,
      },
    ],
    [t, viewFunction, allFunctions, portals]
  );

  // Mutations
  const createMutation = useMutation({
    mutationFn: (formData: ViewFunctionCreateForm) => apis.auth.createViewFunction(formData),
    onSuccess: () => {
      toast.success(t('admin.viewFunction.createSuccess'));
      queryClient.invalidateQueries({ queryKey: ['viewFunctions'] });
      queryClient.invalidateQueries({ queryKey: ['allViewFunctionsList'] });
      onClose();
    },
    onError: (err: any) => {
      const errMsg = err?.response?.data?.message || err?.message || 'Error creating view function';
      toast.error(`${t('common.operationFailed')}: ${errMsg}`);
    },
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, formData }: { id: string; formData: ViewFunctionUpdateForm }) =>
      apis.auth.updateViewFunction(id, formData),
    onSuccess: () => {
      toast.success(t('admin.viewFunction.updateSuccess'));
      queryClient.invalidateQueries({ queryKey: ['viewFunctions'] });
      queryClient.invalidateQueries({ queryKey: ['allViewFunctionsList'] });
      onClose();
    },
    onError: (err: any) => {
      const errMsg = err?.response?.data?.message || err?.message || 'Error updating view function';
      toast.error(`${t('common.operationFailed')}: ${errMsg}`);
    },
  });

  // Effects
  useEffect(() => {
    function fetchViewFunctionDetails() {
      if (viewFunction && viewFunction.id) {
        apis.auth
          .getViewFunctionById(viewFunction.id)
          .then((response) => {
            setViewFunctionDetails(response.data.data || null);
          })
          .catch((err) => {
            const errMsg =
              err.error?.message ||
              err.response?.data?.error?.message ||
              'Error fetching view function details';
            toast.error(errMsg);
          });
      } else {
        setViewFunctionDetails(null);
      }
    }

    fetchViewFunctionDetails();
  }, [viewFunction]);

  return (
    <Modal
      isOpen={isOpen}
      size="xl"
      title={
        viewFunction
          ? t('admin.viewFunction.modalUpdateTitle', { code: viewFunction?.code || '' })
          : t('admin.viewFunction.modalCreateTitle')
      }
      closeOnOverlayClick={false}
      isSubmitDisabled={createMutation.isPending || updateMutation.isPending}
      isSubmitLoading={createMutation.isPending || updateMutation.isPending}
      {...modalGuard}
    >
      <CommonForm id="viewFunctionDetailsModalId" columns={2} form={form} fields={fields} />
    </Modal>
  );
};

export default ViewFuncDetailsModal;
