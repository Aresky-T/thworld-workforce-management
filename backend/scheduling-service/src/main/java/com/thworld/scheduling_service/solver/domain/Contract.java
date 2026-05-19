package com.thworld.scheduling_service.solver.domain;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.util.UUID;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class Contract {
    private UUID id;
    private String contractType;
    private double maxHoursPerWeek;
    private double minHoursPerWeek;
}
