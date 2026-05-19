package com.thworld.scheduling_service.service.schedule;

import com.thworld.scheduling_service.dto.schedule.ScheduleCreateForm;
import com.thworld.scheduling_service.dto.schedule.ScheduleResponse;
import com.thworld.scheduling_service.dto.schedule.ScheduleUpdateForm;
import com.thworld.scheduling_service.entity.Schedule;
import com.thworld.scheduling_service.enumerate.ScheduleStatus;
import com.thworld.scheduling_service.exception.SchedulingException;
import com.thworld.scheduling_service.repository.ScheduleRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

@Service
@RequiredArgsConstructor
@Transactional
public class ScheduleServiceImpl implements ScheduleService {

    private final ScheduleRepository scheduleRepository;

    @Override
    public ScheduleStatus getStatus(UUID branchId, LocalDate weekStart) {
        Schedule schedule = scheduleRepository.findByBranchIdAndWeekStart(branchId, weekStart)
                .orElseThrow(() -> new SchedulingException("Schedule not found!"));
        return schedule.getStatus();
    }

    @Override
    public Optional<Schedule> getByBranchIdAndWeekStart(UUID branchId, LocalDate weekStart) {
        return scheduleRepository.findByBranchIdAndWeekStart(branchId, weekStart);
    }

    @Override
    public Optional<Schedule> findById(UUID uuid) {
        return Optional.empty();
    }

    @Override
    public List<Schedule> findAll() {
        return List.of();
    }

    @Override
    public Schedule create(ScheduleCreateForm request) {
        return null;
    }

    @Override
    public Schedule update(UUID uuid, ScheduleUpdateForm request) {
        return null;
    }

    @Override
    public void delete(UUID uuid) {
        if (!scheduleRepository.existsById(uuid)) {
            throw new SchedulingException("Schedule not found!");
        }
        scheduleRepository.deleteById(uuid);
    }
}
