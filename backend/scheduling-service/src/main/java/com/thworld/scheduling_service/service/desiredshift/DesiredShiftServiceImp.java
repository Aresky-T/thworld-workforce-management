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
import jakarta.persistence.criteria.Predicate;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

@Slf4j
@Service
@RequiredArgsConstructor
public class DesiredShiftServiceImp implements DesiredShiftService {

    private final CommonGrpcService commonGrpcService;
    private final DesiredShiftRepository desiredShiftRepository;
    private final RedisEventPublisher redisEventPublisher;

    @Override
    public DesiredShift findById(UUID requestId) {
        return desiredShiftRepository.findById(requestId)
                .orElseThrow(() -> new SchedulingException("Invalid request id!"));
    }

    @Override
    public List<DesiredShift> findAll() {
        return desiredShiftRepository.findAll();
    }

    @Override
    public DesiredShift create(DesiredShiftCreateForm request, UUID userId) {
        var staff = commonGrpcService.getStaffByAccountId(userId, false, false, false);
        if (staff == null) {
            throw new SchedulingException("Staff info not found for user!");
        }
        UUID staffId = UUID.fromString(staff.getId().getValue());
        UUID staffBranchId = (staff.hasBranchId() && staff.getBranchId().hasValue())
                ? UUID.fromString(staff.getBranchId().getValue().getValue())
                : null;

        var shift = commonGrpcService.getShiftByCode(request.getShiftCode());
        if (shift == null) {
            throw new SchedulingException("Shift not found with code: " + request.getShiftCode());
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
                .approveStatus(ApproveStatus.WAITFORAPPROVE)
                .build();

        DesiredShift createdReq = desiredShiftRepository.save(desiredShift);
        redisEventPublisher.publish(
                DesiredShiftRequestSentEvent.builder()
                        .desiredShiftId(createdReq.getId())
                        .staffId(createdReq.getStaffId())
                        .branchId(createdReq.getBranchId())
                        .preferenceDate(createdReq.getWorkDate())
                        .shiftId(createdReq.getShiftId())
                        .shiftName(shift.getName())
                        .build()
        );
        return createdReq;
    }

    @Override
    public void delete(UUID requestId) {
        DesiredShift desiredShift = findById(requestId);
        if (desiredShift.getApproveStatus() == ApproveStatus.WAITFORAPPROVE) {
            throw new SchedulingException("Unable to delete pending approve request!");
        }
        desiredShiftRepository.delete(desiredShift);
    }

    @Transactional
    @Override
    public void approve(DesiredShift desiredShift, UUID managerId, String approvedBy) {
        if (!ApproveStatus.WAITFORAPPROVE.equals(desiredShift.getApproveStatus())) {
            throw new SchedulingException("Request can't be approved, status must be wait for approve!");
        }
        desiredShift.setApproveStatus(ApproveStatus.APPROVED);
        desiredShift.setApprovedBy(approvedBy);
        desiredShift.setApprovedAt(LocalDateTime.now());
        DesiredShift approvedReq = desiredShiftRepository.save(desiredShift);
        redisEventPublisher.publish(
                DesiredShiftRequestApprovedEvent.builder()
                        .desiredShiftId(approvedReq.getId())
                        .staffId(approvedReq.getStaffId())
                        .managerId(managerId)
                        .preferenceDate(approvedReq.getWorkDate())
                        .shiftId(approvedReq.getShiftId())
                        //.shiftName(shift.getName())
                        .build()
        );
    }

    @Transactional
    @Override
    public void reject(DesiredShift desiredShift, UUID managerId, String rejectedBy) {
        if (!ApproveStatus.WAITFORAPPROVE.equals(desiredShift.getApproveStatus())) {
            throw new SchedulingException("Request can't be approved, status must be wait for approve!");
        }
        desiredShift.setApproveStatus(ApproveStatus.REJECTED);
        desiredShift.setApprovedBy(rejectedBy);
        desiredShift.setApprovedAt(LocalDateTime.now());
        DesiredShift rejectedReq = desiredShiftRepository.save(desiredShift);
        redisEventPublisher.publish(
                DesiredShiftRequestRejectedEvent.builder()
                        .desiredShiftId(rejectedReq.getId())
                        .staffId(rejectedReq.getStaffId())
                        .managerId(managerId)
                        .preferenceDate(rejectedReq.getWorkDate())
                        .shiftId(rejectedReq.getShiftId())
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
        Specification<DesiredShift> desiredShiftSpec = buildDesiredShiftSpecification(staffId, filter);
        return desiredShiftRepository.findAll(desiredShiftSpec, pageable);
    }

    private Specification<DesiredShift> buildDesiredShiftSpecification(UUID staffId, DesiredShiftFilter filter) {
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

                if (filter.getWorkDateFrom() != null && filter.getWorkDateTo() != null) {
                    predicates.add(criteriaBuilder.between(
                            root.get("workDate"), filter.getWorkDateFrom(), filter.getWorkDateTo()
                    ));
                } else if (filter.getWorkDateFrom() != null) {
                    predicates.add(criteriaBuilder.greaterThanOrEqualTo(root.get("workDate"), filter.getWorkDateFrom()));
                } else if (filter.getWorkDateTo() != null) {
                    predicates.add(criteriaBuilder.lessThanOrEqualTo(root.get("workDate"), filter.getWorkDateTo()));
                }

                if (filter.getApproveStatus() != null) {
                    ApproveStatus approveStatus = ApproveStatus.fromId(filter.getApproveStatus());
                    if (approveStatus == null) {
                        throw new SchedulingException("Approve status not found with id: " + filter.getApproveStatus());
                    }
                    predicates.add(criteriaBuilder.equal(root.get("approveStatus"), approveStatus));
                }
            }

            return criteriaBuilder.and(predicates.toArray(new Predicate[0]));
        };
    }
}
