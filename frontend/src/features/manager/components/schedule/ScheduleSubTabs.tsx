import SegmentedControl from '@/components/common/SegmentedControl';
import React from 'react';
import { useTranslation } from 'react-i18next';

export type ViewMode = 'staff' | 'zone' | 'leave' | 'desired' | 'swap';

interface ScheduleSubTabsProps {
  viewMode: ViewMode;
  onChangeViewMode: (mode: ViewMode) => void;
}

export const ScheduleSubTabs: React.FC<ScheduleSubTabsProps> = ({ viewMode, onChangeViewMode }) => {
  const { t } = useTranslation();

  return (
    <SegmentedControl
      name="viewMode"
      value={viewMode}
      options={[
        { value: 'staff', label: t('manager.schedule.tabs.staff') },
        { value: 'zone', label: t('manager.schedule.tabs.zone') },
        { value: 'leave', label: t('manager.schedule.tabs.leave') },
        { value: 'desired', label: t('manager.schedule.tabs.desired') },
        { value: 'swap', label: t('manager.schedule.tabs.swap') },
      ]}
      onChange={(value) => onChangeViewMode(value as ViewMode)}
    />
    // <div className="sub-tabs-container">
    //   <div className="sub-tabs">
    //     <button
    //       className={`sub-tab-btn ${viewMode === 'staff' ? 'active' : ''}`}
    //       onClick={() => onChangeViewMode('staff')}
    //     >
    //       {t('manager.schedule.tabs.staff')}
    //     </button>
    //     <button
    //       className={`sub-tab-btn ${viewMode === 'zone' ? 'active' : ''}`}
    //       onClick={() => onChangeViewMode('zone')}
    //     >
    //       {t('manager.schedule.tabs.zone')}
    //     </button>
    //     <button
    //       className={`sub-tab-btn ${viewMode === 'leave' ? 'active' : ''}`}
    //       onClick={() => onChangeViewMode('leave')}
    //     >
    //       {t('manager.schedule.tabs.leave')}
    //     </button>
    //     <button
    //       className={`sub-tab-btn ${viewMode === 'desired' ? 'active' : ''}`}
    //       onClick={() => onChangeViewMode('desired')}
    //     >
    //       {t('manager.schedule.tabs.desired')}
    //     </button>
    //     <button
    //       className={`sub-tab-btn ${viewMode === 'swap' ? 'active' : ''}`}
    //       onClick={() => onChangeViewMode('swap')}
    //     >
    //       {t('manager.schedule.tabs.swap')}
    //     </button>
    //   </div>
    // </div>
  );
};

export default ScheduleSubTabs;
