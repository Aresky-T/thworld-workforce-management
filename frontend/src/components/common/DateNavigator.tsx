import { isCurrentDate, isCurrentMonth, isCurrentWeek } from '@/utils/dateHelper';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import React, { useEffect, useState } from 'react';

type DateNavigatorProps = (
  | {
      viewMode: 'date';
      date: Date;
      dateStr: string;
      handleToday: () => void;
    }
  | {
      viewMode: 'week';
      weekStart: Date;
      weekEnd: Date;
      startStr: string;
      endStr: string;
      daysOfWeek: Date[];
      handleThisWeek: () => void;
    }
  | {
      viewMode: 'month';
      monthStart: Date;
      monthEnd: Date;
      startStr: string;
      endStr: string;
      daysOfMonth: Date[];
      handleThisMonth: () => void;
    }
) & { handleNext: () => void; handlePrev: () => void; isEditable: () => boolean };

const DateNavigator: React.FC<DateNavigatorProps> = ({ handlePrev, handleNext, ...otherProps }) => {
  const [isCurrent, setIsCurrent] = useState<boolean>(false);

  const getNavigatorLabel = () => {
    switch (otherProps.viewMode) {
      case 'date': {
        const date = otherProps.date;
        return `${date.getDate()} thg ${date.getMonth() + 1} ${date.getFullYear()}`;
      }
      case 'week': {
        const monday = otherProps.weekStart;
        const sunday = otherProps.weekEnd;
        const monStr = `${monday.getDate()} thg ${monday.getMonth() + 1}`;
        const sunStr = `${sunday.getDate()} thg ${sunday.getMonth() + 1} ${sunday.getFullYear()}`;
        return `${monStr} - ${sunStr}`;
      }
      case 'month': {
        const monthStart = otherProps.monthStart;
        return `Tháng ${monthStart.getMonth() + 1} năm ${monthStart.getFullYear()}`;
      }
    }
  };

  const getViewModeName = () => {
    switch (otherProps.viewMode) {
      case 'date':
        return 'Hôm nay';
      case 'week':
        return 'Tuần này';
      case 'month':
        return 'Tháng này';
    }
  };

  useEffect(() => {
    (() => {
      const { viewMode } = otherProps;
      switch (viewMode) {
        case 'date': {
          setIsCurrent(isCurrentDate(otherProps.date));
          break;
        }
        case 'week': {
          setIsCurrent(isCurrentWeek(otherProps.weekStart, otherProps.weekEnd));
          break;
        }
        case 'month': {
          setIsCurrent(isCurrentMonth(otherProps.monthStart, otherProps.monthEnd));
          break;
        }
      }
    })();
  }, [otherProps]);

  return (
    <div className="week-navigator-swapper">
      <div className="week-navigator">
        <button onClick={handlePrev} className="btn btn-outline btn-icon" title="Tuần trước">
          <ChevronLeft size={16} />
        </button>
        <span className="week-display">{getNavigatorLabel()}</span>
        <button onClick={handleNext} className="btn btn-outline btn-icon" title="Tuần sau">
          <ChevronRight size={16} />
        </button>
      </div>
      {!isCurrent && (
        <button
          onClick={() => {
            switch (otherProps.viewMode) {
              case 'date':
                otherProps.handleToday();
                break;
              case 'week':
                otherProps.handleThisWeek();
                break;
              case 'month':
                otherProps.handleThisMonth();
                break;
            }
          }}
          id="thisWeekBtn"
          className="btn btn-outline btn-sm"
        >
          {getViewModeName()}
        </button>
      )}
    </div>
  );
};

export default DateNavigator;
