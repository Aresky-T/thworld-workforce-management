import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useAuthStore } from '@/store/useAuthStore';
import api from '@/apis';
import toast from 'react-hot-toast';
import { showConfirm } from '@/components/common/ConfirmModal';

export const useScheduleRequirements = (isConfigOpen: boolean, modalTab: string) => {
  const { activeBranchId, activeBranch } = useAuthStore();
  const queryClient = useQueryClient();

  // Filters & Pagination state
  const [reqPage, setReqPage] = useState(0);
  const [reqSize, setReqSize] = useState(10);

  // Local filter states for requirements
  const [inputReqZoneId, setInputReqZoneId] = useState('');
  const [inputReqShiftId, setInputReqShiftId] = useState('');
  const [inputReqDayType, setInputReqDayType] = useState('');

  // Active query parameters for requirements
  const [filterReqZoneId, setFilterReqZoneId] = useState('');
  const [filterReqShiftId, setFilterReqShiftId] = useState('');
  const [filterReqDayType, setFilterReqDayType] = useState('');

  // Form input states for requirements modal
  const [isReqFormOpen, setIsReqFormOpen] = useState(false);
  const [editingReq, setEditingReq] = useState<any>(null);
  const [reqCode, setReqCode] = useState('');
  const [reqName, setReqName] = useState('');
  const [reqType, setReqType] = useState<'BY_POSITION' | 'BY_SKILLS'>('BY_POSITION');
  const [reqZoneCode, setReqZoneCode] = useState('');
  const [reqShiftCode, setReqShiftCode] = useState('');
  const [reqPositionCode, setReqPositionCode] = useState('');
  const [reqDayType, setReqDayType] = useState<'WEEKDAY' | 'WEEKEND' | 'HOLIDAY' | 'SPECIFIC_DATE'>('WEEKDAY');
  const [reqSpecificDate, setReqSpecificDate] = useState('');
  const [reqPriority, setReqPriority] = useState<number>(1);
  const [reqMinStaff, setReqMinStaff] = useState<number>(1);
  const [reqEffectDate, setReqEffectDate] = useState('');
  const [reqExpiryDate, setReqExpiryDate] = useState('');
  const [reqStatus, setReqStatus] = useState('A');
  const [reqDesc, setReqDesc] = useState('');
  const [skillReqs, setSkillReqs] = useState<any[]>([]);

  // Fetch Master Data
  const { data: positionsRes } = useQuery({
    queryKey: ['positionsListDropdown'],
    queryFn: () => api.common.getAllPositionsWithFilter({}, { page: 0, size: 1000 }),
    enabled: isConfigOpen && modalTab === 'requirements',
  });
  const positionsList = positionsRes?.data?.data?.content || [];

  const { data: allSkillsRes } = useQuery({
    queryKey: ['allSkillsDropdown'],
    queryFn: () => api.common.getAllSkillsWithFilter({ status: 'A' }, { page: 0, size: 1000 }),
    enabled: isConfigOpen && modalTab === 'requirements',
  });
  const activeSkillsList = allSkillsRes?.data?.data?.content || [];

  // Fetch schedule requirements list
  const { data: requirementsRes, isLoading: isReqLoading } = useQuery({
    queryKey: [
      'scheduleRequirementsList',
      activeBranchId,
      reqPage,
      reqSize,
      filterReqZoneId,
      filterReqShiftId,
      filterReqDayType,
    ],
    queryFn: () =>
      api.schedule.getAllScheduleRequirementsWithFilter(
        {
          branchId: activeBranchId,
          zoneId: filterReqZoneId || undefined,
          shiftId: filterReqShiftId || undefined,
          dayType: (filterReqDayType as any) || undefined,
        },
        { page: reqPage, size: reqSize, sort: ['createdAt,desc'] }
      ),
    enabled: !!activeBranchId && isConfigOpen && modalTab === 'requirements',
  });
  const requirementsData = requirementsRes?.data?.data;
  const requirementsList = requirementsData?.content || [];
  const totalPages = requirementsData?.totalPages || 0;
  const totalElements = requirementsData?.totalElements || 0;

  // Requirement mutations
  const createReqMutation = useMutation({
    mutationFn: api.schedule.createScheduleRequirement,
    onSuccess: () => {
      toast.success('Thêm ràng buộc lập lịch thành công!');
      queryClient.invalidateQueries({ queryKey: ['scheduleRequirementsList'] });
      setIsReqFormOpen(false);
    },
    onError: (err: any) => {
      toast.error(err.response?.data?.error?.message || err.message || 'Lỗi thêm ràng buộc');
    },
  });

  const updateReqMutation = useMutation({
    mutationFn: ({ id, payload }: { id: string; payload: any }) =>
      api.schedule.updateScheduleRequirement(id, payload),
    onSuccess: () => {
      toast.success('Cập nhật ràng buộc thành công!');
      queryClient.invalidateQueries({ queryKey: ['scheduleRequirementsList'] });
      setIsReqFormOpen(false);
    },
    onError: (err: any) => {
      toast.error(err.response?.data?.error?.message || err.message || 'Lỗi cập nhật ràng buộc');
    },
  });

  const deleteReqMutation = useMutation({
    mutationFn: api.schedule.deleteScheduleRequirement,
    onSuccess: () => {
      toast.success('Xóa ràng buộc thành công!');
      queryClient.invalidateQueries({ queryKey: ['scheduleRequirementsList'] });
    },
    onError: (err: any) => {
      toast.error(err.response?.data?.error?.message || err.message || 'Lỗi xóa ràng buộc');
    },
  });

  // Action handlers
  const handleReqSearch = () => {
    setFilterReqZoneId(inputReqZoneId);
    setFilterReqShiftId(inputReqShiftId);
    setFilterReqDayType(inputReqDayType);
    setReqPage(0);
  };

  const handleOpenCreateReq = () => {
    setEditingReq(null);
    setReqCode('');
    setReqName('');
    setReqType('BY_POSITION');
    setReqZoneCode('');
    setReqShiftCode('');
    setReqPositionCode('');
    setReqDayType('WEEKDAY');
    setReqSpecificDate('');
    setReqPriority(1);
    setReqMinStaff(1);
    setReqEffectDate('');
    setReqExpiryDate('');
    setReqStatus('A');
    setReqDesc('');
    setSkillReqs([]);
    setIsReqFormOpen(true);
  };

  const handleOpenEditReq = (req: any, zonesCache: any[], shiftsCache: any[]) => {
    setEditingReq(req);
    setReqCode(req.code || '');
    setReqName(req.name || '');
    setReqType((req.type as 'BY_POSITION' | 'BY_SKILLS') || 'BY_POSITION');

    const zone = zonesCache.find((z: any) => z.id === req.zoneId);
    setReqZoneCode(zone?.code || '');

    const shift = shiftsCache.find((s: any) => s.id === req.shiftId);
    setReqShiftCode(shift?.code || '');

    const pos = positionsList.find((p: any) => p.id === req.positionId);
    setReqPositionCode(pos?.code || '');

    setReqDayType(req.dayType || 'WEEKDAY');
    setReqSpecificDate(req.specificDate || '');
    setReqPriority(req.priority || 1);
    setReqMinStaff(req.minStaffCount || 1);
    setReqEffectDate(req.effectDate || '');
    setReqExpiryDate(req.expiryDate || '');
    setReqStatus(req.activeStatus || 'A');
    setReqDesc(req.description || '');

    if (req.skillRequirements) {
      const mapped = req.skillRequirements.map((sr: any) => {
        const skill = activeSkillsList.find((s: any) => s.id === sr.skillId);
        return {
          skillCode: skill ? skill.code : '',
          mandatory: sr.mandatory || false,
        };
      });
      setSkillReqs(mapped);
    } else {
      setSkillReqs([]);
    }

    setIsReqFormOpen(true);
  };

  const handleDeleteReq = async (id: string, name: string) => {
    const confirm = await showConfirm(`Bạn có chắc chắn muốn xóa ràng buộc "${name}"?`, {
      title: 'Xóa ràng buộc lập lịch',
      confirmText: 'Xác nhận xóa',
      cancelText: 'Quay lại',
      type: 'danger',
    });
    if (confirm) {
      deleteReqMutation.mutate(id);
    }
  };

  const handleSubmitReq = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeBranchId) {
      toast.error('Không tìm thấy chi nhánh hoạt động');
      return;
    }

    const filteredSkills = skillReqs.filter((s) => s.skillCode);
    const branchCode = activeBranch || '';

    const commonPayload = {
      name: reqName,
      type: reqType,
      shiftCode: reqShiftCode || undefined,
      zoneCode: reqZoneCode || undefined,
      positionCode: reqType === 'BY_POSITION' ? reqPositionCode || undefined : undefined,
      dayType: reqDayType,
      specificDate: reqDayType === 'SPECIFIC_DATE' ? reqSpecificDate || undefined : undefined,
      priority: Number(reqPriority),
      minStaffCount: Number(reqMinStaff),
      effectDate: reqEffectDate,
      expiryDate: reqExpiryDate || undefined,
      description: reqDesc || undefined,
      skillRequirements: reqType === 'BY_SKILLS' ? filteredSkills : [],
    };

    if (editingReq) {
      updateReqMutation.mutate({
        id: editingReq.id,
        payload: {
          ...commonPayload,
          activeStatus: reqStatus,
        },
      });
    } else {
      createReqMutation.mutate({
        ...commonPayload,
        code: reqCode,
        branchCode,
      });
    }
  };

  return {
    reqPage,
    setReqPage,
    reqSize,
    setReqSize,
    inputReqZoneId,
    setInputReqZoneId,
    inputReqShiftId,
    setInputReqShiftId,
    inputReqDayType,
    setInputReqDayType,
    filterReqZoneId,
    filterReqShiftId,
    filterReqDayType,
    isReqFormOpen,
    setIsReqFormOpen,
    editingReq,
    reqCode,
    setReqCode,
    reqName,
    setReqName,
    reqType,
    setReqType,
    reqZoneCode,
    setReqZoneCode,
    reqShiftCode,
    setReqShiftCode,
    reqPositionCode,
    setReqPositionCode,
    reqDayType,
    setReqDayType,
    reqSpecificDate,
    setReqSpecificDate,
    reqPriority,
    setReqPriority,
    reqMinStaff,
    setReqMinStaff,
    reqEffectDate,
    setReqEffectDate,
    reqExpiryDate,
    setReqExpiryDate,
    reqStatus,
    setReqStatus,
    reqDesc,
    setReqDesc,
    skillReqs,
    setSkillReqs,
    positionsList,
    activeSkillsList,
    requirementsList,
    totalElements,
    totalPages,
    isReqLoading,
    handleReqSearch,
    handleOpenCreateReq,
    handleOpenEditReq,
    handleDeleteReq,
    handleSubmitReq,
    createReqMutation,
    updateReqMutation,
    deleteReqMutation,
  };
};

export default useScheduleRequirements;
