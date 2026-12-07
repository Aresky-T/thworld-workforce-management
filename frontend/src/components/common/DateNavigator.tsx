import { isCurrentDate, isCurrentMonth, isCurrentWeek } from '@/utils/dateHelper';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import React, { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';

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
) & {
  disabled?: boolean;
  handleNext: () => void;
  handlePrev: () => void;
  isEditable: () => boolean;
};

const DateNavigator: React.FC<DateNavigatorProps> = ({
  disabled = false,
  handlePrev,
  handleNext,
  ...otherProps
}) => {
  const { t, i18n } = useTranslation();
  const [isCurrent, setIsCurrent] = useState<boolean>(false);

  const getNavigatorLabel = () => {
    const lang = i18n.language === 'vi' ? 'vi-VN' : 'en-US';
    switch (otherProps.viewMode) {
      case 'date': {
        const date = otherProps.date;
        return new Intl.DateTimeFormat(lang, {
          day: 'numeric',
          month: 'short',
          year: 'numeric',
        }).format(date);
      }
      case 'week': {
        const monday = otherProps.weekStart;
        const sunday = otherProps.weekEnd;
        const monStr = new Intl.DateTimeFormat(lang, { day: 'numeric', month: 'short' }).format(
          monday
        );
        const sunStr = new Intl.DateTimeFormat(lang, {
          day: 'numeric',
          month: 'short',
          year: 'numeric',
        }).format(sunday);
        return `${monStr} - ${sunStr}`;
      }
      case 'month': {
        const monthStart = otherProps.monthStart;
        const label = new Intl.DateTimeFormat(lang, { month: 'long', year: 'numeric' }).format(
          monthStart
        );
        return label.charAt(0).toUpperCase() + label.slice(1);
      }
    }
  };

  const getViewModeName = () => {
    switch (otherProps.viewMode) {
      case 'date':
        return t('common.today');
      case 'week':
        return t('common.thisWeek');
      case 'month':
        return t('common.thisMonth');
    }
  };

  const getPrevTitle = () => {
    switch (otherProps.viewMode) {
      case 'date':
        return t('common.prevDate');
      case 'week':
        return t('common.prevWeek');
      case 'month':
        return t('common.prevMonth');
    }
  };

  const getNextTitle = () => {
    switch (otherProps.viewMode) {
      case 'date':
        return t('common.nextDate');
      case 'week':
        return t('common.nextWeek');
      case 'month':
        return t('common.nextMonth');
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
        <button
          onClick={handlePrev}
          className="btn btn-outline btn-icon"
          title={getPrevTitle()}
          disabled={disabled}
        >
          <ChevronLeft size={16} />
        </button>
        <span className="week-display">{getNavigatorLabel()}</span>
        <button
          onClick={handleNext}
          className="btn btn-outline btn-icon"
          title={getNextTitle()}
          disabled={disabled}
        >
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
          disabled={disabled}
        >
          {getViewModeName()}
        </button>
      )}
    </div>
  );
};

export default DateNavigator;
