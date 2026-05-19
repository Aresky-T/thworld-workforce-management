package com.thworld.scheduling_service.solver.domain;

import ai.timefold.solver.core.api.domain.lookup.PlanningId;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.util.List;
import java.util.Objects;
import java.util.UUID;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class Staff {
    @PlanningId
    private UUID id;
    private String code;
    private String fullName;

    // Chức vụ, hợp đồng, kỹ năng
    private Position position;
    private Contract contract;
    private List<Skill> skills;

    // Ca không khả dụng và ca mong muốn
    private List<UnavailableShift> unavailableShifts;
    private List<DesiredShift> desiredShifts;

    @Override
    public boolean equals(Object o) {
        if (o == null || getClass() != o.getClass()) return false;
        Staff staff = (Staff) o;
        return Objects.equals(id, staff.id) && Objects.equals(code, staff.code);
    }

    @Override
    public int hashCode() {
        return Objects.hash(id, code);
    }
}
