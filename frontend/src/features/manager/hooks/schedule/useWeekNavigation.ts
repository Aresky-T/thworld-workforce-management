import { useState } from 'react';
import { formatYMD } from '@/utils/dateHelper';
import type { WeekNavigation } from '../../types/schedule.types';

export const useWeekNavigation = (initialDate?: Date): WeekNavigation => {
  // Active week Date state (starts on Monday)
  const [weekStart, setWeekStart] = useState<Date>(() => {
    const today = initialDate || new Date();
    const day = today.getDay();
    const diff = today.getDate() - day + (day === 0 ? -6 : 1);
    const monday = new Date(today);
    monday.setDate(diff);
    monday.setHours(0, 0, 0, 0);
    return monday;
  });

  const weekEnd = new Date(weekStart);
  weekEnd.setDate(weekStart.getDate() + 6);
  weekEnd.setHours(23, 59, 59, 999);

  const startStr = formatYMD(weekStart);
  const endStr = formatYMD(weekEnd);

  // Generate 7 days array for columns
  const daysOfWeek = Array.from({ length: 7 }, (_, i) => {
    const d = new Date(weekStart);
    d.setDate(weekStart.getDate() + i);
    return d;
  });

  const handlePrevWeek = () => {
    setWeekStart((prev) => {
      const nextMon = new Date(prev);
      nextMon.setDate(prev.getDate() - 7);
      return nextMon;
    });
  };

  const handleNextWeek = () => {
    setWeekStart((prev) => {
      const nextMon = new Date(prev);
      nextMon.setDate(prev.getDate() + 7);
      return nextMon;
    });
  };

  const handleThisWeek = () => {
    const curr = new Date();
    const day = curr.getDay();
    const diff = curr.getDate() - day + (day === 0 ? -6 : 1);
    const monday = new Date(curr);
    monday.setDate(diff);
    monday.setHours(0, 0, 0, 0);
    setWeekStart(monday);
  };

  const getMondayOfDate = (date: Date): Date => {
    const d = new Date(date);
    const day = d.getDay();
    const diff = d.getDate() - day + (day === 0 ? -6 : 1);
    const monday = new Date(d);
    monday.setDate(diff);
    monday.setHours(0, 0, 0, 0);
    return monday;
  };

  const isWeekEditable = (): boolean => {
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const currentMondayOfToday = getMondayOfDate(today);
    const viewedMonday = getMondayOfDate(weekStart);

    // Case A: Viewed week is in the past
    if (viewedMonday.getTime() < currentMondayOfToday.getTime()) {
      return false;
    }

    // Case B: Viewed week is the current week
    if (viewedMonday.getTime() === currentMondayOfToday.getTime()) {
      // If today is Saturday (6) or Sunday (0), skip edit for this week entirely
      if (today.getDay() === 0) {
        return false;
      }
      return true;
    }

    // Case C: Viewed week is a future week
    return true;
  };

  const navigateToWeekOf = (targetDate: Date) => {
    const day = targetDate.getDay();
    const diff = targetDate.getDate() - day + (day === 0 ? -6 : 1);
    const monday = new Date(targetDate);
    monday.setDate(diff);
    monday.setHours(0, 0, 0, 0);

    if (weekStart.getTime() !== monday.getTime()) {
      setWeekStart(monday);
    }
  }

  return {
    weekStart,
    weekEnd,
    startStr,
    endStr,
    daysOfWeek,
    handlePrevWeek,
    handleNextWeek,
    handleThisWeek,
    isWeekEditable,
    setWeekStart,
    navigateToWeekOf,
  };
};

export default useWeekNavigation;
