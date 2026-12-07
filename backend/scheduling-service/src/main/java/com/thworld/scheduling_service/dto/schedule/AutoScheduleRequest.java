package com.thworld.scheduling_service.dto.schedule;

import com.fasterxml.jackson.annotation.JsonIgnore;
import jakarta.validation.constraints.AssertTrue;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDate;
import java.time.temporal.ChronoUnit;
import java.util.List;
import java.util.Set;
import java.util.UUID;

@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class AutoScheduleRequest {

    @NotNull(message = "Branch ID is required")
    private UUID branchId;

    @NotNull(message = "Week start is required")
    private LocalDate weekStart;

    @NotNull(message = "Week end is required")
    private LocalDate weekEnd;

    @NotBlank(message = "Schedule name is required")
    @Size(max = 150, message = "Schedule name must not exceed 150 characters")
    private String scheduleName;

    @Size(max = 60, message = "Holidays list must not exceed 60 dates")
    private Set<LocalDate> holidays;

    /*@Builder.Default
    private Boolean respectPreferences = true;

    @Builder.Default
    private Boolean respectLeaveRequests = true;

    @Builder.Default
    private Boolean optimizeForTraffic = false;*/

    @Size(max = 500, message = "Excluded staff IDs must not exceed 500 items")
    private List<UUID> excludedStaffIds;

    @JsonIgnore
    @AssertTrue(message = "Khoảng thời gian lập lịch không hợp lệ (weekEnd phải >= weekStart và tối đa 31 ngày)")
    public boolean isValidateRange() {
        if (weekStart == null || weekEnd == null) {
            return true; // Đã được xử lý bởi @NotNull
        }
        if (weekEnd.isBefore(weekStart)) {
            return false;
        }
        return ChronoUnit.DAYS.between(weekStart, weekEnd) <= 31L;
    }
}
