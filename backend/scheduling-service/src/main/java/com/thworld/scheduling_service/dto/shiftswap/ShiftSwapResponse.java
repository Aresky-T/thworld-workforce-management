package com.thworld.scheduling_service.dto.shiftswap;

import com.thworld.scheduling_service.entity.ShiftSwapRequest;
import lombok.*;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.UUID;

@Getter
@Setter
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class ShiftSwapResponse {
    private UUID id;
    private UUID branchId;
    private UUID requesterId;
    private String requesterCode;
    private String requesterName;
    private UUID requesterAssignmentId;
    private UUID targetAssignmentId;
    private String swapType;
    private String status;

    // Target staff details
    private UUID targetId;
    private String targetStaffCode;
    private String targetStaffName;

    // Requester assignment details
    private LocalDate requesterWorkDate;
    private UUID requesterShiftId;
    private UUID requesterZoneId;

    // Target assignment details (populated when accepted)
    private LocalDate targetWorkDate;
    private UUID targetShiftId;
    private UUID targetZoneId;

    // For SWAP - the shift requester wants
    private UUID desiredShiftId;
    private LocalDate desiredWorkDate;

    private String reason;
    //private String targetApprovedStatus;
    //private String managerApprovedStatus;
    private String approvedBy;
    private LocalDateTime approvedAt;
    private LocalDateTime acceptedAt;
    private LocalDateTime expiresAt;
    private Integer version;
    private String createdBy;
    private LocalDateTime createdAt;
    private String modifiedBy;
    private LocalDateTime modifiedAt;

    public static ShiftSwapResponse fromEntity(ShiftSwapRequest entity) {
        ShiftSwapResponseBuilder builder = ShiftSwapResponse.builder()
                .id(entity.getId())
                .branchId(entity.getBranchId())
                .requesterId(entity.getRequesterId())
                .targetId(entity.getTargetId())
                .requesterAssignmentId(entity.getRequesterAssignment() != null ? entity.getRequesterAssignment().getId() : null)
                .targetAssignmentId(entity.getTargetAssignment() != null ? entity.getTargetAssignment().getId() : null)
                .swapType(entity.getSwapType() != null ? entity.getSwapType().getId() : null)
                .status(entity.getStatus() != null ? entity.getStatus().getId() : null)
                .desiredShiftId(entity.getDesiredShiftId())
                .desiredWorkDate(entity.getDesiredWorkDate())
                .reason(entity.getReason())
                //.targetApprovedStatus(entity.getTargetApprovedStatus() != null ? entity.getTargetApprovedStatus().getId() : null)
                //.managerApprovedStatus(entity.getManagerApprovedStatus() != null ? entity.getManagerApprovedStatus().getId() : null)
                .approvedBy(entity.getApprovedBy())
                .approvedAt(entity.getApprovedAt())
                .acceptedAt(entity.getAcceptedAt())
                .expiresAt(entity.getExpiresAt())
                .version(entity.getVersion())
                .createdBy(entity.getCreatedBy())
                .createdAt(entity.getCreatedAt())
                .modifiedBy(entity.getModifiedBy())
                .modifiedAt(entity.getModifiedAt());


        // Populate requester assignment details
        if (entity.getRequesterAssignment() != null) {
            builder.requesterWorkDate(entity.getRequesterAssignment().getWorkDate())
                    .requesterShiftId(entity.getRequesterAssignment().getShiftId())
                    .requesterZoneId(entity.getRequesterAssignment().getZoneId());
        }

        // Populate target assignment details
        if (entity.getTargetAssignment() != null) {
            builder.targetWorkDate(entity.getTargetAssignment().getWorkDate())
                    .targetShiftId(entity.getTargetAssignment().getShiftId())
                    .targetZoneId(entity.getTargetAssignment().getZoneId());
        }

        return builder.build();
    }
}
