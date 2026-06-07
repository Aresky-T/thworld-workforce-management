import React from 'react';

type ViewMode = 'staff' | 'zone' | 'leave' | 'desired' | 'swap';

interface ScheduleSubTabsProps {
  viewMode: ViewMode;
  onChangeViewMode: (mode: ViewMode) => void;
}

export const ScheduleSubTabs: React.FC<ScheduleSubTabsProps> = ({
  viewMode,
  onChangeViewMode,
}) => {
  return (
    <div className="sub-tabs-container mb-4">
      <div className="sub-tabs">
        <button
          className={`sub-tab-btn ${viewMode === 'staff' ? 'active' : ''}`}
          onClick={() => onChangeViewMode('staff')}
        >
          Theo Nhân sự
        </button>
        <button
          className={`sub-tab-btn ${viewMode === 'zone' ? 'active' : ''}`}
          onClick={() => onChangeViewMode('zone')}
        >
          Theo Khu vực
        </button>
        <button
          className={`sub-tab-btn ${viewMode === 'leave' ? 'active' : ''}`}
          onClick={() => onChangeViewMode('leave')}
        >
          Yêu cầu nghỉ phép
        </button>
        <button
          className={`sub-tab-btn ${viewMode === 'desired' ? 'active' : ''}`}
          onClick={() => onChangeViewMode('desired')}
        >
          Ca đăng ký
        </button>
        <button
          className={`sub-tab-btn ${viewMode === 'swap' ? 'active' : ''}`}
          onClick={() => onChangeViewMode('swap')}
        >
          Yêu cầu đổi ca
        </button>
      </div>
    </div>
  );
};

export default ScheduleSubTabs;
