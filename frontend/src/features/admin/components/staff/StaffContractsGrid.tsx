import React, { useState } from 'react';
import type { StaffResponse } from '@/types/staff.types';
import apis from '@/apis';
import { useMutation, useQuery } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import showConfirm from '@/components/common/ConfirmModal';
import { useTranslation } from 'react-i18next';
import StaffContractModal from './StaffContractModal';
import type { StaffContractCreateForm, StaffContractResponse } from '@/types/common.types';
import DataGrid from '@/components/common/DataGrid';

const StaffContractsGrid: React.FC<{ staff: StaffResponse | null }> = ({ staff }) => {
  const { t } = useTranslation();
  const [page, setPage] = useState<number>(0);
  const [size, setSize] = useState<number>(5);

  const getStatusBadgeClass = (status: string) => {
    switch (status) {
      case 'D':
        return 'badge-warning';
      case 'P':
        return 'badge-primary';
      case 'A':
        return 'badge-success';
      case 'S':
        return 'badge-secondary';
      case 'C':
        return 'badge-secondary';
      case 'T':
        return 'badge-danger';
      default:
        return 'badge-secondary';
    }
  };

  const getStatusLabel = (status: string) => {
    switch (status) {
      case 'D':
        return t('admin.staff.contract.statusOption.DRAFT');
      case 'P':
        return t('admin.staff.contract.statusOption.PENDING_SIGNATURE');
      case 'A':
        return t('admin.staff.contract.statusOption.ACTIVE');
      case 'S':
        return t('admin.staff.contract.statusOption.SUSPENDED');
      case 'C':
        return t('admin.staff.contract.statusOption.COMPLETED');
      case 'T':
        return t('admin.staff.contract.statusOption.TERMINATED_EARLY');
      default:
        return status;
    }
  };

  // Sub-resource Modal states (for creating/editing contracts)
  const [isContractModalOpen, setIsContractModalOpen] = useState(false);
  const [editingContract, setEditingContract] = useState<any>(null);

  // Fetch contracts of editing staff
  const { data: contractsRes, refetch: refetchContracts } = useQuery({
    queryKey: ['staffContractsById', staff?.id, page, size],
    queryFn: () => apis.common.getStaffContracts(staff?.id || '', { page, size }),
    enabled: staff != null && !!staff.id,
  });
  const contracts = contractsRes?.data?.data?.content || [];
  const contractsPageData = contractsRes?.data?.data;

  // Contract Mutations
  const createContractMutation = useMutation({
    mutationFn: (form: StaffContractCreateForm) => apis.common.createContract(form),
    onSuccess: () => {
      toast.success(t('admin.staff.contract.createSuccess'));
      refetchContracts();
      setIsContractModalOpen(false);
    },
    onError: (err: any) => {
      const errorMsg =
        err.response?.data?.error?.message || err.message || t('admin.staff.contract.createError');
      toast.error(`${t('common.operationFailed')}: ${errorMsg}`);
    },
  });

  const updateContractMutation = useMutation({
    mutationFn: ({ id, payload }: { id: string; payload: any }) =>
      apis.common.updateContract(id, payload),
    onSuccess: () => {
      toast.success(t('admin.staff.contract.updateSuccess'));
      refetchContracts();
      setIsContractModalOpen(false);
    },
    onError: (err: any) => {
      const errorMsg =
        err.response?.data?.error?.message || err.message || t('admin.staff.contract.updateError');
      toast.error(`${t('common.operationFailed')}: ${errorMsg}`);
    },
  });

  const deleteContractMutation = useMutation({
    mutationFn: (contractId: string) => apis.common.deleteContract(contractId),
    onSuccess: () => {
      toast.success(t('admin.staff.contract.deleteSuccess'));
      refetchContracts();
    },
    onError: (err: any) => {
      const errorMsg =
        err.response?.data?.error?.message || err.message || t('admin.staff.contract.deleteError');
      toast.error(`${t('common.operationFailed')}: ${errorMsg}`);
    },
  });

  // Handlers - Contract Modal
  const handleOpenCreateContract = () => {
    setEditingContract(null);
    setIsContractModalOpen(true);
  };

  const handleOpenEditContract = (contract: any) => {
    setEditingContract(contract);
    setIsContractModalOpen(true);
  };

  return (
    <>
      <div>
        <div className="d-flex justify-content-between align-items-center mb-3">
          <span className="fw-semibold">{t('admin.staff.contract.historyTitle')}</span>
          <button
            type="button"
            onClick={handleOpenCreateContract}
            className="btn btn-primary btn-sm"
          >
            {t('admin.staff.contract.addNew')}
          </button>
        </div>
        <DataGrid<StaffContractResponse>
          rows={contracts}
          emptyDataText={t('admin.staff.contract.noContractsFound')}
          columns={[
            {
              id: 'type',
              header: t('admin.staff.contract.typeHeader'),
              render: (c) => (
                <span
                  className={`badge ${c.contractType === 'FULL_TIME' ? 'badge-primary' : 'badge-secondary'}`}
                >
                  {c.contractType === 'FULL_TIME'
                    ? t('admin.staff.contract.typeBadge.FULL_TIME')
                    : t('admin.staff.contract.typeBadge.PART_TIME')}
                </span>
              ),
            },
            {
              id: 'effectiveFrom',
              header: t('admin.staff.contract.effectiveFromHeader'),
              render: (c) => <span>{c.effectiveFrom}</span>,
            },
            {
              id: 'effectiveTo',
              header: t('admin.staff.contract.effectiveToHeader'),
              render: (c) =>
                c.effectiveTo || (
                  <span className="text-muted">{t('admin.staff.contract.indefinite')}</span>
                ),
            },
            {
              id: 'minHours',
              header: t('admin.staff.contract.minHoursHeader'),
              render: (c) =>
                t('admin.staff.contract.hoursText', {
                  hours: c.minHoursPerWeek,
                }),
            },
            {
              id: 'maxHours',
              header: t('admin.staff.contract.maxHoursHeader'),
              render: (c) =>
                t('admin.staff.contract.hoursText', {
                  hours: c.maxHoursPerWeek,
                }),
            },
            {
              id: 'status',
              header: t('common.table.status'),
              render: (c) => (
                <span className={`badge ${getStatusBadgeClass(c.status || '')}`}>
                  {getStatusLabel(c.status || '')}
                </span>
              ),
            },
          ]}
          showActionColumn
          actionColumnRender={(c) => (
            <div className="cell-actions" style={{ display: 'flex', gap: '0.75rem' }}>
              <button
                type="button"
                onClick={() => handleOpenEditContract(c)}
                className="btn btn-outline btn-sm"
              >
                {t('common.action.edit')}
              </button>
              <button
                type="button"
                onClick={async () => {
                  const confirm = await showConfirm(t('admin.staff.contract.deleteConfirm'), {
                    title: t('admin.staff.contract.deleteTitle'),
                    confirmText: t('admin.staff.contract.deleteConfirmBtn'),
                    cancelText: t('common.action.cancel'),
                    type: 'danger',
                  });
                  if (confirm && c.id) {
                    deleteContractMutation.mutate(c.id);
                  }
                }}
                className="btn btn-danger btn-sm"
                disabled={deleteContractMutation.isPending}
              >
                {t('admin.staff.contract.voidBtn')}
              </button>
            </div>
          )}
          pagination={{
            show: (contractsPageData?.totalElements || 0) > 0,
            totalPages: contractsPageData?.totalPages || 1,
            totalElements: contractsPageData?.totalElements || 0,
            page,
            size,
            setPage,
            setSize,
          }}
        />
      </div>
      <StaffContractModal
        open={isContractModalOpen}
        contract={editingContract}
        saveButtonDisabled={createContractMutation.isPending || updateContractMutation.isPending}
        onClose={() => setIsContractModalOpen(false)}
        onSubmit={({
          contractType,
          effectiveFrom,
          effectiveTo,
          minHoursPerWeek,
          maxHoursPerWeek,
          status,
        }) => {
          if (!staff) {
            toast.error(t('admin.staff.errorNotExist'));
            return;
          }

          if (!effectiveFrom) {
            toast.error(t('admin.staff.contract.validationError'));
            return;
          }

          const staffId = staff.id;
          if (editingContract) {
            updateContractMutation.mutate({
              id: editingContract.id,
              payload: {
                // staffId,
                contractType,
                effectiveFrom,
                effectiveTo: effectiveTo,
                minHoursPerWeek: Number(minHoursPerWeek),
                maxHoursPerWeek: Number(maxHoursPerWeek),
                status,
              },
            });
          } else {
            createContractMutation.mutate({
              staffId,
              contractType,
              effectiveFrom,
              effectiveTo: effectiveTo,
              minHoursPerWeek: minHoursPerWeek,
              maxHoursPerWeek: maxHoursPerWeek,
            });
          }
        }}
      />
    </>
  );
};

export default StaffContractsGrid;
