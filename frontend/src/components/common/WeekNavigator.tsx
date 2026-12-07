import type { WeekNavigation } from '@/features/manager/types/schedule.types';
import React from 'react';
import DateNavigator from './DateNavigator';

const WeekNavigator: React.FC<{ week: WeekNavigation }> = ({ week }) => {
  return (
    <DateNavigator
      viewMode="week"
      weekStart={week.weekStart}
      weekEnd={week.weekEnd}
      startStr={week.startStr}
      endStr={week.endStr}
      daysOfWeek={week.daysOfWeek}
      handleThisWeek={week.handleThisWeek}
      handleNext={week.handleNextWeek}
      handlePrev={week.handlePrevWeek}
      isEditable={week.isWeekEditable}
      disabled={week.disabled ?? false}
    />
  );
};

export default WeekNavigator;
