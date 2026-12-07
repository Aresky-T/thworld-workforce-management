import React, { useEffect, useMemo, useState } from 'react';
import { Sparkles, UserPlus, X } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import DataGrid from '@/components/common/DataGrid';
import type { UserInfo } from '@/store/useAuthStore';
import type { GroupDetailsUserInfo } from '@/types/auth.types';
import GroupMemberLookupModal from './GroupMemberLookupModal';

type GroupDetailsMembersTabProps = {
  isLookupOpen: boolean;
  setIsLookupOpen: (open: boolean) => void;
  onAddUsers: (users: GroupDetailsUserInfo[]) => void;
  onRemoveUser: (userId: string) => void;
  userInfo?: UserInfo | null;
  groupMembers: GroupDetailsUserInfo[];
  loading?: boolean;
};

const GroupDetailsMembersTab: React.FC<GroupDetailsMembersTabProps> = ({
  isLookupOpen,
  setIsLookupOpen,
  onAddUsers,
  onRemoveUser,
  userInfo,
  groupMembers,
  loading = false,
}) => {
  const { t } = useTranslation();

  // State phân trang cho DataGrid danh sách thành viên của nhóm
  const [page, setPage] = useState(0);
  const [size, setSize] = useState(5);

  const totalElements = groupMembers.length;
  const totalPages = Math.max(1, Math.ceil(totalElements / size));

  // Tự động lùi trang nếu trang hiện tại vượt quá tổng số trang sau khi gỡ thành viên
  useEffect(() => {
    (function () {
      if (page > totalPages - 1) {
        setPage(Math.max(0, totalPages - 1));
      }
    })();
  }, [page, totalPages]);

  const paginatedMembers = useMemo(() => {
    const start = page * size;
    return groupMembers.slice(start, start + size);
  }, [groupMembers, page, size]);

  // Tập ID các user đã tồn tại trong group (bao gồm cả user gốc và user mới thêm)
  const existingMemberIds = useMemo(
    () => new Set(groupMembers.map((m) => m.id).filter((id): id is string => Boolean(id))),
    [groupMembers]
  );

  return (
    <div>
      <div className="d-flex justify-content-end align-items-center mb-3">
        <button
          type="button"
          onClick={() => setIsLookupOpen(true)}
          className="btn btn-primary btn-sm d-inline-flex align-items-center gap-1"
        >
          <UserPlus size={14} />
          {t('admin.group.memberAddBtn')}
        </button>
      </div>

      <DataGrid<GroupDetailsUserInfo>
        rows={paginatedMembers}
        loading={loading}
        emptyDataText={t('admin.group.noMembersFound')}
        showIndexColumn
        showActionColumn
        columns={[
          {
            id: 'username',
            header: t('admin.user.username'),
            render: (member) => (
              <div className="d-flex align-items-center gap-2 flex-wrap">
                <code>
                  <strong>{member.username}</strong>
                </code>
                {member.isNewlyAdded && (
                  <span className="badge badge-success d-inline-flex align-items-center gap-1">
                    <Sparkles size={11} />
                    {t('admin.group.newMemberBadge')}
                  </span>
                )}
              </div>
            ),
          },
          {
            id: 'email',
            header: t('common.table.email'),
            render: (member) => member.email || '-',
          },
          {
            id: 'status',
            header: t('common.table.status'),
            align: 'center',
            width: '140px',
            render: (member) => {
              const isActive = (member.status || 'A') === 'A';
              return (
                <span className={`badge ${isActive ? 'badge-success' : 'badge-secondary'}`}>
                  {isActive ? t('common.status.active') : t('common.status.inactive')}
                </span>
              );
            },
          },
        ]}
        actionColumnRender={(member) => {
          const canRemove = userInfo?.username !== member.username || Boolean(member.isNewlyAdded);
          return (
            canRemove && (
              <div className="cell-actions" style={{ justifyContent: 'center' }}>
                <button
                  type="button"
                  onClick={() => member.id && onRemoveUser(member.id)}
                  className="btn btn-danger btn-sm"
                >
                  <X size={14}/> {t('admin.group.removeMemberBtn')}
                </button>
              </div>
            )
          );
        }}
        pagination={{
          show: totalElements > 0,
          page,
          size,
          totalPages,
          totalElements,
          setPage,
          setSize,
          sizeOptions: [5, 10, 20, 50],
        }}
      />

      <GroupMemberLookupModal
        open={isLookupOpen}
        existingMemberIds={existingMemberIds}
        onClose={() => setIsLookupOpen(false)}
        onSave={(selectedUsers) => {
          onAddUsers(selectedUsers);
          setPage(0);
        }}
      />
    </div>
  );
};

export default GroupDetailsMembersTab;
