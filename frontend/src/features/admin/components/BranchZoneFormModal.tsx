import type { ZoneResponse } from '@/types/common.types';
import type { ActiveStatus } from '@/types/enumerate.types';
import React, { useState } from 'react';
import { SaveIcon } from 'lucide-react';

type ZoneForm = {
  zoneCode: string;
  zoneName: string;
  zoneCapacity: number;
  zoneDescription: string;
  zoneStatus: ActiveStatus;
};

type BranchZoneFormModalProps = {
  open: boolean;
  zone: ZoneResponse | null;
  isPending: boolean;
  onClose: () => void;
  onSubmit: (form: ZoneForm) => void;
};

const BranchZoneFormModal: React.FC<BranchZoneFormModalProps> = ({
  open,
  zone,
  isPending,
  onClose,
  onSubmit,
}) => {
  // Form states - Zone
  const [zoneCode, setZoneCode] = useState('');
  const [zoneName, setZoneName] = useState('');
  const [zoneCapacity, setZoneCapacity] = useState<number>(10);
  const [zoneDescription, setZoneDescription] = useState('');
  const [zoneStatus, setZoneStatus] = useState<ActiveStatus | null>('A');
  return (
    <div
      className={`modal-overlay${open ? ' show' : ''}`}
      style={{ zIndex: 10000 }}
      onClick={onClose}
    >
      <div className="modal-container" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h2>{zone ? 'Sửa thông tin khu vực' : 'Tạo khu vực mới cho chi nhánh'}</h2>
          <button className="close-modal" onClick={onClose}>
            &times;
          </button>
        </div>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            onSubmit({
              zoneCode,
              zoneName,
              zoneCapacity,
              zoneDescription,
              zoneStatus: zoneStatus || 'A',
            });
          }}
        >
          <div className="form-group">
            <label>Mã khu vực (Ví dụ: Z_A, ZONE_1)</label>
            <input
              type="text"
              required
              disabled={!!zone}
              value={zoneCode}
              onChange={(e) => setZoneCode(e.target.value.toUpperCase())}
            />
          </div>

          <div className="form-group">
            <label>Tên khu vực</label>
            <input
              type="text"
              required
              value={zoneName}
              onChange={(e) => setZoneName(e.target.value)}
              placeholder="Ví dụ: Phân xưởng A, Kho hàng..."
            />
          </div>

          <div className="form-group">
            <label>Sức chứa tối đa (Người / ca trực)</label>
            <input
              type="number"
              required
              min={1}
              value={zoneCapacity}
              onChange={(e) => setZoneCapacity(Number(e.target.value))}
            />
          </div>

          <div className="form-group">
            <label>Mô tả chi tiết</label>
            <textarea
              className="form-control"
              rows={2}
              value={zoneDescription}
              onChange={(e) => setZoneDescription(e.target.value)}
              placeholder="Mô tả chức năng khu vực..."
            />
          </div>

          <div className="form-group">
            <label>Trạng thái</label>
            <select
              className="form-control"
              value={zoneStatus || ''}
              onChange={(e) => setZoneStatus(e.target.value as any)}
            >
              <option value="">-- Chọn trạng thái --</option>
              <option value="A">Hoạt động</option>
              <option value="D">Ngừng hoạt động</option>
            </select>
          </div>

          <div className="modal-footer mt-4 pt-3 border-top">
            <button type="submit" disabled={isPending} className="btn btn-primary">
              <SaveIcon size={18} /> Lưu
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default BranchZoneFormModal;
