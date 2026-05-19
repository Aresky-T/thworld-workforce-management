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
public class StaffSkill {
    private UUID id;
    private UUID staffId;
    private String staffName;
    private UUID skillId;
    private String skillName;
    private String skillCode;
    private String proficiency;
}
