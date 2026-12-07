import { useEffect, useState } from 'react';
import { Plus } from 'lucide-react';
import useWeekNavigation from '@/features/manager/hooks/schedule/useWeekNavigation';
import WeekNavigator from '@/components/common/WeekNavigator';
import { useTranslation } from 'react-i18next';
import AvailableRequestsGrid from '../components/shiftswap/AvailableRequestsGrid';
import AcceptedRequestsGrid from '../components/shiftswap/AcceptedRequestsGrid';
import MyRequestGrid from '../components/shiftswap/MyRequestGrid';
import RequestDetailsModal from '../components/shiftswap/RequestDetailsModal';
import RequestCreateFormModal from '../components/shiftswap/RequestCreateFormModal';
import { useSearchParams } from 'react-router-dom';

export const ShiftSwapPage = () => {
  const { t } = useTranslation();
  const [searchParams, setSearchParams] = useSearchParams();

  // Week Navigator State: current Monday
  const week = useWeekNavigation();

  // Modals state
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [selectedRequest, setSelectedRequest] = useState<any>(null);

  // Create modal handlers
  const handleOpenCreate = () => {
    setIsCreateOpen(true);
  };

  const handleCloseCreate = () => {
    setIsCreateOpen(false);
  };

  useEffect(() => {
    (function () {
      const weekParam = searchParams.get('week');
      if (weekParam && !week.startStr) {
        week.setWeekStart(new Date(weekParam));
      }
    })();
  }, [searchParams, week]);

  useEffect(() => {
    setSearchParams((prev) => {
      if (week.weekStart) {
        prev.set('week', week.weekStart.toDateString());
      }
      return prev;
    });
  }, [week.weekStart, setSearchParams]);

  return (
    <div className="tab-pane active">
      {/* Top Banner Control Panel */}
      <div
        className="staff-swap-action-panel glass-panel mb-3 d-flex flex-wrap justify-content-between align-items-center gap-3"
        style={{ padding: '1rem 1.5rem' }}
      >
        <div className="d-flex align-items-center gap-3 flex-wrap">
          <h3 style={{ fontSize: '1.1rem', fontWeight: 700, margin: 0 }}>
            {t('staff.swap.title')}
          </h3>
        </div>
        <WeekNavigator week={week} />
        <button
          onClick={handleOpenCreate}
          className="btn btn-primary d-flex align-items-center gap-1"
          style={{ fontSize: '0.85rem', padding: '8px 16px' }}
        >
          <Plus size={16} /> {t('staff.swap.addNew')}
        </button>
      </div>

      {/* 1. Available Swap/Give Requests */}
      <AvailableRequestsGrid week={week} handleSelect={setSelectedRequest} />

      {/* 2. Accepted Requests (Ca làm đã nhận) */}
      <AcceptedRequestsGrid week={week} handleSelect={setSelectedRequest} />

      {/* 3. My Shift Swap Requests (Yêu cầu của tôi) */}
      <MyRequestGrid week={week} handleSelect={setSelectedRequest} />

      {/* Creation Modal */}
      <RequestCreateFormModal open={isCreateOpen} week={week} onClose={handleCloseCreate} />

      {/* My ShiftSwap Details Modal */}
      <RequestDetailsModal request={selectedRequest} onClose={() => setSelectedRequest(null)} />
    </div>
  );
};

export default ShiftSwapPage;
