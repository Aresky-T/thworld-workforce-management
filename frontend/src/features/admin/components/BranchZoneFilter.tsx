import type { ActiveStatus } from '@/types/enumerate.types';
import React, { useState } from 'react';
import { Search } from 'lucide-react';

const BranchZoneFilter: React.FC<{
  onSubmit: (form: { zoneCode: string; zoneName: string; zoneStatus: ActiveStatus | '' }) => void;
}> = ({ onSubmit }) => {
  // Local filter states for Branch Zone tab
  const [zoneCode, setZoneCode] = useState('');
  const [zoneName, setZoneName] = useState('');
  const [zoneStatus, setZoneStatus] = useState<ActiveStatus | ''>('');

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
          <label htmlFor="modalFilterZoneCode" style={{ fontSize: '0.8rem' }}>
            Mã khu vực
          </label>
          <input
            id="modalFilterZoneCode"
            type="text"
            className="form-control"
            style={{ padding: '0.4rem 0.6rem', fontSize: '0.85rem', height: 'auto' }}
            placeholder="Mã..."
            value={zoneCode}
            onChange={(e) => setZoneCode(e.target.value)}
          />
        </div>
        <div className="form-group mb-0">
          <label htmlFor="modalFilterZoneName" style={{ fontSize: '0.8rem' }}>
            Tên khu vực
          </label>
          <input
            id="modalFilterZoneName"
            type="text"
            className="form-control"
            style={{ padding: '0.4rem 0.6rem', fontSize: '0.85rem', height: 'auto' }}
            placeholder="Tên..."
            value={zoneName}
            onChange={(e) => setZoneName(e.target.value)}
          />
        </div>
        <div className="form-group mb-0">
          <label htmlFor="modalFilterZoneStatus" style={{ fontSize: '0.8rem' }}>
            Trạng thái
          </label>
          <select
            id="modalFilterZoneStatus"
            className="form-control"
            style={{ padding: '0.4rem 0.6rem', fontSize: '0.85rem', height: 'auto' }}
            value={zoneStatus}
            onChange={(e) => setZoneStatus(e.target.value as any)}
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
            onClick={() => onSubmit({ zoneCode, zoneName, zoneStatus })}
          >
            <Search size={18} /> Tìm kiếm
          </button>
        </div>
      </div>
    </div>
  );
};

export default BranchZoneFilter;
