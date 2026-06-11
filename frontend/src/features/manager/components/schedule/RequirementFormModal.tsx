import React from 'react';
import { X, Trash2, SaveIcon } from 'lucide-react';
import type { ScheduleDataState } from '../../types/schedule.types';

interface RequirementFormModalProps {
  isOpen: boolean;
  onClose: () => void;
  req: any; // Return type of useScheduleRequirements
  schedule: ScheduleDataState;
}

export const RequirementFormModal: React.FC<RequirementFormModalProps> = ({
  isOpen,
  onClose,
  req,
  schedule,
}) => {
  if (!isOpen) return null;

  const handleAddSkillRow = () => {
    req.setSkillReqs([...req.skillReqs, { skillCode: '', mandatory: true }]);
  };

  const handleRemoveSkillRow = (index: number) => {
    const next = [...req.skillReqs];
    next.splice(index, 1);
    req.setSkillReqs(next);
  };

  const handleSkillCodeChange = (index: number, code: string) => {
    const next = [...req.skillReqs];
    next[index].skillCode = code;
    req.setSkillReqs(next);
  };

  const handleSkillMandatoryChange = (index: number, mandatory: boolean) => {
    const next = [...req.skillReqs];
    next[index].mandatory = mandatory;
    req.setSkillReqs(next);
  };

  return (
    <div className="modal-overlay show" style={{ zIndex: 10000 }} onClick={onClose}>
      <div
        className="modal-container"
        onClick={(e) => e.stopPropagation()}
        style={{ maxWidth: '700px', width: '90%' }}
      >
        <div className="modal-header">
          <h2>{req.editingReq ? 'Sửa Ràng buộc Lập lịch' : 'Tạo Ràng buộc Lập lịch'}</h2>
          <button className="close-modal" onClick={onClose}>
            <X size={20} />
          </button>
        </div>
        <form onSubmit={req.handleSubmitReq}>
          <div className="form-row">
            <div className="form-group">
              <label htmlFor="reqFormCode">Mã ràng buộc</label>
              <input
                type="text"
                id="reqFormCode"
                className="form-control"
                required
                disabled={!!req.editingReq}
                placeholder="Ví dụ: REQ_001"
                value={req.reqCode}
                onChange={(e) => req.setReqCode(e.target.value)}
              />
              <small className="text-muted">Chỉ nhập chữ cái, số và dấu gạch dưới.</small>
            </div>
            <div className="form-group">
              <label htmlFor="reqFormName">Tên ràng buộc</label>
              <input
                type="text"
                id="reqFormName"
                className="form-control"
                required
                placeholder="Ví dụ: Yêu cầu Ca Sáng"
                value={req.reqName}
                onChange={(e) => req.setReqName(e.target.value)}
              />
            </div>
          </div>

          <div className="form-row grid-single-column">
            <div className="form-group">
              <label htmlFor="reqFormType">Loại ràng buộc</label>
              <select
                id="reqFormType"
                className="form-control"
                required
                value={req.reqType}
                onChange={(e) => req.setReqType(e.target.value as 'BY_POSITION' | 'BY_SKILLS')}
              >
                <option value="BY_POSITION">Theo Chức vụ</option>
                <option value="BY_SKILLS">Theo Kỹ năng</option>
              </select>
            </div>
          </div>

          <div className="form-row">
            <div className="form-group">
              <label htmlFor="reqFormZone">Khu vực</label>
              <select
                id="reqFormZone"
                className="form-control"
                value={req.reqZoneCode}
                onChange={(e) => req.setReqZoneCode(e.target.value)}
              >
                <option value="">-- Tất cả khu vực --</option>
                {schedule.zonesCache.map((z: any) => (
                  <option key={z.id} value={z.code}>
                    {z.name}
                  </option>
                ))}
              </select>
            </div>
            <div className="form-group">
              <label htmlFor="reqFormShift">Ca làm</label>
              <select
                id="reqFormShift"
                className="form-control"
                value={req.reqShiftCode}
                onChange={(e) => req.setReqShiftCode(e.target.value)}
              >
                <option value="">-- Tất cả ca làm --</option>
                {schedule.shiftsCache.map((s: any) => (
                  <option key={s.id} value={s.code}>
                    {s.name} ({s.startTime} - {s.endTime})
                  </option>
                ))}
              </select>
            </div>
          </div>

          {req.reqType === 'BY_POSITION' ? (
            <div className="form-row grid-single-column">
              <div className="form-group">
                <label htmlFor="reqFormPosition">Chức vụ yêu cầu</label>
                <select
                  id="reqFormPosition"
                  className="form-control"
                  value={req.reqPositionCode}
                  onChange={(e) => req.setReqPositionCode(e.target.value)}
                >
                  <option value="">Mọi chức vụ</option>
                  {req.positionsList.map((p: any) => (
                    <option key={p.id} value={p.code}>
                      {p.name}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          ) : (
            <div className="skill-requirements-section mt-4 mb-4">
              <div className="flex-between mb-2">
                <label>Yêu cầu kỹ năng</label>
                <button
                  type="button"
                  onClick={handleAddSkillRow}
                  className="btn btn-outline btn-sm"
                >
                  + Thêm Kỹ năng
                </button>
              </div>
              <div className="skill-req-list d-flex flex-column gap-2">
                {req.skillReqs.map((row: any, index: number) => (
                  <div key={index} className="d-flex align-items-center gap-2">
                    <select
                      required
                      className="form-control mb-0"
                      style={{ flex: 2 }}
                      value={row.skillCode}
                      onChange={(e) => handleSkillCodeChange(index, e.target.value)}
                    >
                      <option value="">-- Chọn kỹ năng --</option>
                      {req.activeSkillsList.map((skill: any) => (
                        <option key={skill.id} value={skill.code}>
                          {skill.code} - {skill.name}
                        </option>
                      ))}
                    </select>
                    <label
                      className="d-flex align-items-center gap-1 mb-0"
                      style={{ cursor: 'pointer', whiteSpace: 'nowrap' }}
                    >
                      <input
                        type="checkbox"
                        checked={row.mandatory}
                        onChange={(e) => handleSkillMandatoryChange(index, e.target.checked)}
                      />
                      <span>Bắt buộc</span>
                    </label>
                    <button
                      type="button"
                      onClick={() => handleRemoveSkillRow(index)}
                      className="btn btn-danger btn-icon btn-sm"
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

          <div className="form-row grid-single-column">
            <div className="form-group">
              <label htmlFor="reqFormPriority">Độ ưu tiên</label>
              <input
                type="number"
                id="reqFormPriority"
                className="form-control"
                required
                min={1}
                value={req.reqPriority}
                onChange={(e) => req.setReqPriority(Number(e.target.value))}
              />
            </div>
          </div>

          <div className="form-row">
            <div className="form-group">
              <label htmlFor="reqFormDayType">Loại ngày</label>
              <select
                id="reqFormDayType"
                className="form-control"
                value={req.reqDayType}
                onChange={(e) => req.setReqDayType(e.target.value as any)}
              >
                <option value="WEEKDAY">Ngày trong tuần (Weekday)</option>
                <option value="WEEKEND">Cuối tuần (Weekend)</option>
                <option value="HOLIDAY">Ngày lễ (Holiday)</option>
                <option value="SPECIFIC_DATE">Ngày cụ thể</option>
              </select>
            </div>
            <div className="form-group">
              <label htmlFor="reqFormMinStaff">Số nhân sự tối thiểu</label>
              <input
                type="number"
                id="reqFormMinStaff"
                className="form-control"
                required
                min={0}
                value={req.reqMinStaff}
                onChange={(e) => req.setReqMinStaff(Number(e.target.value))}
              />
            </div>
          </div>

          {req.reqDayType === 'SPECIFIC_DATE' && (
            <div className="form-row grid-single-column">
              <div className="form-group">
                <label htmlFor="reqFormSpecificDate">Ngày cụ thể</label>
                <input
                  type="date"
                  id="reqFormSpecificDate"
                  className="form-control"
                  required
                  value={req.reqSpecificDate}
                  onChange={(e) => req.setReqSpecificDate(e.target.value)}
                />
              </div>
            </div>
          )}

          <div className="form-row">
            <div className="form-group">
              <label htmlFor="reqFormEffectDate">Ngày hiệu lực</label>
              <input
                type="date"
                id="reqFormEffectDate"
                className="form-control"
                required
                value={req.reqEffectDate}
                onChange={(e) => req.setReqEffectDate(e.target.value)}
              />
            </div>
            <div className="form-group">
              <label htmlFor="reqFormExpiryDate">Ngày hết hạn (Không bắt buộc)</label>
              <input
                type="date"
                id="reqFormExpiryDate"
                className="form-control"
                placeholder="Không thời hạn"
                value={req.reqExpiryDate}
                onChange={(e) => req.setReqExpiryDate(e.target.value)}
              />
            </div>
          </div>

          {req.editingReq && (
            <div className="form-row grid-single-column">
              <div className="form-group">
                <label htmlFor="reqFormStatus">Trạng thái</label>
                <select
                  id="reqFormStatus"
                  className="form-control"
                  value={req.reqStatus}
                  onChange={(e) => req.setReqStatus(e.target.value)}
                >
                  <option value="A">Hoạt động</option>
                  <option value="D">Ngừng hoạt động</option>
                </select>
              </div>
            </div>
          )}

          <div className="form-row grid-single-column">
            <div className="form-group">
              <label htmlFor="reqFormDesc">Mô tả</label>
              <textarea
                id="reqFormDesc"
                rows={2}
                placeholder="Nhập mô tả thêm về ràng buộc này..."
                value={req.reqDesc}
                onChange={(e) => req.setReqDesc(e.target.value)}
                className="form-control"
              />
            </div>
          </div>

          <div className="modal-footer mt-4 pt-3 border-top">
            <button type="submit" className="btn btn-primary">
              <SaveIcon size={18} /> Lưu
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default RequirementFormModal;
