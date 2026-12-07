import React from 'react';
import {
  Plus,
  BarChart2,
  Save,
  X,
  Send,
  Edit2,
  Trash,
  // AlertTriangle,
  // FileCheck,
} from 'lucide-react';
import type { WeekNavigation, ActionBarState } from '../../types/schedule.types';
import WeekNavigator from '@/components/common/WeekNavigator';
import { useTranslation } from 'react-i18next';
import ScheduleSubTabs, { type ViewMode } from './ScheduleSubTabs';

interface ScheduleActionBarProps {
  week: WeekNavigation;
  actionBarState: ActionBarState;
  viewMode: string;
  setViewMode: (mode: string) => void;
  onOpenConfig: () => void;
  onOpenStatistics: () => void;
  onSave: () => void;
  onCancel: () => void;
  onPublish: () => void;
  onEdit: () => void;
  onAnalyze: () => void;
  onDelete: () => void;
}

export const ScheduleActionBar: React.FC<ScheduleActionBarProps> = ({
  week,
  viewMode,
  setViewMode,
  actionBarState,
  onOpenConfig,
  onOpenStatistics,
  onSave,
  onCancel,
  onPublish,
  onEdit,
  onDelete,
  // onAnalyze,
}) => {
  const { t } = useTranslation();

  return (
    <div className="schedule-action-bar glass-panel mb-3">
      {/* Left section: Week navigation */}
      <div className="action-bar-left">
        <WeekNavigator week={week} />
      </div>

      {/* Center section: placeholder/empty spacer */}
      <div className="action-bar-center">
        <ScheduleSubTabs viewMode={viewMode as ViewMode} onChangeViewMode={setViewMode} />
      </div>

      {/* Right section: Action Buttons */}
      <div className="action-bar-right">
        {actionBarState.showCreateBtn && (
          <button
            type="button"
            onClick={onOpenConfig}
            className="btn btn-create btn-sm d-flex align-items-center gap-1"
          >
            <Plus size={14} />
            <span>{t('manager.schedule.actionBar.create')}</span>
          </button>
        )}

        {actionBarState.showStatisticsBtn && (
          <button
            type="button"
            onClick={onOpenStatistics}
            className="btn btn-outline btn-sm d-flex align-items-center gap-1"
          >
            <BarChart2 size={14} />
            <span>{t('manager.schedule.actionBar.stats')}</span>
          </button>
        )}

        {actionBarState.showSaveBtn && (
          <button
            type="button"
            onClick={onSave}
            className="btn btn-primary btn-sm d-flex align-items-center gap-1"
          >
            <Save size={14} />
            <span>{t('common.action.save')}</span>
          </button>
        )}

        {actionBarState.showCancelBtn && (
          <button
            type="button"
            onClick={onCancel}
            className="btn btn-secondary btn-sm d-flex align-items-center gap-1"
          >
            <X size={14} />
            <span>{t('manager.schedule.actionBar.cancel')}</span>
          </button>
        )}

        {actionBarState.showPublishBtn && (
          <button
            type="button"
            onClick={onPublish}
            className="btn btn-success btn-sm d-flex align-items-center gap-1"
          >
            <Send size={14} />
            <span>{t('manager.schedule.actionBar.publish')}</span>
          </button>
        )}

        {actionBarState.showEditBtn && (
          <button
            type="button"
            onClick={onEdit}
            className="btn btn-edit btn-sm d-flex align-items-center gap-1"
          >
            <Edit2 size={14} />
            <span>{t('manager.schedule.actionBar.edit')}</span>
          </button>
        )}

        {actionBarState.showDeleteBtn && (
          <button
            type="button"
            onClick={onDelete}
            className="btn btn-danger btn-sm d-flex align-items-center gap-1"
          >
            <Trash size={14} />
            <span>{t('manager.schedule.actionBar.delete')}</span>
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
