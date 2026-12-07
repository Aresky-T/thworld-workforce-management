package com.thworld.scheduling_service.service.schedule;

import com.thworld.scheduling_service.dto.schedule.ScheduleUpdateForm;
import com.thworld.scheduling_service.entity.Schedule;
import com.thworld.scheduling_service.entity.ScheduleAssignment;
import com.thworld.scheduling_service.enumerate.ScheduleStatus;
import com.thworld.scheduling_service.event.NewSchedulePublishedEvent;
import com.thworld.scheduling_service.event.StaffScheduleUpdatedEvent;
import com.thworld.scheduling_service.event.publisher.RedisEventPublisher;
import com.thworld.scheduling_service.exception.SchedulingException;
import com.thworld.scheduling_service.repository.ScheduleAssignmentRepository;
import com.thworld.scheduling_service.repository.ScheduleRepository;
import com.thworld.scheduling_service.security.SecurityResources;
import com.thworld.scheduling_service.service.common.CommonGrpcService;
import com.thworld.scheduling_service.solver.mapper.ScheduleDomainMapper;
import com.thworld.scheduling_service.sse.SseResources;
import com.thworld.scheduling_service.dto.schedule.ScheduleWeekPayload;
import com.thworld.scheduling_service.utils.DateUtils;
import com.thworld.scheduling_service.utils.Messages;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.LocalTime;
import java.time.ZoneId;
import java.util.*;
import java.util.function.Function;
import java.util.stream.Collectors;

@Slf4j
@Service
@RequiredArgsConstructor
@Transactional
public class ScheduleServiceImpl implements ScheduleService {
    private final ScheduleRepository scheduleRepository;
    private final ScheduleAssignmentRepository scheduleAssignmentRepository;
    private final SecurityResources securityResources;
    private final CommonGrpcService commonGrpcService;
    // private final ScheduleEventPublisher scheduleEventPublisher;
    private final RedisEventPublisher redisEventPublisher;
    private final Messages messages;
    private final SseResources sseResources;

    @Override
    public ScheduleStatus getStatus(UUID branchId, LocalDate weekStart) {
        Schedule schedule = scheduleRepository.findByBranchIdAndWeekStart(branchId, weekStart)
                .orElseThrow(() -> new SchedulingException(messages.get("com.thworld.scheduling_service/error.schedule_not_found")));
        return schedule.getStatus();
    }

    @Override
    public Optional<Schedule> getByBranchIdAndWeekStart(UUID branchId, LocalDate weekStart) {
        return scheduleRepository.findByBranchIdAndWeekStart(branchId, weekStart);
    }

    @Override
    public List<ScheduleAssignment> getByStaffIdAndDateRange(UUID staffId, LocalDate fromDate, LocalDate toDate) {
        if (toDate.isBefore(fromDate)) {
            throw new SchedulingException(messages.get("com.thworld.scheduling_service/error.invalid_date_range"));
        }
        return scheduleAssignmentRepository.findPublishedScheduleByStaffId(staffId, fromDate, toDate, ScheduleStatus.PUBLISHED);
    }

    @Transactional
    @Override
    public Schedule publishScheduleById(UUID scheduleId, UUID managerId) {
        Schedule schedule = findById(scheduleId)
                .orElseThrow(() -> new SchedulingException(messages.get("com.thworld.scheduling_service/error.schedule_not_found")));
        schedule.setStatus(ScheduleStatus.PUBLISHED);
        schedule.setPublishedBy(securityResources.getCurrentUsername());
        schedule.setPublishedAt(LocalDateTime.now());

        Schedule publishedSchedule = scheduleRepository.save(schedule);
        Set<UUID> staffIds = publishedSchedule.getAssignments()
                .stream().map(ScheduleAssignment::getStaffId)
                .filter(Objects::nonNull)
                .collect(Collectors.toSet());

        redisEventPublisher.publish(
                NewSchedulePublishedEvent.builder()
                        .scheduleId(scheduleId)
                        .scheduleName(publishedSchedule.getScheduleName())
                        .branchId(publishedSchedule.getBranchId())
                        .managerId(managerId)
                        .staffIds(staffIds)
                        .weekStart(publishedSchedule.getWeekStart())
                        .weekEnd(publishedSchedule.getWeekEnd())
                        .build()
        );

        staffIds.forEach(staffId -> sseResources.pushScheduleEvent(
                staffId.toString(), "NEW_SCHEDULE_PUBLISHED_EVENT",
                ScheduleWeekPayload.builder()
                        .scheduleId(scheduleId.toString())
                        .weekStart(publishedSchedule.getWeekStart().toString())
                        .weekEnd(publishedSchedule.getWeekEnd().toString())
                        .build()
        ));

        return publishedSchedule;
    }

    @Override
    public Optional<Schedule> findById(UUID scheduleId) {
        return scheduleRepository.findById(scheduleId);
    }

    @Transactional
    @Override
    public Schedule update(UUID scheduleId, UUID managerId, ScheduleUpdateForm form) {
        Schedule schedule = scheduleRepository.findByIdForUpdate(scheduleId)
                .orElseThrow(() -> new SchedulingException(messages.get("com.thworld.scheduling_service/error.schedule_not_found")));

        if (form.getVersion() < schedule.getVersion()) {
            throw new SchedulingException(
                    HttpStatus.CONFLICT, "CONFLICT_VERSION" ,
                    messages.get("com.thworld.scheduling_service/error.schedule_version_conflict_for_update")
            );
        }

        LocalDateTime now = LocalDateTime.now(ZoneId.systemDefault());
        String currentUser = securityResources.getCurrentUsername();

        if (form.getAssignments().isEmpty()) {
            schedule.getAssignments().clear();
            schedule.setModifiedAt(now);
            schedule.setModifiedBy(currentUser);
            return scheduleRepository.save(schedule);
        }

        Map<UUID, ScheduleAssignment> existingAssignments = schedule.getAssignments().stream()
                .collect(Collectors.toMap(ScheduleAssignment::getId, Function.identity()));

        List<ScheduleAssignment> newAssignments = new ArrayList<>();
        List<UUID> skippedIds = new ArrayList<>();
        Set<UUID> editedScheduleStaffIds = new HashSet<>();

        for (var saItem : form.getAssignments()) {
            if (saItem.getId() == null) {
                newAssignments.add(
                        ScheduleAssignment.builder()
                                .schedule(schedule)
                                .workDate(saItem.getWorkDate())
                                .shiftId(saItem.getShiftId())
                                .zoneId(saItem.getZoneId())
                                .staffId(saItem.getStaffId())
                                .notes(saItem.getNotes())
                                .autoAssigned(false)
                                .build()
                );
                editedScheduleStaffIds.add(saItem.getStaffId());
                continue;
            }

            ScheduleAssignment existingSA = existingAssignments.get(saItem.getId());

            if (existingSA == null) {
                log.warn("Assignment [{}] not found in current schedule [{}], skipping", saItem.getId(), scheduleId);
                skippedIds.add(saItem.getId());
                continue;
            }
            LocalDate currentWorkDate = existingSA.getWorkDate();
            UUID currentShiftId = existingSA.getShiftId();
            UUID currentZoneId = existingSA.getZoneId();

            existingSA.setSchedule(schedule);
            existingSA.setWorkDate(saItem.getWorkDate());
            existingSA.setShiftId(saItem.getShiftId());
            existingSA.setZoneId(saItem.getZoneId());
            existingSA.setStaffId(saItem.getStaffId());
            existingSA.setNotes(saItem.getNotes());
            existingAssignments.remove(saItem.getId());

            boolean isWorkDateChanged = !currentWorkDate.isEqual(saItem.getWorkDate());
            boolean isShiftIdChanged = !currentShiftId.equals(saItem.getShiftId());
            boolean isZoneIdChanged = !Objects.equals(currentZoneId, saItem.getZoneId());

            if (isWorkDateChanged || isShiftIdChanged || isZoneIdChanged) {
                editedScheduleStaffIds.add(saItem.getStaffId());
            }
        }

        List<ScheduleAssignment> removeAssignments = new ArrayList<>(existingAssignments.values());
        removeAssignments.forEach(sa -> editedScheduleStaffIds.add(sa.getStaffId()));

        schedule.getAssignments().addAll(newAssignments);
        schedule.getAssignments().removeAll(removeAssignments);

        if (!skippedIds.isEmpty()) {
            log.warn("Skipped {} assignment(s) not belonging to schedule [{}]: {}",
                    skippedIds.size(), scheduleId, skippedIds);
        }

        validateScheduleAssignments(schedule.getAssignments());
        schedule.setModifiedAt(now);
        schedule.setModifiedBy(currentUser);
        Schedule updatedSchedule = scheduleRepository.save(schedule);

        // send update schedule notification to staff if schedule has published
        if (ScheduleStatus.PUBLISHED.equals(updatedSchedule.getStatus())) {
            editedScheduleStaffIds.forEach(staffId -> {
                redisEventPublisher.publish(
                        StaffScheduleUpdatedEvent.builder()
                                .staffId(staffId)
                                .managerId(managerId)
                                .scheduleId(scheduleId)
                                .scheduleName(updatedSchedule.getScheduleName())
                                .branchId(updatedSchedule.getBranchId())
                                .weekStart(updatedSchedule.getWeekStart())
                                .weekEnd(updatedSchedule.getWeekEnd())
                                .build()
                );
            });
        }

        editedScheduleStaffIds.forEach(staffId -> sseResources.pushScheduleEvent(
                staffId.toString(), "STAFF_SCHEDULE_UPDATED_EVENT",
                ScheduleWeekPayload.builder()
                        .scheduleId(scheduleId.toString())
                        .weekStart(updatedSchedule.getWeekStart().toString())
                        .weekEnd(updatedSchedule.getWeekEnd().toString())
                        .build()
        ));

        return updatedSchedule;
    }

    @Transactional
    @Override
    public void delete(UUID scheduleId) {
        Schedule schedule = scheduleRepository.findById(scheduleId)
                .orElseThrow(() -> new SchedulingException(messages.get("com.thworld.scheduling_service/error.schedule_not_found")));

        if (ScheduleStatus.PUBLISHED.equals(schedule.getStatus())) {
            throw new SchedulingException(messages.get("com.thworld.scheduling_service/error.unable_delete_published_schedule"));
        }

        scheduleRepository.delete(schedule);
    }

    private void validateScheduleAssignments(List<ScheduleAssignment> assignments) {
        if (assignments == null || assignments.isEmpty()) {
            return;
        }

        // 1. Get branchId to fetch master data (shifts, zones, staffs)
        UUID branchId = assignments.stream()
                .map(ScheduleAssignment::getSchedule)
                .filter(Objects::nonNull)
                .map(Schedule::getBranchId)
                .filter(Objects::nonNull)
                .findFirst()
                .orElse(null);

        if (branchId == null) {
            log.warn("Cannot validate schedule assignments: branchId is null");
            return;
        }

        // 2. Fetch all shifts, zones, and staffs of the branch once for efficient lookup
        Map<UUID, com.thworld.grpc.entity.v1.Shift> shiftMap = new HashMap<>();
        Map<UUID, com.thworld.grpc.entity.v1.Zone> zoneMap = new HashMap<>();
        Map<UUID, com.thworld.grpc.entity.v1.Staff> staffMap = new HashMap<>();

        try {
            List<com.thworld.grpc.entity.v1.Shift> branchShifts = commonGrpcService.getShiftsByBranchId(branchId);
            if (branchShifts != null) {
                for (var shift : branchShifts) {
                    shiftMap.put(ScheduleDomainMapper.toJavaUUID(shift.getId()), shift);
                }
            }
        } catch (Exception e) {
            log.warn("Failed to fetch shifts for branch ID {}: {}", branchId, e.getMessage());
        }

        try {
            List<com.thworld.grpc.entity.v1.Zone> branchZones = commonGrpcService.getZonesByBranchId(branchId);
            if (branchZones != null) {
                for (var zone : branchZones) {
                    zoneMap.put(ScheduleDomainMapper.toJavaUUID(zone.getId()), zone);
                }
            }
        } catch (Exception e) {
            log.warn("Failed to fetch zones for branch ID {}: {}", branchId, e.getMessage());
        }

        try {
            List<com.thworld.grpc.entity.v1.Staff> branchStaffs = commonGrpcService.getStaffsByBranchId(branchId);
            if (branchStaffs != null) {
                for (var staff : branchStaffs) {
                    staffMap.put(ScheduleDomainMapper.toJavaUUID(staff.getId()), staff);
                }
            }
        } catch (Exception e) {
            log.warn("Failed to fetch staff list for branch ID {}: {}", branchId, e.getMessage());
        }

        // Helper methods for human-readable error messages
        java.util.function.Function<UUID, String> getStaffName = id -> {
            com.thworld.grpc.entity.v1.Staff staff = staffMap.get(id);
            if (staff == null) {
                try {
                    staff = commonGrpcService.getStaffById(id, false, false, false);
                    if (staff != null) {
                        staffMap.put(id, staff);
                    }
                } catch (Exception e) {
                    log.warn("Failed to fetch staff by id {}: {}", id, e.getMessage());
                }
            }
            return staff != null ? staff.getFullName() : id.toString();
        };

        java.util.function.Function<UUID, String> getShiftName = id -> {
            com.thworld.grpc.entity.v1.Shift shift = shiftMap.get(id);
            if (shift == null) {
                try {
                    shift = commonGrpcService.getShiftById(id);
                    if (shift != null) {
                        shiftMap.put(id, shift);
                    }
                } catch (Exception e) {
                    log.warn("Failed to fetch shift by id {}: {}", id, e.getMessage());
                }
            }
            return shift != null ? shift.getName() : id.toString();
        };

        java.util.function.Function<UUID, String> getZoneName = id -> {
            if (id == null) {
                return "Không gắn phân khu (Cấp chi nhánh)";
            }
            com.thworld.grpc.entity.v1.Zone zone = zoneMap.get(id);
            if (zone == null) {
                try {
                    zone = commonGrpcService.getZoneById(id);
                    if (zone != null) {
                        zoneMap.put(id, zone);
                    }
                } catch (Exception e) {
                    log.warn("Failed to fetch zone by id {}: {}", id, e.getMessage());
                }
            }
            return zone != null ? zone.getName() : id.toString();
        };

        // Filter assignments that are actually assigned to a staff
        List<ScheduleAssignment> validAssignments = assignments.stream()
                .filter(a -> a.getStaffId() != null && a.getWorkDate() != null && a.getShiftId() != null)
                .toList();

        // 3. Check duplicate (Ngày + Nhân viên + Shift + Zone)
        Map<DuplicateKey, List<ScheduleAssignment>> duplicateGroup = validAssignments.stream()
                .collect(Collectors.groupingBy(a -> new DuplicateKey(a.getWorkDate(), a.getStaffId(), a.getShiftId(), a.getZoneId())));

        for (Map.Entry<DuplicateKey, List<ScheduleAssignment>> entry : duplicateGroup.entrySet()) {
            if (entry.getValue().size() > 1) {
                DuplicateKey key = entry.getKey();
                String staffName = getStaffName.apply(key.staffId);
                String shiftName = getShiftName.apply(key.shiftId);
                String zoneName = getZoneName.apply(key.zoneId);
                throw new SchedulingException(messages.get(
                        "com.thworld.scheduling_service/error.duplicate_assignment",
                        staffName, shiftName, zoneName, key.workDate
                ));
            }
        }

        // 4. Check overlapping shifts for each staff
        Map<UUID, List<ScheduleAssignment>> assignmentsByStaff = validAssignments.stream()
                .collect(Collectors.groupingBy(ScheduleAssignment::getStaffId));

        for (Map.Entry<UUID, List<ScheduleAssignment>> entry : assignmentsByStaff.entrySet()) {
            UUID staffId = entry.getKey();
            List<ScheduleAssignment> staffAssignments = entry.getValue();
            if (staffAssignments.size() <= 1) {
                continue;
            }

            // Convert and calculate start/end time for each assignment of this staff
            record AssignmentTime(LocalDateTime start, LocalDateTime end, String shiftName) {
            }

            List<AssignmentTime> times = new ArrayList<>();
            for (ScheduleAssignment sa : staffAssignments) {
                com.thworld.grpc.entity.v1.Shift shift = shiftMap.get(sa.getShiftId());
                if (shift == null) {
                    try {
                        shift = commonGrpcService.getShiftById(sa.getShiftId());
                        if (shift != null) {
                            shiftMap.put(sa.getShiftId(), shift);
                        }
                    } catch (Exception e) {
                        log.warn("Failed to fetch shift details for ID: {}", sa.getShiftId(), e);
                    }
                }
                if (shift == null) {
                    throw new SchedulingException(messages.get("com.thworld.scheduling_service/error.shift_info_not_found_with_id", sa.getShiftId()));
                }

                LocalTime startTime = null;
                LocalTime endTime = null;
                if (shift.hasStartTime() && !shift.getStartTime().getValue().isEmpty()) {
                    startTime = LocalTime.parse(shift.getStartTime().getValue());
                }
                if (shift.hasEndTime() && !shift.getEndTime().getValue().isEmpty()) {
                    endTime = LocalTime.parse(shift.getEndTime().getValue());
                }

                if (startTime == null || endTime == null) {
                    log.warn("Shift ID {} is missing start or end time, skipping overlap check", sa.getShiftId());
                    continue;
                }

                LocalDateTime start = LocalDateTime.of(sa.getWorkDate(), startTime);
                LocalDateTime end = LocalDateTime.of(sa.getWorkDate(), endTime);
                if (end.isBefore(start)) {
                    end = end.plusDays(1);
                }
                times.add(new AssignmentTime(start, end, shift.getName()));
            }

            // Check overlap between all pairs of assignments for this staff
            for (int i = 0; i < times.size(); i++) {
                AssignmentTime a1 = times.get(i);
                for (int j = i + 1; j < times.size(); j++) {
                    AssignmentTime a2 = times.get(j);
                    if (DateUtils.isOverlap(a1.start, a1.end, a2.start, a2.end)) {
                        String staffName = getStaffName.apply(staffId);
                        throw new SchedulingException(messages.get(
                                "com.thworld.scheduling_service/error.overlapping_shifts",
                                staffName,
                                a1.shiftName, a1.start.toLocalTime(), a1.end.toLocalTime(),
                                a2.shiftName, a2.start.toLocalTime(), a2.end.toLocalTime()
                        ));
                    }
                }
            }
        }
    }

    private static class DuplicateKey {
        private final LocalDate workDate;
        private final UUID staffId;
        private final UUID shiftId;
        private final UUID zoneId;

        public DuplicateKey(LocalDate workDate, UUID staffId, UUID shiftId, UUID zoneId) {
            this.workDate = workDate;
            this.staffId = staffId;
            this.shiftId = shiftId;
            this.zoneId = zoneId;
        }

        @Override
        public boolean equals(Object o) {
            if (this == o) return true;
            if (o == null || getClass() != o.getClass()) return false;
            DuplicateKey that = (DuplicateKey) o;
            return Objects.equals(workDate, that.workDate) &&
                    Objects.equals(staffId, that.staffId) &&
                    Objects.equals(shiftId, that.shiftId) &&
                    Objects.equals(zoneId, that.zoneId);
        }

        @Override
        public int hashCode() {
            return Objects.hash(workDate, staffId, shiftId, zoneId);
        }
    }
}
