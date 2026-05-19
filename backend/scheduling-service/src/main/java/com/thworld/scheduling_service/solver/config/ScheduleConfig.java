package com.thworld.scheduling_service.solver.config;

import com.thworld.scheduling_service.entity.Schedule;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDate;
import java.util.UUID;

@Data
@AllArgsConstructor
@NoArgsConstructor
@Builder
public class ScheduleConfig {

    /** Schedule record trong DB — dùng để callback lưu kết quả */
    private Schedule schedule;

    /** Ngày bắt đầu kỳ lập lịch */
    private LocalDate planningStartDate;

    /** Ngày kết thúc kỳ lập lịch */
    private LocalDate planningEndDate;

    // === HARD CONSTRAINT PARAMS ===

    /**
     * Số giờ nghỉ tối thiểu giữa 2 ca liên tiếp.
     * Dùng trong: minimumRestPeriod
     * Mặc định: 11 (theo luật lao động)
     */
    @Builder.Default
    private int minRestHoursBetweenShifts = 11;

    // === SOFT CONSTRAINT PARAMS ===

    /**
     * Số ca cuối tuần tối đa 1 nhân viên được nhận trong kỳ.
     * Dùng trong: fairnessWeekendDistribution
     */
    @Builder.Default
    private int maxWeekendShiftsPerStaff = 2;

    /**
     * Số ngày làm liên tiếp tối đa được khuyến khích.
     * Dùng trong: preferConsecutiveDays
     */
    @Builder.Default
    private int preferredMaxConsecutiveDays = 5;

    /**
     * Ngưỡng traffic được coi là "peak" (0–100).
     * Dùng trong: optimizeForTraffic
     */
    @Builder.Default
    private int peakTrafficThreshold = 70;
}
