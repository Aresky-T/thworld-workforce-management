package com.thworld.scheduling_service.solver.domain;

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
public class Zone {
    private UUID id;
    private String code;
    private String name;
    private List<Skill> requiredSkills;

    @Override
    public boolean equals(Object o) {
        if (o == null || getClass() != o.getClass()) return false;
        Zone zone = ((Zone) o);
        return Objects.equals(id, zone.id) && Objects.equals(code, zone.code);
    }

    @Override
    public int hashCode() {
        return Objects.hash(id, code);
    }
}
