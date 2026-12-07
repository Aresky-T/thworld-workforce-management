import { useCallback, useMemo, useState, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useSearchParams } from 'react-router-dom';
import api from '@/apis';
import { formatYMD, isDayOfWeek } from '@/utils/dateHelper';
import { Clock, Hourglass, MapPin } from 'lucide-react';
import useWeekNavigation from '@/features/manager/hooks/schedule/useWeekNavigation';
import { useMonthNavigation } from '@/features/manager/hooks/schedule/useMonthNavigation';
import WeekNavigator from '@/components/common/WeekNavigator';
import MonthNavigator from '@/components/common/MonthNavigator';
import events, { SCHEDULE_EVENTS } from '@/events';
import { useStaffStore } from '@/store/useStaffStore';
import SegmentedControl from '@/components/common/SegmentedControl';

type ViewMode = 'week' | 'month';

export const MySchedulePage = () => {
  const { t } = useTranslation();
  const queryClient = useQueryClient();
  const { id: staffId, branchId } = useStaffStore();

  const [searchParams, setSearchParams] = useSearchParams();
  const viewModeParam = searchParams.get('mode');
  const weekParam = searchParams.get('week');
  const monthParam = searchParams.get('month');

  const initialViewMode = useMemo(() => {
    if (viewModeParam === 'week' || viewModeParam === 'month') return viewModeParam;
    return undefined;
  }, [viewModeParam]);

  const initialWeekStart = useMemo(() => {
    if (weekParam) {
      const [y, m, d] = weekParam.split('-').map(Number);
      if (!isNaN(y) && !isNaN(m) && !isNaN(d)) {
        return new Date(y, m - 1, d);
      }
    }
    return undefined;
  }, [weekParam]);

  const initialMonthStart = useMemo(() => {
    if (monthParam) {
      const mParts = monthParam.split('-');
      if (mParts.length > 2) return undefined;
      const [y, m] = mParts.map(Number);
      if (!isNaN(y) && !isNaN(m)) {
        return new Date(y, m - 1, 1);
      }
    }
    return undefined;
  }, [monthParam]);

  // View state: 'week' | 'month'
  const [viewMode, setViewMode] = useState<ViewMode | null>(initialViewMode || 'week');

  // week navigator
  const weekRaw = useWeekNavigation(initialWeekStart);
  const month = useMonthNavigation(initialMonthStart);

  // Wrap the navigation handlers using useMemo to avoid mutating the object returned by the hook
  const week = useMemo(() => {
    return {
      ...weekRaw,
      handlePrevWeek: () => {
        const prevMon = new Date(weekRaw.weekStart);
        prevMon.setDate(weekRaw.weekStart.getDate() - 7);
        const prevSun = new Date(prevMon);
        prevSun.setDate(prevMon.getDate() + 6);
        setSearchParams({ weekStart: formatYMD(prevMon), weekEnd: formatYMD(prevSun) });
        weekRaw.handlePrevWeek();
      },
      handleNextWeek: () => {
        const nextMon = new Date(weekRaw.weekStart);
        nextMon.setDate(weekRaw.weekStart.getDate() + 7);
        const nextSun = new Date(nextMon);
        nextSun.setDate(nextMon.getDate() + 6);
        setSearchParams({ weekStart: formatYMD(nextMon), weekEnd: formatYMD(nextSun) });
        weekRaw.handleNextWeek();
      },
      handleThisWeek: () => {
        const curr = new Date();
        const day = curr.getDay();
        const diff = curr.getDate() - day + (day === 0 ? -6 : 1);
        const monday = new Date(curr);
        monday.setDate(diff);
        monday.setHours(0, 0, 0, 0);
        const sunday = new Date(monday);
        sunday.setDate(monday.getDate() + 6);
        setSearchParams({ weekStart: formatYMD(monday), weekEnd: formatYMD(sunday) });
        weekRaw.handleThisWeek();
      },
    };
  }, [weekRaw, setSearchParams]);

  useEffect(() => {
    (function () {
      if (initialWeekStart && viewMode === 'week' && !week.startStr) {
        week.setWeekStart(initialWeekStart);
      }
    })();
  }, [initialWeekStart, viewMode, week]);

  useEffect(() => {
    (function () {
      if (initialMonthStart && viewMode === 'month' && !month.monthStart) {
        month.handleNavigate(initialMonthStart.getFullYear(), initialMonthStart.getMonth() - 1);
      }
    })();
  }, [initialMonthStart, month, viewMode]);

  useEffect(() => {
    setSearchParams((prev) => {
      if (!viewMode) return new URLSearchParams();
      prev.set('mode', viewMode);
      switch (viewMode) {
        case 'week':
          prev.delete('month');
          prev.set('week', week.startStr);
          break;
        case 'month':
          prev.delete('week');
          prev.set('month', `${month.monthStart.getFullYear()}-${month.monthStart.getMonth() + 1}`);
          break;
      }
      return prev;
    });
    // eslint-disable-next-line
  }, [viewMode, week.weekStart, month.monthStart, setSearchParams]);

  // Listen to SSE schedule events to reload staff schedule
  useEffect(() => {
    const handleScheduleEvent = (payload: any) => {
      const eventWeekStart = payload?.weekStart;
      if (!eventWeekStart || eventWeekStart === week.startStr) {
        queryClient.invalidateQueries({ queryKey: ['staffSchedule'] });
      }
    };

    events.on(SCHEDULE_EVENTS.NEW_SCHEDULE_PUBLISHED, handleScheduleEvent);
    events.on(SCHEDULE_EVENTS.STAFF_SCHEDULE_UPDATED, handleScheduleEvent);
    return () => {
      events.off(SCHEDULE_EVENTS.NEW_SCHEDULE_PUBLISHED, handleScheduleEvent);
      events.off(SCHEDULE_EVENTS.STAFF_SCHEDULE_UPDATED, handleScheduleEvent);
    };
  }, [queryClient, week.startStr]);

  // Sync URL search params with week state
  useEffect(() => {
    (() => {
      if (weekParam) {
        const [y, m, d] = weekParam.split('-').map(Number);
        if (!isNaN(y) && !isNaN(m) && !isNaN(d)) {
          const urlDate = new Date(y, m - 1, d);
          if (formatYMD(week.weekStart) !== weekParam) {
            week.setWeekStart(urlDate);
          }
        }
        if (viewMode !== 'week') {
          setViewMode('week');
        }
      }
    })();
    // We only want to sync when the URL parameters change.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [weekParam]);

  // Queries
  // 1. Fetch metadata (shifts and zones)
  const { data: shiftsRes } = useQuery({
    queryKey: ['shifts', branchId],
    queryFn: () =>
      api.common.getAllShiftsWithFilter({ branchId: branchId }, { page: 0, size: 100 }),
    enabled: !!branchId,
  });
  const shiftsCache = useMemo(() => shiftsRes?.data?.data?.content || [], [shiftsRes]);

  const { data: zonesRes } = useQuery({
    queryKey: ['zones', branchId],
    queryFn: () => api.common.getAllZonesWithFilter({ branchId: branchId }, { page: 0, size: 100 }),
    enabled: !!branchId,
  });
  const zonesCache = useMemo(() => zonesRes?.data?.data?.content || [], [zonesRes]);

  const getShiftDetails = useCallback(
    (shiftId: any) => {
      return shiftsCache.find((s: any) => s.id === shiftId || s.code === shiftId);
    },
    [shiftsCache]
  );

  const getZoneDetails = useCallback(
    (zoneId: any) => {
      return zonesCache.find((z: any) => z.id === zoneId || z.code === zoneId);
    },
    [zonesCache]
  );

  // 2. Fetch schedule data based on viewMode and currentDate
  const { data: scheduleRes, isLoading } = useQuery({
    queryKey: [
      'staffSchedule',
      staffId,
      viewMode,
      week.startStr,
      week.endStr,
      month.startStr,
      month.endStr,
    ],
    queryFn: () =>
      api.schedule.getStaffSchedule(
        staffId || '',
        viewMode === 'week' ? week.startStr : month.startStr,
        viewMode === 'week' ? week.endStr : month.endStr
      ),
    enabled: !!staffId,
  });

  const assignments = useMemo(() => scheduleRes?.data?.data?.assignments || [], [scheduleRes]);

  const handleModeChange = (mode: 'week' | 'month') => {
    setViewMode(mode);
    if (mode === 'month') {
      setSearchParams({});
    }
  };

  // Calculate total hours
  const calculateTotalHours = () => {
    let total = 0;
    assignments.forEach((assign: any) => {
      const shift = getShiftDetails(assign.shiftId);
      if (shift) {
        total += shift.durationHours || 8;
      }
    });
    return total;
  };

  const todayStr = formatYMD(new Date());

  // Rendering calendar helpers
  const renderWeekPlanner = useCallback(() => {
    const dayNames = [
      t('staff.schedule.days.monday'),
      t('staff.schedule.days.tuesday'),
      t('staff.schedule.days.wednesday'),
      t('staff.schedule.days.thursday'),
      t('staff.schedule.days.friday'),
      t('staff.schedule.days.saturday'),
      t('staff.schedule.days.sunday'),
    ];

    return (
      <div className="planner-container" id="weekPlannerContainer">
        {week.daysOfWeek.map((day) => {
          const currentDay = new Date(day);
          const dayStr = formatYMD(currentDay);
          const dayName =
            dayNames[currentDay.getDay() === 0 ? 6 : currentDay.getDay() - 1] || 'Unknown';
          const dayAssignments = assignments.filter(
            (a) =>
              a.workDate &&
              isDayOfWeek(new Date(a.workDate), week) &&
              formatYMD(new Date(a.workDate)) === dayStr
          );
          const isToday = dayStr === todayStr;

          return (
            <div key={dayStr} className={`planner-day-col${isToday ? ' today' : ''}`}>
              <div className="planner-day-header">
                <div className="planner-day-name">{dayName}</div>
                <div className="planner-day-date">
                  {currentDay.getDate()}/{currentDay.getMonth() + 1}
                </div>
              </div>

              {dayAssignments.length === 0 ? (
                <div className="planner-no-shift">{t('staff.schedule.noShift')}</div>
              ) : (
                dayAssignments.map((assign: any) => {
                  const shift = getShiftDetails(assign.shiftId);
                  const zone = getZoneDetails(assign.zoneId);
                  const colorCode = shift?.colorCode || '#4F46E5';
                  const timeRange =
                    shift && shift.startTime && shift.endTime
                      ? `${shift.startTime.slice(0, 5)} - ${shift.endTime.slice(0, 5)}`
                      : 'N/A';

                  return (
                    <div
                      key={assign.id}
                      className="planner-shift-card"
                      style={{
                        background: 'rgba(255, 255, 255, 0.03)',
                        borderLeft: `4px solid ${colorCode}`,
                        borderRight: '1px solid var(--surface-border)',
                        borderTop: '1px solid var(--surface-border)',
                        borderBottom: '1px solid var(--surface-border)',
                      }}
                    >
                      <div className="planner-shift-title" style={{ color: colorCode }}>
                        {shift?.name || 'Unknown'}
                      </div>
                      <div className="planner-shift-time">
                        <Clock size={12} />
                        <span>{timeRange}</span>
                      </div>
                      {zone && (
                        <div className="planner-shift-zone">
                          <MapPin size={12} />
                          <span>{zone.name}</span>
                        </div>
                      )}
                    </div>
                  );
                })
              )}
            </div>
          );
        })}
      </div>
    );
    // eslint-disable-next-line
  }, [todayStr, week, assignments, getShiftDetails, getZoneDetails]);

  const renderMonthPlanner = useCallback(() => {
    const { gridStart, gridEnd } = month.monthGridRange;
    if (!gridStart || !gridEnd) return null;

    const cells = [];
    const activeMonth = month.monthStart.getMonth();

    const loopDay = new Date(gridStart);
    while (loopDay <= gridEnd) {
      const dayStr = formatYMD(loopDay);
      const isToday = dayStr === todayStr;
      const isOtherMonth = loopDay.getMonth() !== activeMonth;
      const dayAssignments = assignments.filter((a: any) => a.workDate === dayStr);

      cells.push({
        date: new Date(loopDay),
        dayStr,
        isToday,
        isOtherMonth,
        assignments: dayAssignments,
      });

      loopDay.setDate(loopDay.getDate() + 1);
    }

    return (
      <div className="month-planner-container" id="monthPlannerContainer">
        <div className="month-planner-scrollable">
          <div className="month-planner-header">
            <div className="month-header-cell">{t('staff.schedule.days.monday')}</div>
            <div className="month-header-cell">{t('staff.schedule.days.tuesday')}</div>
            <div className="month-header-cell">{t('staff.schedule.days.wednesday')}</div>
            <div className="month-header-cell">{t('staff.schedule.days.thursday')}</div>
            <div className="month-header-cell">{t('staff.schedule.days.friday')}</div>
            <div className="month-header-cell">{t('staff.schedule.days.saturday')}</div>
            <div className="month-header-cell">{t('staff.schedule.days.sunday')}</div>
          </div>
          <div className="month-planner-grid" id="monthPlannerGrid">
            {cells.map((cell, index) => (
              <div
                key={index}
                className={`month-day-cell${cell.isToday ? ' today' : ''}${cell.isOtherMonth ? ' other-month' : ''}`}
              >
                <span className="month-day-number">{cell.date.getDate()}</span>
                <div className="month-shift-list">
                  {cell.assignments.length === 0 ? (
                    <span className="month-no-shift">{t('staff.schedule.noSchedule')}</span>
                  ) : (
                    cell.assignments.map((assign: any) => {
                      const shift = getShiftDetails(assign.shiftId);
                      const zone = getZoneDetails(assign.zoneId);
                      const color = shift?.colorCode || '#4F46E5';

                      return (
                        <div
                          key={assign.id}
                          className="month-shift-card"
                          style={{ borderLeftColor: color }}
                        >
                          <div className="planner-shift-title" style={{ color }}>
                            {shift?.name || 'Unknown'}
                          </div>
                          <div className="planner-shift-time">
                            <Clock size={12} />
                            <span>
                              {shift && shift.startTime && shift.endTime
                                ? `${shift.startTime.slice(0, 5)}-${shift.endTime.slice(0, 5)}`
                                : 'N/A'}
                            </span>
                          </div>
                          {zone && (
                            <div className="planner-shift-zone">
                              <MapPin size={12} />
                              <span>{zone.name}</span>
                            </div>
                          )}
                        </div>
                      );
                    })
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    );
    // eslint-disable-next-line
  }, [
    assignments,
    getShiftDetails,
    getZoneDetails,
    month.monthGridRange,
    month.monthStart,
    todayStr,
  ]);

  return (
    <div id="scheduleTab" className="tab-pane active">
      <div className="schedule-action-bar glass-panel mb-3">
        {/* Toggle Mode */}
        <div className="action-bar-left">
          <div className="view-selector-wrapper d-flex align-items-center gap-3">
            <span
              className="fw-bold"
              style={{
                color: 'var(--primary)',
                letterSpacing: '0.05em',
                transform: 'uppercase',
                fontSize: '0.9rem',
              }}
            >
              {t('staff.schedule.title')}
            </span>
            <SegmentedControl
              name="scheduleViewMode"
              value={viewMode ?? 'week'}
              options={[
                { value: 'week', label: t('staff.schedule.week') },
                { value: 'month', label: t('staff.schedule.month') },
              ]}
              onChange={(value) => handleModeChange(value as 'week' | 'month')}
            />
          </div>
        </div>

        {/* Navigation */}
        <div
          className="action-bar-center"
          style={{ display: 'flex', alignItems: 'center', gap: '1rem', justifyContent: 'center' }}
        >
          {viewMode === 'week' ? <WeekNavigator week={week} /> : <MonthNavigator month={month} />}
        </div>

        {/* Total Hours */}
        <div className="action-bar-right">
          <span
            className="badge badge-secondary p-2 text-center d-inline-block align-middle"
            style={{ fontSize: '0.85rem' }}
          >
            <Hourglass size={16} />
            {t('staff.schedule.totalHours', { hours: calculateTotalHours() })}
          </span>
        </div>
      </div>

      {/* Grid displays */}
      {isLoading ? (
        <div className="glass-panel text-center p-5">
          <div className="spinner-border text-primary" role="status">
            <span className="visually-hidden">{t('staff.schedule.loading')}</span>
          </div>
          <p className="mt-3 text-muted">{t('staff.schedule.fetching')}</p>
        </div>
      ) : viewMode === 'week' ? (
        renderWeekPlanner()
      ) : (
        renderMonthPlanner()
      )}
    </div>
  );
};
export default MySchedulePage;
