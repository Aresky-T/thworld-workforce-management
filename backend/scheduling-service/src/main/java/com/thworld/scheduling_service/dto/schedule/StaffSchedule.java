package com.thworld.scheduling_service.dto.schedule;

import com.thworld.scheduling_service.entity.ScheduleAssignment;
import com.thworld.scheduling_service.solver.domain.Shift;
import com.thworld.scheduling_service.solver.domain.Zone;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDate;
import java.time.LocalTime;
import java.util.List;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class StaffSchedule {
    private String staffCode;
    private String staffName;
    private LocalDate startDate;
    private LocalDate endDate;
    private List<ScheduleAssignmentInfo> assignments;
    private List<Shift> shifts;
    private List<Zone> zones;

    @Data
    @Builder
    @NoArgsConstructor
    @AllArgsConstructor
    public static class ScheduleAssignmentInfo {
        private String id;
        private LocalDate workDate;
        private String shiftId;
        private String zoneId;
        private String staffId;
        private LocalTime actualStart;
        private LocalTime actualEnd;
        private Boolean autoAssigned;
        private String notes;

        public static ScheduleAssignmentInfo fromEntity(ScheduleAssignment assignment) {
            if (assignment == null) return null;
            return ScheduleAssignmentInfo.builder()
                    .id(assignment.getId().toString())
                    .workDate(assignment.getWorkDate())
                    .shiftId(assignment.getShiftId() == null ? null : assignment.getShiftId().toString())
                    .zoneId(assignment.getZoneId() == null ? null : assignment.getZoneId().toString())
                    .staffId(assignment.getStaffId() == null ? null : assignment.getStaffId().toString())
                    .actualStart(assignment.getActualStart())
                    .actualEnd(assignment.getActualEnd())
                    .autoAssigned(assignment.getAutoAssigned())
                    .notes(assignment.getNotes())
                    .build();
        }
    }
}
