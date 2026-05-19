package com.thworld.scheduling_service.solver.domain;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalTime;
import java.util.Objects;
import java.util.UUID;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class Shift {
    private UUID id;
    private String code;
    private String name;

    private LocalTime startTime;
    private LocalTime endTime;
    private Integer breakMinutes;

    @Override
    public boolean equals(Object o) {
        if (o == null || getClass() != o.getClass()) return false;
        Shift shift = (Shift) o;
        return Objects.equals(id, shift.id) && Objects.equals(code, shift.code);
    }

    @Override
    public int hashCode() {
        return Objects.hash(id, code);
    }
}
