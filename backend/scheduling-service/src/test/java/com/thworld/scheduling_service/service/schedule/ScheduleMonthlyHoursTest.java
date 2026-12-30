package com.thworld.scheduling_service.service.schedule;

import com.thworld.grpc.entity.v1.Shift;
import com.thworld.grpc.entity.v1.Staff;
import com.thworld.grpc.optional.OptionalBigDecimal;
import com.thworld.grpc.optional.OptionalInteger;
import com.thworld.grpc.optional.OptionalLocalTime;
import com.thworld.grpc.uuid.Uuid;
import com.thworld.scheduling_service.dto.schedule.StaffMonthlyWorkingHoursResponse;
import com.thworld.scheduling_service.entity.ScheduleAssignment;
import com.thworld.scheduling_service.enumerate.ScheduleStatus;
import com.thworld.scheduling_service.exception.SchedulingException;
import com.thworld.scheduling_service.repository.ScheduleAssignmentRepository;
import com.thworld.scheduling_service.service.common.CommonGrpcService;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalTime;
import java.util.List;
import java.util.UUID;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.times;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class ScheduleMonthlyHoursTest {

    @Mock ScheduleAssignmentRepository assignmentRepo;
    @Mock CommonGrpcService commonGrpcService;
    @InjectMocks ScheduleServiceImpl scheduleService;

    @Test
    void computesActualOvernight_DurationHours_CrossBranchFallback_AndCachesMissingShift() {
        UUID staffId = UUID.randomUUID();
        UUID branchId = UUID.randomUUID();
        UUID currentBranchShiftId = UUID.randomUUID();
        UUID oldBranchShiftId = UUID.randomUUID();
        UUID deletedShiftId = UUID.randomUUID();
        int pastYear = LocalDate.now().getYear() - 1;

        Staff staff = Staff.newBuilder()
                .setId(Uuid.UUID.newBuilder().setValue(staffId.toString()))
                .setBranchId(Uuid.OptionalUUID.newBuilder()
                        .setValue(Uuid.UUID.newBuilder().setValue(branchId.toString())))
                .build();
        Shift branchShift = Shift.newBuilder()
                .setId(Uuid.UUID.newBuilder().setValue(currentBranchShiftId.toString()))
                .setDurationHours(OptionalBigDecimal.newBuilder().setValue("7.5"))
                .build();
        Shift oldBranchNightShift = Shift.newBuilder()
                .setId(Uuid.UUID.newBuilder().setValue(oldBranchShiftId.toString()))
                .setStartTime(OptionalLocalTime.newBuilder().setValue("22:00:00"))
                .setEndTime(OptionalLocalTime.newBuilder().setValue("06:00:00"))
                .setBreakMinutes(OptionalInteger.newBuilder().setValue(30))
                .build();

        ScheduleAssignment a1 = ScheduleAssignment.builder()
                .workDate(LocalDate.of(pastYear, 1, 5))
                .shiftId(currentBranchShiftId)
                .actualStart(LocalTime.of(22, 0))
                .actualEnd(LocalTime.of(2, 30)) // 4.5h overnight actual
                .build();
        ScheduleAssignment a2 = ScheduleAssignment.builder()
                .workDate(LocalDate.of(pastYear, 1, 6))
                .shiftId(currentBranchShiftId) // 7.5h durationHours
                .build();
        ScheduleAssignment a3 = ScheduleAssignment.builder()
                .workDate(LocalDate.of(pastYear, 3, 10))
                .shiftId(oldBranchShiftId) // cross-branch fallback: 22:00-06:00 = 8.00h (breakMinutes not subtracted)
                .build();
        ScheduleAssignment a4 = ScheduleAssignment.builder()
                .workDate(LocalDate.of(pastYear, 4, 1))
                .shiftId(deletedShiftId)
                .build();
        ScheduleAssignment a5 = ScheduleAssignment.builder()
                .workDate(LocalDate.of(pastYear, 4, 2))
                .shiftId(deletedShiftId)
                .build();

        when(commonGrpcService.getStaffById(staffId, false, false, false)).thenReturn(staff);
        when(assignmentRepo.findPublishedScheduleByStaffId(eq(staffId), any(), any(), eq(ScheduleStatus.PUBLISHED)))
                .thenReturn(List.of(a1, a2, a3, a4, a5));
        when(commonGrpcService.getShiftsByBranchId(branchId)).thenReturn(List.of(branchShift));
        when(commonGrpcService.getShiftById(oldBranchShiftId)).thenReturn(oldBranchNightShift);
        when(commonGrpcService.getShiftById(deletedShiftId)).thenReturn(null);
        when(assignmentRepo.findDistinctPublishedYearsByStaffId(staffId, ScheduleStatus.PUBLISHED))
                .thenReturn(List.of((double) pastYear));

        StaffMonthlyWorkingHoursResponse res = scheduleService.getMonthlyWorkingHours(staffId, pastYear);

        assertEquals(12, res.months().size());
        assertEquals(new BigDecimal("12.00"), res.months().get(0).totalHours()); // Tháng 1: 4.5 + 7.5
        assertEquals(new BigDecimal("0.00"), res.months().get(1).totalHours());  // Tháng 2: năm cũ -> 0.00
        assertEquals(new BigDecimal("8.00"), res.months().get(2).totalHours());  // Tháng 3: 8.00 (no break deduction)
        assertEquals(new BigDecimal("0.00"), res.months().get(3).totalHours());  // Tháng 4: missing shift -> 0.00
        assertEquals(2, res.months().get(3).shiftsCount());
        assertTrue(res.availableYears().contains(pastYear));
        assertTrue(res.availableYears().contains(LocalDate.now().getYear()));
        verify(commonGrpcService, times(1)).getShiftById(deletedShiftId);
    }

    @Test
    void currentYearReturnsNullForEmptyFutureMonthsAndKeepsPublishedFutureMonths() {
        UUID staffId = UUID.randomUUID();
        UUID branchId = UUID.randomUUID();
        UUID shiftId = UUID.randomUUID();
        LocalDate today = LocalDate.now();
        int currentYear = today.getYear();

        Staff staff = Staff.newBuilder()
                .setId(Uuid.UUID.newBuilder().setValue(staffId.toString()))
                .setBranchId(Uuid.OptionalUUID.newBuilder()
                        .setValue(Uuid.UUID.newBuilder().setValue(branchId.toString())))
                .build();
        Shift shift = Shift.newBuilder()
                .setId(Uuid.UUID.newBuilder().setValue(shiftId.toString()))
                .setDurationHours(OptionalBigDecimal.newBuilder().setValue("8"))
                .build();

        when(commonGrpcService.getStaffById(staffId, false, false, false)).thenReturn(staff);
        when(assignmentRepo.findDistinctPublishedYearsByStaffId(staffId, ScheduleStatus.PUBLISHED))
                .thenReturn(List.of());

        if (today.getMonthValue() < 12) {
            int nextMonth = today.getMonthValue() + 1;
            ScheduleAssignment futureAssignment = ScheduleAssignment.builder()
                    .workDate(LocalDate.of(currentYear, nextMonth, 1))
                    .shiftId(shiftId)
                    .build();
            when(commonGrpcService.getShiftsByBranchId(branchId)).thenReturn(List.of(shift));
            when(assignmentRepo.findPublishedScheduleByStaffId(eq(staffId), any(), any(), eq(ScheduleStatus.PUBLISHED)))
                    .thenReturn(List.of(futureAssignment));

            StaffMonthlyWorkingHoursResponse res = scheduleService.getMonthlyWorkingHours(staffId, currentYear);
            assertEquals(new BigDecimal("8.00"), res.months().get(nextMonth - 1).totalHours());
            if (nextMonth < 12) {
                assertNull(res.months().get(nextMonth).totalHours());
            }
        } else {
            // In December there are no future months in the same year; month 12 with 0 shifts is 0.00.
            when(assignmentRepo.findPublishedScheduleByStaffId(eq(staffId), any(), any(), eq(ScheduleStatus.PUBLISHED)))
                    .thenReturn(List.of());
            StaffMonthlyWorkingHoursResponse res = scheduleService.getMonthlyWorkingHours(staffId, currentYear);
            assertEquals(new BigDecimal("0.00"), res.months().get(11).totalHours());
        }
    }

    @Test
    void rejectsFutureYear() {
        assertThrows(SchedulingException.class,
                () -> scheduleService.getMonthlyWorkingHours(UUID.randomUUID(), LocalDate.now().getYear() + 1));
    }

    @Test
    void leapYearQuarterWeeksCoverAllDaysWithoutGapsAndMatchMonthlyTotals() {
        UUID staffId = UUID.randomUUID();
        UUID branchId = UUID.randomUUID();
        UUID shiftId = UUID.randomUUID();
        int leapYear = 2024;

        Staff staff = Staff.newBuilder()
                .setId(Uuid.UUID.newBuilder().setValue(staffId.toString()))
                .setBranchId(Uuid.OptionalUUID.newBuilder()
                        .setValue(Uuid.UUID.newBuilder().setValue(branchId.toString())))
                .build();
        Shift shift = Shift.newBuilder()
                .setId(Uuid.UUID.newBuilder().setValue(shiftId.toString()))
                .setDurationHours(OptionalBigDecimal.newBuilder().setValue("6"))
                .build();

        // Hit all four quarter-week boundaries of February 2024 (29 days: 1-8, 9-15, 16-22, 23-29).
        List<ScheduleAssignment> assignments = List.of(
                ScheduleAssignment.builder().workDate(LocalDate.of(leapYear, 2, 1)).shiftId(shiftId).build(),
                ScheduleAssignment.builder().workDate(LocalDate.of(leapYear, 2, 8)).shiftId(shiftId).build(),
                ScheduleAssignment.builder().workDate(LocalDate.of(leapYear, 2, 9)).shiftId(shiftId).build(),
                ScheduleAssignment.builder().workDate(LocalDate.of(leapYear, 2, 16)).shiftId(shiftId).build(),
                ScheduleAssignment.builder().workDate(LocalDate.of(leapYear, 2, 29)).shiftId(shiftId).build()
        );

        when(commonGrpcService.getStaffById(staffId, false, false, false)).thenReturn(staff);
        when(commonGrpcService.getShiftsByBranchId(branchId)).thenReturn(List.of(shift));
        when(assignmentRepo.findPublishedScheduleByStaffId(eq(staffId), any(), any(), eq(ScheduleStatus.PUBLISHED)))
                .thenReturn(assignments);
        when(assignmentRepo.findDistinctPublishedYearsByStaffId(staffId, ScheduleStatus.PUBLISHED))
                .thenReturn(List.of((double) leapYear));

        StaffMonthlyWorkingHoursResponse res = scheduleService.getMonthlyWorkingHours(staffId, leapYear);

        assertEquals(48, res.quarterWeeks().size());
        assertEquals(52, res.isoWeeks().size());

        // Verify February 2024 quarter-week ranges and continuity.
        var feb = res.quarterWeeks().subList(4, 8);
        assertEquals(LocalDate.of(2024, 2, 1), feb.get(0).startDate());
        assertEquals(LocalDate.of(2024, 2, 8), feb.get(0).endDate());
        assertEquals(LocalDate.of(2024, 2, 9), feb.get(1).startDate());
        assertEquals(LocalDate.of(2024, 2, 15), feb.get(1).endDate());
        assertEquals(LocalDate.of(2024, 2, 16), feb.get(2).startDate());
        assertEquals(LocalDate.of(2024, 2, 22), feb.get(2).endDate());
        assertEquals(LocalDate.of(2024, 2, 23), feb.get(3).startDate());
        assertEquals(LocalDate.of(2024, 2, 29), feb.get(3).endDate());
        assertEquals(new BigDecimal("12.00"), feb.get(0).totalHours());
        assertEquals(new BigDecimal("6.00"), feb.get(1).totalHours());
        assertEquals(new BigDecimal("6.00"), feb.get(2).totalHours());
        assertEquals(new BigDecimal("6.00"), feb.get(3).totalHours());

        for (int m = 1; m <= 12; m++) {
            var mWeeks = res.quarterWeeks().subList((m - 1) * 4, m * 4);
            for (int i = 0; i < 3; i++) {
                assertEquals(mWeeks.get(i).endDate().plusDays(1), mWeeks.get(i + 1).startDate());
            }
            BigDecimal sum = mWeeks.stream()
                    .map(StaffMonthlyWorkingHoursResponse.WeeklyHoursItem::totalHours)
                    .reduce(BigDecimal.ZERO, BigDecimal::add);
            assertEquals(res.months().get(m - 1).totalHours(), sum);
        }
    }

    @Test
    void isoWeeksIncludeCrossYearMondayAndSupport53WeekYear2026() {
        UUID staffId = UUID.randomUUID();
        UUID branchId = UUID.randomUUID();
        UUID shiftId = UUID.randomUUID();
        int year2026 = 2026;

        Staff staff = Staff.newBuilder()
                .setId(Uuid.UUID.newBuilder().setValue(staffId.toString()))
                .setBranchId(Uuid.OptionalUUID.newBuilder()
                        .setValue(Uuid.UUID.newBuilder().setValue(branchId.toString())))
                .build();
        Shift shift = Shift.newBuilder()
                .setId(Uuid.UUID.newBuilder().setValue(shiftId.toString()))
                .setDurationHours(OptionalBigDecimal.newBuilder().setValue("8"))
                .build();

        // 2025-12-29 is Monday of ISO week 1 of 2026 (not in calendar year 2026).
        ScheduleAssignment crossYear = ScheduleAssignment.builder()
                .workDate(LocalDate.of(2025, 12, 29))
                .shiftId(shiftId)
                .build();

        when(commonGrpcService.getStaffById(staffId, false, false, false)).thenReturn(staff);
        when(commonGrpcService.getShiftsByBranchId(branchId)).thenReturn(List.of(shift));
        when(assignmentRepo.findPublishedScheduleByStaffId(
                eq(staffId),
                eq(LocalDate.of(2025, 12, 29)),
                eq(LocalDate.of(2027, 1, 3)),
                eq(ScheduleStatus.PUBLISHED)
        )).thenReturn(List.of(crossYear));
        when(assignmentRepo.findDistinctPublishedYearsByStaffId(staffId, ScheduleStatus.PUBLISHED))
                .thenReturn(List.of());

        StaffMonthlyWorkingHoursResponse res = scheduleService.getMonthlyWorkingHours(staffId, year2026);

        assertEquals(53, res.isoWeeks().size());
        assertEquals(LocalDate.of(2025, 12, 29), res.isoWeeks().get(0).startDate());
        assertEquals(LocalDate.of(2026, 1, 4), res.isoWeeks().get(0).endDate());
        assertEquals(new BigDecimal("8.00"), res.isoWeeks().get(0).totalHours());
        assertEquals(new BigDecimal("0.00"), res.months().get(0).totalHours());
        assertEquals(new BigDecimal("0.00"), res.quarterWeeks().get(0).totalHours());
    }
}
