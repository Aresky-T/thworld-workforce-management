package com.thworld.scheduling_service.dto.schedule;

import com.thworld.scheduling_service.solver.domain.ScheduleRequirement;
import com.thworld.scheduling_service.solver.domain.Shift;
import com.thworld.scheduling_service.solver.domain.Staff;
import com.thworld.scheduling_service.solver.domain.Zone;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDate;
import java.util.List;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class BranchSchedule {
    private String branchId;
    private LocalDate weekStart;
    private LocalDate weekEnd;
    private ScheduleDetails schedule;
    private List<Staff> staffs;
    private List<Shift> shifts;
    private List<Zone> zones;
    private List<ScheduleRequirement> requirements;
}
