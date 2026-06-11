import React, { useState } from 'react';
import type { ActiveStatus } from '@/types/enumerate.types.ts';
import { Search } from 'lucide-react';

const GroupFilter: React.FC<{
  onSubmit: (form: { code: string; name: string; status: ActiveStatus | '' }) => void;
}> = ({ onSubmit }) => {
  // Local input states
  const [inputCode, setInputCode] = useState('');
  const [inputName, setInputName] = useState('');
  const [inputStatus, setInputStatus] = useState<ActiveStatus | ''>('');

  return (
    <div className="glass-panel search-panel mb-3" style={{ padding: '1.25rem' }}>
      <div
        className="search-grid"
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
          gap: '1rem',
        }}
      >
        <div className="form-group mb-0">
          <label htmlFor="filterGroupCode">Mã nhóm</label>
          <input
            id="filterGroupCode"
            type="text"
            className="form-control"
            placeholder="Tìm theo mã nhóm..."
            value={inputCode}
            onChange={(e) => setInputCode(e.target.value)}
          />
        </div>
        <div className="form-group mb-0">
          <label htmlFor="filterGroupName">Tên nhóm</label>
          <input
            id="filterGroupName"
            type="text"
            className="form-control"
            placeholder="Tìm theo tên nhóm..."
            value={inputName}
            onChange={(e) => setInputName(e.target.value)}
          />
        </div>
        <div className="form-group mb-0">
          <label htmlFor="filterGroupStatus">Trạng thái</label>
          <select
            id="filterGroupStatus"
            className="form-control"
            value={inputStatus}
            onChange={(e) => setInputStatus(e.target.value as any)}
          >
            <option value="">Tất cả trạng thái</option>
            <option value="A">Hoạt động</option>
            <option value="D">Ngừng hoạt động</option>
          </select>
        </div>
        <div className="form-group mb-0 flex-end">
          <button
            type="button"
            className="btn btn-primary"
            onClick={() =>
              onSubmit({
                code: inputCode,
                name: inputName,
                status: inputStatus,
              })
            }
          >
            <Search size={18} /> Tìm kiếm
          </button>
        </div>
      </div>
    </div>
  );
};

export default GroupFilter;
