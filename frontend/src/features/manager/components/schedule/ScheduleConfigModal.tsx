import React, { useState } from 'react';
import { X, Edit2, Trash2, Plus, Search } from 'lucide-react';
import type { WeekNavigation, ScheduleDataState, SolverJobState } from '../../types/schedule.types';
import RequirementFormModal from './RequirementFormModal';
import Pagination from '@/components/common/Pagination';

interface ScheduleConfigModalProps {
  isOpen: boolean;
  onClose: () => void;
  week: WeekNavigation;
  schedule: ScheduleDataState;
  solver: SolverJobState;
  req: any; // Return type of useScheduleRequirements
  modalTab: 'general' | 'requirements';
  setModalTab: (tab: 'general' | 'requirements') => void;
}

export const ScheduleConfigModal: React.FC<ScheduleConfigModalProps> = ({
  isOpen,
  onClose,
  week,
  schedule,
  solver,
  req,
  modalTab,
  setModalTab,
}) => {
  const [scheduleName, setScheduleName] = useState('Lịch tuần mới');

  if (!isOpen) return null;

  const handleGeneralSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    solver.handleStartSolver(scheduleName);
    onClose();
  };

  return (
    <div className="modal-overlay show" onClick={onClose}>
      <div
        className="modal-container"
        onClick={(e) => e.stopPropagation()}
        style={{ maxWidth: '1000px', width: '95%' }}
      >
        <div className="modal-header">
          <h2>Cấu hình Lập lịch</h2>
          <button className="close-modal" onClick={onClose}>
            <X size={20} />
          </button>
        </div>

        {/* Modal Tabs */}
        <div className="modal-tabs">
          <div
            className={`modal-tab ${modalTab === 'general' ? 'active' : ''}`}
            onClick={() => setModalTab('general')}
          >
            Cấu hình chung
          </div>
          <div
            className={`modal-tab ${modalTab === 'requirements' ? 'active' : ''}`}
            onClick={() => setModalTab('requirements')}
          >
            Yêu cầu ràng buộc
          </div>
        </div>

        <div className="modal-body">
          {modalTab === 'general' ? (
            <form onSubmit={handleGeneralSubmit} id="scheduleForm">
              <div className="form-group">
                <label htmlFor="scheduleName">Tên lịch làm việc</label>
                <input
                  type="text"
                  id="scheduleName"
                  className="form-control"
                  required
                  value={scheduleName}
                  onChange={(e) => setScheduleName(e.target.value)}
                  placeholder="Ví dụ: Kế hoạch Tuần mới"
                />
              </div>

              <div className="form-row">
                <div className="form-group">
                  <label htmlFor="weekStart">Ngày bắt đầu tuần</label>
                  <input
                    type="date"
                    id="weekStart"
                    className="form-control"
                    disabled
                    value={week.startStr}
                  />
                </div>
                <div className="form-group">
                  <label htmlFor="weekEnd">Ngày kết thúc tuần</label>
                  <input
                    type="date"
                    id="weekEnd"
                    className="form-control"
                    disabled
                    value={week.endStr}
                  />
                </div>
              </div>

              <div className="modal-footer mt-4 pt-3 border-top">
                <button
                  type="submit"
                  id="generateBtn"
                  disabled={solver.startSolverMutation.isPending}
                  className="btn btn-primary"
                >
                  {solver.startSolverMutation.isPending ? 'Đang kích hoạt...' : 'Tự động Lập lịch'}
                </button>
              </div>
            </form>
          ) : (
            <div id="gridByRequirement">
              <div className="list-view">
                {/* Requirement Button Panel */}
                <div
                  className="glass-panel mb-3 d-flex justify-content-between align-items-center"
                  style={{ padding: '1rem 1.5rem' }}
                >
                  <span style={{ fontWeight: 'bold' }}>Danh sách yêu cầu cho lập lịch</span>
                  <button
                    type="button"
                    onClick={req.handleOpenCreateReq}
                    className="btn btn-create btn-sm"
                  >
                    <Plus size={16} /> Thêm Ràng buộc
                  </button>
                </div>
                {/* Requirement Search Panel */}
                <div className="search-panel mb-3">
                  <div className="search-grid">
                    <div className="form-group">
                      <label htmlFor="filterReqZone">Khu vực</label>
                      <select
                        id="filterReqZone"
                        className="form-control"
                        value={req.inputReqZoneId}
                        onChange={(e) => req.setInputReqZoneId(e.target.value)}
                      >
                        <option value="">Tất cả khu vực</option>
                        {schedule.zonesCache.map((z: any) => (
                          <option key={z.id} value={z.id}>
                            {z.name}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div className="form-group">
                      <label htmlFor="filterReqShift">Ca làm</label>
                      <select
                        id="filterReqShift"
                        className="form-control"
                        value={req.inputReqShiftId}
                        onChange={(e) => req.setInputReqShiftId(e.target.value)}
                      >
                        <option value="">Tất cả ca</option>
                        {schedule.shiftsCache.map((s: any) => (
                          <option key={s.id} value={s.id}>
                            {s.name} ({s.startTime} - {s.endTime})
                          </option>
                        ))}
                      </select>
                    </div>
                    <div className="form-group">
                      <label htmlFor="filterReqDayType">Loại ngày</label>
                      <select
                        id="filterReqDayType"
                        className="form-control"
                        value={req.inputReqDayType}
                        onChange={(e) => req.setInputReqDayType(e.target.value)}
                      >
                        <option value="">Tất cả loại</option>
                        <option value="SPECIFIC_DATE">Ngày cụ thể</option>
                        <option value="WEEKDAY">Ngày thường (Weekday)</option>
                        <option value="WEEKEND">Cuối tuần (Weekend)</option>
                      </select>
                    </div>
                    <div className="form-group flex-end">
                      <button onClick={req.handleReqSearch} className="btn btn-primary">
                        <Search size={18} /> Tìm kiếm
                      </button>
                    </div>
                  </div>
                </div>

                <div className="table-container">
                  {req.isReqLoading ? (
                    <div className="text-center py-5 text-muted">
                      Đang tải danh sách ràng buộc...
                    </div>
                  ) : (
                    <table id="scheduleRequirementGrid" className="data-table">
                      <thead>
                        <tr>
                          <th>STT</th>
                          <th>Mã</th>
                          <th>Tên ràng buộc</th>
                          <th>Loại</th>
                          <th>Khu vực</th>
                          <th>Ca làm</th>
                          <th>Chức vụ yêu cầu</th>
                          <th>Kỹ năng</th>
                          <th>Loại ngày</th>
                          <th>Số lượng tối thiểu</th>
                          <th>Hiệu lực/Hết hạn</th>
                          <th>Trạng thái</th>
                          <th>Thao tác</th>
                        </tr>
                      </thead>
                      <tbody>
                        {req.requirementsList.length === 0 ? (
                          <tr>
                            <td colSpan={12} className="empty-state text-center py-4">
                              Không có dữ liệu yêu cầu ràng buộc
                            </td>
                          </tr>
                        ) : (
                          req.requirementsList.map((item: any, index: number) => {
                            const isActive =
                              item.activeStatus === 'A' || item.activeStatus === 'ACTIVE';
                            const zone = schedule.zonesCache.find((z: any) => z.id === item.zoneId);
                            const shift = schedule.shiftsCache.find(
                              (s: any) => s.id === item.shiftId
                            );
                            const pos = req.positionsList.find(
                              (p: any) => p.id === item.positionId
                            );

                            const effect = item.effectDate
                              ? new Date(item.effectDate).toLocaleDateString('vi-VN')
                              : 'N/A';
                            const expiry = item.expiryDate
                              ? new Date(item.expiryDate).toLocaleDateString('vi-VN')
                              : 'Không thời hạn';

                            const targetPosition =
                              item.type === 'BY_POSITION' ? pos?.name || 'Mọi chức vụ' : '-';

                            let targetSkills = '-';
                            if (item.type === 'BY_SKILLS') {
                              if (item.skillRequirements && item.skillRequirements.length > 0) {
                                targetSkills = item.skillRequirements
                                  .map((sr: any) => {
                                    const sk = req.activeSkillsList.find(
                                      (s: any) => s.id === sr.skillId
                                    );
                                    return `${sk ? sk.name : sr.skillId}${sr.mandatory ? '*' : ''}`;
                                  })
                                  .join(', ');
                              } else {
                                targetSkills = 'Mọi kỹ năng';
                              }
                            }

                            let dayTypeDisplay = item.dayType;
                            if (item.dayType === 'WEEKDAY') dayTypeDisplay = 'Ngày thường';
                            else if (item.dayType === 'WEEKEND') dayTypeDisplay = 'Cuối tuần';
                            else if (item.dayType === 'HOLIDAY') dayTypeDisplay = 'Ngày lễ';
                            else if (item.dayType === 'SPECIFIC_DATE') {
                              dayTypeDisplay = item.specificDate
                                ? new Date(item.specificDate).toLocaleDateString('vi-VN')
                                : 'Ngày cụ thể';
                            }

                            return (
                              <tr key={item.id}>
                                <td>{req.reqPage * req.reqSize + index + 1}</td>
                                <td>
                                  <code>{item.code}</code>
                                </td>
                                <td>{item.name}</td>
                                <td>
                                  <span
                                    className={`badge ${
                                      item.type === 'BY_POSITION'
                                        ? 'badge-outline'
                                        : 'badge-warning'
                                    }`}
                                  >
                                    {item.type === 'BY_POSITION' ? 'Theo chức vụ' : 'Theo kỹ năng'}
                                  </span>
                                </td>
                                <td>
                                  <span className="text-nowrap">{zone ? zone.name : '-'}</span>
                                </td>
                                <td>
                                  <span className="text-nowrap">{shift ? shift.name : '-'}</span>
                                </td>
                                <td>
                                  <span className="text-nowrap">{targetPosition}</span>
                                </td>
                                <td>{targetSkills}</td>
                                <td>{dayTypeDisplay}</td>
                                <td>
                                  <span className="badge badge-primary">{item.minStaffCount}</span>
                                </td>
                                <td className="text-xs">
                                  <div className="text-nowrap">{effect}</div>
                                  <div className="text-nowrap">
                                    {'->'} {expiry}
                                  </div>
                                </td>
                                <td>
                                  <span
                                    className={`badge ${
                                      isActive ? 'badge-success' : 'badge-error'
                                    }`}
                                  >
                                    {isActive ? 'Hoạt động' : 'Ngừng hoạt động'}
                                  </span>
                                </td>
                                <td>
                                  <div className="cell-actions">
                                    <button
                                      onClick={() =>
                                        req.handleOpenEditReq(
                                          item,
                                          schedule.zonesCache,
                                          schedule.shiftsCache
                                        )
                                      }
                                      className="btn btn-outline btn-sm"
                                      title="Sửa"
                                      style={{ marginRight: '4px' }}
                                    >
                                      <Edit2 size={12} /> Sửa
                                    </button>
                                    <button
                                      onClick={() => req.handleDeleteReq(item.id, item.name)}
                                      className="btn btn-danger btn-sm"
                                      title="Xóa"
                                    >
                                      <Trash2 size={12} /> Xóa
                                    </button>
                                  </div>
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
                {req.totalElements > 0 && (
                  <Pagination
                    page={req.reqPage}
                    size={req.reqSize}
                    setPage={req.setReqPage}
                    setSize={req.setReqSize}
                    totalPages={req.totalPages}
                    totalElements={req.totalElements}
                  />
                )}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Nested Requirement Form Modal */}
      <RequirementFormModal
        isOpen={req.isReqFormOpen}
        onClose={() => req.setIsReqFormOpen(false)}
        req={req}
        schedule={schedule}
      />
    </div>
  );
};

export default ScheduleConfigModal;
