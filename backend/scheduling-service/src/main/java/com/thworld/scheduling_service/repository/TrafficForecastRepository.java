package com.thworld.scheduling_service.repository;

import com.thworld.scheduling_service.entity.TrafficForecast;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.time.LocalDate;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

@Repository
public interface TrafficForecastRepository extends JpaRepository<TrafficForecast, UUID> {

    List<TrafficForecast> findByBranchId(UUID branchId);

    Optional<TrafficForecast> findByBranchIdAndForecastDate(UUID branchId, LocalDate forecastDate);

    List<TrafficForecast> findByForecastDateBetween(LocalDate startDate, LocalDate endDate);
}
