import React, { useState, useEffect, useMemo, useCallback, useRef } from 'react';
import { AlertCircle } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import Modal from '@/components/common/Modal';
import type {
  SolverStaff,
  SolverShift,
  SolverZone,
  LocalAssignment,
} from '../../types/schedule.types';
import { formatDate } from '@/utils/dateHelper';
import CommonSelect from '@/components/common/CommonSelect';
// import useForm from '@/hooks/useForm';
// import CommonForm, { type FormFieldConfig } from '@/components/common/CommonForm';

// interface EditAssignmentForm {
//   staffId: string;
//   zoneId: string;
//   notes: string;
// }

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
  const { t } = useTranslation();
  const [staffId, setStaffId] = useState<string>('');
  const [shiftId, setShiftId] = useState<string>('');
  const [zoneId, setZoneId] = useState<string>('');
  const [notes, setNotes] = useState<string>('');
  const [validationError, setValidationError] = useState<string | null>(null);
  const formRef = useRef<HTMLFormElement>(null);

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
      setValidationError(t('manager.schedule.editModal.validationStaffRequired'));
      return;
    }

    const currentStaffObj = staffsCache.find((s) => String(s.id) === String(activeStaffId)) || null;
    const currentShiftObj = shiftsCache.find((s) => String(s.id) === String(activeShiftId)) || null;
    const currentZoneObj = zonesCache.find((z) => String(z.id) === String(activeZoneId)) || null;

    if (!currentShiftObj) {
      setValidationError(t('manager.schedule.editModal.validationShiftRequired'));
      return;
    }

    // Check staff busy/leave conflicts if staff is selected
    if (currentStaffObj && selectedDateStr) {
      if (isStaffBusy(activeStaffId, selectedDateStr, currentShiftObj, selectedAssignment)) {
        setValidationError(
          t('manager.schedule.editModal.validationStaffBusy', { name: currentStaffObj.fullName })
        );
        return;
      }
      if (isStaffOnLeave(currentStaffObj, selectedDateStr, currentShiftObj)) {
        setValidationError(
          t('manager.schedule.editModal.validationStaffOnLeave', { name: currentStaffObj.fullName })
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
      zoneId: currentZoneObj?.id || undefined,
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
  const displayTitle = isAddMode
    ? t('manager.schedule.editModal.titleAdd')
    : t('manager.schedule.editModal.titleEdit');

  const formatDisplayDate = (dateStr: string | null) => {
    return dateStr ? formatDate(dateStr) : '—';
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
      : t('manager.schedule.editModal.avatarLabelUser');

  // const form = useForm<EditAssignmentForm>({
  //   initialValues: {
  //     staffId: selectedStaff?.id || '',
  //     zoneId: selectedZone?.id || '',
  //     notes: notes,
  //   },
  // });

  // const fields = useMemo<FormFieldConfig<EditAssignmentForm>[]>(
  //   () => [
  //     {
  //       type: 'select',
  //       name: 'staffId',
  //       label: t('manager.schedule.editModal.selectStaffLabel'),
  //       placeholder: t('manager.schedule.editModal.placeholderStaff'),
  //       // required: mode.includes('zone'),
  //       hidden: !mode.includes('zone'),
  //       options: sortedStaffs
  //         .filter((s) => s.staff)
  //         .map(({ staff: s, isBusy, isOnLeave }) => {
  //           let labelSuffix = '';
  //           if (isBusy) labelSuffix = t('manager.schedule.editModal.suffixBusy');
  //           if (isOnLeave) labelSuffix = t('manager.schedule.editModal.suffixLeave');

  //           return {
  //             value: s.id || '',
  //             disabled: isBusy || isOnLeave,
  //             label: `${s.code || 'N/A'} - ${s.fullName} ${labelSuffix}`,
  //           };
  //         }),
  //     },
  //     {
  //       type: 'select',
  //       name: 'zoneId',
  //       label: t('manager.schedule.editModal.zoneLabel'),
  //       placeholder: t('manager.schedule.editModal.branchLevelOption'),
  //       // required: mode.includes('staff'),
  //       hidden: !mode.includes('staff'),
  //       options: zonesCache
  //         .filter((z) => z.id)
  //         .map((z) => ({
  //           value: z.id || '',
  //           label: z.name || `${t('manager.schedule.statsModal.zoneHeader')} ${z.code}`,
  //         })),
  //     },
  //     {
  //       type: 'textarea',
  //       name: 'notes',
  //       label: t('manager.schedule.editModal.notesLabel'),
  //       placeholder: t('manager.schedule.editModal.notesPlaceholder'),
  //       rows: 4,
  //       rules: [{ rule: 'MAX_LENGTH', value: 500 }],
  //     },
  //   ],
  //   [t, sortedStaffs, zonesCache, mode]
  // );

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={displayTitle}
      size="md"
      closeOnOverlayClick={false}
      onSubmit={() => formRef.current?.requestSubmit()}
      customFooter={
        <div className="d-flex gap-2 justify-content-between align-items-center w-100">
          <div>
            {!isAddMode && (
              <button
                type="button"
                className="btn btn-danger"
                style={{ borderRadius: '8px' }}
                onClick={handleDeleteClick}
              >
                {t('manager.schedule.editModal.deleteBtn')}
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
              {t('manager.schedule.editModal.cancelBtn')}
            </button>
            <button
              type="button"
              className="btn btn-primary"
              style={{ borderRadius: '8px' }}
              onClick={() => formRef.current?.requestSubmit()}
            >
              {t('manager.schedule.editModal.saveBtn')}
            </button>
          </div>
        </div>
      }
    >
      <form ref={formRef} onSubmit={handleSubmit}>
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
              {mode.includes('zone') && !staffId
                ? t('manager.schedule.editModal.avatarLabelZone')
                : initials}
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
                    {selectedStaff?.fullName || t('manager.schedule.statsModal.staff')}
                  </h3>
                  <div
                    className="text-muted small"
                    style={{ fontSize: '0.82rem', color: '#64748b' }}
                  >
                    {t('manager.staffs.code')}: {selectedStaff?.code || '—'} |{' '}
                    {selectedStaff?.position?.name ||
                      selectedStaff?.positionName ||
                      t('manager.schedule.staffGrid.general')}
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
                    {t('manager.schedule.editModal.selectStaffLabel')}
                  </label>
                  <CommonSelect
                    name="staffId"
                    required
                    value={staffId}
                    onChange={(value) => setStaffId(value as string)}
                    placeholder={t('manager.schedule.editModal.placeholderStaff')}
                    options={(sortedStaffs || [])
                      .filter((item) => !!item.staff.id)
                      .map(({ staff, isBusy, isOnLeave }) => {
                        let labelSuffix = '';
                        if (isBusy) labelSuffix = t('manager.schedule.editModal.suffixBusy');
                        if (isOnLeave) labelSuffix = t('manager.schedule.editModal.suffixLeave');
                        return {
                          value: staff.id || '',
                          label: `${staff.code || 'N/A'} - ${staff.fullName} ${labelSuffix}`,
                          disabled: isBusy || isOnLeave,
                        };
                      })}
                  />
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
                {t('manager.schedule.editModal.shiftLabel')}
              </span>
              <strong style={{ color: '#4f46e5', fontSize: '0.95rem' }}>
                {selectedShift?.name || t('manager.schedule.editModal.shiftLabel')}
              </strong>
            </div>
            <div>
              <span
                className="text-muted d-block small"
                style={{ fontSize: '0.72rem', color: '#64748b', textTransform: 'uppercase' }}
              >
                {t('manager.schedule.editModal.dateLabel')}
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
              {t('manager.schedule.editModal.zoneLabel')}
            </span>

            {/* Zone select (Visible in Staff mode add/edit, or read-only/disabled in Zone mode) */}
            {!mode.includes('zone') ? (
              <CommonSelect
                name="zoneId"
                placeholder={t('manager.schedule.editModal.branchLevelOption')}
                value={zoneId}
                onChange={(value) => setZoneId(value as string)}
                options={zonesCache
                  .filter((z) => z.id)
                  .map((z) => ({
                    value: z.id || '',
                    label: z.name || `${t('manager.schedule.statsModal.zoneHeader')} ${z.code}`,
                  }))}
              />
            ) : (
              <div>
                <strong style={{ fontSize: '0.95rem' }}>
                  {selectedZone?.name || t('manager.schedule.zoneGrid.entireCenter')}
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
              {t('manager.schedule.editModal.notesLabel')}
            </span>
            <textarea
              className="form-control"
              rows={3}
              placeholder={t('manager.schedule.editModal.notesPlaceholder')}
              style={{ borderRadius: '8px', fontSize: '0.9rem', resize: 'vertical' }}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
            />
          </div>
        </div>
      </form>
    </Modal>
  );
};

export default EditAssignmentModal;
