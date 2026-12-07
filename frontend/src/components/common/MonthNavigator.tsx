import type { MonthNavigation } from '@/features/manager/types/schedule.types';
import React from 'react';
import DateNavigator from './DateNavigator';

const MonthNavigator: React.FC<{ month: MonthNavigation }> = ({ month }) => {
  return (
    <DateNavigator
      viewMode="month"
      monthStart={month.monthStart}
      monthEnd={month.monthEnd}
      startStr={month.startStr}
      endStr={month.endStr}
      daysOfMonth={month.daysOfMonth}
      handleThisMonth={month.handleThisMonth}
      handleNext={month.handleNextMonth}
      handlePrev={month.handlePrevMonth}
      isEditable={month.isMonthEditable}
      disabled={month.disabled ?? false}
    />
  );
};

export default MonthNavigator;
