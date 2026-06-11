import type { ShiftResponse } from '@/types/common.types';
import React, { useEffect, useState } from 'react';
import { SaveIcon } from 'lucide-react';

type ShiftForm = {
  shiftCode: string;
  shiftName: string;
  startTime: string;
  endTime: string;
  durationHours: number;
  shiftType: string;
  breakMinutes: number;
  colorCode: string;
  shiftStatus: 'A' | 'D' | null;
};

type BranchShiftFormModalProps = {
  open: boolean;
  shift: ShiftResponse | null;
  isPending: boolean;
  onClose: () => void;
  onSubmit: (formData: ShiftForm) => void;
};

const BranchShiftFormModal: React.FC<BranchShiftFormModalProps> = ({
  open,
  shift,
  isPending,
  onClose,
  onSubmit,
}) => {
  // Form states - Shift
  const [shiftCode, setShiftCode] = useState('');
  const [shiftName, setShiftName] = useState('');
  const [startTime, setStartTime] = useState('08:00:00');
  const [endTime, setEndTime] = useState('17:00:00');
  const [durationHours, setDurationHours] = useState<number>(8);
  const [shiftType, setShiftType] = useState<string>('REGULAR');
  const [breakMinutes, setBreakMinutes] = useState<number>(60);
  const [colorCode, setColorCode] = useState('#3b82f6');
  const [shiftStatus, setShiftStatus] = useState<'A' | 'D' | null>('A');

  useEffect(() => {
    (() => {
      setShiftCode(shift?.code || '');
      setShiftName(shift?.name || '');
      setStartTime(shift?.startTime || '08:00:00');
      setEndTime(shift?.endTime || '17:00:00');
      setDurationHours(shift?.durationHours || 8);
      setShiftType(shift?.shiftType || 'REGULAR');
      setBreakMinutes(shift?.breakMinutes || 60);
      setColorCode(shift?.colorCode || '#3b82f6');
      setShiftStatus(shift?.status || 'A');
    })();
  });

  return (
    <div
      className={`modal-overlay ${open ? 'show' : ''}`}
      style={{ zIndex: 10000 }}
      onClick={onClose}
    >
      <div className="modal-container" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h2>{shift != null ? 'Sửa thông tin ca trực' : 'Tạo ca trực mới cho chi nhánh'}</h2>
          <button className="close-modal" onClick={onClose}>
            &times;
          </button>
        </div>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            onSubmit({
              shiftCode,
              shiftName,
              startTime,
              endTime,
              durationHours,
              shiftType,
              breakMinutes,
              colorCode,
              shiftStatus,
            });
          }}
        >
          <div className="form-group">
            <label>Mã ca trực (Ví dụ: HC, CA_1)</label>
            <input
              type="text"
              required
              disabled={!!shift}
              value={shiftCode}
              onChange={(e) => setShiftCode(e.target.value.toUpperCase())}
            />
          </div>

          <div className="form-group">
            <label>Tên ca trực</label>
            <input
              type="text"
              required
              value={shiftName}
              onChange={(e) => setShiftName(e.target.value)}
              placeholder="Ví dụ: Hành chính, Ca sáng..."
            />
          </div>

          <div className="form-row">
            <div className="form-group">
              <label>Giờ bắt đầu</label>
              <input
                type="time"
                required
                value={startTime}
                onChange={(e) => setStartTime(e.target.value)}
              />
            </div>
            <div className="form-group">
              <label>Giờ kết thúc</label>
              <input
                type="time"
                required
                value={endTime}
                onChange={(e) => setEndTime(e.target.value)}
              />
            </div>
          </div>

          <div className="form-row">
            <div className="form-group">
              <label>Thời lượng (Giờ)</label>
              <input
                type="number"
                step="0.5"
                required
                value={durationHours}
                onChange={(e) => setDurationHours(Number(e.target.value))}
              />
            </div>
            <div className="form-group">
              <label>Thời gian nghỉ (Phút)</label>
              <input
                type="number"
                required
                value={breakMinutes}
                onChange={(e) => setBreakMinutes(Number(e.target.value))}
              />
            </div>
          </div>

          <div className="form-row">
            <div className="form-group">
              <label>Màu hiển thị lịch</label>
              <input
                type="color"
                value={colorCode}
                onChange={(e) => setColorCode(e.target.value)}
                style={{ height: '38px', padding: '2px', cursor: 'pointer' }}
              />
            </div>
            <div className="form-group">
              <label>Trạng thái</label>
              <select
                className="form-control"
                value={shiftStatus || ''}
                onChange={(e) => setShiftStatus(e.target.value as any)}
              >
                <option value="">-- Chọn trạng thái --</option>
                <option value="A">Hoạt động</option>
                <option value="D">Ngừng hoạt động</option>
              </select>
            </div>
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

export default BranchShiftFormModal;
