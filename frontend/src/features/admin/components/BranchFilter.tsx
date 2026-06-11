import type { ActiveStatus } from '@/types/enumerate.types';
import React, { useState } from 'react';
import { Search } from 'lucide-react';

const BranchFilter: React.FC<{
  onSubmit: (form: { code: string; name: string; status: ActiveStatus | '' }) => void;
}> = ({ onSubmit }) => {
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
          <label htmlFor="filterBranchCode">Mã chi nhánh</label>
          <input
            id="filterBranchCode"
            type="text"
            className="form-control"
            placeholder="Tìm theo mã chi nhánh..."
            value={inputCode}
            onChange={(e) => setInputCode(e.target.value)}
          />
        </div>
        <div className="form-group mb-0">
          <label htmlFor="filterBranchName">Tên chi nhánh</label>
          <input
            id="filterBranchName"
            type="text"
            className="form-control"
            placeholder="Tìm theo tên chi nhánh..."
            value={inputName}
            onChange={(e) => setInputName(e.target.value)}
          />
        </div>
        <div className="form-group mb-0">
          <label htmlFor="filterBranchStatus">Trạng thái</label>
          <select
            id="filterBranchStatus"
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

export default BranchFilter;
