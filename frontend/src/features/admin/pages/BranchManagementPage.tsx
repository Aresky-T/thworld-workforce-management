import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import api from '@/apis';
import toast from 'react-hot-toast';
import { Plus, Edit2, Trash2 } from 'lucide-react';
import { showConfirm } from '@/components/common/ConfirmModal';
import Pagination from '@/components/common/Pagination';
import BranchFilter from '../components/BranchFilter';
import type { BranchResponse } from '@/types/common.types';
import BranchDetailsModal from '../components/BranchDetailsModal';
import BranchGrid from '../components/BranchGrid';

export const BranchManagementPage = () => {
  const queryClient = useQueryClient();

  const [editingBranch, setEditingBranch] = useState<BranchResponse | null>(null);
  const [isOpenModal, setIsModalOpen] = useState<boolean>(false);

  // Filters & Pagination
  const [page, setPage] = useState(0);
  const [size, setSize] = useState(10);
  const [filterCode, setFilterCode] = useState('');
  const [filterName, setFilterName] = useState('');
  const [filterStatus, setFilterStatus] = useState('');

  // Fetch branches list
  const { data: branchesRes, isLoading } = useQuery({
    queryKey: ['branchesList', page, size, filterCode, filterName, filterStatus],
    queryFn: () =>
      api.common.getAllBranchesWithFilter(
        {
          code: filterCode || undefined,
          name: filterName || undefined,
          status: filterStatus || undefined,
        },
        { page, size, sort: ['createdAt,desc'] }
      ),
  });
  const branchesResData = branchesRes?.data?.data;
  const branches = branchesResData?.content || [];
  const pageData = branchesResData || { totalPages: 1, totalElements: 0 };

  // Branch Mutations
  const createMutation = useMutation({
    mutationFn: api.common.createBranch,
    onSuccess: () => {
      toast.success('Tạo chi nhánh thành công!');
      queryClient.invalidateQueries({ queryKey: ['branchesList'] });
      setIsModalOpen(false);
    },
    onError: (err: any) => {
      const errorMsg =
        err.response?.data?.error?.message || err.message || 'Không thể tạo chi nhánh';
      toast.error(`Thao tác thất bại: ${errorMsg}`);
    },
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, payload }: { id: string; payload: any }) =>
      api.common.updateBranch(id, payload),
    onSuccess: () => {
      toast.success('Cập nhật chi nhánh thành công!');
      queryClient.invalidateQueries({ queryKey: ['branchesList'] });
      setIsModalOpen(false);
    },
    onError: (err: any) => {
      const errorMsg = err.response?.data?.error?.message || err.message || 'Không thể cập nhật';
      toast.error(`Thao tác thất bại: ${errorMsg}`);
    },
  });

  const deleteMutation = useMutation({
    mutationFn: api.common.deleteBranch,
    onSuccess: () => {
      toast.success('Xóa chi nhánh thành công!');
      queryClient.invalidateQueries({ queryKey: ['branchesList'] });
    },
    onError: (err: any) => {
      const errorMsg = err.response?.data?.error?.message || err.message || 'Không thể xóa';
      toast.error(`Thao tác thất bại: ${errorMsg}`);
    },
  });

  // Handlers - Branch
  const handleOpenCreate = () => {
    setEditingBranch(null);
    setIsModalOpen(true);
  };

  const handleOpenEdit = (branch: BranchResponse) => {
    setEditingBranch(branch);
    setIsModalOpen(true);
  };

  const handleDelete = async (branch: BranchResponse) => {
    const { id, code } = branch;
    const confirm = await showConfirm(`Bạn có chắc chắn muốn xóa chi nhánh "${code}"?`, {
      title: 'Xóa chi nhánh',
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
          Quản lý Chi nhánh (Branches)
        </h3>
        <button
          onClick={handleOpenCreate}
          className="btn btn-primary btn-sm d-flex align-items-center gap-2"
        >
          <Plus size={16} /> <span>Tạo chi nhánh mới</span>
        </button>
      </div>

      {/* Filter panel */}
      <BranchFilter
        onSubmit={(form) => {
          setFilterCode(form.code);
          setFilterName(form.name);
          setFilterStatus(form.status);
          setPage(0);
        }}
      />

      {/* Branches table */}
      <BranchGrid
        isLoading={isLoading}
        data={branches}
        page={page}
        size={size}
        totalPages={pageData.totalPages}
        totalElements={pageData.totalElements}
        setPage={setPage}
        setSize={setSize}
        onEdit={handleOpenEdit}
        onDelete={handleDelete}
      />

      {/* Main configuration Modal */}
      <BranchDetailsModal
        open={isOpenModal}
        branch={editingBranch}
        onClose={() => {
          setEditingBranch(null);
          setIsModalOpen(false);
        }}
        saveButtonDisabled={createMutation.isPending || updateMutation.isPending}
        onSubmit={({ code, name, level, locationId, status }) => {
          if (!code || !name) {
            toast.error('Vui lòng nhập mã và tên chi nhánh');
            return;
          }

          if (editingBranch) {
            updateMutation.mutate({
              id: editingBranch.id,
              payload: {
                name,
                level,
                locationId: locationId || undefined,
                status: status,
              },
            });
          } else {
            createMutation.mutate({
              code,
              name,
              level,
              locationId: locationId || undefined,
            });
          }
        }}
      />
    </div>
  );
};

export default BranchManagementPage;
