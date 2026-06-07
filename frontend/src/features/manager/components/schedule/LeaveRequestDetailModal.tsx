import React, { useMemo } from 'react';
import { createPortal } from 'react-dom';
import { X } from 'lucide-react';
import type { LeaveRequestResponse, ScheduleDataState } from '../../types/schedule.types';
import showConfirm from '@/components/common/ConfirmModal';

type LeaveRequestDetailModalProps = {
  leaveRequest: LeaveRequestResponse;
  schedule: ScheduleDataState;
  onApprove: (id: string) => void;
  onReject: (id: string) => void;
  onClose: () => void;
};

const LeaveRequestDetailModal: React.FC<LeaveRequestDetailModalProps> = ({
  leaveRequest,
  schedule,
  onApprove,
  onReject,
  onClose,
}) => {
  const leaveTypeNameRendered = useMemo(() => {
    switch (leaveRequest.leaveType) {
      case 'PERSONAL':
        return 'Lý do cá nhân';
      case 'SICK_LEAVE':
        return 'Nghỉ ốm';
      case 'ANNUAL_LEAVE':
        return 'Nghỉ phép năm';
      case 'UNPAID':
        return 'Nghỉ không lương';
      case 'MATERNITY':
        return 'Nghỉ thai sản';
      default:
        return leaveRequest.leaveType;
    }
  }, [leaveRequest.leaveType]);

  return createPortal(
    <div className="modal-overlay show" onClick={onClose}>
      <div
        className="modal-container"
        onClick={(e) => e.stopPropagation()}
        style={{ maxWidth: '500px', width: '90%' }}
      >
        <div className="modal-header">
          <h2>Chi tiết Yêu cầu Nghỉ phép</h2>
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
            {(() => {
              const staffObj = schedule.staffsCache.find(
                (s) => String(s.id) === String(leaveRequest.staffId)
              );
              const shiftDetail = leaveRequest.shiftId
                ? schedule.getShiftDetails(leaveRequest.shiftId)
                : null;
              const isPending = leaveRequest.status === 'N' || leaveRequest.status === 'PENDING';
              return (
                <>
                  <div className="d-flex align-items-center gap-3 mb-3">
                    <div
                      style={{
                        width: '40px',
                        height: '40px',
                        borderRadius: '50%',
                        background: '#4f46e5',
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
                      <h3 className="mb-0 fw-bold" style={{ fontSize: '1rem', color: '#1e1b4b' }}>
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
                      <span className="text-muted d-block text-xs uppercase">Hình thức</span>
                      <strong>
                        {leaveRequest.leaveKind === 'DAILY' ? 'Nghỉ ngày' : 'Nghỉ ca'}
                      </strong>
                    </div>
                    <div>
                      <span className="text-muted d-block text-xs uppercase">Loại phép</span>
                      <strong>{leaveTypeNameRendered}</strong>
                    </div>
                    {leaveRequest.leaveKind === 'DAILY' ? (
                      <>
                        <div>
                          <span className="text-muted d-block text-xs uppercase">Từ ngày</span>
                          <strong>
                            {leaveRequest.startDate
                              ? new Date(leaveRequest.startDate).toLocaleDateString('vi-VN')
                              : ''}
                          </strong>
                        </div>
                        <div>
                          <span className="text-muted d-block text-xs uppercase">Đến ngày</span>
                          <strong>
                            {leaveRequest.endDate
                              ? new Date(leaveRequest.endDate).toLocaleDateString('vi-VN')
                              : ''}
                          </strong>
                        </div>
                      </>
                    ) : (
                      <>
                        <div>
                          <span className="text-muted d-block text-xs uppercase">Ngày nghỉ</span>
                          <strong>
                            {leaveRequest.shiftDate
                              ? new Date(leaveRequest.shiftDate).toLocaleDateString('vi-VN')
                              : ''}
                          </strong>
                        </div>
                        <div>
                          <span className="text-muted d-block text-xs uppercase">Ca nghỉ</span>
                          <strong>
                            {shiftDetail
                              ? `${shiftDetail.name} (${shiftDetail.startTime?.slice(0, 5)}-${shiftDetail.endTime?.slice(0, 5)})`
                              : `Ca ID: ${leaveRequest.shiftId}`}
                          </strong>
                        </div>
                      </>
                    )}
                  </div>
                  <div className="mt-3">
                    <span className="text-muted text-xs uppercase">Lý do</span>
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
                      {leaveRequest.reason || 'Không ghi lý do.'}
                    </div>
                  </div>
                  <div className="mt-3">
                    <span className="text-muted text-xs mr-2">Trạng thái:</span>
                    <span
                      className={`badge ${leaveRequest.status === 'A' || leaveRequest.status === 'APPROVED' ? 'badge-success' : leaveRequest.status === 'R' || leaveRequest.status === 'REJECTED' ? 'badge-danger' : 'badge-warning'}`}
                    >
                      {leaveRequest.status === 'A' || leaveRequest.status === 'APPROVED'
                        ? 'Đã duyệt'
                        : leaveRequest.status === 'R' || leaveRequest.status === 'REJECTED'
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
                            `Phê duyệt đơn nghỉ phép của ${staffObj?.fullName || 'nhân viên'}?`
                          );
                          if (conf && leaveRequest.id) {
                            onApprove(leaveRequest.id);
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
                            `Từ chối đơn nghỉ phép của ${staffObj?.fullName || 'nhân viên'}?`
                          );
                          if (conf && leaveRequest.id) {
                            onReject(leaveRequest.id);
                            onClose();
                          }
                        }}
                      >
                        Từ chối
                      </button>
                    </div>
                  )}
                </>
              );
            })()}
          </div>
        </div>
      </div>
    </div>,
    document.body
  );
};

export default LeaveRequestDetailModal;
