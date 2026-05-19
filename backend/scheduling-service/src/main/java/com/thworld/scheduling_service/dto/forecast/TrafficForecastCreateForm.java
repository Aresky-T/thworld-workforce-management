package com.thworld.scheduling_service.dto.forecast;

import com.thworld.scheduling_service.enumerate.DayType;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.UUID;

@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class TrafficForecastCreateForm {

    @NotNull(message = "Branch ID is required")
    private UUID branchId;

    @NotNull(message = "Forecast date is required")
    private LocalDate forecastDate;

    @NotNull(message = "Day type is required")
    private DayType dayType;

    @NotNull(message = "Expected visitors is required")
    @Min(value = 0, message = "Expected visitors must be >= 0")
    private Integer expectedVisitors;

    @NotNull(message = "Traffic level is required")
    private String trafficLevel;

    private BigDecimal staffingMultiplier;

    @NotNull(message = "Source is required")
    private String source;

    private String notes;
}
