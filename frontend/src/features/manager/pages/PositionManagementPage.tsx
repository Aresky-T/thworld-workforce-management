import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import api from '@/apis';
import toast from 'react-hot-toast';
import Pagination from '@/components/common/Pagination';
import { formatDateTimeVi } from '@/utils/dateHelper';
import { Search } from 'lucide-react';

interface SelectedSkillRow {
  code: string;
  mandatory: boolean;
}

export const PositionManagementPage = () => {
  // Filters & Pagination state
  const [page, setPage] = useState(0);
  const [size, setSize] = useState(10);

  // Local input states for filters
  const [inputCode, setInputCode] = useState('');
  const [inputName, setInputName] = useState('');

  // Active query parameters
  const [filterCode, setFilterCode] = useState('');
  const [filterName, setFilterName] = useState('');

  // Modal State
  const [isOpen, setIsOpen] = useState(false);
  const [isDetailLoading, setIsDetailLoading] = useState(false);

  // Form input states
  const [posCode, setPosCode] = useState('');
  const [posName, setPosName] = useState('');
  const [posDesc, setPosDesc] = useState('');
  const [selectedSkills, setSelectedSkills] = useState<SelectedSkillRow[]>([]);

  // Query: Fetch positions list
  const { data: positionsRes, isLoading } = useQuery({
    queryKey: ['positionsManagerList', page, size, filterCode, filterName],
    queryFn: () =>
      api.common.getAllPositionsWithFilter(
        {
          code: filterCode || undefined,
          name: filterName || undefined,
        },
        { page, size, sort: ['createdAt,desc'] }
      ),
  });

  const positionsData = positionsRes?.data?.data;
  const positionsList = positionsData?.content || [];
  const totalPages = positionsData?.totalPages || 0;
  const totalElements = positionsData?.totalElements || 0;

  // Query: Fetch all skills for dropdown selection
  const { data: allSkillsRes } = useQuery({
    queryKey: ['allActiveSkillsDropdown'],
    queryFn: () => api.common.getAllSkillsWithFilter({ status: 'A' }, { page: 0, size: 1000 }),
  });
  const activeSkillsList = allSkillsRes?.data?.data?.content || [];

  // Action handlers
  const handleSearch = () => {
    setFilterCode(inputCode);
    setFilterName(inputName);
    setPage(0);
  };

  const handleOpenEdit = async (position: any) => {
    setIsOpen(true);
    setIsDetailLoading(true);
    setPosCode(position.code || '');
    setPosName(position.name || '');
    setPosDesc(position.description || '');
    setSelectedSkills([]);

    try {
      const res = await api.common.getPositionById(position.id);
      const detail = res.data?.data;
      if (detail && detail.skills) {
        setSelectedSkills(
          detail.skills.map((s: any) => ({
            code: s.code || '',
            mandatory: s.mandatory || false,
          }))
        );
      }
    } catch {
      toast.error('Không thể tải danh sách kỹ năng của chức vụ');
    } finally {
      setIsDetailLoading(false);
    }
  };

  const handleClose = () => {
    setIsOpen(false);
    setSelectedSkills([]);
  };

  // Skill row modifiers
  const handleSkillCodeChange = (index: number, code: string) => {
    const next = [...selectedSkills];
    next[index].code = code;
    setSelectedSkills(next);
  };

  const handleSkillMandatoryChange = (index: number, mandatory: boolean) => {
    const next = [...selectedSkills];
    next[index].mandatory = mandatory;
    setSelectedSkills(next);
  };

  return (
    <div className="tab-pane active">
      {/* Header bar */}
      <div
        className="glass-panel mb-3 d-flex justify-content-between align-items-center"
        style={{ padding: '1rem 1.5rem' }}
      >
        <h3 style={{ fontSize: '1.1rem', fontWeight: 700, margin: 0 }}>
          Quản lý Chức vụ (Positions)
        </h3>
      </div>

      {/* Search filters panel */}
      <div className="glass-panel search-panel mb-3">
        <div className="search-grid">
          <div className="form-group">
            <label htmlFor="filterPosCode">Mã chức vụ</label>
            <input
              type="text"
              id="filterPosCode"
              className="form-control"
              placeholder="Tìm theo mã..."
              value={inputCode}
              onChange={(e) => setInputCode(e.target.value)}
            />
          </div>
          <div className="form-group">
            <label htmlFor="filterPosName">Tên chức vụ</label>
            <input
              type="text"
              id="filterPosName"
              className="form-control"
              placeholder="Tìm theo tên..."
              value={inputName}
              onChange={(e) => setInputName(e.target.value)}
            />
          </div>
          <div className="form-group flex-end">
            <button onClick={handleSearch} className="btn btn-primary">
              <Search size={18} /> Tìm kiếm
            </button>
          </div>
        </div>
      </div>

      {/* Positions list table */}
      <div className="glass-panel">
        <div className="table-container">
          {isLoading ? (
            <div className="text-center py-5 text-muted">Đang tải danh sách chức vụ...</div>
          ) : (
            <table className="data-table">
              <thead>
                <tr>
                  <th>STT</th>
                  <th>Mã chức vụ</th>
                  <th>Tên chức vụ</th>
                  <th>Ngày tạo</th>
                  <th>Thao tác</th>
                </tr>
              </thead>
              <tbody>
                {positionsList.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="empty-state">
                      Không tìm thấy chức vụ nào.
                    </td>
                  </tr>
                ) : (
                  positionsList.map((pos, index) => {
                    return (
                      <tr key={pos.id}>
                        <td>{page * size + index + 1}</td>
                        <td>
                          <strong>{pos.code}</strong>
                        </td>
                        <td>{pos.name}</td>
                        <td>
                          <span className="badge badge-outline">
                            {formatDateTimeVi(pos.createdAt || '')}
                          </span>
                        </td>
                        <td className="cell-actions">
                          <button
                            onClick={() => handleOpenEdit(pos)}
                            className="btn btn-outline btn-sm"
                            title="Chi tiết"
                          >
                            Chi tiết
                          </button>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          )}
        </div>

        {/* Pagination */}
        {totalElements > 0 && (
          <Pagination
            page={page}
            size={size}
            totalPages={totalPages}
            totalElements={totalElements}
            setPage={setPage}
            setSize={setSize}
          />
        )}
      </div>

      {/* Create / Edit Modal */}
      {isOpen && (
        <div className="modal-overlay show" onClick={handleClose}>
          <div
            className="modal-container"
            onClick={(e) => e.stopPropagation()}
            style={{ maxWidth: '600px' }}
          >
            <div className="modal-header">
              <h2>Chi tiết Chức vụ: {posName}</h2>
              <button className="close-modal" onClick={handleClose}>
                &times;
              </button>
            </div>
            {isDetailLoading ? (
              <div className="text-center py-5 text-muted">
                Đang truy vấn kỹ năng chức vụ từ máy chủ...
              </div>
            ) : (
              <form onSubmit={(e) => e.preventDefault()}>
                <fieldset disabled style={{ border: 'none', padding: 0, margin: 0 }}>
                  <div className="form-group">
                    <label htmlFor="posFormCode">Mã chức vụ</label>
                    <input
                      type="text"
                      id="posFormCode"
                      required
                      placeholder="Ví dụ: SR_COOK"
                      value={posCode}
                      onChange={(e) => setPosCode(e.target.value)}
                    />
                  </div>

                  <div className="form-group">
                    <label htmlFor="posFormName">Tên chức vụ</label>
                    <input
                      type="text"
                      id="posFormName"
                      required
                      placeholder="Ví dụ: Đầu bếp chính"
                      value={posName}
                      onChange={(e) => setPosName(e.target.value)}
                    />
                  </div>

                  <div className="form-group">
                    <label htmlFor="posFormDesc">Mô tả</label>
                    <textarea
                      id="posFormDesc"
                      rows={2}
                      placeholder="Mô tả công việc chức vụ..."
                      value={posDesc}
                      onChange={(e) => setPosDesc(e.target.value)}
                      className="form-control"
                      style={{
                        width: '100%',
                        padding: '0.5rem',
                        borderRadius: '8px',
                        border: '1px solid var(--surface-border)',
                        background: 'rgba(255,255,255,0.03)',
                        color: 'var(--text-main)',
                      }}
                    />
                  </div>

                  {/* Required Skills list */}
                  <div className="skill-selection-section mt-4">
                    <div className="d-flex justify-content-between align-items-center mb-2">
                      <label className="fw-semibold">Kỹ năng bắt buộc (Required Skills)</label>
                    </div>

                    <div
                      className="d-flex flex-column gap-2 max-height-container"
                      style={{ maxHeight: '200px', overflowY: 'auto' }}
                    >
                      {selectedSkills.length === 0 ? (
                        <p className="text-muted text-sm text-center my-2">
                          Không yêu cầu kỹ năng cụ thể nào.
                        </p>
                      ) : (
                        selectedSkills.map((row, index) => (
                          <div
                            key={index}
                            className="d-flex align-items-center gap-2"
                            style={{
                              background: 'rgba(255,255,255,0.02)',
                              padding: '6px',
                              borderRadius: '8px',
                              border: '1px solid var(--surface-border)',
                            }}
                          >
                            <select
                              required
                              className="form-control mb-0 py-1"
                              style={{ flex: 2, height: 'auto' }}
                              value={row.code}
                              onChange={(e) => handleSkillCodeChange(index, e.target.value)}
                            >
                              <option value="">-- Chọn kỹ năng --</option>
                              {activeSkillsList.map((skill: any) => (
                                <option key={skill.id} value={skill.code}>
                                  {skill.code} - {skill.name}
                                </option>
                              ))}
                            </select>

                            <label
                              className="d-flex align-items-center gap-1 mb-0"
                              style={{ cursor: 'pointer', fontSize: '0.85rem' }}
                            >
                              <input
                                type="checkbox"
                                checked={row.mandatory}
                                onChange={(e) =>
                                  handleSkillMandatoryChange(index, e.target.checked)
                                }
                                style={{ width: '16px', height: '16px', margin: 0 }}
                              />
                              <span>Bắt buộc</span>
                            </label>
                          </div>
                        ))
                      )}
                    </div>
                  </div>
                </fieldset>

                <div className="modal-footer mt-4 pt-3 border-top">
                  <button type="button" onClick={handleClose} className="btn btn-outline">
                    Đóng
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
export default PositionManagementPage;
