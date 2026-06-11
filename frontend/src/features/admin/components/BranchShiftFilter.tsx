import type { ActiveStatus } from '@/types/enumerate.types';
import React, { useState } from 'react';
import { Search } from 'lucide-react';

type BranchShiftFilterProps = {
  onSubmit: (filterForm: {
    shiftCode: string;
    shiftName: string;
    shiftType: string;
    shiftStatus: ActiveStatus | '';
  }) => void;
};

const BranchShiftFilter: React.FC<BranchShiftFilterProps> = ({ onSubmit }) => {
  // Local filter states for Branch Shift tab
  const [shiftCode, setShiftCode] = useState('');
  const [shiftName, setShiftName] = useState('');
  const [shiftType, setShiftType] = useState('');
  const [shiftStatus, setShiftStatus] = useState<ActiveStatus | ''>('');

  return (
    <div
      className="search-panel mb-3"
      style={{
        padding: '1rem',
        background: 'rgba(255, 255, 255, 0.02)',
        border: '1px solid var(--surface-border)',
        borderRadius: '8px',
      }}
    >
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))',
          gap: '0.75rem',
          alignItems: 'end',
        }}
      >
        <div className="form-group mb-0">
          <label htmlFor="modalFilterShiftCode" style={{ fontSize: '0.8rem' }}>
            Mã ca làm
          </label>
          <input
            id="modalFilterShiftCode"
            type="text"
            className="form-control"
            style={{ padding: '0.4rem 0.6rem', fontSize: '0.85rem', height: 'auto' }}
            placeholder="Mã..."
            value={shiftCode}
            onChange={(e) => setShiftCode(e.target.value)}
          />
        </div>
        <div className="form-group mb-0">
          <label htmlFor="modalFilterShiftName" style={{ fontSize: '0.8rem' }}>
            Tên ca làm
          </label>
          <input
            id="modalFilterShiftName"
            type="text"
            className="form-control"
            style={{ padding: '0.4rem 0.6rem', fontSize: '0.85rem', height: 'auto' }}
            placeholder="Tên ca..."
            value={shiftName}
            onChange={(e) => setShiftName(e.target.value)}
          />
        </div>
        <div className="form-group mb-0">
          <label htmlFor="modalFilterShiftType" style={{ fontSize: '0.8rem' }}>
            Loại ca
          </label>
          <select
            id="modalFilterShiftType"
            className="form-control"
            style={{ padding: '0.4rem 0.6rem', fontSize: '0.85rem', height: 'auto' }}
            value={shiftType}
            onChange={(e) => setShiftType(e.target.value)}
          >
            <option value="">Tất cả loại ca</option>
            <option value="MORNING">Ca sáng (Morning)</option>
            <option value="AFTERNOON">Ca chiều (Afternoon)</option>
            <option value="NIGHT">Ca đêm (Night)</option>
          </select>
        </div>
        <div className="form-group mb-0">
          <label htmlFor="modalFilterShiftStatus" style={{ fontSize: '0.8rem' }}>
            Trạng thái
          </label>
          <select
            id="modalFilterShiftStatus"
            className="form-control"
            style={{ padding: '0.4rem 0.6rem', fontSize: '0.85rem', height: 'auto' }}
            value={shiftStatus || ''}
            onChange={(e) => setShiftStatus(e.target.value as any)}
          >
            <option value="">Tất cả trạng thái</option>
            <option value="A">Hoạt động</option>
            <option value="D">Ngừng hoạt động</option>
          </select>
        </div>
        <div className="form-group mb-0">
          <button
            type="button"
            className="btn btn-primary btn-sm"
            onClick={() =>
              onSubmit({
                shiftCode,
                shiftName,
                shiftType,
                shiftStatus,
              })
            }
            style={{ height: '32px' }}
          >
            <Search size={18} /> Tìm kiếm
          </button>
        </div>
      </div>
    </div>
  );
};

export default BranchShiftFilter;
