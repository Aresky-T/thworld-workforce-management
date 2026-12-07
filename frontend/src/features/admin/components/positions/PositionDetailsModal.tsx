import Modal from '@/components/common/Modal';
import type {
  PositionCreateForm,
  PositionDetailsSkillInfo,
  PositionResponse,
  PositionUpdateForm,
  SkillResponse,
} from '@/types/common.types';
import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import apis from '@/apis';
import toast from 'react-hot-toast';
import { Trash2 } from 'lucide-react';
import CommonForm, { type FormFieldConfig } from '@/components/common/CommonForm';
import { CODE_PATTERN } from '@/utils/validate';
import useForm, { useFormModalGuard } from '@/hooks/useForm';

interface SelectedSkillRow {
  rowId: string;
  code: string;
  mandatory: boolean;
}

interface PositionForm {
  code: string;
  name: string;
  description: string;
}

let skillRowCounter = 0;
const createRowId = () => `skill-row-${++skillRowCounter}`;
const POSITION_DETAILS_FORM_GUARD_ID = 'position-details-form';

const PositionDetailsModal: React.FC<{
  open: boolean;
  position: PositionResponse | null;
  onClose: () => void;
}> = ({ open, position, onClose }) => {
  const { t } = useTranslation();
  const queryClient = useQueryClient();

  const [selectedSkills, setSelectedSkills] = useState<SelectedSkillRow[]>([]);

  const isEditMode = Boolean(position?.id);

  // Query: Fetch position details only when modal is open and editing
  const { data: positionDetailsRes, isLoading: isDetailsLoading } = useQuery({
    queryKey: ['positionDetails', position?.id],
    queryFn: () => apis.common.getPositionById(position?.id || ''),
    enabled: open && isEditMode,
  });
  const positionDetails = positionDetailsRes?.data?.data;

  // Query: Fetch all active skills for dropdown selection only when modal is open
  const { data: allSkillsRes } = useQuery({
    queryKey: ['allActiveSkillsDropdown'],
    queryFn: () => apis.common.getAllSkillsWithFilter({ status: 'A' }, { page: 0, size: 1000 }),
    enabled: open,
  });
  const activeSkillsList: SkillResponse[] = useMemo(
    () => allSkillsRes?.data?.data?.content || [],
    [allSkillsRes]
  );

  // Merge active skills with any already-assigned skills on the position (in case an assigned skill was deactivated)
  const availableSkillOptions = useMemo(() => {
    const map = new Map<string, { code: string; name: string; isInactive?: boolean }>();
    activeSkillsList.forEach((s) => {
      if (s.code) {
        map.set(s.code, { code: s.code, name: s.name || s.code, isInactive: false });
      }
    });
    (positionDetails?.skills || []).forEach((s: PositionDetailsSkillInfo) => {
      if (s.code && !map.has(s.code)) {
        map.set(s.code, {
          code: s.code,
          name: s.name || s.code,
          isInactive: s.status !== undefined && s.status !== 'A',
        });
      }
    });
    return Array.from(map.values());
  }, [activeSkillsList, positionDetails?.skills]);

  const initialValues = useMemo<PositionForm>(() => {
    const source = positionDetails || position;
    return {
      code: source?.code || '',
      name: source?.name || '',
      description: source?.description || '',
    };
  }, [position, positionDetails]);

  const resetSelectedSkills = useCallback(() => {
    setSelectedSkills(
      (positionDetails?.skills || []).map((s: PositionDetailsSkillInfo) => ({
        rowId: createRowId(),
        code: s.code || '',
        mandatory: Boolean(s.mandatory),
      }))
    );
  }, [positionDetails?.skills]);

  // Kiểm tra danh sách skills đính kèm có thay đổi so với ban đầu không
  const isSkillsChanged = useMemo(() => {
    const originalSkills = positionDetails?.skills || [];
    return (
      selectedSkills.length !== originalSkills.length ||
      selectedSkills.some((s) => {
        const original = originalSkills.find((sk) => sk.code === s.code);
        return !original || s.mandatory !== Boolean(original.mandatory);
      })
    );
  }, [selectedSkills, positionDetails?.skills]);

  // Sync skills state when modal opens or positionDetails changes
  useEffect(() => {
    (function () {
      if (!open) return;
      resetSelectedSkills();
    })();
  }, [open, resetSelectedSkills]);

  // Mutations
  const createMutation = useMutation({
    mutationFn: (payload: PositionCreateForm) => apis.common.createPosition(payload),
    onSuccess: () => {
      toast.success(t('admin.position.createSuccess'));
      queryClient.invalidateQueries({ queryKey: ['positionsManagerList'] });
      modalGuard.onClose();
    },
    onError: (err: any) => {
      toast.error(
        err.response?.data?.error?.message || err.message || t('admin.position.createError')
      );
    },
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, payload }: { id: string; payload: PositionUpdateForm }) =>
      apis.common.updatePosition(id, payload),
    onSuccess: () => {
      toast.success(t('admin.position.updateSuccess'));
      queryClient.invalidateQueries({ queryKey: ['positionsManagerList'] });
      if (position?.id) {
        queryClient.invalidateQueries({ queryKey: ['positionDetails', position.id] });
      }
      modalGuard.onClose();
    },
    onError: (err: any) => {
      toast.error(
        err.response?.data?.error?.message || err.message || t('admin.position.updateError')
      );
    },
  });

  const isMutating = createMutation.isPending || updateMutation.isPending;

  // Skill row modifiers (immutable updates)
  const handleAddSkillRow = () => {
    setSelectedSkills((prev) => [...prev, { rowId: createRowId(), code: '', mandatory: true }]);
  };

  const handleRemoveSkillRow = (index: number) => {
    setSelectedSkills((prev) => prev.filter((_, idx) => idx !== index));
  };

  const handleSkillCodeChange = (index: number, code: string) => {
    setSelectedSkills((prev) =>
      prev.map((item, idx) => (idx === index ? { ...item, code } : item))
    );
  };

  const handleSkillMandatoryChange = (index: number, mandatory: boolean) => {
    setSelectedSkills((prev) =>
      prev.map((item, idx) => (idx === index ? { ...item, mandatory } : item))
    );
  };

  const handleFormSubmit = (values: PositionForm) => {
    if (isMutating) return;

    const emptySkills = selectedSkills.filter((s) => !s.code || s.code.trim() === '');
    if (emptySkills.length) {
      toast.error(t('admin.position.emptySkillError'));
      return;
    }

    const nonEmptySkills = selectedSkills.filter((s) => s.code.trim() !== '');
    const uniqueCodes = new Set(nonEmptySkills.map((s) => s.code));
    if (uniqueCodes.size !== nonEmptySkills.length) {
      toast.error(t('admin.position.duplicateSkillError'));
      return;
    }

    const skillsPayload = nonEmptySkills.map((s) => ({
      code: s.code,
      mandatory: s.mandatory,
    }));

    if (isEditMode && position?.id) {
      updateMutation.mutate({
        id: position.id,
        payload: {
          name: values.name,
          description: values.description || undefined,
          skills: skillsPayload,
        },
      });
    } else {
      createMutation.mutate({
        code: values.code,
        name: values.name,
        description: values.description || undefined,
        skills: skillsPayload,
      });
    }
  };

  const form = useForm<PositionForm>({
    initialValues,
    normalize: (v) => ({
      code: v.code.trim().toUpperCase(),
      name: v.name.trim(),
      description: v.description.trim(),
    }),
    onSubmit: handleFormSubmit,
  });

  const modalGuard = useFormModalGuard({
    form,
    guardId: POSITION_DETAILS_FORM_GUARD_ID,
    extraDirty: isSkillsChanged,
    confirmDiscardMessage: t(
      'position.leave.unsavedWarning',
      'Dữ liệu chức vụ chưa được lưu. Rời đi sẽ mất thông tin đã nhập.'
    ),
    onClose,
    onResetExtra: resetSelectedSkills,
  });

  const fields = useMemo<FormFieldConfig<PositionForm>[]>(
    () => [
      {
        name: 'code',
        label: t('admin.position.codeLabel'),
        placeholder: t('admin.position.codePlaceholderForm'),
        hint: !isEditMode ? t('admin.position.codeHint') : undefined,
        disabled: isEditMode,
        clearable: true,
        transform: (v) => String(v).toUpperCase().replace(/\s+/g, '_'),
        rules: [
          { rule: 'NOT_EMPTY' },
          { rule: 'MAX_LENGTH', value: 50 },
          { rule: 'PATTERN', value: CODE_PATTERN },
        ],
      },
      {
        name: 'name',
        label: t('admin.position.nameLabel'),
        placeholder: t('admin.position.namePlaceholderForm'),
        clearable: true,
        rules: [{ rule: 'REQUIRED' }, { rule: 'NOT_EMPTY' }, { rule: 'MAX_LENGTH', value: 150 }],
      },
      {
        type: 'textarea',
        name: 'description',
        label: t('admin.position.descriptionLabel'),
        placeholder: t('admin.position.descriptionPlaceholder'),
        rows: 3,
        clearable: true,
        rules: [{ rule: 'MAX_LENGTH', value: 500 }],
      },
    ],
    [isEditMode, t]
  );

  const canAddMoreSkills =
    availableSkillOptions.length === 0 || selectedSkills.length < availableSkillOptions.length;

  return (
    <Modal
      isOpen={open}
      size="lg"
      title={
        isEditMode ? t('admin.position.modalUpdateTitle') : t('admin.position.modalCreateTitle')
      }
      closeOnOverlayClick={false}
      isSubmitLoading={isMutating}
      isSubmitDisabled={isDetailsLoading || isMutating}
      {...modalGuard}
    >
      {isDetailsLoading ? (
        <div className="text-center py-5 text-muted">{t('admin.position.loadingSkillsServer')}</div>
      ) : (
        <>
          <CommonForm<PositionForm>
            id="positionDetailModalId"
            form={form}
            columns={1}
            fields={fields}
          />

          {/* Required Skills list */}
          <div className="skill-selection-section mt-4 mb-0">
            <div className="d-flex justify-content-between align-items-center mb-2">
              <label className="fw-semibold mb-0">{t('admin.position.requiredSkills')}</label>
              <button
                type="button"
                onClick={handleAddSkillRow}
                disabled={!canAddMoreSkills || isMutating}
                className="btn btn-outline btn-sm py-1 px-2"
                style={{ fontSize: '0.8rem' }}
              >
                {t('admin.position.addSkillBtn')}
              </button>
            </div>
            <div className="pos-skill-list">
              {selectedSkills.length === 0 ? (
                <p className="text-muted text-sm text-center my-2">
                  <i>{t('admin.position.noSkillsRequired')}</i>
                </p>
              ) : (
                selectedSkills.map((row, index) => {
                  const selectedInOtherRows = new Set(
                    selectedSkills
                      .filter((_, idx) => idx !== index && Boolean(_.code))
                      .map((s) => s.code)
                  );
                  const currentSkillObj = availableSkillOptions.find((s) => s.code === row.code);
                  const selectTooltip = currentSkillObj
                    ? `${currentSkillObj.code} - ${currentSkillObj.name}`
                    : undefined;

                  return (
                    <div key={row.rowId} className="skill-row">
                      <select
                        required
                        title={selectTooltip}
                        className="form-control mb-0 pos-skill-select"
                        value={row.code}
                        onChange={(e) => handleSkillCodeChange(index, e.target.value)}
                      >
                        <option value="">{t('admin.position.selectSkillPlaceholder')}</option>
                        {availableSkillOptions.map((skill) => {
                          const isAlreadySelected = selectedInOtherRows.has(skill.code);
                          return (
                            <option
                              key={skill.code}
                              value={skill.code}
                              disabled={isAlreadySelected}
                            >
                              {skill.code} - {skill.name}
                              {skill.isInactive ? t('admin.position.inactiveSkillSuffix') : ''}
                            </option>
                          );
                        })}
                      </select>

                      <label className="mandatory-toggle">
                        <input
                          type="checkbox"
                          checked={row.mandatory}
                          onChange={(e) => handleSkillMandatoryChange(index, e.target.checked)}
                        />
                        <span>{t('admin.position.mandatoryLabel')}</span>
                      </label>

                      <button
                        type="button"
                        onClick={() => handleRemoveSkillRow(index)}
                        className="btn skill-remove-btn"
                        aria-label="Remove skill"
                      >
                        <Trash2 size={16} />
                      </button>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        </>
      )}
    </Modal>
  );
};

export default PositionDetailsModal;
