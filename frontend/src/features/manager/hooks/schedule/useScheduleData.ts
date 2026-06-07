import { useQuery } from '@tanstack/react-query';
import { useAuthStore } from '@/store/useAuthStore';
import api from '@/apis';
import type { WeekNavigation, ScheduleDataState, SolverStaff } from '../../types/schedule.types';

export const useScheduleData = (week: WeekNavigation): ScheduleDataState => {
  const { activeBranchId } = useAuthStore();

  // Fetch Master Data for Active Branch
  const { data: shiftsRes, isLoading: isShiftsLoading } = useQuery({
    queryKey: ['shiftsManager', activeBranchId],
    queryFn: () => api.common.getAllShiftsWithFilter({ branchId: activeBranchId }, { page: 0, size: 100 }),
    enabled: !!activeBranchId,
  });
  const shiftsCache = shiftsRes?.data?.data?.content || [];

  const { data: zonesRes, isLoading: isZonesLoading } = useQuery({
    queryKey: ['zonesManager', activeBranchId],
    queryFn: () => api.common.getAllZonesWithFilter({ branchId: activeBranchId }, { page: 0, size: 100 }),
    enabled: !!activeBranchId,
  });
  const zonesCache = zonesRes?.data?.data?.content || [];

  const { data: staffsRes, isLoading: isStaffsLoading } = useQuery({
    queryKey: ['staffsManagerList', activeBranchId],
    queryFn: () => api.common.getAllStaffsWithFilter({ branchId: activeBranchId }, { page: 0, size: 100 }),
    enabled: !!activeBranchId,
  });
  const staffsCache = staffsRes?.data?.data?.content || [];

  // Query: Fetch Published / Saved Branch Schedule
  const { data: scheduleRes, isLoading: isScheduleDataLoading } = useQuery({
    queryKey: ['branchSchedule', activeBranchId, week.startStr, week.endStr],
    queryFn: () => api.schedule.getBranchSchedule(activeBranchId!, week.startStr, week.endStr),
    enabled: !!activeBranchId,
  });

  const scheduleData = scheduleRes?.data?.data || null;
  const dbAssignments = scheduleData?.schedule?.assignments || [];

  // In standard view, assignmentsList comes from saved DB
  // This hook provides DB assignments. If a solver job is active, ScheduleManagementPage
  // will coordinate taking solver assignments (handled in orchestrator).
  const assignmentsList = dbAssignments;

  const currentScheduleId = scheduleData?.schedule?.id || null;
  const isPublished = scheduleData?.schedule?.status === 'PUBLISHED';

  // Helper mappings
  const getShiftDetails = (shiftId: any) => {
    if (!shiftId) return undefined;
    return shiftsCache.find((s: any) => String(s.id) === String(shiftId) || s.code === shiftId);
  };
  const getZoneDetails = (zoneId: any) => {
    if (!zoneId) return undefined;
    return zonesCache.find((z: any) => String(z.id) === String(zoneId) || z.code === zoneId);
  };

  const getStaffDayShifts = (staffId: string | number, dateStr: string) => {
    return assignmentsList.filter((assign: any) => {
      const assignStaffId = assign.staff?.id || assign.staffId;
      const assignDate = assign.workDate;
      return assignStaffId && String(assignStaffId) === String(staffId) && assignDate === dateStr;
    });
  };

  const getZoneDayShifts = (zoneId: string | number, dateStr: string) => {
    return assignmentsList.filter((assign: any) => {
      const assignZoneId = assign.zone?.id || assign.zoneId;
      const assignDate = assign.workDate;
      return assignZoneId && String(assignZoneId) === String(zoneId) && assignDate === dateStr;
    });
  };

  const isScheduleLoading = isShiftsLoading || isZonesLoading || isStaffsLoading || isScheduleDataLoading;

  return {
    scheduleData,
    dbAssignments,
    assignmentsList,
    currentScheduleId,
    isPublished,
    shiftsCache,
    zonesCache,
    staffsCache: staffsCache as SolverStaff[],
    getShiftDetails,
    getZoneDetails,
    getStaffDayShifts: getStaffDayShifts as any,
    getZoneDayShifts: getZoneDayShifts as any,
    isScheduleLoading,
  };
};

export default useScheduleData;
