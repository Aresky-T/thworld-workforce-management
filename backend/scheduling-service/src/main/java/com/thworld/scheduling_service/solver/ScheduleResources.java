package com.thworld.scheduling_service.solver;

import java.time.DayOfWeek;
import java.time.Duration;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.*;
import java.util.function.Function;
import java.util.stream.Collectors;

import com.thworld.scheduling_service.enumerate.DayType;
import com.thworld.scheduling_service.solver.domain.*;

public class ScheduleResources {
    public static ShiftAssignment buildAssignment(LocalDate weekStart, LocalDate workDate, Shift shift, Zone zone) {
        return ShiftAssignment.builder()
                .id(UUID.randomUUID())
                .weekStart(weekStart)
                .workDate(workDate)
                .shift(shift)
                .zone(zone) // null = không gắn zone, assignment cấp branch
                .staff(null)
                .build();
    }

    public static ShiftAssignment buildAssignment(
            LocalDate weekStart, LocalDate workDate,
            Shift shift, Zone zone,
            ScheduleRequirement requirement
    ) {
        return ShiftAssignment.builder()
                .id(UUID.randomUUID())
                .weekStart(weekStart)
                .workDate(workDate)
                .shift(shift)
                .zone(zone) // null = không gắn zone, assignment cấp branch
                .requirement(requirement)
                .staff(null)
                .build();
    }

    public static boolean matchesRequirement(ShiftAssignment sa, ScheduleRequirement req) {
        if (sa.getRequirement() != null) {
            return sa.getRequirement().equals(req);
        }

        return matchesZone(sa, req)
                && matchesShift(sa, req)
                && matchesDayType(sa, req);
    }

    /** Kiểm tra khớp zone làm việc */
    public static boolean matchesZone(ShiftAssignment sa, ScheduleRequirement req) {
        //if (req.getZoneId() == null) return true;
        if (req.getZoneId() == null) return sa.getZoneId() == null;
        return req.getZoneId().equals(sa.getZoneId());
    }

    /** Kiểm tra khớp ca làm việc */
    public static boolean matchesShift(ShiftAssignment sa, ScheduleRequirement req) {
        if (req.getShiftId() == null) return true;
        return Objects.equals(sa.getShiftId(), req.getShiftId());
    }

    /** Kiểm tra khớp loại ngày */
    public static boolean matchesDayType(ShiftAssignment sa, ScheduleRequirement req) {
        if (req.getSpecificDate() != null) {
            return req.getSpecificDate().isEqual(sa.getWorkDate());
        }

        DayType actual = resolveDayType(sa.getWorkDate(), Collections.emptySet());
        return req.getDayType().equals(actual);
    }

    /** Bao gồm các skill bắt buộc theo yêu cầu */
    @SuppressWarnings("unused")
    private static boolean matchesSkills(ShiftAssignment sa, ScheduleRequirement req) {
        if (req.getSkillRequirements().isEmpty()) return false;

        var staffSkills = sa.getStaff().getSkills().stream()
                .map(Skill::getSkillId)
                .collect(Collectors.toSet());

        var requiredSkillIds = req.getSkillRequirements().stream()
                .filter(SkillRequirement::isMandatory)
                .map(SkillRequirement::getSkillId)
                .collect(Collectors.toSet());

        return staffSkills.containsAll(requiredSkillIds);
    }

    /** Khớp chúc vụ theo yêu cầu */
    public static boolean matchesPosition(ShiftAssignment sa, ScheduleRequirement req) {
        if (req.getPositionId() == null) return false;
        return Objects.equals(sa.getStaff().getPosition().getId(), req.getPositionId());
    }

    /** Kiểm tra staff hiện tại có miss skill yêu cầu của schedule requirement */
    public static boolean isMissingMandatorySkill(ShiftAssignment sa, ScheduleRequirement req) {
        if (sa.getStaff() == null) return false; // chưa assign staff, constraint khác xử lý

        Set<UUID> staffSkills = sa.getStaff().getSkills().stream()
                .map(Skill::getSkillId).collect(Collectors.toSet());

        return req.getSkillRequirements().stream()
                .filter(SkillRequirement::isMandatory)
                .anyMatch(skillReq -> !staffSkills.contains(skillReq.getSkillId()));
    }

    /** Kiểm tra loại ngày trong tuần */
    public static DayType resolveDayType(LocalDate date, Set<LocalDate> holidays) {
        if (holidays != null && holidays.contains(date)) return DayType.HOLIDAY;
        DayOfWeek dayOfWeek = date.getDayOfWeek();
        if (dayOfWeek == DayOfWeek.SATURDAY || dayOfWeek == DayOfWeek.SUNDAY) {
            return DayType.WEEKEND;
        }
        return DayType.WEEKDAY;
    }

    public static int getOverlappingDurationInMinutes(
            LocalDateTime start1,
            LocalDateTime end1,
            LocalDateTime start2,
            LocalDateTime end2
    ) {
        LocalDateTime overlapStart = start1.isAfter(start2) ? start1 : start2;
        LocalDateTime overlapEnd = end1.isBefore(end2) ? end1 : end2;
        long minutes = Duration.between(overlapStart, overlapEnd).toMinutes();
        return (int) Math.max(0, minutes);
    }

    /**
     * Tìm khoảng thời gian giao nhau giữa 2 ca làm việc
     */
    public static int getMinutesOverlap(ShiftAssignment sa1, ShiftAssignment sa2) {
        LocalDateTime start = Collections.max(List.of(SHIFT_START.apply(sa1), SHIFT_START.apply(sa2)));
        LocalDateTime end   = Collections.min(List.of(SHIFT_END.apply(sa1),   SHIFT_END.apply(sa2)));
        long minutes = Duration.between(start, end).toMinutes();
        return Math.toIntExact(Math.max(0, minutes));
    }

    public static final Function<ShiftAssignment, LocalDateTime> SHIFT_START = ShiftAssignment::getShiftStart;

    public static final Function<ShiftAssignment, LocalDateTime> SHIFT_END = sa -> {
        LocalDateTime start = sa.getShiftStart();
        LocalDateTime end = sa.getShiftEnd();
        return end.isBefore(start) ? end.plusDays(1) : end;
    };

    public static Duration getGapBetweenShiftsSafe(ShiftAssignment sa1, ShiftAssignment sa2) {
        LocalDateTime start1 = SHIFT_START.apply(sa1);
        LocalDateTime start2 = SHIFT_START.apply(sa2);

        ShiftAssignment firstShift = start1.isBefore(start2) ? sa1 : sa2;
        ShiftAssignment secondShift = (firstShift == sa1) ? sa2 : sa1;

        return Duration.between(SHIFT_END.apply(firstShift), SHIFT_START.apply(secondShift));
    }

    public static int getShiftTimeRangeInMinutes(Shift shift, LocalDate workDate) {
        LocalDateTime start = LocalDateTime.of(workDate, shift.getStartTime());
        LocalDateTime end = LocalDateTime.of(workDate, shift.getEndTime());
        return (int) Duration.between(start, resolveEndTime(start, end)).toMinutes();
    }

    // Helper dùng chung — xử lý ca qua đêm
    public static LocalDateTime resolveEndTime(LocalDateTime start, LocalDateTime end) {
        return end.isBefore(start) ? end.plusDays(1) : end;
    }
}
