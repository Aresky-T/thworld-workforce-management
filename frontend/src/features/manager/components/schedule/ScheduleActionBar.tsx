import React from 'react';
import {
  Plus,
  BarChart2,
  Save,
  X,
  Send,
  Edit2,
  // AlertTriangle,
  // FileCheck,
} from 'lucide-react';
import type { WeekNavigation, ActionBarState } from '../../types/schedule.types';
import WeekNavigator from '@/components/common/WeekNavigator';

interface ScheduleActionBarProps {
  week: WeekNavigation;
  actionBarState: ActionBarState;
  currentScheduleId: string | null;
  isPublished: boolean;
  onOpenConfig: () => void;
  onOpenStatistics: () => void;
  onSave: () => void;
  onCancel: () => void;
  onPublish: () => void;
  onEdit: () => void;
  onAnalyze: () => void;
}

export const ScheduleActionBar: React.FC<ScheduleActionBarProps> = ({
  week,
  actionBarState,
  // currentScheduleId,
  // isPublished,
  onOpenConfig,
  onOpenStatistics,
  onSave,
  onCancel,
  onPublish,
  onEdit,
  // onAnalyze,
}) => {
  // const [isCurrent, setIsCurrent] = useState<boolean>(false);

  // useEffect(() => {
  //   function setCurrentWeek(week: WeekNavigation) {
  //     setIsCurrent(isCurrentWeek(week));
  //   }
  //   if (week) setCurrentWeek(week);
  // }, [week]);

  return (
    <div className="schedule-action-bar glass-panel mb-3">
      {/* Left section: Week navigation */}
      <div className="action-bar-left">
        <WeekNavigator week={week} />
      </div>

      {/* Center section: placeholder/empty spacer */}
      <div className="action-bar-center"></div>

      {/* Right section: Action Buttons */}
      <div className="action-bar-right">
        {actionBarState.showCreateBtn && (
          <button
            type="button"
            onClick={onOpenConfig}
            className="btn btn-create btn-sm d-flex align-items-center gap-1"
          >
            <Plus size={14} />
            <span>Tạo lịch</span>
          </button>
        )}

        {actionBarState.showStatisticsBtn && (
          <button
            type="button"
            onClick={onOpenStatistics}
            className="btn btn-outline btn-sm d-flex align-items-center gap-1"
          >
            <BarChart2 size={14} />
            <span>Thống kê</span>
          </button>
        )}

        {actionBarState.showSaveBtn && (
          <button
            type="button"
            onClick={onSave}
            className="btn btn-primary btn-sm d-flex align-items-center gap-1"
          >
            <Save size={14} />
            <span>Lưu</span>
          </button>
        )}

        {actionBarState.showCancelBtn && (
          <button
            type="button"
            onClick={onCancel}
            className="btn btn-secondary btn-sm d-flex align-items-center gap-1"
          >
            <X size={14} />
            <span>Hủy</span>
          </button>
        )}

        {actionBarState.showPublishBtn && (
          <button
            type="button"
            onClick={onPublish}
            className="btn btn-success btn-sm d-flex align-items-center gap-1"
          >
            <Send size={14} />
            <span>Công bố</span>
          </button>
        )}

        {actionBarState.showEditBtn && (
          <button
            type="button"
            onClick={onEdit}
            className="btn btn-edit btn-sm d-flex align-items-center gap-1"
          >
            <Edit2 size={14} />
            <span>Chỉnh sửa</span>
          </button>
        )}

        {/* {isPublished && currentScheduleId && (
          <span
            className="badge badge-success d-inline-flex align-items-center gap-1 px-3"
            style={{ fontSize: '0.85rem' }}
          >
            <FileCheck size={14} /> Đã phát hành
          </span>
        )} */}

        {/* {actionBarState.showAnalyzeBtn && (
          <button
            type="button"
            onClick={onAnalyze}
            className="btn btn-outline btn-sm d-flex align-items-center gap-1"
          >
            <AlertTriangle size={14} />
            <span>Kiểm tra lỗi</span>
          </button>
        )} */}
      </div>
    </div>
  );
};

export default ScheduleActionBar;
