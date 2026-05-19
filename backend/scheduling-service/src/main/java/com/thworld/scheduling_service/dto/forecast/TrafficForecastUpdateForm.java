package com.thworld.scheduling_service.dto.forecast;

import com.thworld.scheduling_service.enumerate.DayType;
import com.thworld.scheduling_service.enumerate.TrafficLevel;
import com.thworld.scheduling_service.enumerate.TrafficSource;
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
public class TrafficForecastUpdateForm {
    private UUID branchId;
    private LocalDate forecastDate;
    private DayType dayType;
    private Integer expectedVisitors;
    private TrafficLevel trafficLevel;
    private BigDecimal staffingMultiplier;
    private TrafficSource source;
    private String notes;
}
