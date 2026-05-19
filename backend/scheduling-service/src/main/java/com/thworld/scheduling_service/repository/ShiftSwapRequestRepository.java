package com.thworld.scheduling_service.repository;

import com.thworld.scheduling_service.entity.ShiftSwapRequest;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.UUID;

@Repository
public interface ShiftSwapRequestRepository extends JpaRepository<ShiftSwapRequest, UUID> {

    List<ShiftSwapRequest> findByRequesterId(UUID requesterId);

    List<ShiftSwapRequest> findByTargetId(UUID targetId);

    List<ShiftSwapRequest> findByRequesterAssignmentId(UUID requesterAssignmentId);
}
