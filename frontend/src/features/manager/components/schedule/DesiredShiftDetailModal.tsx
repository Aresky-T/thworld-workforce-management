import React from 'react';
import { createPortal } from 'react-dom';
import { X } from 'lucide-react';
import { showConfirm } from '@/components/common/ConfirmModal';
import type { ScheduleDataState } from '../../types/schedule.types';

interface DesiredShiftDetailModalProps {
  desiredShift: any | null;
  schedule: ScheduleDataState;
  onClose: () => void;
  onApprove: (id: string) => void;
  onReject: (id: string) => void;
}

const DesiredShiftDetailModal: React.FC<DesiredShiftDetailModalProps> = ({
  desiredShift,
  schedule,
  onClose,
  onApprove,
  onReject,
}) => {
  if (!desiredShift) return null;

  const staffObj = schedule.staffsCache.find(
    (s) => String(s.id) === String(desiredShift.staffId)
  );
  const shiftDetail = desiredShift.shiftId
    ? schedule.getShiftDetails(desiredShift.shiftId)
    : null;
  const isPending =
    desiredShift.approveStatus === 'N' ||
    desiredShift.approveStatus === 'PENDING';

  return createPortal(
    <div className="modal-overlay show" onClick={onClose}>
      <div
        className="modal-container"
        onClick={(e) => e.stopPropagation()}
        style={{ maxWidth: '500px', width: '90%' }}
      >
        <div className="modal-header">
          <h2>Chi tiết Ca làm Mong muốn</h2>
          <button className="close-modal" onClick={onClose}>
            <X size={18} />
          </button>
        </div>
        <div className="modal-body">
          <div
            className="leave-detail-card glass-panel p-3 mb-4"
            style={{
              background: 'rgba(255, 255, 255, 0.4)',
              borderRadius: '12px',
              border: '1px solid rgba(226, 232, 240, 0.8)',
            }}
          >
            <div className="d-flex align-items-center gap-3 mb-3">
              <div
                style={{
                  width: '40px',
                  height: '40px',
                  borderRadius: '50%',
                  background: '#fbbf24',
                  color: '#fff',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  fontWeight: 'bold',
                }}
              >
                {staffObj?.fullName?.slice(0, 2).toUpperCase()}
              </div>
              <div>
                <h3
                  className="mb-0 fw-bold"
                  style={{ fontSize: '1rem', color: '#1e1b4b' }}
                >
                  {staffObj?.fullName || 'Nhân viên'}
                </h3>
                <small className="text-muted">Mã: {staffObj?.code || 'N/A'}</small>
              </div>
            </div>
            <hr style={{ borderColor: '#e2e8f0', margin: '10px 0' }} />
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: '1fr 1fr',
                gap: '10px',
                fontSize: '0.85rem',
              }}
            >
              <div>
                <span className="text-muted d-block text-xs uppercase">
                  Ca làm đăng ký
                </span>
                <strong>
                  {shiftDetail
                    ? `${shiftDetail.name} (${shiftDetail.startTime?.slice(0, 5)}-${shiftDetail.endTime?.slice(0, 5)})`
                    : `Ca ID: ${desiredShift.shiftId}`}
                </strong>
              </div>
              <div>
                <span className="text-muted d-block text-xs uppercase">Ngày trực</span>
                <strong>
                  {desiredShift.workDate
                    ? new Date(desiredShift.workDate).toLocaleDateString('vi-VN')
                    : ''}
                </strong>
              </div>
            </div>
            <div className="mt-3">
              <span className="text-muted text-xs uppercase">Lý do đăng ký</span>
              <div
                style={{
                  background: '#f8fafc',
                  padding: '6px 10px',
                  borderRadius: '6px',
                  fontSize: '0.85rem',
                  fontStyle: 'italic',
                  color: '#475569',
                  border: '1px solid #e2e8f0',
                  marginTop: '4px',
                }}
              >
                {desiredShift.reason || 'Không ghi lý do.'}
              </div>
            </div>
            <div className="mt-3">
              <span className="text-muted text-xs mr-2">Trạng thái:</span>
              <span
                className={`badge ${
                  desiredShift.approveStatus === 'A' || desiredShift.approveStatus === 'APPROVED'
                    ? 'badge-success'
                    : desiredShift.approveStatus === 'R' || desiredShift.approveStatus === 'REJECTED'
                      ? 'badge-danger'
                      : 'badge-warning'
                }`}
              >
                {desiredShift.approveStatus === 'A' ||
                desiredShift.approveStatus === 'APPROVED'
                  ? 'Đã duyệt'
                  : desiredShift.approveStatus === 'R' ||
                      desiredShift.approveStatus === 'REJECTED'
                    ? 'Từ chối'
                    : 'Chờ duyệt'}
              </span>
            </div>
            {isPending && (
              <div className="d-flex gap-2 mt-4 pt-3 border-top">
                <button
                  type="button"
                  className="btn btn-success flex-1"
                  onClick={async () => {
                    const conf = await showConfirm(
                      `Phê duyệt đăng ký ca làm của ${staffObj?.fullName || 'nhân viên'}?`
                    );
                    if (conf) {
                      onApprove(desiredShift.id);
                      onClose();
                    }
                  }}
                >
                  Phê duyệt
                </button>
                <button
                  type="button"
                  className="btn btn-danger flex-1"
                  onClick={async () => {
                    const conf = await showConfirm(
                      `Từ chối đăng ký ca làm của ${staffObj?.fullName || 'nhân viên'}?`
                    );
                    if (conf) {
                      onReject(desiredShift.id);
                      onClose();
                    }
                  }}
                >
                  Từ chối
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>,
    document.body
  );
};

export default DesiredShiftDetailModal;
