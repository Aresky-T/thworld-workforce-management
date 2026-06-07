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
import jakarta.persistence.criteria.Predicate;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.util.StringUtils;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;
import java.util.UUID;

@Slf4j
@Service
@RequiredArgsConstructor
public class LeaveRequestServiceImp implements LeaveRequestService {

    private final CommonGrpcService commonGrpcService;
    private final LeaveRequestRepository leaveRequestRepository;
    private final RedisEventPublisher redisEventPublisher;

    @Override
    public LeaveRequest findById(UUID requestId) {
        return leaveRequestRepository.findById(requestId)
                .orElseThrow(() -> new SchedulingException("Leave request not found by id: " + requestId.toString()));
    }

    @Override
    public Page<LeaveRequest> findAll(LeaveRequestFilter filter, Pageable pageable) {
        return null;
    }

    @Override
    public Page<LeaveRequest> findAllByStaffId(UUID staffId, LeaveRequestFilter filter, Pageable pageable) {
        Specification<LeaveRequest> leaveRequestSpec = buildLeaveRequestSpec(staffId, filter);
        return leaveRequestRepository.findAll(leaveRequestSpec, pageable);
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
            throw new SchedulingException("Leave kind not found by id: " + request.getLeaveKind());
        }

        if (leaveRequest.getLeaveType() == null) {
            throw new SchedulingException("Leave type not found by id: " + request.getLeaveType());
        }

        if (leaveRequest.getLeaveKind().equals(LeaveKind.SHIFT)) {
            if (!StringUtils.hasText(request.getShiftCode())) {
                throw new SchedulingException("Invalid shift code: " + request.getShiftCode());
            }

            var shift = commonGrpcService.getShiftByCode(request.getShiftCode());
            if (shift == null) {
                throw new SchedulingException("Shift info not found by code: " + request.getShiftCode());
            }

            UUID shiftId = UUID.fromString(shift.getId().getValue());
            UUID shiftBranchId = shift.hasBranchId()
                    ? UUID.fromString(shift.getBranchId().getValue().getValue())
                    : null;

            if (!branchId.equals(shiftBranchId)) {
                throw new SchedulingException("Branch mismatch between staff and shift");
            }

            leaveRequest.setShiftId(shiftId);
        }

        leaveRequest.setBranchId(branchId);
        leaveRequest.setStaffId(staffId);
        validateLeaveRequestBeforeSave(leaveRequest);
        leaveRequest.setApproveStatus(ApproveStatus.WAITFORAPPROVE);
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
        if (leaveRequest.getApproveStatus() == ApproveStatus.WAITFORAPPROVE) {
            throw new SchedulingException("Unable to delete pending request!");
        }
        leaveRequestRepository.delete(leaveRequest);
    }

    @Transactional
    @Override
    public void approveRequest(String requestId, UUID managerId, String approvedBy) {
        LeaveRequest leaveRequest = leaveRequestRepository.findById(UUID.fromString(requestId))
                .orElseThrow(() -> new SchedulingException("LeaveRequest not found with id: " + requestId));
        if (!leaveRequest.getApproveStatus().equals(ApproveStatus.WAITFORAPPROVE)) {
            throw new SchedulingException("Request can't be approved, status must be wait for approve!");
        }
        leaveRequest.setApproveStatus(ApproveStatus.APPROVED);
        leaveRequest.setApprovedBy(approvedBy);
        leaveRequest.setApprovedAt(LocalDateTime.now());
        LeaveRequest approvedREq = leaveRequestRepository.save(leaveRequest);
        redisEventPublisher.publish(
                LeaveRequestApprovedEvent.builder()
                        .leaveRequestId(approvedREq.getId())
                        .staffId(approvedREq.getStaffId())
                        .managerId(managerId)
                        .leaveKind(approvedREq.getLeaveKind().getId())
                        .leaveType(approvedREq.getLeaveType().getId())
                        .leaveKindNameVi(approvedREq.getLeaveKind().getNameVi())
                        .leaveTypeNameVi(approvedREq.getLeaveType().getNameVi())
                        .startDate(approvedREq.getStartDate())
                        .endDate(approvedREq.getEndDate())
                        .shiftId(approvedREq.getShiftId())
                        .shiftDate(approvedREq.getShiftDate())
                        .build()
        );
    }

    @Transactional
    @Override
    public void rejectRequest(String requestId, UUID managerId, String approvedBy) {
        LeaveRequest leaveRequest = leaveRequestRepository.findById(UUID.fromString(requestId))
                .orElseThrow(() -> new SchedulingException("LeaveRequest not found with id: " + requestId));
        if (!leaveRequest.getApproveStatus().equals(ApproveStatus.WAITFORAPPROVE)) {
            throw new SchedulingException("Request can't be approved, status must be wait for approve!");
        }
        leaveRequest.setApproveStatus(ApproveStatus.REJECTED);
        leaveRequest.setApprovedBy(approvedBy);
        leaveRequest.setApprovedAt(LocalDateTime.now());
        LeaveRequest rejectedReq = leaveRequestRepository.save(leaveRequest);
        redisEventPublisher.publish(
                LeaveRequestRejectedEvent.builder()
                        .leaveRequestId(rejectedReq.getId())
                        .staffId(rejectedReq.getStaffId())
                        .managerId(managerId)
                        .leaveKind(rejectedReq.getLeaveKind().getId())
                        .leaveType(rejectedReq.getLeaveType().getId())
                        .leaveKindNameVi(rejectedReq.getLeaveKind().getNameVi())
                        .leaveTypeNameVi(rejectedReq.getLeaveType().getNameVi())
                        .startDate(rejectedReq.getStartDate())
                        .endDate(rejectedReq.getEndDate())
                        .shiftId(rejectedReq.getShiftId())
                        .shiftDate(rejectedReq.getShiftDate())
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
                        throw new SchedulingException("Leave type not found with id: " + filter.getLeaveType());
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
                                throw new SchedulingException("Unsupported leave kind: " + leaveKind.getId());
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
            throw new IllegalArgumentException("Leave request cannot be null");
        }

        if (leaveRequest.getStaffId() == null) {
            throw new IllegalArgumentException("Staff id cannot be null");
        }

        switch (leaveRequest.getLeaveKind()) {
            case DAILY -> {
                if (leaveRequest.getStartDate() == null) {
                    throw new IllegalArgumentException("Start date cannot be null");
                }
                if (leaveRequest.getEndDate() == null) {
                    throw new IllegalArgumentException("End date cannot be null");
                }
                if (leaveRequest.getEndDate().isBefore(leaveRequest.getStartDate())) {
                    throw new IllegalArgumentException("End date cannot be before start date");
                }
            }
            case SHIFT -> {
                if (leaveRequest.getShiftId() == null) {
                    throw new IllegalArgumentException("Shift id cannot be null");
                }
                if (leaveRequest.getShiftDate() == null) {
                    throw new IllegalArgumentException("Shift date cannot be null");
                }
                if (!commonGrpcService.existsShiftById(leaveRequest.getShiftId())) {
                    throw new IllegalArgumentException("Shift not found with id: " + leaveRequest.getShiftId());
                }
            }
            case null -> {
                throw new IllegalArgumentException("Leave kind cannot be null");
            }
            default -> {
                throw new IllegalArgumentException("Invalid leave kind");
            }
        }
    }
}
