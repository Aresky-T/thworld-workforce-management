import { useState, useMemo, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import useWeekNavigation from '../hooks/schedule/useWeekNavigation';
import useScheduleData from '../hooks/schedule/useScheduleData';
// import useSolverJob from '../hooks/schedule/useSolverJob';
import useSolverJobSse from '../hooks/schedule/useSolverJobSse';
import useScheduleRequirements from '../hooks/schedule/useScheduleRequirements';
import useLeaveRequests from '../hooks/schedule/useLeaveRequests';
import useDesiredShifts from '../hooks/schedule/useDesiredShifts';
import useScheduleActionBarState from '../hooks/schedule/useScheduleActionBarState';
import useEditSchedule from '../hooks/schedule/useEditSchedule';
import { useNavigationGuard } from '@/store/useNavigationGuardStore';
import apis from '@/apis';

import ScheduleActionBar from '../components/schedule/ScheduleActionBar';
import ScheduleProcessBar from '../components/schedule/ScheduleProcessBar';
// import ScheduleSubTabs from '../components/schedule/ScheduleSubTabs';
import StaffScheduleGrid from '../components/schedule/StaffScheduleGrid';
import ZoneScheduleGrid from '../components/schedule/ZoneScheduleGrid';
import LeaveRequestsTab from '../components/schedule/LeaveRequestsTab';
import DesiredShiftsTab from '../components/schedule/DesiredShiftsTab';
import ShiftSwapsTab from '../components/schedule/ShiftSwapsTab';
import ScheduleWarningModal from '../components/schedule/ScheduleWarningModal';
import ScheduleStatisticsModal from '../components/schedule/ScheduleStatisticsModal';
import ScheduleConfigModal from '../components/schedule/ScheduleConfigModal';
import EditAssignmentModal from '../components/schedule/EditAssignmentModal';

import type {
  SolverStaff,
  SolverZone,
  SolverShift,
  SolverShiftAssignment,
  LocalAssignment,
} from '../types/schedule.types';

type TabType = 'staff' | 'zone' | 'leave' | 'desired' | 'swap';

export const ScheduleManagementPage = () => {
  const [searchParams, setSearchParams] = useSearchParams();

  const [viewMode, setViewMode] = useState<TabType>('staff');
  const [isConfigOpen, setIsConfigOpen] = useState(false);
  const [isWarningOpen, setIsWarningOpen] = useState(false);
  const [isStatisticsOpen, setIsStatisticsOpen] = useState(false);

  // Edit Assignment Modal Local State
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [editModalMode, setEditModalMode] = useState<
    'add_staff' | 'edit_staff' | 'add_zone' | 'edit_zone' | 'view'
  >('view');
  const [selectedStaff, setSelectedStaff] = useState<SolverStaff | null>(null);
  const [selectedZone, setSelectedZone] = useState<SolverZone | null>(null);
  const [selectedShift, setSelectedShift] = useState<SolverShift | null>(null);
  const [selectedDateStr, setSelectedDateStr] = useState<string | null>(null);
  const [selectedAssignment, setSelectedAssignment] = useState<LocalAssignment | null>(null);

  const week = useWeekNavigation();
  const schedule = useScheduleData(week);
  const scheduleStaffsMap = new Map(
    (schedule.scheduleData?.staffs || []).map((staff) => [staff.id, staff])
  );
  const scheduleZonesMap = new Map(
    (schedule.scheduleData?.zones || []).map((zone) => [zone.id, zone])
  );
  const scheduleShiftsMap = new Map(
    (schedule.scheduleData?.shifts || []).map((shift) => [shift.id, shift])
  );

  const solver = useSolverJobSse(week, schedule.scheduleId);
  const editSchedule = useEditSchedule(schedule);

  useEffect(() => {
    const isSolving = solver.isSolving;
    const hasJob = !!solver.currentJobId;
    const isSolverDirty = isSolving || hasJob;
    const jobId = solver.currentJobId;

    if (isSolverDirty) {
      useNavigationGuard.getState().registerGuard({
        id: 'schedule-auto-solver',
        isDirty: true,
        message: isSolving
          ? 'Quá trình lập lịch tự động đang thực thi. Nếu rời khỏi, tác vụ sẽ bị hủy bỏ và bạn sẽ cần chạy lại từ đầu.'
          : 'Kết quả lập lịch tự động chưa được lưu. Nếu rời khỏi, dữ liệu sẽ bị mất.',
        onLeave: async () => {
          if (jobId) {
            try {
              await apis.schedule.deleteScheduleJob(jobId);
            } catch (error) {
              console.error('Failed to cancel schedule job on leave:', error);
            }
          }
        },
      });
    } else {
      useNavigationGuard.getState().unregisterGuard('schedule-auto-solver');
    }

    return () => {
      useNavigationGuard.getState().unregisterGuard('schedule-auto-solver');
    };
  }, [solver.isSolving, solver.currentJobId]);

  useEffect(() => {
    if (editSchedule.isEditMode) {
      useNavigationGuard.getState().registerGuard({
        id: 'schedule-manual-edit',
        isDirty: true,
        message: 'Bạn đang chỉnh sửa lịch làm việc. Nếu rời khỏi, các thay đổi chưa lưu sẽ bị mất.',
      });
    } else {
      useNavigationGuard.getState().unregisterGuard('schedule-manual-edit');
    }

    return () => {
      useNavigationGuard.getState().unregisterGuard('schedule-manual-edit');
    };
  }, [editSchedule.isEditMode]);

  // Queries for approvals (Leave and Desired shifts are queried at parent for warning checks)
  const leave = useLeaveRequests(week.startStr, week.endStr, true);
  const desired = useDesiredShifts(week.startStr, week.endStr, true);

  const mappedStaffsCache = useMemo(() => {
    return schedule.staffsCache.map((staff: any) => {
      const staffLeaves = leave.leaveRequests.filter(
        (lr: any) => String(lr.staffId) === String(staff.id)
      );
      const staffDesiredShifts = desired.desiredShifts.filter(
        (ds) => String(ds.staffId) === String(staff.id)
      );

      const unavailableShifts = staffLeaves.map((lr: any) => {
        const shift =
          schedule.shiftsCache.find((s: any) => String(s.id) === String(lr.shiftId)) || null;
        return {
          id: lr.id,
          staffId: lr.staffId,
          shiftId: lr.shiftId,
          shift: shift,
          leaveKind: lr.leaveKind,
          startDate: lr.startDate,
          endDate: lr.endDate,
          shiftDate: lr.shiftDate,
          status: lr.status,
          reason: lr.reason,
          leaveType: lr.leaveType,
        };
      });

      const desiredShifts = staffDesiredShifts.map((ds) => {
        const shift =
          schedule.shiftsCache.find((s: any) => String(s.id) === String(ds.shiftId)) || null;

        return {
          id: ds.id,
          staffId: ds.staffId,
          shiftId: ds.shiftId,
          shift: shift,
          workDate: ds.workDate,
          status: ds.approveStatus,
          reason: ds.reason,
        };
      });
      return {
        ...staff,
        unavailableShifts,
        desiredShifts,
      };
    });
  }, [schedule.staffsCache, leave.leaveRequests, desired.desiredShifts, schedule.shiftsCache]);

  // Active list of assignments:
  // 1. Edit mode drafts if editing
  // 2. Solver's in-memory list if solver is running/has job
  // 3. Otherwise, DB saved ones
  const activeAssignments = (
    editSchedule.isEditMode
      ? editSchedule.draftAssignments
      : solver.currentJobId || solver.isSolving
        ? solver.activeJobData?.assignmentList || []
        : schedule.dbAssignments
  ) as LocalAssignment[];

  const scheduleWithActiveAssignments = {
    ...schedule,
    staffsCache: mappedStaffsCache,
    assignmentsList: activeAssignments,
    getStaffDayShifts: (staffId: string, dateStr: string) => {
      return activeAssignments.filter((assign: any) => {
        const assignStaffId = assign.staff?.id || assign.staffId;
        const assignDate = assign.workDate;
        return assignStaffId && String(assignStaffId) === String(staffId) && assignDate === dateStr;
      });
    },
    getZoneDayShifts: (zoneId: string, dateStr: string) => {
      return activeAssignments.filter((assign: any) => {
        const assignZoneId = assign.zone?.id || assign.zoneId;
        const assignDate = assign.workDate;
        return assignZoneId && String(assignZoneId) === String(zoneId) && assignDate === dateStr;
      });
    },
  };

  const pendingLeaves = leave.leaveRequests.filter((item: any) => item.status === 'N');
  const pendingDesired = desired.desiredShifts.filter((item: any) => item.approveStatus === 'N');

  // Trigger check before opening config
  const handleOpenConfigClick = () => {
    if (pendingLeaves.length > 0 || pendingDesired.length > 0) {
      setIsWarningOpen(true);
    } else {
      setIsConfigOpen(true);
    }
  };

  // Action bar button visibility state machine
  const actionBarState = useScheduleActionBarState(
    schedule.scheduleId,
    solver.activeJobData?.solverStatus,
    editSchedule.isEditMode,
    week.isWeekEditable(),
    solver.currentJobId,
    solver.isSolving,
    schedule.isPublished,
    schedule.isCompleted,
    activeAssignments.length > 0
  );

  // Edit Actions triggering modals
  const handleEditAssignmentClick = (assignment: LocalAssignment) => {
    setSelectedAssignment(assignment);
    setSelectedStaff(scheduleStaffsMap.get(assignment.staffId) || null);
    setSelectedZone(scheduleZonesMap.get(assignment.zoneId || '') || null);
    setSelectedShift(scheduleShiftsMap.get(assignment.shiftId) || null);
    setSelectedDateStr(assignment.workDate || null);
    setEditModalMode(viewMode === 'staff' ? 'edit_staff' : 'edit_zone');
    setIsEditModalOpen(true);
  };

  const handleAddStaffAssignmentClick = (
    staff: SolverStaff,
    dateStr: string,
    shift?: SolverShift
  ) => {
    setSelectedAssignment(null);
    setSelectedStaff(staff);
    setSelectedZone(null);
    setSelectedShift(shift || null);
    setSelectedDateStr(dateStr);
    setEditModalMode('add_staff');
    setIsEditModalOpen(true);
  };

  const handleAddZoneAssignmentClick = (
    zone: SolverZone | null,
    dateStr: string,
    shift?: SolverShift
  ) => {
    setSelectedAssignment(null);
    setSelectedStaff(null);
    setSelectedZone(zone);
    setSelectedShift(shift || null);
    setSelectedDateStr(dateStr);
    setEditModalMode('add_zone');
    setIsEditModalOpen(true);
  };

  const handleSaveModalAssignment = (payload: SolverShiftAssignment) => {
    if (editModalMode === 'add_staff' || editModalMode === 'add_zone') {
      editSchedule.handleAddAssignment(payload);
    } else {
      editSchedule.handleUpdateAssignment(payload);
    }
  };

  // Requirement CRUD hook state
  const req = useScheduleRequirements(isConfigOpen, schedule.zonesCache, schedule.shiftsCache);

  useEffect(() => {
    (function () {
      setViewMode(
        searchParams.has('tab') ? (searchParams.get('tab') as TabType) || 'staff' : 'staff'
      );
    })();
  }, [searchParams]);

  useEffect(() => {
    setSearchParams((prev) => {
      if (viewMode !== prev.get('tab')) {
        prev.set('tab', viewMode);
      }
      return prev;
    });
  }, [viewMode, setSearchParams]);

  return (
    <div className="tab-pane active">
      <ScheduleActionBar
        week={{
          ...week,
          disabled: actionBarState.showSaveBtn || !!solver.currentJobId || isStatisticsOpen,
        }}
        viewMode={viewMode}
        setViewMode={(mode) => setViewMode(mode as TabType)}
        actionBarState={actionBarState}
        onOpenConfig={handleOpenConfigClick}
        onOpenStatistics={() => setIsStatisticsOpen(true)}
        onSave={editSchedule.isEditMode ? editSchedule.handleSaveEdit : solver.handleSaveSchedule}
        onCancel={
          editSchedule.isEditMode ? editSchedule.handleCancelEdit : solver.handleDeleteSolver
        }
        onPublish={solver.handlePublishSchedule}
        onEdit={editSchedule.handleStartEdit}
        onAnalyze={solver.handleAnalyze}
        onDelete={solver.handleDeleteSchedule}
      />

      <ScheduleProcessBar solver={solver} />

      {/* Consolidated Schedule Data Box */}
      <div className="schedule-data-box glass-panel">
        {/* <ScheduleSubTabs viewMode={viewMode} onChangeViewMode={setViewMode} /> */}

        {viewMode === 'staff' && (
          <StaffScheduleGrid
            week={week}
            schedule={scheduleWithActiveAssignments}
            desiredShifts={desired.desiredShifts}
            isEditMode={editSchedule.isEditMode}
            onEditAssignment={handleEditAssignmentClick}
            onAddAssignment={handleAddStaffAssignmentClick}
            approveLeave={leave.approveLeave}
            rejectLeave={leave.rejectLeave}
            approveDesired={desired.approveDesired}
            rejectDesired={desired.rejectDesired}
          />
        )}

        {viewMode === 'zone' && (
          <ZoneScheduleGrid
            week={week}
            schedule={scheduleWithActiveAssignments}
            desiredShifts={desired.desiredShifts}
            isEditMode={editSchedule.isEditMode}
            onEditAssignment={handleEditAssignmentClick}
            onAddAssignment={handleAddZoneAssignmentClick}
            approveDesired={desired.approveDesired}
            rejectDesired={desired.rejectDesired}
          />
        )}

        {viewMode === 'leave' && (
          <LeaveRequestsTab
            week={week}
            schedule={scheduleWithActiveAssignments}
            leaveRequests={leave.leaveRequests}
            isLeaveLoading={leave.isLeaveLoading}
            approveLeave={leave.approveLeave}
            rejectLeave={leave.rejectLeave}
          />
        )}

        {viewMode === 'desired' && (
          <DesiredShiftsTab
            week={week}
            schedule={scheduleWithActiveAssignments}
            desiredShifts={desired.desiredShifts}
            isDesiredLoading={desired.isDesiredLoading}
            approveDesired={desired.approveDesired}
            rejectDesired={desired.rejectDesired}
          />
        )}

        {viewMode === 'swap' && (
          <ShiftSwapsTab schedule={scheduleWithActiveAssignments} week={week} />
        )}
      </div>

      <ScheduleConfigModal
        isOpen={isConfigOpen}
        onClose={() => setIsConfigOpen(false)}
        week={week}
        schedule={schedule}
        solver={solver}
        req={req}
      />

      <ScheduleWarningModal
        isOpen={isWarningOpen}
        onClose={() => setIsWarningOpen(false)}
        pendingLeavesCount={pendingLeaves.length}
        pendingDesiredCount={pendingDesired.length}
        onViewLeaves={() => {
          setViewMode('leave');
          setIsWarningOpen(false);
        }}
        onViewDesired={() => {
          setViewMode('desired');
          setIsWarningOpen(false);
        }}
      />

      <ScheduleStatisticsModal
        isOpen={isStatisticsOpen}
        onClose={() => setIsStatisticsOpen(false)}
        week={week}
        schedule={schedule}
        solver={solver}
      />

      <EditAssignmentModal
        isOpen={isEditModalOpen}
        onClose={() => setIsEditModalOpen(false)}
        mode={editModalMode}
        selectedStaff={selectedStaff}
        selectedZone={selectedZone}
        selectedShift={selectedShift}
        selectedDateStr={selectedDateStr}
        selectedAssignment={selectedAssignment}
        shiftsCache={schedule.shiftsCache}
        zonesCache={schedule.zonesCache}
        staffsCache={schedule.staffsCache}
        assignmentsList={activeAssignments}
        onSave={handleSaveModalAssignment}
        onDelete={editSchedule.handleDeleteAssignment}
      />
    </div>
  );
};

export default ScheduleManagementPage;
