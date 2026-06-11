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
import Pagination from '@/components/common/Pagination';
import { Calendar, Layers, SaveIcon } from 'lucide-react';
import type { BranchResponse } from '@/types/common.types';
import type { ActiveStatus, BranchLevel } from '@/types/enumerate.types';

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

const BranchDetailsModal: React.FC<BranchDetailsModalProps> = ({
  open,
  branch,
  saveButtonDisabled,
  onClose,
  onSubmit,
}) => {
  const queryClient = useQueryClient();
  // Modals state
  const [activeModalTab, setActiveModalTab] = useState<'general' | 'shifts' | 'zones'>('general');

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

  // Form states - Branch
  const [code, setCode] = useState('');
  const [name, setName] = useState('');
  const [level, setLevel] = useState<BranchLevel>('BRA');
  const [locationId, setLocationId] = useState<string>('');
  const [status, setStatus] = useState<ActiveStatus>('A');

  // Fetch Locations for dropdown
  const { data: locationsRes } = useQuery({
    queryKey: ['locationsAll'],
    queryFn: () => apis.common.getAllLocationsWithFilter({}, { page: 0, size: 100 }),
    enabled: open,
  });

  const locationsResData = locationsRes?.data?.data;
  const locations = locationsResData?.content || [];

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
    mutationFn: apis.common.createShift,
    onSuccess: () => {
      toast.success('Thêm ca trực thành công!');
      queryClient.invalidateQueries({ queryKey: ['branchShifts', branch?.id] });
      setIsSubModalOpen(null);
    },
    onError: (err: any) => {
      const errorMsg = err.response?.data?.error?.message || err.message || 'Không thể thêm ca';
      toast.error(`Lỗi: ${errorMsg}`);
    },
  });

  const updateShiftMutation = useMutation({
    mutationFn: ({ id, payload }: { id: string; payload: any }) =>
      apis.common.updateShift(id, payload),
    onSuccess: () => {
      toast.success('Cập nhật ca trực thành công!');
      queryClient.invalidateQueries({ queryKey: ['branchShifts', branch?.id] });
      setIsSubModalOpen(null);
    },
    onError: (err: any) => {
      const errorMsg = err.response?.data?.error?.message || err.message || 'Không thể cập nhật ca';
      toast.error(`Lỗi: ${errorMsg}`);
    },
  });

  const deleteShiftMutation = useMutation({
    mutationFn: apis.common.deleteShift,
    onSuccess: () => {
      toast.success('Xóa ca trực thành công!');
      queryClient.invalidateQueries({ queryKey: ['branchShifts', branch?.id] });
    },
    onError: (err: any) => {
      const errorMsg = err.response?.data?.error?.message || err.message || 'Không thể xóa ca';
      toast.error(`Lỗi: ${errorMsg}`);
    },
  });

  // Zone Sub-resource Mutations
  const createZoneMutation = useMutation({
    mutationFn: apis.common.createZone,
    onSuccess: () => {
      toast.success('Thêm khu vực thành công!');
      queryClient.invalidateQueries({ queryKey: ['branchZones', branch?.id] });
      setIsSubModalOpen(null);
    },
    onError: (err: any) => {
      const errorMsg =
        err.response?.data?.error?.message || err.message || 'Không thể thêm khu vực';
      toast.error(`Lỗi: ${errorMsg}`);
    },
  });

  const updateZoneMutation = useMutation({
    mutationFn: ({ id, payload }: { id: string; payload: any }) =>
      apis.common.updateZone(id, payload),
    onSuccess: () => {
      toast.success('Cập nhật khu vực thành công!');
      queryClient.invalidateQueries({ queryKey: ['branchZones', branch?.id] });
      setIsSubModalOpen(null);
    },
    onError: (err: any) => {
      const errorMsg =
        err.response?.data?.error?.message || err.message || 'Không thể cập nhật khu vực';
      toast.error(`Lỗi: ${errorMsg}`);
    },
  });

  const deleteZoneMutation = useMutation({
    mutationFn: apis.common.deleteZone,
    onSuccess: () => {
      toast.success('Xóa khu vực thành công!');
      queryClient.invalidateQueries({ queryKey: ['branchZones', branch?.id] });
    },
    onError: (err: any) => {
      const errorMsg = err.response?.data?.error?.message || err.message || 'Không thể xóa khu vực';
      toast.error(`Lỗi: ${errorMsg}`);
    },
  });

  const branchLevelName = useMemo(() => {
    switch (branch?.level) {
      case 'BRA':
        return 'Chi nhánh';
      case 'DEP':
        return 'Phòng ban';
      case 'HQT':
        return 'Trụ sở chính';
      case 'REG':
        return 'Khu vực';
      default:
        return 'Không xác định';
    }
  }, [branch]);

  useEffect(() => {
    (() => {
      setCode(branch?.code || '');
      setName(branch?.name || '');
      setLevel(branch?.level || 'BRA');
      setLocationId(branch?.locationId ? String(branch.locationId) : '');
      setStatus(branch?.status || 'A');
      setActiveModalTab('general');

      // Reset shift filter states
      setShiftPage(0);
      setShiftFilterCode('');
      setShiftFilterName('');
      setShiftFilterShiftType('');
      setShiftFilterStatus('');

      // Reset zone filter states
      setZonePage(0);
      setZoneFilterCode('');
      setZoneFilterName('');
      setZoneFilterStatus('');
    })();
  }, [branch]);

  return (
    <div className={`modal-overlay${open ? ' show' : ''}`}>
      <div
        className="modal-container"
        onClick={(e) => e.stopPropagation()}
        style={{
          maxWidth: activeModalTab === 'general' ? '600px' : '900px',
          width: '100%',
          // transition: 'max-width 0.3s ease-in-out',
        }}
      >
        <div className="modal-header">
          <h2>{branch ? `Cấu hình ${branchLevelName}: ${code}` : 'Tạo chi nhánh mới'}</h2>
          <button className="close-modal" onClick={onClose}>
            &times;
          </button>
        </div>

        {/* Modal Tabs Header */}
        {branch && (
          <div className="modal-tabs">
            <div
              className={`modal-tab${activeModalTab === 'general' ? ' active' : ''}`}
              onClick={() => setActiveModalTab('general')}
            >
              Thông tin chung
            </div>
            {level === 'BRA' && (
              <>
                <div
                  className={`modal-tab${activeModalTab === 'shifts' ? ' active' : ''}`}
                  onClick={() => setActiveModalTab('shifts')}
                >
                  <Calendar size={14} style={{ marginRight: '4px' }} /> Ca trực (
                  {shiftPageData.totalElements})
                </div>
                <div
                  className={`modal-tab${activeModalTab === 'zones' ? ' active' : ''}`}
                  onClick={() => setActiveModalTab('zones')}
                >
                  <Layers size={14} style={{ marginRight: '4px' }} /> Khu vực (
                  {zonePageData.totalElements})
                </div>
              </>
            )}
          </div>
        )}

        {activeModalTab === 'general' && (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              onSubmit({
                code,
                name,
                locationId,
                level,
                status,
              });
            }}
          >
            <div className="form-group">
              <label>Mã chi nhánh (Branch Code)</label>
              <input
                type="text"
                required
                disabled={!!branch}
                value={code}
                onChange={(e) => setCode(e.target.value.toUpperCase())}
                placeholder="E.g., BRANCH_A..."
              />
            </div>

            <div className="form-group">
              <label>Tên chi nhánh</label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="E.g., Chi nhánh Hà Nội..."
              />
            </div>

            <div className="form-row">
              <div className="form-group">
                <label>Địa chỉ (Location)</label>
                <select
                  className="form-control"
                  value={locationId}
                  onChange={(e) => setLocationId(e.target.value)}
                >
                  <option value="">-- Chọn địa chỉ --</option>
                  {locations.map((l) => (
                    <option key={l.id} value={l.id}>
                      {l.nameVn}
                    </option>
                  ))}
                </select>
              </div>
              <div className="form-group">
                <label>Cấp chi nhánh (Branch Level)</label>
                <select
                  className="form-control"
                  required
                  value={level}
                  onChange={(e) => setLevel(e.target.value as any)}
                >
                  <option value="HQT">HQT - Trụ sở chính</option>
                  <option value="REG">REG - Khu vực</option>
                  <option value="BRA">BRA - Chi nhánh</option>
                  <option value="DEP">DEP - Phòng ban</option>
                </select>
              </div>
            </div>

            <div className="form-group">
              <label>Trạng thái hoạt động</label>
              <select
                className="form-control"
                value={status || ''}
                onChange={(e) => setStatus(e.target.value as any)}
              >
                <option value="">-- Chọn trạng thái --</option>
                <option value="A">Hoạt động</option>
                <option value="D">Ngừng hoạt động</option>
              </select>
            </div>

            <div className="modal-footer mt-4 pt-3 border-top">
              <button type="submit" disabled={saveButtonDisabled} className="btn btn-primary">
                <SaveIcon size={18} /> Lưu
              </button>
            </div>
          </form>
        )}

        {activeModalTab === 'shifts' && (
          <div>
            <div className="d-flex justify-content-between align-items-center mb-3">
              <span className="fw-semibold">Danh sách ca trực làm việc của chi nhánh</span>
              <button
                type="button"
                onClick={() => {
                  setEditingSubResource(null);
                  setIsSubModalOpen('shift');
                }}
                className="btn btn-primary btn-sm"
              >
                + Tạo ca trực mới
              </button>
            </div>

            {/* Search filters for Shifts */}
            <BranchShiftFilter
              onSubmit={(form) => {
                setShiftFilterCode(form.shiftCode);
                setShiftFilterName(form.shiftName);
                setShiftFilterShiftType(form.shiftType);
                setShiftFilterStatus(form.shiftStatus);
                setShiftPage(0);
              }}
            />

            <BranchShiftGrid
              isLoading={isShiftsLoading}
              data={branchShifts}
              deleteButtonDisabled={deleteShiftMutation.isPending}
              onEdit={(shift) => {
                setEditingSubResource(shift);
                setIsSubModalOpen('shift');
              }}
              onDelete={(shiftId) => deleteShiftMutation.mutate(shiftId)}
            />

            {/* Pagination */}
            {shiftPageData.totalElements > 0 && (
              <Pagination
                page={shiftPage}
                size={shiftSize}
                setPage={setShiftPage}
                setSize={setShiftSize}
                totalPages={shiftPageData.totalPages}
                totalElements={shiftPageData.totalElements}
              />
            )}
          </div>
        )}

        {activeModalTab === 'zones' && (
          <div>
            <div className="d-flex justify-content-between align-items-center mb-3">
              <span className="fw-semibold">Các khu vực làm việc (Phân xưởng/Vùng)</span>
              <button
                type="button"
                onClick={() => {
                  setEditingSubResource(null);
                  setIsSubModalOpen('zone');
                }}
                className="btn btn-primary btn-sm"
              >
                + Tạo khu vực mới
              </button>
            </div>

            {/* Search filters for Zones */}
            <BranchZoneFilter
              onSubmit={(form) => {
                setZoneFilterCode(form.zoneCode);
                setZoneFilterName(form.zoneName);
                setZoneFilterStatus(form.zoneStatus);
                setZonePage(0);
              }}
            />

            <BranchZoneGrid
              isLoading={isZonesLoading}
              data={branchZones}
              deleteButtonDisabled={deleteZoneMutation.isPending}
              onEdit={(zone) => {
                setEditingSubResource(zone);
                setIsSubModalOpen('zone');
              }}
              onDelete={(zoneId) => deleteZoneMutation.mutate(zoneId)}
            />

            {/* Pagination */}
            {zonePageData.totalElements > 0 && (
              <Pagination
                page={zonePage}
                size={zoneSize}
                setPage={setZonePage}
                setSize={setZoneSize}
                totalPages={zonePageData.totalPages}
                totalElements={zonePageData.totalElements}
              />
            )}
          </div>
        )}
      </div>

      {level === 'BRA' && (
        <>
          {/* Sub-modal for creating/editing Branch Shifts */}
          <BranchShiftFormModal
            open={isSubModalOpen === 'shift'}
            shift={editingSubResource}
            isPending={createShiftMutation.isPending || updateShiftMutation.isPending}
            onClose={() => setIsSubModalOpen(null)}
            onSubmit={(formData) => {
              if (!formData.shiftCode || !formData.shiftName) {
                toast.error('Vui lòng điền mã và tên ca trực');
                return;
              }

              const payload = {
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
                updateShiftMutation.mutate({ id: editingSubResource.id, payload });
              } else {
                createShiftMutation.mutate(payload);
              }
            }}
          />

          {/* Sub-modal for creating/editing Branch Zones */}
          <BranchZoneFormModal
            open={isSubModalOpen === 'zone'}
            zone={editingSubResource}
            isPending={createZoneMutation.isPending || updateZoneMutation.isPending}
            onClose={() => setIsSubModalOpen(null)}
            onSubmit={(formData) => {
              if (!formData.zoneCode || !formData.zoneName) {
                toast.error('Vui lòng nhập mã và tên khu vực');
                return;
              }

              const payload = {
                code: formData.zoneCode,
                name: formData.zoneName,
                capacity: Number(formData.zoneCapacity),
                description: formData.zoneDescription,
                status: formData.zoneStatus,
                branchId: branch?.id || '',
              };

              if (editingSubResource) {
                updateZoneMutation.mutate({ id: editingSubResource.id, payload });
              } else {
                createZoneMutation.mutate(payload);
              }
            }}
          />
        </>
      )}
    </div>
  );
};

export default BranchDetailsModal;
