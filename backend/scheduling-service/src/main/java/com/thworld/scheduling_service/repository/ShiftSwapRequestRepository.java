package com.thworld.scheduling_service.repository;

import com.thworld.scheduling_service.entity.ShiftSwapRequest;
import com.thworld.scheduling_service.enumerate.ShiftSwapStatus;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import jakarta.persistence.LockModeType;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.EntityGraph;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.Collection;
import java.util.Optional;
import java.util.List;
import java.util.UUID;

@Repository
public interface ShiftSwapRequestRepository extends JpaRepository<ShiftSwapRequest, UUID> {

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("SELECT r FROM ShiftSwapRequest r WHERE r.id = :id")
    Optional<ShiftSwapRequest> findByIdForUpdate(@Param("id") UUID id);

    @Override
    @EntityGraph(attributePaths = {"requesterAssignment", "targetAssignment"})
    Optional<ShiftSwapRequest> findById(UUID id);

    List<ShiftSwapRequest> findByRequesterId(UUID requesterId);

    List<ShiftSwapRequest> findByTargetId(UUID targetId);

    // Find all OPEN requests in a branch (excluding requester's own)
    List<ShiftSwapRequest> findByBranchIdAndStatusAndRequesterIdNot(UUID branchId, ShiftSwapStatus status, UUID requesterId);

    @EntityGraph(attributePaths = {"requesterAssignment", "targetAssignment"})
    @Query("""
    SELECT r FROM ShiftSwapRequest r
        WHERE r.branchId = :branchId
        AND (:status IS NULL OR r.status = :status)
    """)
    Page<ShiftSwapRequest> findByBranchIdWithFilter(
            @Param("branchId") UUID branchId,
            @Param("status") ShiftSwapStatus status,
            Pageable pageable
    );

    @EntityGraph(attributePaths = {"requesterAssignment", "targetAssignment"})
    @Query("""
    SELECT r FROM ShiftSwapRequest r
        INNER JOIN r.requesterAssignment ra
        WHERE r.branchId = :branchId
        AND ra.workDate between :startDate and :endDate
        AND (:status IS NULL OR r.status = :status)
    """)
    Page<ShiftSwapRequest> findByBranchIdWithFilter(
            @Param("branchId") UUID branchId,
            @Param("startDate") LocalDate startDate,
            @Param("endDate") LocalDate endDate,
            @Param("status") ShiftSwapStatus status,
            Pageable pageable
    );

    @EntityGraph(attributePaths = {"requesterAssignment", "targetAssignment"})
    @Query("""
         SELECT r FROM ShiftSwapRequest r
            WHERE r.requesterId <> :requesterId
            AND r.branchId = :branchId
            AND (:status IS NULL OR r.status = :status)
    """)
    Page<ShiftSwapRequest> findByBranchIdWithoutRequesterId(
            @Param("branchId") UUID branchId,
            @Param("requesterId") UUID requesterId,
            @Param("status") ShiftSwapStatus status,
            Pageable pageable
    );

    @EntityGraph(attributePaths = {"requesterAssignment", "targetAssignment"})
    @Query("""
         SELECT r FROM ShiftSwapRequest r
            INNER JOIN r.requesterAssignment ra
            WHERE r.requesterId <> :requesterId
            AND r.branchId = :branchId
            AND ra.workDate between :startDate and :endDate
            AND (:status IS NULL OR r.status = :status)
    """)
    Page<ShiftSwapRequest> findByBranchIdWithoutRequesterId(
            @Param("branchId") UUID branchId,
            @Param("requesterId") UUID requesterId,
            @Param("startDate") LocalDate startDate,
            @Param("endDate") LocalDate endDate,
            @Param("status") ShiftSwapStatus status,
            Pageable pageable
    );

    @EntityGraph(attributePaths = {"requesterAssignment", "targetAssignment"})
    @Query("""
        SELECT r FROM ShiftSwapRequest r
            WHERE r.targetId = :staffId
            AND (:swapType IS NULL OR r.swapType = :swapType)
            AND (:status IS NULL OR r.status = :status)
    """)
    Page<ShiftSwapRequest> findByTargetIdWithFilter(
            @Param("staffId") UUID staffId,
            @Param("swapType") com.thworld.scheduling_service.enumerate.ShiftSwapType swapType,
            @Param("status") ShiftSwapStatus status,
            Pageable pageable
    );

    @EntityGraph(attributePaths = {"requesterAssignment", "targetAssignment"})
    @Query("""
        SELECT r FROM ShiftSwapRequest r INNER JOIN r.requesterAssignment ra
            WHERE r.targetId = :staffId
            AND ra.workDate between :startDate and :endDate
            AND (:swapType IS NULL OR r.swapType = :swapType)
            AND (:status IS NULL OR r.status = :status)
    """)
    Page<ShiftSwapRequest> findByTargetIdWithFilter(
            @Param("staffId") UUID staffId,
            @Param("startDate") LocalDate startDate,
            @Param("endDate") LocalDate endDate,
            @Param("swapType") com.thworld.scheduling_service.enumerate.ShiftSwapType swapType,
            @Param("status") ShiftSwapStatus status,
            Pageable pageable
    );

    // Find all requests in a branch with a given status
    List<ShiftSwapRequest> findByBranchIdAndStatus(UUID branchId, ShiftSwapStatus status);

    // Find requests by staff (as requester) with pagination
    @EntityGraph(attributePaths = {"requesterAssignment", "targetAssignment"})
    @Query("""
        SELECT r FROM ShiftSwapRequest r
            WHERE r.requesterId = :staffId
            AND (:swapType IS NULL OR r.swapType = :swapType)
            AND (:status IS NULL OR r.status = :status)
    """)
    Page<ShiftSwapRequest> findByRequesterIdWithFilter(
            @Param("staffId") UUID staffId,
            @Param("swapType") com.thworld.scheduling_service.enumerate.ShiftSwapType swapType,
            @Param("status") ShiftSwapStatus status,
            Pageable pageable
    );

    @EntityGraph(attributePaths = {"requesterAssignment", "targetAssignment"})
    @Query("""
        SELECT r FROM ShiftSwapRequest r
            INNER JOIN r.requesterAssignment ra
            WHERE r.requesterId = :staffId
            AND ra.workDate between :startDate and :endDate
            AND (:swapType IS NULL OR r.swapType = :swapType)
            AND (:status IS NULL OR r.status = :status)
    """)
    Page<ShiftSwapRequest> findByRequesterIdWithFilter(
            @Param("staffId") UUID staffId,
            @Param("startDate") LocalDate startDate,
            @Param("endDate") LocalDate endDate,
            @Param("swapType") com.thworld.scheduling_service.enumerate.ShiftSwapType swapType,
            @Param("status") ShiftSwapStatus status,
            Pageable pageable
    );

    boolean existsByRequesterIdAndRequesterAssignmentIdAndStatusIn(UUID requesterId, UUID requesterAssignmentId, Collection<ShiftSwapStatus> statuses);
}
