import React, { useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import type { ScheduleDataState } from '../../types/schedule.types';
import Modal from '@/components/common/Modal';
import { useFormModalGuard } from '@/hooks/useForm';
import type { ScheduleRequirementForm } from '../../hooks/schedule/useScheduleRequirements';
import CommonForm, { type FormFieldConfig } from '@/components/common/CommonForm';
import { CODE_PATTERN } from '@/utils/validate';
import CommonMultiSelect from '@/components/common/CommonMultiSelect';

interface RequirementFormModalProps {
  isOpen: boolean;
  onClose: () => void;
  req: any; // Return type of useScheduleRequirements
  schedule: ScheduleDataState;
}

export const RequirementFormModal: React.FC<RequirementFormModalProps> = ({
  isOpen,
  onClose,
  req,
  schedule,
}) => {
  const { t } = useTranslation();
  // const formRef = useRef(null);

  // const handleAddSkillRow = () => {
  //   req.setSkillReqs([...req.skillReqs, { skillCode: '', mandatory: true }]);
  // };

  // const handleRemoveSkillRow = (index: number) => {
  //   const next = [...req.skillReqs];
  //   next.splice(index, 1);
  //   req.setSkillReqs(next);
  // };

  // const handleSkillCodeChange = (index: number, code: string) => {
  //   const next = [...req.skillReqs];
  //   next[index].skillCode = code;
  //   req.setSkillReqs(next);
  // };

  // const handleSkillMandatoryChange = (index: number, mandatory: boolean) => {
  //   const next = [...req.skillReqs];
  //   next[index].mandatory = mandatory;
  //   req.setSkillReqs(next);
  // };

  // const handleSubmit = () => {
  //   if (formRef != null && formRef.current) {
  //     (formRef.current as HTMLFormElement)?.requestSubmit();
  //   }
  // };

  // Tách ra ngoài field để dùng lại ở render
  const skillOptions = useMemo(
    () =>
      (req.activeSkillsList || []).map((skill: any) => ({
        value: skill.code,
        label: skill.name,
      })),
    [req.activeSkillsList]
  );

  const modalGuard = useFormModalGuard<ScheduleRequirementForm>({
    guardId: 'schedule-requirement-modal-guard',
    form: req.form,
    onClose,
  });

  const fields = useMemo<FormFieldConfig<ScheduleRequirementForm>[]>(
    () => [
      {
        name: 'code',
        label: t('manager.schedule.requirementForm.codeLabel'),
        placeholder: t('manager.schedule.requirementForm.codePlaceholder'),
        hint: t('manager.schedule.requirementForm.codeHelp'),
        readOnly: !!req.editingReq,
        required: true,
        rules: [{ rule: 'NOT_EMPTY' }, { rule: 'PATTERN', value: CODE_PATTERN }],
        transform: (v) => String(v).toUpperCase().replace(/\s+/g, '_'),
      },
      {
        name: 'name',
        label: t('manager.schedule.requirementForm.nameLabel'),
        placeholder: t('manager.schedule.requirementForm.namePlaceholder'),
        required: true,
        rules: [{ rule: 'NOT_EMPTY' }, { rule: 'MAX_LENGTH', value: 150 }],
      },
      {
        type: 'select',
        name: 'type',
        label: t('manager.schedule.requirementForm.typeLabel'),
        options: [
          { value: 'BY_POSITION', label: t('manager.schedule.requirementForm.typePosition') },
          { value: 'BY_SKILLS', label: t('manager.schedule.requirementForm.typeSkills') },
        ],
        required: true,
      },
      {
        type: 'number',
        name: 'minStaff',
        label: t('manager.schedule.requirementForm.minStaffLabel'),
        min: 1,
        required: true,
      },
      {
        type: 'select',
        name: 'dayType',
        label: t('manager.schedule.requirementForm.dayTypeLabel'),
        placeholder: t('manager.schedule.requirementForm.allDayTypes'),
        hint: t('manager.schedule.requirementForm.dayTypeHint'),
        options: [
          { value: 'WEEKDAY', label: t('manager.schedule.configModal.dayTypeOption.WEEKDAY') },
          { value: 'WEEKEND', label: t('manager.schedule.configModal.dayTypeOption.WEEKEND') },
          { value: 'HOLIDAY', label: t('manager.schedule.configModal.dayTypeOption.HOLIDAY') },
          {
            value: 'SPECIFIC_DATE',
            label: t('manager.schedule.configModal.dayTypeOption.SPECIFIC_DATE'),
          },
        ],
        clearable: true,
      },
      {
        type: 'date',
        name: 'specificDate',
        label: t('manager.schedule.requirementForm.specificDateLabel'),
        required: ({ dayType }) => dayType === 'SPECIFIC_DATE',
        hidden: ({ dayType }) => dayType !== 'SPECIFIC_DATE',
      },
      {
        type: 'select',
        name: 'zoneCode',
        label: t('manager.schedule.requirementForm.zoneLabel'),
        placeholder: t('manager.schedule.requirementForm.allZones'),
        hint: t('manager.schedule.requirementForm.zoneHint'),
        options: (schedule.zonesCache || []).map((z: any) => ({
          value: z.code,
          label: z.name,
        })),
        clearable: true,
      },
      {
        type: 'select',
        name: 'shiftCode',
        label: t('manager.schedule.requirementForm.shiftLabel'),
        placeholder: t('manager.schedule.requirementForm.allShifts'),
        hint: t('manager.schedule.requirementForm.shiftHint'),
        options: (schedule.shiftsCache || []).map((s: any) => ({
          value: s.code,
          label: `${s.name} (${s.startTime} - ${s.endTime})`,
        })),
        clearable: true,
      },
      {
        type: 'select',
        name: 'positionCode',
        label: t('manager.schedule.requirementForm.positionLabel'),
        placeholder: t('manager.schedule.requirementForm.anyPosition'),
        options: req.positionsList.map((p: any) => ({
          value: p.code,
          label: `${p.name} (${p.code})`,
        })),
        required: ({ type }) => type === 'BY_POSITION',
        hidden: ({ type }) => type !== 'BY_POSITION',
        clearable: true,
      },
      {
        type: 'multi-select',
        name: 'skills',
        label: t('manager.schedule.requirementForm.skillReqLabel'),
        placeholder: t('manager.schedule.requirementForm.selectSkill'),
        hint: t('manager.schedule.requirementForm.skillsHint'),
        colSpan: 2,
        required: ({ type }) => type === 'BY_SKILLS',
        hidden: ({ type }) => type !== 'BY_SKILLS',
        render: ({ values, error, onChange, onBlur }) => {
          const skills = Array.isArray(values.skills) ? values.skills : [];
          return (
            <>
              <CommonMultiSelect
                name="skills"
                value={skills.map((s) => s.skillCode)}
                options={skillOptions}
                placeholder={t('manager.schedule.requirementForm.selectSkill')}
                disabled={values.type !== 'BY_SKILLS'}
                isInvalid={!!error}
                required
                showSelectAll
                maxTagCount={6}
                onBlur={onBlur}
                onChange={(selected) =>
                  onChange(
                    selected.map(
                      (code) =>
                        skills.find((s) => s.skillCode === String(code)) ?? {
                          skillCode: String(code),
                          mandatory: false,
                        }
                    )
                  )
                }
              />
            </>
          );
        },
      },
      {
        type: 'number',
        name: 'priority',
        label: t('manager.schedule.requirementForm.priorityLabel'),
        min: 1,
        required: true,
      },
      {
        type: 'date',
        name: 'effectDate',
        label: t('manager.schedule.requirementForm.effectDateLabel'),
        required: true,
        clearable: true,
      },
      {
        type: 'date',
        name: 'expiryDate',
        label: t('manager.schedule.requirementForm.expiryDateLabel'),
        rules: [{ rule: 'MIN_DATE', refField: 'effectDate' }],
        clearable: true,
      },
      {
        type: 'textarea',
        name: 'description',
        label: t('manager.schedule.requirementForm.descLabel'),
        placeholder: t('manager.schedule.requirementForm.descPlaceholder'),
        rows: 4,
        colSpan: 2,
        rules: [{ rule: 'MAX_LENGTH', value: 200 }],
      },
      {
        type: 'select',
        name: 'status',
        label: t('manager.schedule.requirementForm.statusLabel'),
        options: [
          { value: 'A', label: t('manager.schedule.requirementForm.active') },
          { value: 'D', label: t('manager.schedule.requirementForm.inactive') },
        ],
        required: !!req.editingReq,
        hidden: !req.editingReq,
        colSpan: 2,
      },
    ],
    [skillOptions, req.editingReq, req.positionsList, schedule.shiftsCache, schedule.zonesCache, t]
  );

  return (
    <Modal
      isOpen={isOpen}
      title={
        req.editingReq
          ? t('manager.schedule.requirementForm.titleEdit')
          : t('manager.schedule.requirementForm.titleCreate')
      }
      size="lg"
      closeOnOverlayClick={false}
      {...modalGuard}
    >
      <CommonForm<ScheduleRequirementForm> form={req.form} columns={2} fields={fields} />
    </Modal>
  );
};

export default RequirementFormModal;
