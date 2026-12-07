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
  zoneId?: string;
  notes?: string;
}

export interface WeekNavigation {
  weekStart: Date;
  weekEnd: Date;
  startStr: string;
  endStr: string;
  daysOfWeek: Date[];
  disabled?: boolean;
  handlePrevWeek: () => void;
  handleNextWeek: () => void;
  handleThisWeek: () => void;
  isWeekEditable: () => boolean;
  navigateToWeekOf: (targetDate: Date) => void;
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
  disabled?: boolean;
  handlePrevMonth: () => void;
  handleNextMonth: () => void;
  handleThisMonth: () => void;
  handleNavigate: (year: number, month: number) => void;
  isMonthEditable: () => boolean;
}

export interface ScheduleDataState {
  scheduleId: string | null;
  scheduleVersion: number | null;
  scheduleData: BranchSchedule | null;
  dbAssignments: SolverShiftAssignment[];
  assignmentsList: SolverShiftAssignment[];
  isScheduleLoading: boolean;
  isPublished: boolean;
  isCompleted: boolean;
  shiftsCache: SolverShift[];
  zonesCache: SolverZone[];
  staffsCache: SolverStaff[];
  getShiftDetails: (shiftId: any) => SolverShift | undefined;
  getZoneDetails: (zoneId: any) => SolverZone | undefined;
  getStaffDayShifts: (staffId: string, dateStr: string) => SolverShiftAssignment[];
  getZoneDayShifts: (zoneId: string, dateStr: string) => SolverShiftAssignment[];
  refreshSchedule: (option?: {
    onSuccess?: (data?: BranchSchedule) => void,
    onError?: (error?: any) => void;
  }) => void;
}

export interface SolverJobState {
  currentJobId: string | null;
  activeJobData: any;
  isSolving: boolean;
  analysisData: ScoreAnalysis | null;
  isAnalysisVisible: boolean;
  startSolverMutation: any;
  stopSolverMutation: any;
  deleteSolverMutation: any;
  analyzeMutation: any;
  saveScheduleMutation: any;
  publishScheduleMutation: any;
  deleteScheduleMutation: any;
  setIsAnalysisVisible: (visible: boolean) => void;
  handleStartSolver: (scheduleName: string) => void;
  handleStopSolver: () => Promise<void>;
  handleDeleteSolver: () => Promise<void>;
  handleAnalyze: () => void;
  handleClearJob: () => void;
  handleSaveSchedule: () => void;
  handlePublishSchedule: () => Promise<void>;
  handleDeleteSchedule: () => Promise<void>;
}

// interface VisibleState {
//   show: boolean,
//   disable: boolean
// }

export interface ActionBarState {
  showWeekNavigator: boolean;
  showCreateBtn: boolean;
  showStatisticsBtn: boolean;
  showSaveBtn: boolean;
  showCancelBtn: boolean;
  showPublishBtn: boolean;
  showEditBtn: boolean;
  showAnalyzeBtn: boolean;
  showDeleteBtn: boolean;
  // weekNavigator: VisibleState;
  // createBtn: VisibleState;
  // editBtn: VisibleState;
  // cancelBtn: VisibleState;
  // deleteBtn: VisibleState;
  // saveBtn: VisibleState;
  // statisticBtn: VisibleState;
  // publishBtn: VisibleState;
  // analyzeBtn: VisibleState;
}
