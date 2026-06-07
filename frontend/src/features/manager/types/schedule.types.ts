import type React from 'react';
import type {
  SolverStaff,
  SolverShift,
  SolverZone,
  SolverShiftAssignment,
  BranchSchedule,
  ScoreAnalysis,
} from '@/types/schedule.types';

export * from '@/types/schedule.types';

export interface LocalAssignment extends SolverShiftAssignment {
  clientUniqueId?: string;
  isNew?: boolean;
  isModified?: boolean;
  staffId?: string;
  shiftId?: string;
  zoneId?: string | null;
  notes?: string;
}

export interface WeekNavigation {
  weekStart: Date;
  weekEnd: Date;
  startStr: string;
  endStr: string;
  daysOfWeek: Date[];
  handlePrevWeek: () => void;
  handleNextWeek: () => void;
  handleThisWeek: () => void;
  isWeekEditable: () => boolean;
  setWeekStart: React.Dispatch<React.SetStateAction<Date>>;
}

export interface MonthNavigation {
  monthStart: Date;
  monthEnd: Date;
  startStr: string;
  endStr: string;
  daysOfMonth: Date[];
  monthGridRange: {
    gridStartStr: string;
    gridEndStr: string;
    gridStart: Date;
    gridEnd: Date;
  };
  handlePrevMonth: () => void;
  handleNextMonth: () => void;
  handleThisMonth: () => void;
  isMonthEditable: () => boolean;
}

export interface ScheduleDataState {
  scheduleData: BranchSchedule | null;
  dbAssignments: SolverShiftAssignment[];
  assignmentsList: SolverShiftAssignment[];
  currentScheduleId: string | null;
  isPublished: boolean;
  shiftsCache: SolverShift[];
  zonesCache: SolverZone[];
  staffsCache: SolverStaff[];
  getShiftDetails: (shiftId: any) => SolverShift | undefined;
  getZoneDetails: (zoneId: any) => SolverZone | undefined;
  getStaffDayShifts: (staffId: string, dateStr: string) => SolverShiftAssignment[];
  getZoneDayShifts: (zoneId: string, dateStr: string) => SolverShiftAssignment[];
  isScheduleLoading: boolean;
}

export interface SolverJobState {
  currentJobId: string | null;
  activeJobData: any;
  isSolving: boolean;
  analysisData: ScoreAnalysis | null;
  isAnalysisVisible: boolean;
  setIsAnalysisVisible: (visible: boolean) => void;
  handleStartSolver: (scheduleName: string) => void;
  handleStopSolver: () => Promise<void>;
  handleSaveSchedule: () => void;
  handlePublishSchedule: () => Promise<void>;
  handleAnalyze: () => void;
  handleClearJob: () => void;
  startSolverMutation: any;
  stopSolverMutation: any;
  saveScheduleMutation: any;
  publishScheduleMutation: any;
  analyzeMutation: any;
}

export interface ActionBarState {
  showCreateBtn: boolean;
  showStatisticsBtn: boolean;
  showSaveBtn: boolean;
  showCancelBtn: boolean;
  showPublishBtn: boolean;
  showEditBtn: boolean;
  showAnalyzeBtn: boolean;
}
