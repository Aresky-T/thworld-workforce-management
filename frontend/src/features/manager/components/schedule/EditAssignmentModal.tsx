import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { X, AlertCircle } from 'lucide-react';
import type {
  SolverStaff,
  SolverShift,
  SolverZone,
  LocalAssignment,
} from '../../types/schedule.types';

interface EditAssignmentModalProps {
  isOpen: boolean;
  onClose: () => void;
  mode: 'add_staff' | 'edit_staff' | 'add_zone' | 'edit_zone' | 'view';
  selectedStaff: SolverStaff | null;
  selectedZone: SolverZone | null;
  selectedShift: SolverShift | null;
  selectedDateStr: string | null; // yyyy-MM-dd
  selectedAssignment: LocalAssignment | null;
  shiftsCache: SolverShift[];
  zonesCache: SolverZone[];
  staffsCache: SolverStaff[];
  assignmentsList: LocalAssignment[];
  onSave: (assignment: LocalAssignment) => void;
  onDelete: (assignment: LocalAssignment) => void;
}

// Convert "HH:MM:SS" or "HH:MM" to minutes from midnight
const timeToMinutes = (timeStr: string): number => {
  if (!timeStr) return 0;
  const parts = timeStr.split(':');
  const h = parseInt(parts[0], 10) || 0;
  const m = parseInt(parts[1], 10) || 0;
  return h * 60 + m;
};

// Check if two shifts overlap
const checkShiftOverlap = (shift1: SolverShift, shift2: SolverShift): boolean => {
  const s1 = timeToMinutes(shift1.startTime || '');
  let e1 = timeToMinutes(shift1.endTime || '');
  if (e1 <= s1) e1 += 24 * 60; // handle overnight shift

  const s2 = timeToMinutes(shift2.startTime || '');
  let e2 = timeToMinutes(shift2.endTime || '');
  if (e2 <= s2) e2 += 24 * 60; // handle overnight shift

  return Math.max(s1, s2) < Math.min(e1, e2);
};

export const EditAssignmentModal: React.FC<EditAssignmentModalProps> = ({
  isOpen,
  onClose,
  mode,
  selectedStaff,
  selectedZone,
  selectedShift,
  selectedDateStr,
  selectedAssignment,
  shiftsCache,
  zonesCache,
  staffsCache,
  assignmentsList,
  onSave,
  onDelete,
}) => {
  const [staffId, setStaffId] = useState<string>('');
  const [shiftId, setShiftId] = useState<string>('');
  const [zoneId, setZoneId] = useState<string>('');
  const [notes, setNotes] = useState<string>('');
  const [validationError, setValidationError] = useState<string | null>(null);

  // Sync state when modal is opened or fields change
  useEffect(() => {
    function open() {
      setValidationError(null);
      if (mode === 'add_staff') {
        setStaffId(selectedStaff ? String(selectedStaff.id) : '');
        setShiftId(selectedShift ? String(selectedShift.id) : '');
        setZoneId('');
        setNotes('');
      } else if (mode === 'edit_staff') {
        const assign = selectedAssignment;
        setStaffId(
          assign?.staff?.id
            ? String(assign.staff.id)
            : assign?.staffId
              ? String(assign.staffId)
              : ''
        );
        setShiftId(
          assign?.shift?.id
            ? String(assign.shift.id)
            : assign?.shiftId
              ? String(assign.shiftId)
              : ''
        );
        setZoneId(
          assign?.zone?.id ? String(assign.zone.id) : assign?.zoneId ? String(assign.zoneId) : ''
        );
        setNotes(assign?.notes || '');
      } else if (mode === 'add_zone') {
        setStaffId('');
        setShiftId(selectedShift ? String(selectedShift.id) : '');
        setZoneId(selectedZone ? String(selectedZone.id) : '');
        setNotes('');
      } else if (mode === 'edit_zone') {
        const assign = selectedAssignment;
        setStaffId(
          assign?.staff?.id
            ? String(assign.staff.id)
            : assign?.staffId
              ? String(assign.staffId)
              : ''
        );
        setShiftId(
          assign?.shift?.id
            ? String(assign.shift.id)
            : assign?.shiftId
              ? String(assign.shiftId)
              : ''
        );
        setZoneId(
          assign?.zone?.id ? String(assign.zone.id) : assign?.zoneId ? String(assign.zoneId) : ''
        );
        setNotes(assign?.notes || '');
      }
    }
    if (isOpen) open();
  }, [isOpen, mode, selectedStaff, selectedZone, selectedShift, selectedAssignment]);

  // Validate conflicts
  const isStaffBusy = useCallback(
    (stId: string, dateStr: string, sh: SolverShift, excludeAssignment?: any) => {
      return assignmentsList.some((a) => {
        // Exclude current assignment being edited
        if (excludeAssignment) {
          const matchUnique =
            a.clientUniqueId &&
            excludeAssignment.clientUniqueId &&
            a.clientUniqueId === excludeAssignment.clientUniqueId;
          const matchId = a.id && excludeAssignment.id && a.id === excludeAssignment.id;
          if (matchUnique || matchId) return false;
        }
        const assignStaffId = a.staff?.id || a.staffId;
        const assignDate = a.workDate;
        const assignShift = a.shift || shiftsCache.find((s) => s.id === a.shiftId);

        return (
          assignStaffId === stId &&
          assignDate === dateStr &&
          assignShift &&
          checkShiftOverlap(assignShift, sh)
        );
      });
    },
    [assignmentsList, shiftsCache]
  );

  const isStaffOnLeave = useCallback(
    (st: SolverStaff, dateStr: string, sh: SolverShift) => {
      if (!st || !st.unavailableShifts) return false;
      return st.unavailableShifts.some((unavailable: any) => {
        if (unavailable.leaveKind === 'DAILY') {
          return dateStr >= unavailable.startDate && dateStr <= unavailable.endDate;
        } else if (unavailable.shiftDate === dateStr) {
          if (!unavailable.shiftId) {
            return true;
          }
          if (unavailable.shiftId === sh.id) {
            return true;
          }
          const leaveShift = shiftsCache.find((s) => s.id === unavailable.shiftId);
          if (leaveShift && checkShiftOverlap(leaveShift, sh)) {
            return true;
          }
        }
        return false;
      });
    },
    [shiftsCache]
  );

  const sortedStaffs = useMemo(() => {
    const mapped = staffsCache.map((s) => {
      const isBusy = !!(
        selectedDateStr &&
        selectedShift &&
        isStaffBusy(String(s.id), selectedDateStr, selectedShift, selectedAssignment)
      );
      const isOnLeave = !!(
        selectedDateStr &&
        selectedShift &&
        isStaffOnLeave(s, selectedDateStr, selectedShift)
      );
      return {
        staff: s,
        isBusy,
        isOnLeave,
        isDisabled: isBusy || isOnLeave,
      };
    });

    return mapped.sort((a, b) => {
      if (a.isDisabled === b.isDisabled) return 0;
      return a.isDisabled ? 1 : -1;
    });
  }, [
    isStaffBusy,
    isStaffOnLeave,
    staffsCache,
    selectedDateStr,
    selectedShift,
    selectedAssignment,
  ]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setValidationError(null);

    const activeStaffId = staffId;
    const activeShiftId = shiftId;
    const activeZoneId = zoneId;

    if (!activeStaffId && (mode === 'add_zone' || mode === 'edit_zone')) {
      setValidationError('Vui lòng chọn nhân viên cho ca trực.');
      return;
    }

    const currentStaffObj = staffsCache.find((s) => String(s.id) === String(activeStaffId)) || null;
    const currentShiftObj = shiftsCache.find((s) => String(s.id) === String(activeShiftId)) || null;
    const currentZoneObj = zonesCache.find((z) => String(z.id) === String(activeZoneId)) || null;

    if (!currentShiftObj) {
      setValidationError('Vui lòng chọn ca trực hợp lệ.');
      return;
    }

    // Check staff busy/leave conflicts if staff is selected
    if (currentStaffObj && selectedDateStr) {
      if (isStaffBusy(activeStaffId, selectedDateStr, currentShiftObj, selectedAssignment)) {
        setValidationError(
          `Nhân viên ${currentStaffObj.fullName} đã được phân ca trực trùng giờ trong ngày này.`
        );
        return;
      }
      if (isStaffOnLeave(currentStaffObj, selectedDateStr, currentShiftObj)) {
        setValidationError(
          `Nhân viên ${currentStaffObj.fullName} có lịch nghỉ phép trùng với ca trực này.`
        );
        return;
      }
    }

    const payload: LocalAssignment = {
      ...(selectedAssignment || {}),
      workDate: selectedDateStr || selectedAssignment?.workDate || '',
      staff: currentStaffObj || undefined,
      staffId: currentStaffObj?.id,
      shift: currentShiftObj || undefined,
      shiftId: currentShiftObj?.id,
      zone: currentZoneObj || undefined,
      zoneId: currentZoneObj?.id || null,
      notes: notes,
    };

    onSave(payload);
    onClose();
  };

  const handleDeleteClick = () => {
    if (selectedAssignment) {
      onDelete(selectedAssignment);
      onClose();
    }
  };

  const isAddMode = mode === 'add_staff' || mode === 'add_zone';
  const displayTitle = isAddMode ? 'Thêm mới lịch làm việc' : 'Chỉnh sửa lịch làm việc';

  // Format Date for display (e.g. 2026-05-31 -> 31/05/2026)
  const formatDisplayDate = (dateStr: string | null) => {
    if (!dateStr) return '—';
    const parts = dateStr.split('-');
    if (parts.length === 3) {
      return `${parts[2]}/${parts[1]}/${parts[0]}`;
    }
    return dateStr;
  };

  const currentStaffDetails = staffsCache.find((s) => Number(s.id) === Number(staffId));
  const initials = currentStaffDetails?.fullName
    ? currentStaffDetails.fullName
        .split(' ')
        .map((n) => n[0])
        .join('')
        .toUpperCase()
        .substring(0, 2)
    : selectedStaff?.fullName
      ? selectedStaff.fullName
          .split(' ')
          .map((n) => n[0])
          .join('')
          .toUpperCase()
          .substring(0, 2)
      : 'US';

  if (!isOpen) return null;

  return (
    <div className="modal-overlay show" onClick={onClose}>
      <div
        className="modal-container"
        onClick={(e) => e.stopPropagation()}
        style={{ maxWidth: '520px', width: '90%' }}
      >
        <div className="modal-header">
          <h2>{displayTitle}</h2>
          <button type="button" className="close-modal" onClick={onClose}>
            <X size={20} />
          </button>
        </div>
        <div className="modal-body">
          <form onSubmit={handleSubmit}>
            {validationError && (
              <div
                className="d-flex align-items-center gap-2 p-3 mb-3 text-danger rounded"
                style={{
                  background: 'rgba(239, 68, 68, 0.08)',
                  border: '1px solid rgba(239, 68, 68, 0.2)',
                  fontSize: '0.85rem',
                }}
              >
                <AlertCircle size={16} className="flex-shrink-0" />
                <span>{validationError}</span>
              </div>
            )}

            <div
              className="leave-detail-card glass-panel p-3 mb-4"
              style={{
                background: 'rgba(255, 255, 255, 0.4)',
                borderRadius: '12px',
                border: '1px solid rgba(226, 232, 240, 0.8)',
              }}
            >
              {/* Staff header row */}
              <div className="d-flex align-items-center gap-3 mb-3">
                <div
                  style={{
                    width: '48px',
                    height: '48px',
                    fontSize: '1.25rem',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    borderRadius: '50%',
                    background: mode.includes('zone') ? '#0891b2' : '#4f46e5',
                    color: '#fff',
                    fontWeight: 'bold',
                    flexShrink: 0,
                  }}
                >
                  {mode.includes('zone') && !staffId ? 'Z' : initials}
                </div>
                <div style={{ flex: 1, minWidth: 0 }}>
                  {/* Readonly staff name display for Staff Grid Mode */}
                  {!mode.includes('zone') ? (
                    <div>
                      <h3
                        className="mb-0 fw-bold"
                        style={{
                          color: '#1e1b4b',
                          fontSize: '1.1rem',
                          whiteSpace: 'nowrap',
                          overflow: 'hidden',
                          textOverflow: 'ellipsis',
                        }}
                      >
                        {selectedStaff?.fullName || 'Tên nhân viên'}
                      </h3>
                      <div
                        className="text-muted small"
                        style={{ fontSize: '0.82rem', color: '#64748b' }}
                      >
                        Mã nhân viên: {selectedStaff?.code || '—'} |{' '}
                        {selectedStaff?.position?.name || selectedStaff?.positionName || 'Chung'}
                      </div>
                    </div>
                  ) : (
                    /* Staff select for Zone Grid Mode */
                    <div>
                      <label
                        className="text-muted small d-block"
                        style={{
                          fontSize: '0.72rem',
                          color: '#64748b',
                          textTransform: 'uppercase',
                          marginBottom: '4px',
                        }}
                      >
                        Chọn nhân viên
                      </label>
                      <select
                        className="form-control"
                        style={{ borderRadius: '8px', fontSize: '0.9rem' }}
                        value={staffId}
                        onChange={(e) => setStaffId(e.target.value)}
                        required
                      >
                        <option value="">-- Chọn nhân viên --</option>
                        {sortedStaffs.map(({ staff: s, isBusy, isOnLeave }) => {
                          let labelSuffix = '';
                          if (isBusy) labelSuffix = ' (Đã phân công)';
                          if (isOnLeave) labelSuffix = ' (Nghỉ phép)';

                          return (
                            <option key={s.id} value={s.id} disabled={isBusy || isOnLeave}>
                              {s.code || 'N/A'} - {s.fullName} {labelSuffix}
                            </option>
                          );
                        })}
                      </select>
                    </div>
                  )}
                </div>
              </div>

              <hr style={{ borderColor: 'rgba(226, 232, 240, 0.8)', margin: '12px 0' }} />

              {/* Shift / Date info row */}
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: '16px' }}>
                <div>
                  <span
                    className="text-muted d-block small"
                    style={{ fontSize: '0.72rem', color: '#64748b', textTransform: 'uppercase' }}
                  >
                    Ca làm
                  </span>
                  <strong style={{ color: '#4f46e5', fontSize: '0.95rem' }}>
                    {selectedShift?.name || 'Ca làm'}
                  </strong>
                </div>
                <div>
                  <span
                    className="text-muted d-block small"
                    style={{ fontSize: '0.72rem', color: '#64748b', textTransform: 'uppercase' }}
                  >
                    Ngày
                  </span>
                  <strong style={{ fontSize: '0.95rem' }}>
                    {formatDisplayDate(selectedDateStr || selectedAssignment?.workDate || null)}
                  </strong>
                </div>
              </div>

              <hr style={{ borderColor: 'rgba(226, 232, 240, 0.8)', margin: '12px 0' }} />

              {/* Zone selection row */}
              <div style={{ marginBottom: '12px' }}>
                <span
                  className="text-muted d-block small"
                  style={{
                    fontSize: '0.72rem',
                    color: '#64748b',
                    textTransform: 'uppercase',
                    marginBottom: '6px',
                  }}
                >
                  Khu vực làm việc
                </span>

                {/* Zone select (Visible in Staff mode add/edit, or read-only/disabled in Zone mode) */}
                {!mode.includes('zone') ? (
                  <div>
                    <select
                      className="form-control"
                      style={{ borderRadius: '8px', fontSize: '0.9rem' }}
                      value={zoneId}
                      onChange={(e) => setZoneId(e.target.value)}
                    >
                      <option value="">-- Cấp chi nhánh (Không thuộc khu vực) --</option>
                      {zonesCache
                        .filter((z) => z.id)
                        .map((z) => (
                          <option key={z.id} value={z.id}>
                            {z.name || `Khu vực ${z.code}`}
                          </option>
                        ))}
                    </select>
                  </div>
                ) : (
                  <div>
                    <strong style={{ fontSize: '0.95rem' }}>
                      {selectedZone?.name || 'Toàn chi nhánh'}
                    </strong>
                  </div>
                )}
              </div>

              <hr style={{ borderColor: 'rgba(226, 232, 240, 0.8)', margin: '12px 0' }} />

              {/* Notes row */}
              <div>
                <span
                  className="text-muted d-block small"
                  style={{
                    fontSize: '0.72rem',
                    color: '#64748b',
                    textTransform: 'uppercase',
                    marginBottom: '6px',
                  }}
                >
                  Ghi chú
                </span>
                <textarea
                  className="form-control"
                  rows={3}
                  placeholder="Nhập ghi chú..."
                  style={{ borderRadius: '8px', fontSize: '0.9rem', resize: 'vertical' }}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                />
              </div>
            </div>

            {/* Footer */}
            <div
              className="modal-footer d-flex gap-2 justify-content-between align-items-center mt-3 pt-3"
              style={{ borderTop: '1px solid #e2e8f0' }}
            >
              <div>
                {!isAddMode && (
                  <button
                    type="button"
                    className="btn btn-danger"
                    style={{ borderRadius: '8px' }}
                    onClick={handleDeleteClick}
                  >
                    Xóa phân công
                  </button>
                )}
              </div>
              <div className="d-flex gap-2">
                <button
                  type="button"
                  className="btn btn-secondary"
                  style={{ borderRadius: '8px' }}
                  onClick={onClose}
                >
                  Hủy
                </button>
                <button type="submit" className="btn btn-primary" style={{ borderRadius: '8px' }}>
                  Lưu
                </button>
              </div>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
};

export default EditAssignmentModal;
