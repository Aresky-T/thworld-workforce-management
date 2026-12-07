import { useMemo, useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import api from '@/apis';
import toast from 'react-hot-toast';
import { showConfirm } from '@/components/common/ConfirmModal';
import { useTranslation } from 'react-i18next';
import type { ScheduleRequirementCreateForm } from '@/types/schedule.types';
import { useStaffStore } from '@/store/useStaffStore';
import { resolveIdempotencyErrorMessage } from '@/utils/idempotency';
import useForm from '@/hooks/useForm';
import type { SortItem } from '@/types/api.types';
import { buildSortParam } from '@/apis/config';

export interface ScheduleRequirementForm {
  code: string,
  name: string;
  type: 'BY_POSITION' | 'BY_SKILLS',
  zoneCode: string;
  shiftCode: string;
  positionCode: string;
  dayType: 'WEEKDAY' | 'WEEKEND' | 'HOLIDAY' | 'SPECIFIC_DATE' | '';
  specificDate: string;
  priority: number;
  minStaff: number;
  effectDate: string;
  expiryDate: string;
  status: string;
  description: string;
  skills: {
    skillCode: string,
    mandatory: boolean,
  }[];
}

export const useScheduleRequirements = (isConfigOpen: boolean, zonesCache?: any[], shiftsCache?: any[]) => {
  const { branchId, branchCode } = useStaffStore();
  const queryClient = useQueryClient();
  const { t } = useTranslation();

  // Filters & Pagination state
  const [reqPage, setReqPage] = useState(0);
  const [reqSize, setReqSize] = useState(10);
  const [reqSorts, setReqSorts] = useState<SortItem[]>([
    { colId: 'modifiedAt', direction: 'desc' },
    { colId: 'createdAt', direction: 'desc' }]
  )

  // Local filter states for requirements
  const [inputReqZoneId, setInputReqZoneId] = useState('');
  const [inputReqShiftId, setInputReqShiftId] = useState('');
  const [inputReqDayType, setInputReqDayType] = useState('');

  // Active query parameters for requirements
  const [filterReqCode, setFilterReqCode] = useState('');
  const [filterReqName, setFilterReqName] = useState('');
  const [filterReqType, setFilterReqType] = useState('');
  const [filterReqZoneId, setFilterReqZoneId] = useState('');
  const [filterReqShiftId, setFilterReqShiftId] = useState('');
  const [filterReqDayType, setFilterReqDayType] = useState('');

  // Form input states for requirements modal
  const [isReqFormOpen, setIsReqFormOpen] = useState(false);
  const [editingReq, setEditingReq] = useState<any>(null);

  // Fetch Master Data
  const { data: positionsRes } = useQuery({
    queryKey: ['positionsListDropdown'],
    queryFn: () => api.common.getAllPositionsWithFilter({}, { page: 0, size: 1000 }),
    enabled: isConfigOpen,
  });
  const positionsList = useMemo(() => positionsRes?.data?.data?.content || [], [positionsRes]);

  const { data: allSkillsRes } = useQuery({
    queryKey: ['allSkillsDropdown'],
    queryFn: () => api.common.getAllSkillsWithFilter({ status: 'A' }, { page: 0, size: 1000 }),
    enabled: isConfigOpen,
  });
  const activeSkillsList = useMemo(() => allSkillsRes?.data?.data?.content || [], [allSkillsRes]);

  // Fetch schedule requirements list
  const { data: requirementsRes, isLoading: isReqLoading } = useQuery({
    queryKey: [
      'scheduleRequirementsList',
      branchId,
      reqPage,
      reqSize,
      reqSorts,
      filterReqCode,
      filterReqName,
      filterReqType,
      filterReqZoneId,
      filterReqShiftId,
      filterReqDayType,
    ],
    queryFn: () =>
      api.schedule.getAllScheduleRequirementsWithFilter(
        {
          branchId: branchId,
          code: filterReqCode || undefined,
          name: filterReqName || undefined,
          type: filterReqType || undefined,
          zoneId: filterReqZoneId || undefined,
          shiftId: filterReqShiftId || undefined,
          dayType: (filterReqDayType as any) || undefined,
        },
        { page: reqPage, size: reqSize, sort: buildSortParam(reqSorts) }
      ),
    enabled: !!branchId && isConfigOpen,
  });
  const requirementsData = requirementsRes?.data?.data;
  const requirementsList = requirementsData?.content || [];
  const totalPages = requirementsData?.page.totalPages || 0;
  const totalElements = requirementsData?.page.totalElements || 0;

  const initialReqValues = useMemo<ScheduleRequirementForm>(() => {
    const zone = editingReq ? (zonesCache || []).find((z: any) => z.id === editingReq.zoneId) : null;
    const shift = editingReq ? (shiftsCache || []).find((s: any) => s.id === editingReq.shiftId) : null;
    const pos = editingReq ? positionsList.find((p: any) => p.id === editingReq.positionId) : null;

    return {
      code: editingReq?.code || '',
      name: editingReq?.name || '',
      type: (editingReq?.type as 'BY_POSITION' | 'BY_SKILLS') || 'BY_POSITION',
      zoneCode: zone?.code || '',
      shiftCode: shift?.code || '',
      positionCode: pos?.code || '',
      dayType: editingReq?.dayType || '',
      specificDate: editingReq?.specificDate || '',
      priority: editingReq?.priority || 1,
      minStaff: editingReq?.minStaffCount || 1,
      effectDate: editingReq?.effectDate || '',
      expiryDate: editingReq?.expiryDate || '',
      status: editingReq?.activeStatus || 'A',
      description: editingReq?.description || '',
      skills: (editingReq?.skillRequirements || []).map((sr: any) => {
        const skill = activeSkillsList.find((s: any) => s.id === sr.skillId);
        return {
          skillCode: skill ? skill.code : '',
          mandatory: sr.mandatory || false,
        };
      })
    }
  }, [editingReq, activeSkillsList, positionsList, zonesCache, shiftsCache])

  const requirementForm = useForm<ScheduleRequirementForm>({
    initialValues: initialReqValues,
    onSubmit: (values) => {
      if (!branchId) {
        toast.error(t('manager.schedule.requirements.branchNotFound'));
        return;
      }

      const filteredSkills = values.skills.filter((s) => s.skillCode);

      const commonPayload = {
        name: values.name,
        type: values.type,
        shiftCode: values.shiftCode || undefined,
        zoneCode: values.zoneCode || undefined,
        positionCode: values.type === 'BY_POSITION' ? values.positionCode || undefined : undefined,
        dayType: values.dayType || undefined,
        specificDate: values.dayType === 'SPECIFIC_DATE' ? values.specificDate || undefined : undefined,
        priority: Number(values.priority),
        minStaffCount: Number(values.minStaff),
        effectDate: values.effectDate,
        expiryDate: values.expiryDate || undefined,
        description: values.description.trim() || undefined,
        skillRequirements: values.type === 'BY_SKILLS' ? filteredSkills : [],
      };

      if (editingReq) {
        updateReqMutation.mutate({
          id: editingReq.id,
          payload: {
            ...commonPayload,
            activeStatus: values.status,
          },
        });
      } else {
        createReqMutation.mutate({
          ...commonPayload,
          code: values.code,
          branchCode: branchCode || '',
        });
      }
    }
  });

  // Requirement mutations
  const createReqMutation = useMutation({
    mutationFn: (form: ScheduleRequirementCreateForm) => api.schedule.createScheduleRequirement(form),
    onSuccess: () => {
      toast.success(t('manager.schedule.requirements.createSuccess'));
      queryClient.invalidateQueries({ queryKey: ['scheduleRequirementsList'] });
      setIsReqFormOpen(false);
    },
    onError: (err: any) => {
      const idempotencyMsg = resolveIdempotencyErrorMessage(err, t);
      toast.error(idempotencyMsg || err?.error?.message || err.message || t('manager.schedule.requirements.createError'));
    },
  });

  const updateReqMutation = useMutation({
    mutationFn: ({ id, payload }: { id: string; payload: any }) =>
      api.schedule.updateScheduleRequirement(id, payload),
    onSuccess: () => {
      toast.success(t('manager.schedule.requirements.updateSuccess'));
      queryClient.invalidateQueries({ queryKey: ['scheduleRequirementsList'] });
      setIsReqFormOpen(false);
    },
    onError: (err: any) => {
      const idempotencyMsg = resolveIdempotencyErrorMessage(err, t);
      toast.error(idempotencyMsg || err?.error?.message || err.message || t('manager.schedule.requirements.updateError'));
    },
  });

  const deleteReqMutation = useMutation({
    mutationFn: (requirementId: string) => api.schedule.deleteScheduleRequirement(requirementId),
    onSuccess: () => {
      toast.success(t('manager.schedule.requirements.deleteSuccess'));
      queryClient.invalidateQueries({ queryKey: ['scheduleRequirementsList'] });
    },
    onError: (err: any) => {
      const idempotencyMsg = resolveIdempotencyErrorMessage(err, t);
      toast.error(idempotencyMsg || err?.error?.message || err.message || t('manager.schedule.requirements.deleteError'));
    },
  });

  // Action handlers
  const handleReqSearch = (fields?: { code: string, name: string, type: string, zoneId: string, shiftId: string, dayType: string }) => {
    setFilterReqCode(fields?.code || '');
    setFilterReqName(fields?.name || '');
    setFilterReqType(fields?.type || '');
    setFilterReqZoneId(fields?.zoneId || inputReqZoneId);
    setFilterReqShiftId(fields?.shiftId || inputReqShiftId);
    setFilterReqDayType(fields?.dayType || inputReqDayType);
    setReqPage(0);
  };

  const handleOpenCreateReq = () => {
    setEditingReq(null);
    setIsReqFormOpen(true);
  };

  const handleOpenEditReq = (req: any) => {
    setEditingReq(req);
    setIsReqFormOpen(true);
  };

  const handleDeleteReq = async (id: string, name: string) => {
    const confirm = await showConfirm(t('manager.schedule.requirements.deleteConfirm.text', { name }), {
      title: t('manager.schedule.requirements.deleteConfirm.title'),
      confirmText: t('manager.schedule.requirements.deleteConfirm.confirmText'),
      cancelText: t('manager.schedule.requirements.deleteConfirm.cancelText'),
      type: 'danger',
    });
    if (confirm) {
      deleteReqMutation.mutate(id);
    }
  };

  return {
    form: requirementForm,
    reqPage,
    setReqPage,
    reqSize,
    setReqSize,
    reqSorts,
    setReqSorts,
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
    createReqMutation,
    updateReqMutation,
    deleteReqMutation,
  };
};

export default useScheduleRequirements;
