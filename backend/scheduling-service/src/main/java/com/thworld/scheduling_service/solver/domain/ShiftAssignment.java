package com.thworld.scheduling_service.solver.domain;

import ai.timefold.solver.core.api.domain.entity.PlanningEntity;
import ai.timefold.solver.core.api.domain.lookup.PlanningId;
import ai.timefold.solver.core.api.domain.variable.PlanningVariable;
import com.thworld.scheduling_service.solver.ScheduleResources;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.temporal.ChronoUnit;
import java.util.Objects;
import java.util.UUID;

import com.thworld.scheduling_service.utils.DateUtils;

@PlanningEntity
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class ShiftAssignment {
    @PlanningId
    private UUID id;

    private LocalDate weekStart;
    private LocalDate workDate;
    private Shift shift;
    private Zone zone;
    private ScheduleRequirement requirement;

    @PlanningVariable(valueRangeProviderRefs = "staffList", allowsUnassigned = true)
    private Staff staff;

    public UUID getStaffId() {
        return staff == null ? null : staff.getId();
    }

    public UUID getShiftId() {
        return shift == null ? null : shift.getId();
    }

    public UUID getZoneId() {
        return zone == null ? null : zone.getId();
    }

    public LocalDateTime getShiftStart() {
        return LocalDateTime.of(getWorkDate(), getShift().getStartTime());
    }

    public LocalDateTime getShiftEnd() {
        LocalDateTime shiftStart = getShiftStart();
        LocalDateTime shiftEnd = LocalDateTime.of(getWorkDate(), getShift().getEndTime());
        return shiftEnd.isBefore(shiftStart) ? shiftEnd.plusDays(1) : shiftEnd;
    }

    public int getShiftRangeInMinutes() {
        return Math.toIntExact(ChronoUnit.MINUTES.between(getShiftStart(), getShiftEnd()));
    }

    public int getShiftRangeInHours() {
        return Math.toIntExact(ChronoUnit.HOURS.between(getShiftStart(), getShiftEnd()));
    }

    public boolean hasShift() {
        return shift != null;
    }

    public boolean hasZone() {
        return zone != null;
    }

    public boolean hasStaff() {
        return staff != null;
    }

    public boolean hasContract() {
        return staff != null && staff.getContract() != null;
    }

    public boolean hasRequirement() {
        return requirement != null;
    }

    public double getMinHoursPerWeek() {
        return (staff != null && staff.getContract() != null)
                ? staff.getContract().getMinHoursPerWeek() : 0;
    }

    public double getMaxHoursPerWeek() {
        return (staff != null && staff.getContract() != null)
                ? staff.getContract().getMaxHoursPerWeek() : 0;
    }

    public boolean isOverlappingWithShift(UnavailableShift unavailable) {
        return DateUtils.isOverlap(
                getShiftStart(), getShiftEnd(),
                unavailable.getStartTime(), unavailable.getEndTime()
        );
    }

    public boolean isOverlappingWithShift(DesiredShift desiredShift) {
        return DateUtils.isOverlap(
                getShiftStart(), getShiftEnd(),
                desiredShift.getStartTime(), desiredShift.getEndTime()
        );
    }

    public int getOverlappingDurationInMinutes(UnavailableShift unavailable) {
        return ScheduleResources.getOverlappingDurationInMinutes(
                getShiftStart(), getShiftEnd(),
                unavailable.getStartTime(), unavailable.getEndTime()
        );
    }

    public int getOverlappingDurationInMinutes(DesiredShift desiredShift) {
        return ScheduleResources.getOverlappingDurationInMinutes(
                getShiftStart(), getShiftEnd(),
                desiredShift.getStartTime(), desiredShift.getEndTime()
        );
    }

     /*public boolean isOverlappingWithShift(UnavailableShift unavailableShift) {
        switch (unavailableShift.getLeaveKind()) {
            case SHIFT -> {
                return getWorkDate().equals(unavailableShift.getShiftDate())
                        && Objects.equals(getShiftId(), unavailableShift.getShiftId());
            }
            case DAILY -> {
                return DateUtils.isInRange(getWorkDate(), unavailableShift.getStartDate(), unavailableShift.getEndDate());
            }
            default -> {
                return false;
            }
        }
    }*/

    /*public int getOverlappingDurationInMinutes(UnavailableShift unavailableShift) {
        LocalDateTime startDateTime;
        LocalDateTime endDateTime;

        switch (unavailableShift.getLeaveKind()) {
            case SHIFT -> {
                LocalDate shiftDate = unavailableShift.getShiftDate();
                startDateTime = LocalDateTime.of(shiftDate, LocalTime.MIN);
                endDateTime = LocalDateTime.of(shiftDate, LocalTime.MAX);
            }
            case DAILY -> {
                startDateTime = LocalDateTime.of(unavailableShift.getStartDate(), LocalTime.MIN);
                endDateTime = LocalDateTime.of(unavailableShift.getEndDate(), LocalTime.MAX);
            }
            default -> {
                return 0;
            }
        }

        return getOverlappingDurationInMinutes(startDateTime, endDateTime, getShiftStart(), getShiftEnd());
    }*/

    @Override
    public boolean equals(Object o) {
        if (!(o instanceof ShiftAssignment that)) return false;
        return Objects.equals(id, that.id);
    }

    @Override
    public int hashCode() {
        return Objects.hash(id);
    }
}
