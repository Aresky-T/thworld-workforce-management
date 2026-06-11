import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import api from '@/apis';
import toast from 'react-hot-toast';
import { Plus, Edit2, Trash2 } from 'lucide-react';
import { showConfirm } from '@/components/common/ConfirmModal';
import Pagination from '@/components/common/Pagination';
import type { GroupCreateForm, GroupResponse } from '@/types/auth.types';
import GroupFilter from '@/features/admin/components/GroupFilter.tsx';
import GroupDetailsModal from '@/features/admin/components/GroupDetailsModal.tsx';

export const GroupManagementPage = () => {
  const queryClient = useQueryClient();

  // Filters & Pagination
  const [page, setPage] = useState(0);
  const [size, setSize] = useState(10);

  // Actual search query states
  const [filterCode, setFilterCode] = useState('');
  const [filterName, setFilterName] = useState('');
  const [filterStatus, setFilterStatus] = useState('');

  // Modals state
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingGroup, setEditingGroup] = useState<GroupResponse | null>(null);

  // Fetch groups list
  const { data: groupsRes, isLoading } = useQuery({
    queryKey: ['groupsList', page, size, filterCode, filterName, filterStatus],
    queryFn: () =>
      api.auth.getAllGroups(
        {
          code: filterCode || undefined,
          name: filterName || undefined,
          status: filterStatus || undefined,
        },
        { page, size, sort: ['createdAt,desc'] }
      ),
  });
  const groupsResData = groupsRes?.data?.data;
  const groups = groupsResData?.content || [];
  const pageData = {
    totalPages: groupsResData?.totalPages || 1,
    totalElements: groupsResData?.totalElements || 0,
  };

  // Mutations
  const createMutation = useMutation({
    mutationFn: (payload: GroupCreateForm) => api.auth.createGroup(payload),
    onSuccess: () => {
      toast.success('Tạo nhóm quyền thành công!');
      queryClient.invalidateQueries({ queryKey: ['groupsList'] });
      handleCloseModal();
    },
    onError: (err: any) => {
      const errorMsg =
        err.response?.data?.error?.message ||
        err.error?.message ||
        err.message ||
        'Không thể tạo nhóm';
      toast.error(`Thao tác thất bại: ${errorMsg}`);
    },
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, payload }: { id: string; payload: any }) =>
      api.auth.updateGroup(id, payload),
    onSuccess: () => {
      toast.success('Cập nhật nhóm quyền thành công!');
      queryClient.invalidateQueries({ queryKey: ['groupsList'] });
      handleCloseModal();
    },
    onError: (err: any) => {
      const errorMsg = err.response?.data?.error?.message || err.message || 'Không thể cập nhật';
      toast.error(`Thao tác thất bại: ${errorMsg}`);
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => api.auth.deleteGroup(id),
    onSuccess: () => {
      toast.success('Xóa nhóm quyền thành công!');
      queryClient.invalidateQueries({ queryKey: ['groupsList'] });
    },
    onError: (err: any) => {
      const errorMsg = err.response?.data?.error?.message || err.message || 'Không thể xóa';
      toast.error(`Thao tác thất bại: ${errorMsg}`);
    },
  });

  // Handlers
  const handleOpenCreate = () => {
    setEditingGroup(null);
    setIsModalOpen(true);
  };

  const handleOpenEdit = (group: any) => {
    setEditingGroup(group);
    setIsModalOpen(true);
  };

  const handleCloseModal = () => {
    setIsModalOpen(false);
    setEditingGroup(null);
  };

  const handleDelete = async (id: string, gcode: string) => {
    const confirm = await showConfirm(`Bạn có chắc chắn muốn xóa nhóm quyền "${gcode}"?`, {
      title: 'Xóa nhóm quyền',
      confirmText: 'Xác nhận xóa',
      cancelText: 'Quay lại',
      type: 'danger',
    });
    if (confirm) {
      deleteMutation.mutate(id);
    }
  };

  return (
    <div className="tab-pane active">
      {/* Top action bar */}
      <div
        className="glass-panel mb-3 d-flex justify-content-between align-items-center"
        style={{ padding: '1rem 1.5rem' }}
      >
        <h3 style={{ fontSize: '1.1rem', fontWeight: 700, margin: 0 }}>
          Quản lý Nhóm quyền (Roles)
        </h3>
        <button
          onClick={handleOpenCreate}
          className="btn btn-primary btn-sm d-flex align-items-center gap-2"
        >
          <Plus size={16} /> <span>Tạo nhóm quyền mới</span>
        </button>
      </div>

      {/* Filter panel */}
      <GroupFilter
        onSubmit={(formData) => {
          setFilterCode(formData.code);
          setFilterName(formData.name);
          setFilterStatus(formData.status);
          setPage(0);
        }}
      />

      {/* Groups table */}
      <div className="glass-panel">
        <div className="table-container">
          <table className="data-table">
            <thead>
              <tr>
                <th>STT</th>
                <th>Mã nhóm (Code)</th>
                <th>Tên nhóm quyền</th>
                <th>Trạng thái</th>
                <th>Thao tác</th>
              </tr>
            </thead>
            <tbody>
              {isLoading ? (
                <tr>
                  <td
                    colSpan={5}
                    style={{ textAlign: 'center', padding: '2rem', color: 'var(--text-muted)' }}
                  >
                    Đang tải danh sách nhóm quyền...
                  </td>
                </tr>
              ) : groups.length === 0 ? (
                <tr>
                  <td
                    colSpan={5}
                    className="empty-state"
                    style={{ textAlign: 'center', padding: '2rem' }}
                  >
                    Không tìm thấy nhóm quyền nào.
                  </td>
                </tr>
              ) : (
                groups.map((group, index: number) => {
                  const isActive = group.status === 'A';
                  const isProtected = group.code === 'SUPER_ADMIN' || group.code === 'GR_ADMIN';
                  return (
                    <tr key={group.id}>
                      <td>{page * size + index + 1}</td>
                      <td>
                        <code>{group.code}</code>
                      </td>
                      <td>
                        <strong>{group.name}</strong>
                      </td>
                      <td>
                        <span className={`badge ${isActive ? 'badge-success' : 'badge-secondary'}`}>
                          {isActive ? 'Hoạt động' : 'Ngừng hoạt động'}
                        </span>
                      </td>
                      <td>
                        {!isProtected && (
                          <div className="cell-actions" style={{ display: 'flex', gap: '0.5rem' }}>
                            <button
                              onClick={() => handleOpenEdit(group)}
                              className="btn btn-outline btn-sm"
                              title="Sửa & cấu hình phân quyền"
                            >
                              <Edit2 size={12} /> Sửa
                            </button>
                            <button
                              onClick={() => group.id && handleDelete(group.id, group.code || '')}
                              className="btn btn-danger btn-sm"
                              title="Xóa nhóm quyền"
                            >
                              <Trash2 size={12} /> Xóa
                            </button>
                          </div>
                        )}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        {pageData.totalElements > 0 && (
          <Pagination
            page={page}
            size={size}
            setPage={setPage}
            setSize={setSize}
            totalPages={pageData.totalPages}
            totalElements={pageData.totalElements}
          />
        )}
      </div>

      {/* Main configuration Modal */}
      <GroupDetailsModal
        open={isModalOpen}
        group={editingGroup}
        saveButtonDisabled={createMutation.isPending || updateMutation.isPending}
        onClose={handleCloseModal}
        onSubmit={({ code, name, description, status, permissionTrees }) => {
          if (!code || !name) {
            toast.error('Vui lòng nhập mã và tên nhóm');
            return;
          }

          const payload: any = {
            code,
            name,
            description,
            status,
          };

          if (editingGroup) {
            payload.permissionTrees = permissionTrees.map((api) => ({
              id: api.id,
              isMapped: api.mapped,
              mapped: api.mapped,
            }));
            updateMutation.mutate({ id: editingGroup.id, payload });
          } else {
            createMutation.mutate(payload);
          }
        }}
      />
    </div>
  );
};

export default GroupManagementPage;
