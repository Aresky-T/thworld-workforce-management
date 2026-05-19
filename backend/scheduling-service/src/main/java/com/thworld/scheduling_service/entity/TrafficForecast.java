package com.thworld.scheduling_service.entity;

import com.thworld.scheduling_service.entity.auditor.AuditableEntity;
import com.thworld.scheduling_service.enumerate.DayType;
import com.thworld.scheduling_service.enumerate.TrafficLevel;
import com.thworld.scheduling_service.enumerate.TrafficSource;
import jakarta.persistence.*;
import lombok.*;
import lombok.experimental.SuperBuilder;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.UUID;

@Getter
@Setter
@SuperBuilder
@NoArgsConstructor
@AllArgsConstructor
@Entity
@Table(name = "traffic_forecasts")
public class TrafficForecast extends AuditableEntity {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    @Column(name = "id", updatable = false, nullable = false)
    private UUID id;

    @Column(name = "branch_id", nullable = false)
    private UUID branchId;

    @Column(name = "forecast_date", nullable = false)
    private LocalDate forecastDate;

    @Column(name = "day_type", nullable = false, length = 50)
    private DayType dayType;

    @Column(name = "expected_visitors", nullable = false)
    private Integer expectedVisitors;

    @Column(name = "traffic_level", nullable = false, length = 50)
    private TrafficLevel trafficLevel;

    @Column(name = "staffing_multiplier", nullable = false, precision = 5, scale = 2)
    @Builder.Default
    private BigDecimal staffingMultiplier = BigDecimal.ONE;

    @Column(name = "source_type", nullable = false, length = 50)
    private TrafficSource sourceType;

    @Column(name = "notes", columnDefinition = "TEXT")
    private String notes;

}
