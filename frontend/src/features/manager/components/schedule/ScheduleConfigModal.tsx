import React, { useState, useEffect, useRef } from 'react';
import type { WeekNavigation, ScheduleDataState, SolverJobState } from '../../types/schedule.types';
import { useTranslation } from 'react-i18next';
import Modal from '@/components/common/Modal';
import ScheduleRequirementManagement from './ScheduleRequirementManagement';
import CommonDatePicker from '@/components/common/CommonDatePicker';
import { formatDate } from '@/utils/dateHelper';

interface ScheduleConfigModalProps {
  isOpen: boolean;
  onClose: () => void;
  week: WeekNavigation;
  schedule: ScheduleDataState;
  solver: SolverJobState;
  req: any; // Return type of useScheduleRequirements
}

export const ScheduleConfigModal: React.FC<ScheduleConfigModalProps> = ({
  isOpen,
  onClose,
  week,
  schedule,
  solver,
  req,
}) => {
  const { t } = useTranslation();
  const [scheduleName, setScheduleName] = useState('');
  const formRef = useRef(null);

  useEffect(() => {
    (() => {
      if (isOpen) {
        setScheduleName(t('manager.schedule.configModal.defaultName'));
      }
    })();
  }, [isOpen, t]);

  if (!isOpen) return null;

  const handleGeneralSubmit = (e?: React.FormEvent) => {
    e?.preventDefault();
    solver.handleStartSolver(scheduleName);
    onClose();
  };

  return (
    <Modal
      size="full"
      isOpen={isOpen}
      title={t('manager.schedule.configModal.title', {
        weekStart: formatDate(week.startStr),
        weekEnd: formatDate(week.endStr),
      })}
      onClose={onClose}
      closeOnOverlayClick={false}
      onSubmit={() => {
        if (formRef && formRef.current) {
          (formRef.current as HTMLFormElement).requestSubmit();
        } else {
          handleGeneralSubmit();
        }
      }}
      submitText={
        solver.startSolverMutation.isPending
          ? t('manager.schedule.configModal.solving')
          : t('manager.schedule.configModal.autoSchedule')
      }
      isSubmitDisabled={solver.startSolverMutation.isPending}
      multipleTabs
      tabItems={[
        {
          id: 'requiments',
          name: t('manager.schedule.configModal.configTabRequirements'),
          component: <ScheduleRequirementManagement req={req} schedule={schedule} />,
          show: true,
        },
      ]}
    >
      <form ref={formRef} onSubmit={handleGeneralSubmit} id="scheduleForm" className="d-flex flex-column gap-4">
        <div className="form-item">
          <label htmlFor="scheduleName">{t('manager.schedule.configModal.nameLabel')}</label>
          <input
            type="text"
            id="scheduleName"
            className="form-control"
            required
            value={scheduleName}
            onChange={(e) => setScheduleName(e.target.value)}
            placeholder={t('manager.schedule.configModal.namePlaceholder')}
          />
        </div>
        <div className="form-row">
          <div className="form-item">
            <label htmlFor="weekStart">{t('manager.schedule.configModal.startDate')}</label>
            <CommonDatePicker
              value={week.startStr}
              onChange={(value) => week.setWeekStart(new Date(value))}
              disabled
            />
          </div>
          <div className="form-item">
            <label htmlFor="weekEnd">{t('manager.schedule.configModal.endDate')}</label>
            <CommonDatePicker value={week.endStr} onChange={() => {}} disabled />
          </div>
        </div>
      </form>
    </Modal>
  );
};

export default ScheduleConfigModal;
