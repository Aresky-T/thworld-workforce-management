package com.thworld.scheduling_service.solver.constraint;

import ai.timefold.solver.core.api.score.buildin.hardmediumsoft.HardMediumSoftScore;
import ai.timefold.solver.core.api.score.stream.Constraint;
import ai.timefold.solver.core.api.score.stream.ConstraintCollectors;
import ai.timefold.solver.core.api.score.stream.ConstraintFactory;
import ai.timefold.solver.core.api.score.stream.ConstraintProvider;
// import ai.timefold.solver.core.api.score.stream.common.LoadBalance;
import com.thworld.scheduling_service.solver.ScheduleResources;
import com.thworld.scheduling_service.solver.domain.*;
import org.jspecify.annotations.NonNull;

// import java.math.BigDecimal;
import java.time.Duration;
import java.util.*;
import java.util.function.Function;

import static ai.timefold.solver.core.api.score.stream.Joiners.*;
import static com.thworld.scheduling_service.solver.ScheduleResources.*;

public class SchedulingConstraintProvider implements ConstraintProvider {

    @Override
    public Constraint @NonNull [] defineConstraints(@NonNull ConstraintFactory constraintFactory) {
        return new Constraint[]{
                // Hard constraints
                noOverlappingShifts(constraintFactory),
                //onlyOneShiftTypePerDay(constraintFactory),
                noDuplicateSameZonesForOnceShift(constraintFactory),
                singleZonePerShift(constraintFactory),
                //singleZonePerShiftVer2(constraintFactory),
                requiredSkills(constraintFactory),
                //atLeast11HoursBetweenToShifts(constraintFactory),
                noAssignUnavailableStaffs(constraintFactory),
                maximumWeeklyWorkingTime(constraintFactory),
                unassignedShift(constraintFactory),
                // Soft constraints
                minimumWeeklyWorkingTime(constraintFactory),
                desiredShiftForStaff(constraintFactory),
                balanceStaffShiftAssignments(constraintFactory)
        };
    }

    Constraint noOverlappingShifts(ConstraintFactory factory) {
        return factory.forEachUniquePair(
                        ShiftAssignment.class,
                        equal(ShiftAssignment::getStaff),
                        overlapping(SHIFT_START::apply, SHIFT_END::apply))
                .filter((sa1, sa2) -> sa1.getStaff() != null)
                .filter((sa1, sa2) -> !Objects.equals(sa1.getShift(), sa2.getShift()))
                //.penalize(HardMediumSoftScore.ONE_HARD, ScheduleResources::getMinutesOverlap)
                .penalize(HardMediumSoftScore.ONE_HARD)
                .asConstraint("NO_OVERLAPPING_SHIFT");
    }

    Constraint onlyOneShiftTypePerDay(ConstraintFactory factory) {
        return factory.forEachUniquePair(ShiftAssignment.class,
                        equal(ShiftAssignment::getStaff),
                        equal(ShiftAssignment::getWorkDate))
                .filter((sa1, sa2) -> sa1.getStaff() != null)
                .filter((sa1, sa2) -> Objects.equals(sa1.getShift(), sa2.getShift()))
                .penalize(HardMediumSoftScore.ONE_HARD)
                .asConstraint("ONLY_ONE_SHIFT_TYPE_PER_DAY");
    }

    Constraint singleZonePerShift(ConstraintFactory factory) {
        return factory.forEach(ShiftAssignment.class)
                .filter(ShiftAssignment::hasStaff)
                .filter(ShiftAssignment::hasZone)
                .groupBy(
                        ShiftAssignment::getStaff,
                        ShiftAssignment::getWorkDate,
                        ShiftAssignment::getShiftId,
                        ConstraintCollectors.countDistinct(ShiftAssignment::getZoneId)
                )
                .filter((staff, date, shiftId, distinctZoneCount) -> distinctZoneCount > 1)
                .penalize(HardMediumSoftScore.ONE_HARD)
                .asConstraint("ONLY_ZONE_PER_SHIFT");
    }

    Constraint singleZonePerShiftVer2(ConstraintFactory factory) {
        return factory.forEach(ShiftAssignment.class)
                .filter(ShiftAssignment::hasStaff)
                .groupBy(
                        ShiftAssignment::getStaff,
                        ShiftAssignment::getWorkDate,
                        ShiftAssignment::getShiftId,
                        ShiftAssignment::getZoneId
                )
                .groupBy((staff, workDate, shift, zone) -> staff, ConstraintCollectors.countQuad())
                .filter((staff, zoneCount) -> zoneCount > 1)
                .penalize(HardMediumSoftScore.ONE_HARD)
                .asConstraint("ONLY_ZONE_PER_SHIFT");
    }

    Constraint noDuplicateSameZonesForOnceShift(ConstraintFactory factory) {
        return factory.forEachUniquePair(ShiftAssignment.class,
                        equal(ShiftAssignment::getStaff),
                        equal(ShiftAssignment::getWorkDate),
                        equal(ShiftAssignment::getShift)
                )
                .filter((sa1, sa2) -> sa1.getStaff() != null)
                .filter((sa1, sa2) -> Objects.equals(sa1.getZone(), sa2.getZone()))
                .penalize(HardMediumSoftScore.ONE_HARD)
                .asConstraint("NO_DUPLICATE_SAME_ZONES_FOR_ONCE_SHIFT_ASSIGNMENT");
    }

    Constraint requiredSkills(ConstraintFactory factory) {
        return factory.forEach(ShiftAssignment.class)
                .filter(ShiftAssignment::hasStaff)
                .filter(ShiftAssignment::hasRequirement)
                .join(ScheduleRequirement.class, filtering(ScheduleResources::matchesRequirement))
                .filter((sa, req) -> req.getPositionId() != null
                        ? !ScheduleResources.matchesPosition(sa, req)
                        : ScheduleResources.isMissingMandatorySkill(sa, req))
                .penalize(HardMediumSoftScore.ONE_HARD)
                .asConstraint("MATCHING_REQUIREMENT_SKILLS");
    }

    Constraint atLeast11HoursBetweenToShifts(ConstraintFactory constraintFactory) {
        return constraintFactory.forEachUniquePair(ShiftAssignment.class, equal(ShiftAssignment::getStaff))
                .filter((sa1, sa2) -> sa1.getStaff() != null)
                .filter((sa1, sa2) -> !Objects.equals(sa1.getShift(), sa2.getShift()))
                .filter((sa1, sa2) -> {
                    Duration gap = getGapBetweenShiftsSafe(sa1, sa2);
                    return !gap.isNegative() && gap.toMinutes() < 11 * 60;
                })
                //.penalize(HardMediumSoftScore.ONE_HARD, (sa1, sa2) -> (11 * 60) - ((int) getGapBetweenShiftsSafe(sa1, sa2).toMinutes()))
                .penalize(HardMediumSoftScore.ONE_HARD)
                .asConstraint("AT_LEAST_11_HOURS_BETWEEN_TWO_SHIFTS");
    }

    Constraint noAssignUnavailableStaffs(ConstraintFactory factory) {
        return factory.forEach(ShiftAssignment.class)
                .filter(ShiftAssignment::hasStaff)
                .join(Staff.class, equal(ShiftAssignment::getStaff, s -> s))
                .flattenLast(Staff::getUnavailableShifts)
                .filter(ShiftAssignment::isOverlappingWithShift)
                //.penalize(HardMediumSoftScore.ONE_HARD, ShiftAssignment::getOverlappingDurationInMinutes)
                .penalize(HardMediumSoftScore.ONE_HARD)
                .asConstraint("NO_ASSIGN_UNAVAILABLE_STAFFS");
    }

    Constraint minimumWeeklyWorkingTime(ConstraintFactory factory) {
        return factory.forEach(ShiftAssignment.class)
                .filter(ShiftAssignment::hasStaff)
                .filter(ShiftAssignment::hasContract)
                .groupBy(
                        ShiftAssignment::getStaff,
                        ShiftAssignment::getWeekStart,
                        ConstraintCollectors.sum(ShiftAssignment::getShiftRangeInMinutes)
                )
                /*.groupBy(
                        (staff, weekStart, workDate, shift) -> staff,
                        (staff, weekStart, workDate, shift) -> weekStart,
                        ConstraintCollectors.sum((staff, weekStart, workDate, shift) ->
                                        getShiftTimeRangeInMinutes(shift, workDate))
                )*/
                .filter((staff, weekStart, workTimeMinutes)
                        -> workTimeMinutes < (staff.getContract().getMinHoursPerWeek() * 60))
                // .penalize(HardMediumSoftScore.ONE_SOFT, (staff, weekStart, workTimeMinutes)
                // -> (int) ((staff.getContract().getMinHoursPerWeek() * 60) - workTimeMinutes))
                .penalize(HardMediumSoftScore.ONE_SOFT)
                .asConstraint("MINIMUM_WEEKLY_WORKING_TIME");
    }

    Constraint maximumWeeklyWorkingTime(ConstraintFactory factory) {
        return factory.forEach(ShiftAssignment.class)
                .filter(ShiftAssignment::hasStaff)
                .filter(ShiftAssignment::hasContract)
                .groupBy(
                        ShiftAssignment::getStaff,
                        ShiftAssignment::getWeekStart,
                        ConstraintCollectors.sum(ShiftAssignment::getShiftRangeInMinutes)
                )
                /*.groupBy(
                        (staff, weekStart, workDate, shift) -> staff,
                        (staff, weekStart, workDate, shift) -> weekStart,
                        ConstraintCollectors.sum((staff, weekStart, date, shift) ->
                                (int) Duration.between(shift.getStartTime(), shift.getEndTime()).toHours())
                )*/
                .filter((staff, weekStart, workTimeMinutes)
                        -> workTimeMinutes > (staff.getContract().getMaxHoursPerWeek() * 60))
                // .penalize(HardMediumSoftScore.ONE_HARD, (staff, weekStart, workTimeMinutes)
                //         -> (int) (workTimeMinutes - (staff.getContract().getMaxHoursPerWeek() * 60)))
                .penalize(HardMediumSoftScore.ONE_HARD)
                .asConstraint("MAXIMUM_WEEKLY_WORKING_TIME");
    }

    Constraint unassignedShift(ConstraintFactory factory) {
        return factory.forEachIncludingUnassigned(ShiftAssignment.class)
                .filter(sa -> sa.getStaff() == null)
                .penalize(HardMediumSoftScore.ONE_MEDIUM)
                .asConstraint("UNASSIGNED_SHIFT_SLOT");
    }

    Constraint desiredShiftForStaff(@NonNull ConstraintFactory factory) {
        return factory.forEach(ShiftAssignment.class)
                .filter(ShiftAssignment::hasStaff)
                .join(Staff.class, equal(ShiftAssignment::getStaff, Function.identity()))
                .flattenLast(Staff::getDesiredShifts)
                .filter(ShiftAssignment::isOverlappingWithShift)
                // .reward(HardMediumSoftScore.ONE_SOFT, ShiftAssignment::getOverlappingDurationInMinutes)
                .reward(HardMediumSoftScore.ONE_SOFT)
                .asConstraint("DESIRED_SHIFT_FOR_STAFF");
    }

    Constraint balanceStaffShiftAssignments(@NonNull ConstraintFactory factory) {
        return factory.forEach(ShiftAssignment.class)
                .filter(ShiftAssignment::hasStaff)
                .groupBy(ShiftAssignment::getStaff, ShiftAssignment::getWorkDate, ShiftAssignment::getShift)
                .groupBy(
                        (staff, date, shift) -> staff,
                        ConstraintCollectors.countTri()
                )
                .complement(Staff.class, staff -> 0)
                .groupBy(ConstraintCollectors.loadBalance(
                        (staff, shiftCount) -> staff.getId(),
                        (staff, shiftCount) -> shiftCount
                ))
                // .penalize(HardMediumSoftScore.ONE_SOFT,
                //         lb -> lb.unfairness().multiply(BigDecimal.valueOf(1_000_000)).intValue())
                .penalize(HardMediumSoftScore.ONE_SOFT)
                .asConstraint("BALANCE_STAFF_SHIFT_ASSIGNMENTS");
    }
}
