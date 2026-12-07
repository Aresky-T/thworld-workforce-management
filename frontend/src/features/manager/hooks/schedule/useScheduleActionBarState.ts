import type { ActionBarState } from '../../types/schedule.types';

export const useScheduleActionBarState = (
  currentScheduleId: string | null,
  solverStatus: string | undefined,
  isEditMode: boolean,
  isWeekEditable: boolean,
  currentJobId: string | null,
  isSolving: boolean,
  isPublished: boolean,
  isCompleted: boolean,
  hasAssignments: boolean,
): ActionBarState => {
  // 0. Thanh chuyển tuần làm việc
  const showWeekNavigator = !isSolving && !currentJobId;

  // 1. Tạo lịch: only visible if no schedule exists, solver is not running, and the week is editable
  const showCreateBtn = !currentScheduleId && !currentJobId && isWeekEditable;

  // 2. Thống kê: visible when solver is not running, not in edit mode, and assignments/schedule exists
  const showStatisticsBtn =
    !isSolving &&
    !isEditMode &&
    (solverStatus === 'COMPLETED' || hasAssignments || !!currentScheduleId);

  // 3. Lưu: visible in edit mode or when a solver job is finished/stopped (not solving) but not yet saved
  const showSaveBtn = isEditMode || (!!currentJobId && !isSolving);

  // 4. Hủy: visible in edit mode or when a solver job is finished/stopped (not solving) but not yet saved
  const showCancelBtn = isEditMode || (!!currentJobId && !isSolving);

  // 5. Công bố: visible if not solving, not editing, schedule exists, is NOT published yet, and has assignments
  const showPublishBtn =
    !isSolving &&
    !isEditMode &&
    !!currentScheduleId &&
    !isPublished &&
    (solverStatus === 'COMPLETED' || hasAssignments);

  // 6. Chỉnh sửa: visible when not solving, not editing, schedule is published, and week is editable
  const showEditBtn =
    !isSolving &&
    !isEditMode &&
    !!currentScheduleId &&
    (isPublished || isCompleted) &&
    isWeekEditable;

  // 7. Kiểm tra lỗi / Phân tích: visible when there is a schedule ID and not solving
  const showAnalyzeBtn = !isSolving && !isEditMode && !!currentScheduleId;

  // 8.
  const showDeleteBtn = !isSolving && !isEditMode && !!currentScheduleId && !isPublished;

  return {
    showWeekNavigator,
    showCreateBtn,
    showStatisticsBtn,
    showSaveBtn,
    showCancelBtn,
    showPublishBtn,
    showEditBtn,
    showAnalyzeBtn,
    showDeleteBtn,
  };
};

export default useScheduleActionBarState;
