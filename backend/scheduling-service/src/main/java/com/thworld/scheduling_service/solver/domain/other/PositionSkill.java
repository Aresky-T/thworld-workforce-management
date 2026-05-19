package com.thworld.scheduling_service.solver.domain.other;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.util.UUID;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class PositionSkill {
    private UUID positionId;
    private UUID skillId;
    private String skillName;
    private String skillCode;
    private boolean mandatory;
}
