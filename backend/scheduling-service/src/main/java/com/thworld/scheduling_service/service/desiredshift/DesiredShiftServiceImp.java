package com.thworld.scheduling_service.service.desiredshift;

import com.thworld.scheduling_service.dto.desiredshift.DesiredShiftCreateForm;
import com.thworld.scheduling_service.dto.desiredshift.DesiredShiftFilter;
import com.thworld.scheduling_service.entity.DesiredShift;
import com.thworld.scheduling_service.enumerate.ApproveStatus;
import com.thworld.scheduling_service.event.DesiredShiftRequestApprovedEvent;
import com.thworld.scheduling_service.event.DesiredShiftRequestRejectedEvent;
import com.thworld.scheduling_service.event.DesiredShiftRequestSentEvent;
import com.thworld.scheduling_service.event.publisher.RedisEventPublisher;
import com.thworld.scheduling_service.exception.SchedulingException;
import com.thworld.scheduling_service.repository.DesiredShiftRepository;
import com.thworld.scheduling_service.service.common.CommonGrpcService;
import com.thworld.scheduling_service.utils.JpaSpecUtils;
import com.thworld.scheduling_service.utils.Messages;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.ZoneId;
import java.util.*;

import static com.thworld.scheduling_service.utils.JpaSpecUtils.*;

@Slf4j
@Service
@RequiredArgsConstructor
public class DesiredShiftServiceImp implements DesiredShiftService {

    private final CommonGrpcService commonGrpcService;
    private final DesiredShiftRepository desiredShiftRepository;
    private final RedisEventPublisher redisEventPublisher;
    private final Messages messages;

    private static final Set<String> ALLOWED_DESIRED_SHIFT_SORT_FIELDS = Set.of(
            "id", "workDate", "scheduleWeek", "approveStatus",
            "approvedAt", "createdAt", "createdBy", "modifiedAt", "modifiedBy"
    );

    @Value("${thworld.config.pageable.max-page-size:100}")
    private Integer MAX_PAGE_SIZE;

    @Override
    public DesiredShift findById(UUID requestId) {
        return desiredShiftRepository.findById(requestId)
                .orElseThrow(() -> new SchedulingException(messages.get("com.thworld.scheduling_service/error.invalid_request_id")));
    }

    @Override
    public List<DesiredShift> findAll() {
        return desiredShiftRepository.findAll();
    }

    @Override
    public DesiredShift create(DesiredShiftCreateForm request, UUID userId) {
        var staff = commonGrpcService.getStaffByAccountId(userId, false, false, false);
        if (staff == null) {
            throw new SchedulingException(messages.get("com.thworld.scheduling_service/error.staff_info_not_found_for_user"));
        }
        UUID staffId = UUID.fromString(staff.getId().getValue());
        UUID staffBranchId = (staff.hasBranchId() && staff.getBranchId().hasValue())
                ? UUID.fromString(staff.getBranchId().getValue().getValue())
                : null;

        var shift = commonGrpcService.getShiftByCode(request.getShiftCode());
        if (shift == null) {
            throw new SchedulingException(messages.get("com.thworld.scheduling_service/error.shift_not_found_with_code", request.getShiftCode()));
        }
        UUID shiftId = UUID.fromString(shift.getId().getValue());
        UUID shiftBranchId = (shift.hasBranchId() && shift.getBranchId().hasValue())
                ? UUID.fromString(shift.getBranchId().getValue().getValue())
                : null;

        DesiredShift desiredShift = DesiredShift.builder()
                .branchId(Optional.ofNullable(shiftBranchId).orElse(staffBranchId))
                .staffId(staffId)
                .shiftId(shiftId)
                .workDate(request.getWorkDate())
                .reason(request.getReason())
                .approveStatus(ApproveStatus.WAIT_FOR_APPROVE)
                .build();

        validateDesiredShiftRequestBeforeSave(desiredShift);
        DesiredShift createdReq = desiredShiftRepository.save(desiredShift);
        redisEventPublisher.publish(
                DesiredShiftRequestSentEvent.builder()
                        .requestId(createdReq.getId())
                        .staffId(createdReq.getStaffId())
                        .branchId(createdReq.getBranchId())
                        .workDate(createdReq.getWorkDate())
                        .shiftId(createdReq.getShiftId())
                        .reason(createdReq.getReason())
                        .build()
        );
        return createdReq;
    }

    private void validateDesiredShiftRequestBeforeSave(DesiredShift desiredShift) {
        if (desiredShift == null) {
            throw new SchedulingException("INVALID_ARGUMENT", "Desired Shift cannot be null!");
        }
        if (desiredShift.getStaffId() == null) {
            throw new SchedulingException("INVALID_ARGUMENT", "Desired Shift staff id cannot be null");
        }
        if (desiredShift.getShiftId() == null) {
            throw new SchedulingException("INVALID_ARGUMENT", "Desired Shift shift id cannot be null");
        }
        if (desiredShift.getWorkDate() == null) {
            throw new SchedulingException("INVALID_ARGUMENT", "Desired Shift work date cannot be null");
        }
        if (desiredShiftRepository.existsRequest(
                desiredShift.getStaffId(),
                desiredShift.getShiftId(),
                desiredShift.getWorkDate(),
                Set.of(ApproveStatus.WAIT_FOR_APPROVE, ApproveStatus.APPROVED)
        )) {
            throw new SchedulingException("DUPLICATE_RESOURCE",
                    messages.get("com.thworld.scheduling_service/error.desired_shift_exist"));
        }
    }

    @Override
    public void delete(UUID requestId) {
        DesiredShift desiredShift = findById(requestId);
        if (desiredShift.getApproveStatus() == ApproveStatus.WAIT_FOR_APPROVE) {
            throw new SchedulingException(messages.get("com.thworld.scheduling_service/error.unable_to_delete_pending_approve_request"));
        }
        desiredShiftRepository.delete(desiredShift);
    }

    @Transactional
    @Override
    public void approve(UUID requestId, UUID managerId, String approvedBy) {
        int updated = desiredShiftRepository.updateApproveStatus(
                requestId,
                ApproveStatus.WAIT_FOR_APPROVE, ApproveStatus.APPROVED,
                approvedBy, LocalDateTime.now(ZoneId.systemDefault())
        );

        DesiredShift desiredShift = findById(requestId);

        if (updated == 0) {
            if (!ApproveStatus.WAIT_FOR_APPROVE.equals(desiredShift.getApproveStatus())) {
                throw new SchedulingException(messages.get("com.thworld.scheduling_service/error.request_cannot_be_approved_status_must_be_wait_for_approve"));
            }
            throw new SchedulingException(messages.get("com.thworld.scheduling_service/error.approve_request_failed"));
        }

        redisEventPublisher.publish(
                DesiredShiftRequestApprovedEvent.builder()
                        .requestId(desiredShift.getId())
                        .staffId(desiredShift.getStaffId())
                        .managerId(managerId)
                        .workDate(desiredShift.getWorkDate())
                        .shiftId(desiredShift.getShiftId())
                        .build()
        );
    }

    @Transactional
    @Override
    public void reject(UUID requestId, UUID managerId, String rejectedBy) {
        int updated = desiredShiftRepository.updateApproveStatus(
                requestId,
                ApproveStatus.WAIT_FOR_APPROVE, ApproveStatus.REJECTED,
                rejectedBy, LocalDateTime.now(ZoneId.systemDefault())
        );

        DesiredShift desiredShift = findById(requestId);

        if (updated == 0) {
            if (!ApproveStatus.WAIT_FOR_APPROVE.equals(desiredShift.getApproveStatus())) {
                throw new SchedulingException(messages.get("com.thworld.scheduling_service/error.request_cannot_be_approved_status_must_be_wait_for_approve"));
            }
            throw new SchedulingException(messages.get("com.thworld.scheduling_service/error.reject_request_failed"));
        }

        redisEventPublisher.publish(
                DesiredShiftRequestRejectedEvent.builder()
                        .requestId(desiredShift.getId())
                        .staffId(desiredShift.getStaffId())
                        .managerId(managerId)
                        .workDate(desiredShift.getWorkDate())
                        .shiftId(desiredShift.getShiftId())
                        .build()
        );
    }

    @Override
    public List<DesiredShift> findAllByBranchIdAndWorkDateBetweenAndApproveStatus(
            UUID branchId, LocalDate weekStart, LocalDate weekEnd, ApproveStatus approveStatus) {
        return desiredShiftRepository.findAllByBranchIdAndWorkDateBetweenAndApproveStatus(
                branchId, weekStart, weekEnd, approveStatus);
    }

    @Override
    public List<DesiredShift> findAllByStaffIdAndWorkDateBetweenAndApproveStatus(
            UUID staffId, LocalDate weekStart, LocalDate weekEnd, ApproveStatus approveStatus) {
        return desiredShiftRepository.findAllByStaffIdAndWorkDateBetweenAndApproveStatus(
                staffId, weekStart, weekEnd, approveStatus);
    }

    @Override
    public List<DesiredShift> findAllByBranchId(UUID branchId, LocalDate weekStart, LocalDate weekEnd) {
        return desiredShiftRepository.findAllByBranchIdAndWorkDateBetween(branchId, weekStart, weekEnd);
    }

    @Override
    public Page<DesiredShift> findAllByStaffId(UUID staffId, DesiredShiftFilter filter, Pageable pageable) {
        Pageable safePageable = sanitizePageable(
                pageable,
                ALLOWED_DESIRED_SHIFT_SORT_FIELDS,
                Sort.by(Sort.Direction.DESC, "createdAt"),
                MAX_PAGE_SIZE
        );
        Specification<DesiredShift> desiredShiftSpec = buildDesiredShiftSpecification(staffId, filter);
        return desiredShiftRepository.findAll(desiredShiftSpec, safePageable);
    }

    private Specification<DesiredShift> buildDesiredShiftSpecification(UUID staffId, DesiredShiftFilter filter) {
        return JpaSpecUtils.buildSpecification((root, query, cb, where) -> {
            addIfNonNull(where, staffId, id -> cb.equal(root.get("staffId"), id));

            if (filter != null) {
                addIfNonNull(where, filter.getShiftId(), id -> cb.equal(root.get("shiftId"), id));

                if (filter.getWorkDateFrom() != null && filter.getWorkDateTo() != null) {
                    where.add(cb.between(root.get("workDate"), filter.getWorkDateFrom(), filter.getWorkDateTo()));
                } else if (filter.getWorkDateFrom() != null) {
                    where.add(cb.greaterThanOrEqualTo(root.get("workDate"), filter.getWorkDateFrom()));
                } else if (filter.getWorkDateTo() != null) {
                    where.add(cb.lessThanOrEqualTo(root.get("workDate"), filter.getWorkDateTo()));
                }

                addIfHasText(where, filter.getApproveStatus(), val -> {
                    ApproveStatus approveStatus = ApproveStatus.fromId(val);
                    if (approveStatus == null) {
                        throw new SchedulingException(messages.get("com.thworld.scheduling_service/error.approve_status_not_found_with_id", val));
                    }
                    return cb.equal(root.get("approveStatus"), approveStatus);
                });
            }
        });
    }
}
