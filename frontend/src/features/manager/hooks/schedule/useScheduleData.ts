import { useQuery } from '@tanstack/react-query';
import api from '@/apis';
import type { WeekNavigation, ScheduleDataState, SolverStaff } from '../../types/schedule.types';
import { useStaffStore } from '@/store/useStaffStore';

export const useScheduleData = (week: WeekNavigation): ScheduleDataState => {
  const branchId = useStaffStore().branchId;

  // Fetch Master Data for Active Branch
  const { data: shiftsRes, isLoading: isShiftsLoading } = useQuery({
    queryKey: ['shiftsManager', branchId],
    queryFn: () => api.common.getAllShiftsWithFilter({ branchId: branchId, status: 'A' }, { page: 0, size: 100 }),
    enabled: !!branchId,
  });
  const shiftsCache = shiftsRes?.data?.data?.content || [];

  const { data: zonesRes, isLoading: isZonesLoading } = useQuery({
    queryKey: ['zonesManager', branchId],
    queryFn: () => api.common.getAllZonesWithFilter({ branchId: branchId, status: 'A' }, { page: 0, size: 100 }),
    enabled: !!branchId,
  });
  const zonesCache = zonesRes?.data?.data?.content || [];

  const { data: staffsRes, isLoading: isStaffsLoading } = useQuery({
    queryKey: ['staffsManagerList', branchId],
    queryFn: async () => {
      const staffsRes = await api.common.getAllStaffsByBranchIdWithDetails(branchId || '');
      const detailedStaffs = staffsRes.data.data?.map((staff: any) => {
        const activeContract = staff.contracts?.find((c: any) => c.contractStatus === 'ACTIVE');
        return {
          ...staff,
          position: staff.position ? {
            id: staff.position.id,
            code: staff.position.code,
            name: staff.position.name,
          } : undefined,
          contract: activeContract ? {
            id: activeContract.id,
            contractType: activeContract.contractType,
            maxHoursPerWeek: activeContract.maxHoursPerWeek,
            minHoursPerWeek: activeContract.minHoursPerWeek,
          } : undefined,
          skills: staff.skills?.map((s: any) => ({
            skillId: s.id,
            skillName: s.name,
            skillCode: s.code,
          })) || [],
        };
      });

      return {
        ...staffsRes,
        data: {
          ...staffsRes.data,
          data: {
            ...staffsRes.data.data,
            content: detailedStaffs,
          },
        },
      };
    },
    enabled: !!branchId,
  });
  const staffsCache = staffsRes?.data?.data?.content || [];

  // Query: Fetch Published / Saved Branch Schedule
  const { data: scheduleRes, isLoading: isScheduleDataLoading, isRefetching: isScheduleRefetching, refetch: refetchSchedule } = useQuery({
    queryKey: ['branchSchedule', branchId, week.startStr, week.endStr],
    queryFn: () => api.schedule.getBranchSchedule(branchId!, week.startStr, week.endStr),
    enabled: !!branchId,
  });

  const scheduleData = scheduleRes?.data?.data || null;
  const dbAssignments = scheduleData?.schedule?.assignments || [];

  // In standard view, assignmentsList comes from saved DB
  // This hook provides DB assignments. If a solver job is active, ScheduleManagementPage
  // will coordinate taking solver assignments (handled in orchestrator).
  const assignmentsList = dbAssignments;

  const scheduleId = scheduleData?.schedule?.id || null;
  const scheduleVersion = scheduleData?.schedule?.version || null;
  const isPublished = scheduleData?.schedule?.status === 'PUBLISHED';
  const isCompleted = scheduleData?.schedule?.status === 'COMPLETED';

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

  return {
    scheduleId,
    scheduleVersion,
    scheduleData,
    dbAssignments,
    assignmentsList,
    isPublished,
    isCompleted,
    shiftsCache: shiftsCache as any[],
    zonesCache,
    staffsCache: staffsCache as SolverStaff[],
    getShiftDetails: getShiftDetails as any,
    getZoneDetails,
    getStaffDayShifts: getStaffDayShifts as any,
    getZoneDayShifts: getZoneDayShifts as any,
    isScheduleLoading: isScheduleDataLoading || isScheduleRefetching || isShiftsLoading || isZonesLoading || isStaffsLoading,
    refreshSchedule: (option) => refetchSchedule()
      .then((res) => option?.onSuccess && option.onSuccess(res.data?.data.data))
      .catch(err => option?.onError && option.onError(err.error)),
  };
};

export default useScheduleData;
