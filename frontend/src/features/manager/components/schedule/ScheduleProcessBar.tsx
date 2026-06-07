import React from 'react';
import { Activity, Square, Trash2, Info } from 'lucide-react';
import type { SolverJobState } from '../../types/schedule.types';
import AnalysisResultTable from './AnalysisResultTable';

interface ScheduleProcessBarProps {
  solver: SolverJobState;
}

export const ScheduleProcessBar: React.FC<ScheduleProcessBarProps> = ({ solver }) => {
  if (!solver.currentJobId) return null;

  return (
    <div className="schedule-process-bar glass-panel mb-3">
      <div className="process-main">
        <div className="process-info">
          <div
            id="solverStatus"
            className={`status-badge ${solver.isSolving ? 'status-solving' : 'status-stopped'}`}
          >
            <span className="status-dot"></span>
            <span className="status-text">{solver.isSolving ? 'Đang chạy' : 'Đã dừng'}</span>
          </div>
          <div className="score-display-inline">
            <Info size={14} className="icon-xs" />
            <span id="scoreText">Điểm số tối ưu: {solver.activeJobData?.score || 'N/A'}</span>
          </div>
        </div>
        <div className="process-actions">
          <button
            type="button"
            id="analyzeBtn"
            onClick={solver.handleAnalyze}
            disabled={solver.isSolving}
            className="btn btn-secondary btn-sm d-flex align-items-center gap-1"
          >
            <Activity size={14} className="icon-xs" />
            <span>Phân tích Điểm</span>
          </button>
          <button
            type="button"
            id="stopBtn"
            onClick={solver.handleStopSolver}
            disabled={!solver.isSolving}
            className="btn btn-danger btn-sm d-flex align-items-center gap-1"
          >
            <Square size={14} className="icon-xs" fill="currentColor" />
            <span>Dừng tối ưu</span>
          </button>
          <button
            type="button"
            id="clearJobsBtn"
            onClick={solver.handleClearJob}
            disabled={solver.isSolving}
            className="btn btn-outline btn-sm d-flex align-items-center gap-1"
          >
            <Trash2 size={14} className="icon-xs" />
            <span>Xóa tác vụ</span>
          </button>
        </div>
      </div>

      <AnalysisResultTable
        analysisData={solver.analysisData}
        isAnalysisVisible={solver.isAnalysisVisible}
      />
    </div>
  );
};

export default ScheduleProcessBar;
