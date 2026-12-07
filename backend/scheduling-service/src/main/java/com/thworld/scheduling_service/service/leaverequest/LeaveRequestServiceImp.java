package com.thworld.scheduling_service.service.leaverequest;

import com.thworld.scheduling_service.dto.leaverequest.LeaveRequestCreateForm;
import com.thworld.scheduling_service.dto.leaverequest.LeaveRequestFilter;
import com.thworld.scheduling_service.entity.LeaveRequest;
import com.thworld.scheduling_service.enumerate.ApproveStatus;
import com.thworld.scheduling_service.enumerate.LeaveKind;
import com.thworld.scheduling_service.enumerate.LeaveType;
import com.thworld.scheduling_service.event.LeaveRequestApprovedEvent;
import com.thworld.scheduling_service.event.LeaveRequestRejectedEvent;
import com.thworld.scheduling_service.event.LeaveRequestSentEvent;
import com.thworld.scheduling_service.event.publisher.RedisEventPublisher;
import com.thworld.scheduling_service.exception.SchedulingException;
import com.thworld.scheduling_service.repository.LeaveRequestRepository;
import com.thworld.scheduling_service.service.common.CommonGrpcService;
import com.thworld.scheduling_service.utils.JpaSpecUtils;
import com.thworld.scheduling_service.utils.Messages;
import jakarta.persistence.criteria.Predicate;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.util.StringUtils;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.ZoneId;
import java.util.ArrayList;
import java.util.List;
import java.util.Set;
import java.util.UUID;

import static com.thworld.scheduling_service.utils.JpaSpecUtils.*;

@Slf4j
@Service
@RequiredArgsConstructor
public class LeaveRequestServiceImp implements LeaveRequestService {

    private final CommonGrpcService commonGrpcService;
    private final LeaveRequestRepository leaveRequestRepository;
    private final RedisEventPublisher redisEventPublisher;
    private final Messages messages;

    private static final Set<String> ALLOWED_LEAVE_REQUEST_SORT_FIELDS = Set.of(
            "id", "leaveType", "leaveKind", "startDate", "endDate",
            "shiftDate", "approveStatus", "approvedAt",
            "createdAt", "createdBy", "modifiedAt", "modifiedBy"
    );

    @Value("${thworld.config.pageable.max-page-size:100}")
    private Integer MAX_PAGE_SIZE;

    @Override
    public LeaveRequest findById(UUID requestId) {
        return leaveRequestRepository.findById(requestId)
                .orElseThrow(() -> new SchedulingException(messages.get("com.thworld.scheduling_service/error.leave_request_not_found_by_id", requestId.toString())));
    }

    @Override
    public Page<LeaveRequest> findAll(LeaveRequestFilter filter, Pageable pageable) {
        return null;
    }

    @Override
    public Page<LeaveRequest> findAllByStaffId(UUID staffId, LeaveRequestFilter filter, Pageable pageable) {
        Pageable safePageable = sanitizePageable(
                pageable,
                ALLOWED_LEAVE_REQUEST_SORT_FIELDS,
                Sort.by(Sort.Direction.DESC, "createdAt"),
                MAX_PAGE_SIZE
        );
        Specification<LeaveRequest> leaveRequestSpec = buildLeaveRequestSpec(staffId, filter);
        return leaveRequestRepository.findAll(leaveRequestSpec, safePageable);
    }

    @Override
    public List<LeaveRequest> findAllByBranchId(UUID branchId, LocalDate weekStart, LocalDate weekEnd) {
         return leaveRequestRepository.findAllByBranchId(branchId, weekStart, weekEnd);
    }

    @Transactional
    @Override
    public LeaveRequest create(UUID branchId, UUID staffId, LeaveRequestCreateForm request) {
        LeaveRequest leaveRequest = request.toEntity();

        if (leaveRequest.getLeaveKind() == null) {
            throw new SchedulingException(messages.get("com.thworld.scheduling_service/error.leave_kind_not_found_by_id", request.getLeaveKind()));
        }

        if (leaveRequest.getLeaveType() == null) {
            throw new SchedulingException(messages.get("com.thworld.scheduling_service/error.leave_type_not_found_by_id", request.getLeaveType()));
        }

        if (leaveRequest.getLeaveKind().equals(LeaveKind.SHIFT)) {
            if (!StringUtils.hasText(request.getShiftCode())) {
                throw new SchedulingException(messages.get("com.thworld.scheduling_service/error.invalid_shift_code", request.getShiftCode()));
            }

            var shift = commonGrpcService.getShiftByCode(request.getShiftCode());
            if (shift == null) {
                throw new SchedulingException(messages.get("com.thworld.scheduling_service/error.shift_info_not_found_by_code", request.getShiftCode()));
            }

            UUID shiftId = UUID.fromString(shift.getId().getValue());
            UUID shiftBranchId = shift.hasBranchId()
                    ? UUID.fromString(shift.getBranchId().getValue().getValue())
                    : null;

            if (!branchId.equals(shiftBranchId)) {
                throw new SchedulingException(messages.get("com.thworld.scheduling_service/error.branch_mismatch_between_staff_and_shift"));
            }

            leaveRequest.setShiftId(shiftId);
        }

        leaveRequest.setBranchId(branchId);
        leaveRequest.setStaffId(staffId);
        validateLeaveRequestBeforeSave(leaveRequest);
        leaveRequest.setApproveStatus(ApproveStatus.WAIT_FOR_APPROVE);
        LeaveRequest savedLeaveReq = leaveRequestRepository.save(leaveRequest);
        redisEventPublisher.publish(
                LeaveRequestSentEvent.builder()
                        .leaveRequestId(savedLeaveReq.getId())
                        .staffId(staffId)
                        .branchId(branchId)
                        .leaveKind(savedLeaveReq.getLeaveKind().getId())
                        .leaveType(savedLeaveReq.getLeaveType().getId())
                        .leaveKindNameVi(savedLeaveReq.getLeaveKind().getNameVi())
                        .leaveTypeNameVi(savedLeaveReq.getLeaveType().getNameVi())
                        .startDate(savedLeaveReq.getStartDate())
                        .endDate(savedLeaveReq.getEndDate())
                        .shiftId(savedLeaveReq.getShiftId())
                        .shiftDate(savedLeaveReq.getShiftDate())
                        .reason(savedLeaveReq.getReason())
                        .build()
        );
        return savedLeaveReq;
    }

    @Override
    public void delete(UUID requestId) {
        LeaveRequest leaveRequest = findById(requestId);
        if (leaveRequest.getApproveStatus() == ApproveStatus.WAIT_FOR_APPROVE) {
            throw new SchedulingException(messages.get("com.thworld.scheduling_service/error.unable_to_delete_pending_request"));
        }
        leaveRequestRepository.delete(leaveRequest);
    }

    @Transactional
    @Override
    public void approveRequest(String requestId, UUID managerId, String approvedBy) {
        int updated = leaveRequestRepository.updateApproveStatus(
                UUID.fromString(requestId),
                ApproveStatus.WAIT_FOR_APPROVE, ApproveStatus.APPROVED,
                approvedBy, LocalDateTime.now(ZoneId.systemDefault())
        );

        LeaveRequest request = leaveRequestRepository.findById(UUID.fromString(requestId))
                .orElseThrow(() -> new SchedulingException(messages.get("com.thworld.scheduling_service/error.leave_request_not_found_with_id", requestId)));

        if (updated == 0) {
            if (!request.getApproveStatus().equals(ApproveStatus.WAIT_FOR_APPROVE)) {
                throw new SchedulingException(messages.get("com.thworld.scheduling_service/error.request_cannot_be_approved_status_must_be_wait_for_approve"));
            }
            throw new SchedulingException(messages.get("com.thworld.scheduling_service/error.approve_request_failed"));
        }

        redisEventPublisher.publish(
                LeaveRequestApprovedEvent.builder()
                        .leaveRequestId(request.getId())
                        .staffId(request.getStaffId())
                        .managerId(managerId)
                        .leaveKind(request.getLeaveKind().getId())
                        .leaveType(request.getLeaveType().getId())
                        .leaveKindNameVi(request.getLeaveKind().getNameVi())
                        .leaveTypeNameVi(request.getLeaveType().getNameVi())
                        .startDate(request.getStartDate())
                        .endDate(request.getEndDate())
                        .shiftId(request.getShiftId())
                        .shiftDate(request.getShiftDate())
                        .build()
        );
    }

    @Transactional
    @Override
    public void rejectRequest(String requestId, UUID managerId, String approvedBy) {
        int updated = leaveRequestRepository.updateApproveStatus(
                UUID.fromString(requestId),
                ApproveStatus.WAIT_FOR_APPROVE, ApproveStatus.REJECTED,
                approvedBy, LocalDateTime.now(ZoneId.systemDefault())
        );

        LeaveRequest request = leaveRequestRepository.findById(UUID.fromString(requestId))
                .orElseThrow(() -> new SchedulingException(messages.get("com.thworld.scheduling_service/error.leave_request_not_found_with_id", requestId)));
        
        if (updated == 0) {
            if (!request.getApproveStatus().equals(ApproveStatus.WAIT_FOR_APPROVE)) {
                throw new SchedulingException(messages.get("com.thworld.scheduling_service/error.request_cannot_be_approved_status_must_be_wait_for_approve"));
            }
            throw new SchedulingException(messages.get("com.thworld.scheduling_service/error.reject_request_failed"));
        }
        
        redisEventPublisher.publish(
                LeaveRequestRejectedEvent.builder()
                        .leaveRequestId(request.getId())
                        .staffId(request.getStaffId())
                        .managerId(managerId)
                        .leaveKind(request.getLeaveKind().getId())
                        .leaveType(request.getLeaveType().getId())
                        .leaveKindNameVi(request.getLeaveKind().getNameVi())
                        .leaveTypeNameVi(request.getLeaveType().getNameVi())
                        .startDate(request.getStartDate())
                        .endDate(request.getEndDate())
                        .shiftId(request.getShiftId())
                        .shiftDate(request.getShiftDate())
                        .build()
        );
    }

    @Override
    public List<LeaveRequest> findAllDailyRequestByStaffIdInWeek(
            List<UUID> staffIds, LocalDate weekStart, LocalDate weekEnd, ApproveStatus approveStatus) {
        return leaveRequestRepository.findAllDailyRequestByStaffIdInWeek(staffIds, weekStart, weekEnd, approveStatus);
    }

    @Override
    public List<LeaveRequest> findAllShiftRequestByStaffIdInWeek(
            List<UUID> staffIds, LocalDate weekStart, LocalDate weekEnd, ApproveStatus approveStatus) {
        return leaveRequestRepository.findAllShiftRequestByStaffIdInWeek(staffIds, weekStart, weekEnd, approveStatus);
    }

    private Specification<LeaveRequest> buildLeaveRequestSpec(UUID staffId, LeaveRequestFilter filter) {
        return (root, query, criteriaBuilder) -> {
            if (staffId == null && filter == null) {
                return criteriaBuilder.conjunction();
            }

            List<Predicate> predicates = new ArrayList<>();

            if (staffId != null) {
                predicates.add(criteriaBuilder.equal(root.get("staffId"), staffId));
            }

            if (filter != null) {
                if (filter.getShiftId() != null) {
                    predicates.add(criteriaBuilder.equal(root.get("shiftId"), filter.getShiftId()));
                }

                if (StringUtils.hasText(filter.getLeaveType())) {
                    LeaveType leaveType = LeaveType.fromId(filter.getLeaveType());
                    if (leaveType == null) {
                        throw new SchedulingException(messages.get("com.thworld.scheduling_service/error.leave_type_not_found_with_id", filter.getLeaveType()));
                    }
                    predicates.add(criteriaBuilder.equal(root.get("leaveType"), leaveType));
                }

                LocalDate leaveStart = filter.getLeaveStart();
                LocalDate leaveEnd = filter.getLeaveEnd();

                if (StringUtils.hasText(filter.getLeaveKind())) {
                    LeaveKind leaveKind = LeaveKind.fromId(filter.getLeaveKind());
                    if (leaveKind != null) {
                        predicates.add(criteriaBuilder.equal(root.get("leaveKind"), leaveKind));

                        switch (leaveKind) {
                            case DAILY -> {
                                predicates.add(criteriaBuilder.isNotNull(root.get("startDate")));
                                predicates.add(criteriaBuilder.isNotNull(root.get("endDate")));
                                if (leaveStart != null && leaveEnd != null) {
                                    predicates.add(criteriaBuilder.lessThanOrEqualTo(root.get("startDate"), leaveEnd));
                                    predicates.add(criteriaBuilder.greaterThanOrEqualTo(root.get("endDate"), leaveStart));
                                } else if (leaveStart != null) {
                                    predicates.add(criteriaBuilder.greaterThanOrEqualTo(root.get("endDate"), leaveStart));
                                } else if (leaveEnd != null) {
                                    predicates.add(criteriaBuilder.lessThanOrEqualTo(root.get("startDate"), leaveEnd));
                                }
                            }
                            case SHIFT -> {
                                predicates.add(criteriaBuilder.isNotNull(root.get("shiftDate")));
                                if (leaveStart != null && leaveEnd != null) {
                                    predicates.add(criteriaBuilder.between(root.get("shiftDate"), leaveStart, leaveEnd));
                                } else if (leaveStart != null) {
                                    predicates.add(criteriaBuilder.greaterThanOrEqualTo(root.get("shiftDate"), leaveStart));
                                } else if (leaveEnd != null) {
                                    predicates.add(criteriaBuilder.lessThanOrEqualTo(root.get("shiftDate"), leaveEnd));
                                }
                            }
                             default -> {
                                 throw new SchedulingException(messages.get("com.thworld.scheduling_service/error.unsupported_leave_kind", leaveKind.getId()));
                             }
                        }
                    }
                } else {
                    if (leaveStart != null || leaveEnd != null) {
                        List<Predicate> orPredicates = new ArrayList<>();

                        List<Predicate> dailyPreds = new ArrayList<>();
                        dailyPreds.add(criteriaBuilder.equal(root.get("leaveKind"), LeaveKind.DAILY));
                        dailyPreds.add(criteriaBuilder.isNotNull(root.get("startDate")));
                        dailyPreds.add(criteriaBuilder.isNotNull(root.get("endDate")));
                        if (leaveStart != null && leaveEnd != null) {
                            dailyPreds.add(criteriaBuilder.lessThanOrEqualTo(root.get("startDate"), leaveEnd));
                            dailyPreds.add(criteriaBuilder.greaterThanOrEqualTo(root.get("endDate"), leaveStart));
                        } else if (leaveStart != null) {
                            dailyPreds.add(criteriaBuilder.greaterThanOrEqualTo(root.get("endDate"), leaveStart));
                        } else if (leaveEnd != null) {
                            dailyPreds.add(criteriaBuilder.lessThanOrEqualTo(root.get("startDate"), leaveEnd));
                        }
                        orPredicates.add(criteriaBuilder.and(dailyPreds.toArray(new Predicate[0])));

                        List<Predicate> shiftPreds = new ArrayList<>();
                        shiftPreds.add(criteriaBuilder.equal(root.get("leaveKind"), LeaveKind.SHIFT));
                        shiftPreds.add(criteriaBuilder.isNotNull(root.get("shiftDate")));
                        if (leaveStart != null && leaveEnd != null) {
                            shiftPreds.add(criteriaBuilder.between(root.get("shiftDate"), leaveStart, leaveEnd));
                        } else if (leaveStart != null) {
                            shiftPreds.add(criteriaBuilder.greaterThanOrEqualTo(root.get("shiftDate"), leaveStart));
                        } else if (leaveEnd != null) {
                            shiftPreds.add(criteriaBuilder.lessThanOrEqualTo(root.get("shiftDate"), leaveEnd));
                        }
                        orPredicates.add(criteriaBuilder.and(shiftPreds.toArray(new Predicate[0])));

                        predicates.add(criteriaBuilder.or(orPredicates.toArray(new Predicate[0])));
                    }
                }
            }

            return criteriaBuilder.and(predicates.toArray(new Predicate[0]));
        };
    }

    private void validateLeaveRequestBeforeSave(LeaveRequest leaveRequest) {
        if (leaveRequest == null) {
            throw new SchedulingException("INVALID_ARGUMENT", messages.get("com.thworld.scheduling_service/error.leave_request_cannot_be_null"));
        }

        if (leaveRequest.getStaffId() == null) {
            throw new SchedulingException("INVALID_ARGUMENT", messages.get("com.thworld.scheduling_service/error.staff_id_cannot_be_null"));
        }

        switch (leaveRequest.getLeaveKind()) {
            case DAILY -> {
                if (leaveRequest.getStartDate() == null) {
                    throw new SchedulingException("INVALID_ARGUMENT", messages.get("com.thworld.scheduling_service/error.start_date_cannot_be_null"));
                }
                if (leaveRequest.getEndDate() == null) {
                    throw new SchedulingException("INVALID_ARGUMENT", messages.get("com.thworld.scheduling_service/error.end_date_cannot_be_null"));
                }
                if (leaveRequest.getEndDate().isBefore(leaveRequest.getStartDate())) {
                    throw new SchedulingException("INVALID_ARGUMENT", messages.get("com.thworld.scheduling_service/error.end_date_cannot_be_before_start_date"));
                }
                if (leaveRequestRepository.existsDailyRequest(
                        leaveRequest.getStaffId(), leaveRequest.getStartDate(), leaveRequest.getEndDate(),
                        Set.of(ApproveStatus.WAIT_FOR_APPROVE, ApproveStatus.APPROVED)
                )) {
                    throw new SchedulingException("INVALID_ARGUMENT", messages.get("com.thworld.scheduling_service/error.daily_leave_request_exist"));
                }
            }
            case SHIFT -> {
                if (leaveRequest.getShiftId() == null) {
                    throw new SchedulingException("INVALID_ARGUMENT", messages.get("com.thworld.scheduling_service/error.shift_id_cannot_be_null"));
                }
                if (leaveRequest.getShiftDate() == null) {
                    throw new SchedulingException("INVALID_ARGUMENT", messages.get("com.thworld.scheduling_service/error.shift_date_cannot_be_null"));
                }
                if (!commonGrpcService.existsShiftById(leaveRequest.getShiftId())) {
                    throw new SchedulingException("INVALID_ARGUMENT", messages.get("com.thworld.scheduling_service/error.shift_not_found_with_id", leaveRequest.getShiftId()));
                }
                if (leaveRequestRepository.existsShiftRequest(
                        leaveRequest.getStaffId(), leaveRequest.getShiftId(), leaveRequest.getShiftDate(),
                        Set.of(ApproveStatus.WAIT_FOR_APPROVE, ApproveStatus.APPROVED)
                )) {
                    throw new SchedulingException("INVALID_ARGUMENT", messages.get("com.thworld.scheduling_service/error.shift_leave_request_exist"));
                }
            }
            case null -> {
                throw new SchedulingException("INVALID_ARGUMENT", messages.get("com.thworld.scheduling_service/error.leave_kind_cannot_be_null"));
            }
            default -> {
                throw new SchedulingException("INVALID_ARGUMENT", messages.get("com.thworld.scheduling_service/error.invalid_leave_kind"));
            }
        }
    }
}
