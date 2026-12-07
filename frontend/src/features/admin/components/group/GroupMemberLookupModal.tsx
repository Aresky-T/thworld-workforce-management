import React, { useEffect, useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { Users } from 'lucide-react';
import api from '@/apis';
import { buildSortParam } from '@/apis/config';
import Modal from '@/components/common/Modal';
import FilterPanel from '@/components/common/FilterPanel';
import DataGrid from '@/components/common/DataGrid';
import type { GroupDetailsUserInfo, UserResponse } from '@/types/auth.types';
import type { SortItem } from '@/types/api.types';

interface LookupFilterForm {
  username: string;
  email: string;
}

type GroupMemberLookupModalProps = {
  open: boolean;
  existingMemberIds: Set<string>;
  onClose: () => void;
  onSave: (selectedUsers: GroupDetailsUserInfo[]) => void;
};

const GroupMemberLookupModal: React.FC<GroupMemberLookupModalProps> = ({
  open,
  existingMemberIds,
  onClose,
  onSave,
}) => {
  const { t } = useTranslation();

  // Trạng thái chỉ hiển thị kết quả sau khi nhấn Tìm kiếm với ít nhất 1 bộ lọc có giá trị
  const [hasSearched, setHasSearched] = useState(false);
  const [searchFilters, setSearchFilters] = useState<LookupFilterForm>({
    username: '',
    email: '',
  });

  // Phân trang & Sắp xếp cho kết quả tra cứu
  const [page, setPage] = useState(0);
  const [size, setSize] = useState(10);
  const [sorts, setSorts] = useState<SortItem[]>([
    { colId: 'username', direction: 'asc' },
    { colId: 'email', direction: 'asc' },
  ]);

  // Lưu danh sách user được chọn theo id để giữ lựa chọn khi chuyển trang
  const [selectedUsersMap, setSelectedUsersMap] = useState<Record<string, GroupDetailsUserInfo>>(
    {}
  );

  // Reset toàn bộ state khi đóng/mở modal
  useEffect(() => {
    (function () {
      if (!open) {
        setHasSearched(false);
        setSearchFilters({ username: '', email: '' });
        setPage(0);
        setSize(10);
        setSelectedUsersMap({});
      }
    })();
  }, [open]);

  const hasActiveFilter = Boolean(searchFilters.username.trim() || searchFilters.email.trim());

  const {
    data: usersRes,
    isLoading,
    isFetching,
    refetch,
  } = useQuery({
    queryKey: ['groupLookupUsers', page, size, sorts, searchFilters.username, searchFilters.email],
    queryFn: () =>
      api.auth.getAllUsers(
        {
          username: searchFilters.username.trim() || undefined,
          email: searchFilters.email.trim() || undefined,
        },
        {
          page,
          size,
          sort: buildSortParam(sorts),
        }
      ),
    enabled: open && hasSearched && hasActiveFilter,
  });

  const usersResData = usersRes?.data?.data;
  const rows: UserResponse[] = useMemo(
    () => (hasSearched && hasActiveFilter ? usersResData?.content || [] : []),
    [hasActiveFilter, hasSearched, usersResData?.content]
  );

  const pageData = {
    totalPages: usersResData?.totalPages || 1,
    totalElements: usersResData?.totalElements || 0,
  };

  // Các user trên trang hiện tại chưa thuộc group (có thể tích chọn)
  const selectableRowsOnPage = useMemo(
    () => rows.filter((u) => u.id && !existingMemberIds.has(u.id)),
    [rows, existingMemberIds]
  );

  const checkedOnPageCount = useMemo(
    () => selectableRowsOnPage.filter((u) => u.id && Boolean(selectedUsersMap[u.id])).length,
    [selectableRowsOnPage, selectedUsersMap]
  );

  const isAllPageChecked =
    selectableRowsOnPage.length > 0 && checkedOnPageCount === selectableRowsOnPage.length;
  const isPageIndeterminate =
    checkedOnPageCount > 0 && checkedOnPageCount < selectableRowsOnPage.length;

  const selectedCount = useMemo(() => Object.keys(selectedUsersMap).length, [selectedUsersMap]);

  const toggleSelectUser = (user: UserResponse) => {
    if (!user.id || existingMemberIds.has(user.id)) return;
    const uid = user.id;
    setSelectedUsersMap((prev) => {
      const next = { ...prev };
      if (next[uid]) {
        delete next[uid];
      } else {
        next[uid] = {
          id: user.id,
          username: user.username,
          fullName: user.fullName,
          email: user.email,
          phone: user.phone,
          avatarUrl: user.avatarUrl,
          status: user.status,
          isNewlyAdded: true,
        };
      }
      return next;
    });
  };

  const handleToggleSelectAllOnPage = () => {
    if (selectableRowsOnPage.length === 0) return;
    setSelectedUsersMap((prev) => {
      const next = { ...prev };
      if (isAllPageChecked) {
        selectableRowsOnPage.forEach((u) => {
          if (u.id) delete next[u.id];
        });
      } else {
        selectableRowsOnPage.forEach((u) => {
          if (u.id) {
            next[u.id] = {
              id: u.id,
              username: u.username,
              fullName: u.fullName,
              email: u.email,
              phone: u.phone,
              avatarUrl: u.avatarUrl,
              status: u.status,
              isNewlyAdded: true,
            };
          }
        });
      }
      return next;
    });
  };

  const handleSave = () => {
    const selectedList = Object.values(selectedUsersMap);
    if (selectedList.length === 0) return;
    onSave(selectedList);
    onClose();
  };

  return (
    <Modal
      isOpen={open}
      onClose={onClose}
      onSubmit={handleSave}
      title={t('admin.group.lookupModalTitle')}
      size="lg"
      overlayStyle={{ zIndex: 10000 }}
      closeOnOverlayClick={false}
      closeText={t('admin.group.lookupExitBtn')}
      submitText={
        selectedCount > 0
          ? t('admin.group.lookupSaveBtn', { count: selectedCount })
          : t('admin.group.lookupSaveBtnEmpty')
      }
      isSubmitDisabled={selectedCount === 0}
    >
      <div>
        <FilterPanel<LookupFilterForm>
          fields={[
            {
              name: 'username',
              label: t('admin.user.username'),
              placeholder: t('admin.user.usernameSearchPlaceholder'),
              defaultValue: '',
            },
            {
              name: 'email',
              label: t('admin.user.email'),
              placeholder: t('admin.user.emailSearchPlaceholder'),
              defaultValue: '',
            },
          ]}
          initialValues={searchFilters}
          showReset
          onReset={() => {
            setHasSearched(false);
            setSearchFilters({ username: '', email: '' });
            setPage(0);
          }}
          onSearch={(filters) => {
            const nextUsername = (filters.username || '').trim();
            const nextEmail = (filters.email || '').trim();

            if (!nextUsername && !nextEmail) {
              setHasSearched(false);
              setSearchFilters({ username: '', email: '' });
              setPage(0);
              return;
            }

            const isSameQuery =
              hasSearched &&
              page === 0 &&
              searchFilters.username === nextUsername &&
              searchFilters.email === nextEmail;

            setSearchFilters({
              username: nextUsername,
              email: nextEmail,
            });
            setPage(0);
            setHasSearched(true);

            if (isSameQuery) {
              refetch();
            }
          }}
        />

        {selectedCount > 0 && (
          <div
            className="d-flex justify-content-between align-items-center mb-2 px-3 py-2 rounded"
            style={{
              background: 'rgba(79, 70, 229, 0.12)',
              border: '1px solid rgba(79, 70, 229, 0.3)',
              fontSize: '0.85rem',
            }}
          >
            <span className="fw-semibold" style={{ color: '#A5B4FC' }}>
              {t('admin.group.lookupSelectedCount', { count: selectedCount })}
            </span>
            <button
              type="button"
              className="btn btn-outline btn-sm"
              onClick={() => setSelectedUsersMap({})}
            >
              {t('admin.group.lookupClearSelection')}
            </button>
          </div>
        )}

        <DataGrid<UserResponse>
          showTitle
          titleIcon={<Users size={16} />}
          title={t('admin.group.lookupListTitle')}
          rows={rows}
          loading={hasSearched && hasActiveFilter && (isLoading || isFetching)}
          loadingText={t('admin.user.loadingUsers')}
          emptyDataText={
            hasSearched && hasActiveFilter
              ? t('admin.user.noUsersFound')
              : t('admin.group.lookupInitialPrompt')
          }
          showIndexColumn
          multiSort
          sorts={sorts}
          onSort={(nextSorts) => {
            setSorts(nextSorts);
            setPage(0);
          }}
          onRowClick={(user: UserResponse) => {
            if (user.id && !existingMemberIds.has(user.id)) {
              toggleSelectUser(user);
            }
          }}
          columns={[
            {
              id: 'select',
              align: 'center',
              width: '50px',
              header: (
                <input
                  type="checkbox"
                  className="tree-checkbox"
                  disabled={!hasSearched || selectableRowsOnPage.length === 0}
                  checked={isAllPageChecked}
                  ref={(el) => {
                    if (el) el.indeterminate = isPageIndeterminate;
                  }}
                  onClick={(e) => e.stopPropagation()}
                  onChange={handleToggleSelectAllOnPage}
                  title={t('admin.group.lookupSelectColumn')}
                />
              ),
              render: (user) => {
                const isAlreadyInGroup = Boolean(user.id && existingMemberIds.has(user.id));
                const isChecked = isAlreadyInGroup || Boolean(user.id && selectedUsersMap[user.id]);
                return (
                  <input
                    type="checkbox"
                    className={`tree-checkbox ${isAlreadyInGroup ? 'cursor-not-allowed' : ''}`}
                    disabled={isAlreadyInGroup}
                    checked={isChecked}
                    onClick={(e) => e.stopPropagation()}
                    onChange={() => toggleSelectUser(user)}
                    title={
                      isAlreadyInGroup
                        ? t('admin.group.alreadyInGroupBadge')
                        : t('admin.group.lookupSelectColumn')
                    }
                  />
                );
              },
            },
            {
              id: 'username',
              header: t('admin.user.username'),
              sortable: true,
              render: (user) => {
                const isAlreadyInGroup = Boolean(user.id && existingMemberIds.has(user.id));
                return (
                  <div className="d-flex align-items-center gap-2 flex-wrap">
                    <code>
                      <strong>{user.username}</strong>
                    </code>
                    {isAlreadyInGroup && (
                      <span className="badge badge-secondary">
                        {t('admin.group.alreadyInGroupBadge')}
                      </span>
                    )}
                  </div>
                );
              },
            },
            {
              id: 'email',
              header: t('common.table.email'),
              sortable: true,
              render: (user) => user.email || '-',
            },
            {
              id: 'status',
              header: t('common.table.status'),
              align: 'center',
              width: '140px',
              render: (user) => {
                const isActive = user.status === 'A';
                return (
                  <span className={`badge ${isActive ? 'badge-success' : 'badge-secondary'}`}>
                    {isActive ? t('common.status.active') : t('common.status.inactive')}
                  </span>
                );
              },
            },
          ]}
          pagination={{
            show: hasSearched && hasActiveFilter && pageData.totalElements > 0,
            page,
            size,
            totalPages: pageData.totalPages,
            totalElements: pageData.totalElements,
            setPage,
            setSize,
            sizeOptions: [5, 10, 20, 50],
          }}
        />
      </div>
    </Modal>
  );
};

export default GroupMemberLookupModal;
