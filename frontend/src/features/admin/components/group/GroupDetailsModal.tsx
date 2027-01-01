import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Key, Users, LayoutDashboard } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import type {
  GroupApiPermission,
  GroupDetailsUserInfo,
  GroupResponse,
  GroupViewFuncPermission,
} from '@/types/auth.types.ts';
import { useQuery } from '@tanstack/react-query';
import api from '@/apis';
import type { ActiveStatus } from '@/types/enumerate.types.ts';
import { useAuthStore } from '@/store/useAuthStore';
import Modal from '@/components/common/Modal';
import CommonForm, { type FormItemConfig } from '@/components/common/CommonForm';
import useForm, { useFormModalGuard } from '@/hooks/useForm';
import { CODE_PATTERN } from '@/utils/validate';
import GroupDetailsMembersTab from './GroupDetailsMembersTab';
import GroupDetailsApisTab from './GroupDetailsApisTab';
import GroupDetailsViewFuncTab from './GroupDetailsViewFuncTab';

type GroupForm = {
  code: string;
  name: string;
  description: string;
  status: ActiveStatus;
  fullAccessApi: boolean;
  fullAccessView: boolean;
  enableStaffQueries: boolean;
};

type GroupDetailsModalProps = {
  open: boolean;
  group: GroupResponse | null;
  saveButtonDisabled: boolean;
  onClose: () => void;
  onSubmit: (
    formData: GroupForm & {
      userIds: string[];
      apiPermissionTrees: GroupApiPermission[];
      viewFuncPermissionTrees: GroupViewFuncPermission[];
    }
  ) => void;
};

const GROUP_DETAILS_FORM_GUARD_ID = 'group-details-form-guard';

const GroupDetailsModal: React.FC<GroupDetailsModalProps> = ({
  open,
  group,
  saveButtonDisabled,
  onClose,
  onSubmit,
}) => {
  const { t } = useTranslation();
  const { userInfo } = useAuthStore();
  const isEditMode = Boolean(group);

  // Lookup modal state
  const [isLookupOpen, setIsLookupOpen] = useState(false);

  // Local state cho danh sách thành viên (batch saved khi onSubmit)
  const [addedUsers, setAddedUsers] = useState<GroupDetailsUserInfo[]>([]);
  const [removedUserIds, setRemovedUserIds] = useState<Set<string>>(() => new Set());

  // Local state for permissions tree (batch saved)
  const [apiPermissionTrees, setApiPermissionTrees] = useState<GroupApiPermission[]>([]);
  const [viewFuncPermissionTrees, setViewFuncPermissionTrees] = useState<GroupViewFuncPermission[]>(
    []
  );

  // Fetch group details (contains member users & API permissions tree)
  const { data: groupDetailsRes, isLoading: isGroupDetailsLoading } = useQuery({
    queryKey: ['groupDetails', group?.id],
    queryFn: () => api.auth.getGroupById(group?.id || ''),
    enabled: open && !!group?.id,
  });
  const groupDetails = groupDetailsRes?.data?.data || null;

  const resetExtraState = useCallback(() => {
    const filterPermissionTrees = groupDetails?.permissionTrees
      ? groupDetails.permissionTrees.filter((apiItem) => apiItem.accessLevel === 'P2')
      : [];

    setApiPermissionTrees(filterPermissionTrees);
    setViewFuncPermissionTrees(groupDetails?.viewFuncPermissionTrees || []);
    setAddedUsers([]);
    setRemovedUserIds(new Set());
    setIsLookupOpen(false);
  }, [groupDetails]);

  useEffect(() => {
    (function () {
      if (!open) {
        setApiPermissionTrees([]);
        setViewFuncPermissionTrees([]);
        setAddedUsers([]);
        setRemovedUserIds(new Set());
        setIsLookupOpen(false);
        return;
      }
      resetExtraState();
    })();
  }, [open, resetExtraState]);

  const originalMembers = useMemo<GroupDetailsUserInfo[]>(
    () => groupDetails?.users || [],
    [groupDetails?.users]
  );

  // Danh sách thành viên hiển thị: user mới thêm từ Lookup Modal nằm trên đầu và có cờ isNewlyAdded
  const groupMembers = useMemo<GroupDetailsUserInfo[]>(() => {
    const newlyAdded = addedUsers.map((u) => ({ ...u, isNewlyAdded: true }));
    const remainingOriginal = originalMembers
      .filter((u) => u.id && !removedUserIds.has(u.id))
      .map((u) => ({ ...u, isNewlyAdded: false }));
    return [...newlyAdded, ...remainingOriginal];
  }, [addedUsers, originalMembers, removedUserIds]);

  // Kiểm tra danh sách thành viên hoặc cây phân quyền API / View Function có thay đổi so với gốc hay không
  const isExtraDirty = useMemo(() => {
    if (!isEditMode) return false;
    const originalApis = (groupDetails?.permissionTrees || []).filter(
      (apiItem) => apiItem.accessLevel === 'P2'
    );
    const originalViews = groupDetails?.viewFuncPermissionTrees || [];

    const apiChanged =
      apiPermissionTrees.length !== originalApis.length ||
      apiPermissionTrees.some((item) => {
        const orig = originalApis.find((o) => o.id === item.id);
        return !orig || Boolean(item.mapped) !== Boolean(orig.mapped);
      });

    const viewChanged =
      viewFuncPermissionTrees.length !== originalViews.length ||
      viewFuncPermissionTrees.some((item) => {
        const orig = originalViews.find((o) => o.id === item.id);
        return !orig || Boolean(item.mapped) !== Boolean(orig.mapped);
      });

    const membersChanged = addedUsers.length > 0 || removedUserIds.size > 0;

    return apiChanged || viewChanged || membersChanged;
  }, [
    addedUsers.length,
    apiPermissionTrees,
    groupDetails?.permissionTrees,
    groupDetails?.viewFuncPermissionTrees,
    isEditMode,
    removedUserIds.size,
    viewFuncPermissionTrees,
  ]);

  const initialValues = useMemo<GroupForm>(() => {
    const source = groupDetails || group;
    return {
      code: source?.code || '',
      name: source?.name || '',
      description: groupDetails?.description || '',
      status: (source?.status as ActiveStatus) || 'A',
      fullAccessApi: Boolean(source?.fullAccessApi),
      fullAccessView: Boolean(source?.fullAccessView),
      enableStaffQueries: Boolean(source?.enableStaffQueries),
    };
  }, [group, groupDetails]);

  const form = useForm<GroupForm>({
    initialValues,
    normalize: (v) => ({
      code: v.code.trim().toUpperCase(),
      name: v.name.trim(),
      description: v.description.trim(),
      status: v.status || 'A',
      fullAccessApi: Boolean(v.fullAccessApi),
      fullAccessView: Boolean(v.fullAccessView),
      enableStaffQueries: Boolean(v.enableStaffQueries),
    }),
    onSubmit: (values) => {
      const userIds = groupMembers.map((u) => u.id).filter((id): id is string => Boolean(id));

      onSubmit({
        ...values,
        userIds,
        apiPermissionTrees,
        viewFuncPermissionTrees,
      });
    },
  });

  const modalGuard = useFormModalGuard({
    form,
    guardId: GROUP_DETAILS_FORM_GUARD_ID,
    extraDirty: isExtraDirty,
    onClose: () => {
      setIsLookupOpen(false);
      onClose();
    },
    onResetExtra: () => {
      resetExtraState();
    },
  });

  // Reset form khi modal đóng từ bên ngoài (VD: sau khi create/update mutation thành công)
  const resetFormRef = React.useRef(form.reset);
  useEffect(() => {
    resetFormRef.current = form.reset;
  }, [form.reset]);

  useEffect(() => {
    if (!open) {
      resetFormRef.current();
    }
  }, [open]);

  const fields = useMemo<FormItemConfig<GroupForm>[]>(
    () => [
      {
        name: 'code',
        label: t('admin.group.codeLabel'),
        placeholder: t('admin.group.codePlaceholder'),
        disabled: isEditMode,
        clearable: true,
        transform: (v) => String(v).toUpperCase().replace(/\s+/g, '_'),
        rules: [
          { rule: 'REQUIRED' },
          { rule: 'NOT_EMPTY' },
          { rule: 'MAX_LENGTH', value: 100 },
          { rule: 'PATTERN', value: CODE_PATTERN },
        ],
      },
      {
        name: 'name',
        label: t('admin.group.nameLabel'),
        placeholder: t('admin.group.namePlaceholder'),
        clearable: true,
        rules: [{ rule: 'REQUIRED' }, { rule: 'NOT_EMPTY' }, { rule: 'MAX_LENGTH', value: 255 }],
      },
      {
        type: 'textarea',
        name: 'description',
        label: t('admin.group.descriptionLabel'),
        placeholder: t('admin.group.descriptionPlaceholder'),
        rows: 3,
        clearable: true,
        rules: [{ rule: 'MAX_LENGTH', value: 1000 }],
      },
      {
        type: 'select',
        name: 'status',
        label: t('common.table.status'),
        options: [
          { value: 'A', label: t('common.status.active') },
          { value: 'D', label: t('common.status.inactive') },
        ],
        rules: [{ rule: 'REQUIRED' }],
        hidden: !isEditMode,
      },
      {
        kind: 'group',
        label: t('admin.group.permissionFieldsGroupLabel'),
        fields: [
          {
            type: 'checkbox',
            name: 'fullAccessApi',
            label: t('admin.group.fullAccessApiLabel'),
            defaultValue: false,
            className: 'mb-2',
          },
          {
            type: 'checkbox',
            name: 'fullAccessView',
            label: t('admin.group.fullAccessViewLabel'),
            defaultValue: false,
            className: 'mb-2',
          },
          {
            type: 'checkbox',
            name: 'enableStaffQueries',
            label: t('admin.group.enableStaffQueriesLabel'),
            defaultValue: false,
            className: 'mb-0',
          },
        ],
      },
    ],
    [isEditMode, t]
  );

  const handleAddUsers = useCallback(
    (selectedUsers: GroupDetailsUserInfo[]) => {
      if (!selectedUsers || selectedUsers.length === 0) return;

      const currentMemberIds = new Set(
        groupMembers.map((m) => m.id).filter((id): id is string => Boolean(id))
      );

      const newUsersToAdd = selectedUsers
        .filter((u) => u.id && !currentMemberIds.has(u.id))
        .map((u) => ({ ...u, isNewlyAdded: true }));

      if (newUsersToAdd.length === 0) return;

      // Đặt các user vừa chọn từ Lookup Modal lên đầu danh sách mới thêm
      setAddedUsers((prev) => [...newUsersToAdd, ...prev]);
    },
    [groupMembers]
  );

  const handleRemoveUser = useCallback(
    (userId: string) => {
      if (!userId) return;

      setAddedUsers((prev) => prev.filter((u) => u.id !== userId));

      if (originalMembers.some((u) => u.id === userId)) {
        setRemovedUserIds((prev) => {
          const next = new Set(prev);
          next.add(userId);
          return next;
        });
      }
    },
    [originalMembers]
  );

  return (
    <Modal
      isOpen={open}
      title={
        group
          ? t('admin.group.modalUpdateTitle', {
              code: form.values.code || group.code,
              name: form.values.name || group.name,
            })
          : t('admin.group.modalCreateTitle')
      }
      size="xl"
      hideFooter={false}
      closeOnOverlayClick={false}
      isSubmitDisabled={saveButtonDisabled}
      isSubmitLoading={saveButtonDisabled}
      submitText={t('common.action.save')}
      multipleTabs={isEditMode}
      tabItems={[
        {
          show: isEditMode,
          id: 'users',
          name: t('admin.group.tabMembers', { count: groupMembers.length }),
          title: t('admin.group.membersTitle'),
          description: t('admin.group.membersDescription'),
          icon: <Users size={14} />,
          component: (
            <GroupDetailsMembersTab
              isLookupOpen={isLookupOpen}
              setIsLookupOpen={setIsLookupOpen}
              onAddUsers={handleAddUsers}
              onRemoveUser={handleRemoveUser}
              userInfo={userInfo}
              groupMembers={groupMembers}
              loading={isGroupDetailsLoading}
            />
          ),
        },
        {
          show: isEditMode,
          id: 'apis',
          name: t('admin.group.tabApis'),
          title: t('admin.group.rbacTitle'),
          description: t('admin.group.rbacDescription'),
          icon: <Key size={14} />,
          component: (
            <GroupDetailsApisTab
              permissionTrees={apiPermissionTrees}
              handleTogglePermission={(apiIds: string[], isCurrentlyMapped: boolean) => {
                if (!group || apiIds.length === 0) return;
                setApiPermissionTrees((prev) =>
                  prev.map((item) => {
                    if (apiIds.includes(item.id)) {
                      return {
                        ...item,
                        mapped: !isCurrentlyMapped,
                      };
                    }
                    return item;
                  })
                );
              }}
            />
          ),
        },
        {
          show: isEditMode,
          id: 'views',
          name: t('admin.group.tabViews'),
          title: t('admin.group.viewRbacTitle'),
          description: t('admin.group.viewRbacDescription'),
          icon: <LayoutDashboard size={14} />,
          component: (
            <GroupDetailsViewFuncTab
              permissionTrees={viewFuncPermissionTrees}
              togglePermission={(funcIds: string[], isCurrentlyMapped: boolean) => {
                setViewFuncPermissionTrees((prev) =>
                  prev.map((item) =>
                    funcIds.includes(item.id) ? { ...item, mapped: !isCurrentlyMapped } : item
                  )
                );
              }}
            />
          ),
        },
      ]}
      {...modalGuard}
    >
      <CommonForm<GroupForm> id="groupDetailsModalId" form={form} columns={1} fields={fields} />
    </Modal>
  );
};

export default GroupDetailsModal;
