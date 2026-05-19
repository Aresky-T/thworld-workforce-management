package com.thworld.scheduling_service.solver.mapper;

import com.thworld.grpc.optional.*;
import com.thworld.grpc.uuid.Uuid;
import com.thworld.scheduling_service.solver.domain.*;
import com.thworld.scheduling_service.solver.domain.other.PositionSkill;
import com.thworld.scheduling_service.solver.domain.other.StaffSkill;

import java.time.LocalDate;
import java.time.LocalTime;
import java.time.format.DateTimeFormatter;
import java.util.List;

public class ScheduleDomainMapper {
    public static Staff convertToSolverStaff(com.thworld.grpc.entity.v1.Staff grpcStaff) {
        if (grpcStaff == null) return null;

        Contract contract = convertToSolverContract(grpcStaff.hasContract() ? grpcStaff.getContract() : null);
        Position position = convertToSolverPosition(grpcStaff.hasPosition() ? grpcStaff.getPosition() : null);

        List<Skill> skills = grpcStaff.getSkillsList().stream()
                .map(ScheduleDomainMapper::convertToSolverSkill)
                .map(ps -> Skill.builder()
                        .skillId(ps.getSkillId())
                        .skillName(ps.getSkillName())
                        .skillCode(ps.getSkillCode())
                        .build())
                .toList();

        return Staff.builder()
                .id(toJavaUUID(grpcStaff.getId()))
                .code(grpcStaff.getCode())
                .fullName(grpcStaff.getFullName())
                .position(position)
                .contract(contract)
                .skills(skills)
                .build();
    }

    private static Position convertToSolverPosition(com.thworld.grpc.entity.v1.Position grpcPosition) {
        if (grpcPosition == null) return null;
        return Position.builder()
                .id(toJavaUUID(grpcPosition.getId()))
                .name(grpcPosition.getName())
                .code(grpcPosition.getCode())
                .build();
    }

    public static Shift convertToSolverShift(com.thworld.grpc.entity.v1.Shift grpcShift) {
        if (grpcShift == null) return null;
        return Shift.builder()
                .id(toJavaUUID(grpcShift.getId()))
                .code(grpcShift.getCode())
                .name(grpcShift.getName())
                .startTime(toLocalTime(grpcShift.getStartTime()))
                .endTime(toLocalTime(grpcShift.getEndTime()))
                .breakMinutes(toInteger(grpcShift.getBreakMinutes()))
                .build();
    }

    public static Zone convertToSolverZone(com.thworld.grpc.entity.v1.Zone grpcZone) {
        if (grpcZone == null) return null;
        return Zone.builder()
                .id(toJavaUUID(grpcZone.getId()))
                .code(grpcZone.getCode())
                .name(grpcZone.getName())
                .build();
    }

    public static Contract convertToSolverContract(com.thworld.grpc.entity.v1.StaffContract grpcStaffContract) {
        if (grpcStaffContract == null) return null;
        return Contract.builder()
                .id(toJavaUUID(grpcStaffContract.getId()))
                .contractType(grpcStaffContract.getContractType().name())
                .maxHoursPerWeek(toDouble(grpcStaffContract.getMaxHoursPerWeek()))
                .minHoursPerWeek(toDouble(grpcStaffContract.getMinHoursPerWeek()))
                .build();
    }

    public static PositionSkill convertToSolverSkill(com.thworld.grpc.entity.v1.PositionSkill grpcSkill) {
        if (grpcSkill == null) return null;
        com.thworld.grpc.entity.v1.Skill skill = grpcSkill.hasSkill() ? grpcSkill.getSkill().getValue() : null;
        return PositionSkill.builder()
                .positionId(toJavaUUID(grpcSkill.getPositionId()))
                .skillId(toJavaUUID(grpcSkill.getSkillId()))
                .skillName(skill == null ? null : skill.getName())
                .skillCode(skill == null ? null : skill.getCode())
                .mandatory(grpcSkill.getMandatory())
                .build();
    }

    public static StaffSkill convertToSolverSkill(com.thworld.grpc.entity.v1.StaffSkill grpcSkill) {
        if (grpcSkill == null) return null;
        com.thworld.grpc.entity.v1.Skill skill = grpcSkill.hasSkill() ? grpcSkill.getSkill().getValue() : null;
        return StaffSkill.builder()
                .id(toJavaUUID(grpcSkill.getId()))
                .staffId(toJavaUUID(grpcSkill.getStaffId()))
                .skillId(toJavaUUID(grpcSkill.getSkillId()))
                .skillName(skill == null ? null : skill.getName())
                .skillCode(skill == null ? null : skill.getCode())
                .proficiency(grpcSkill.hasProficiency() ? grpcSkill.getProficiency().getValue().name() : null)
                .build();
    }

    public static StaffSkill convertToSolverSkill(java.util.UUID staffId, com.thworld.grpc.entity.v1.Skill grpcSkill) {
        if (grpcSkill == null) return null;
        return StaffSkill.builder()
                .id(toJavaUUID(grpcSkill.getId()))
                .staffId(staffId)
                .skillId(toJavaUUID(grpcSkill.getId()))
                .skillName(grpcSkill.getName())
                .skillCode(grpcSkill.getCode())
                .build();
    }

    public static UnavailableShift convertToSolverUnavailableShift(
            com.thworld.scheduling_service.entity.LeaveRequest leaveRequest
    ) {
        return convertToSolverUnavailableShift(leaveRequest, null);
    }

    public static UnavailableShift convertToSolverUnavailableShift(
            com.thworld.scheduling_service.entity.LeaveRequest leaveRequest, Shift shift
    ) {
        if (leaveRequest == null) return null;
        return UnavailableShift.builder()
                .staffId(leaveRequest.getStaffId())
                .shiftId(leaveRequest.getShiftId())
                .shift(shift)
                .leaveKind(leaveRequest.getLeaveKind())
                .startDate(leaveRequest.getStartDate())
                .endDate(leaveRequest.getEndDate())
                .shiftDate(leaveRequest.getShiftDate())
                .build();
    }

    public static DesiredShift convertToSolverDesiredShift(
            com.thworld.scheduling_service.entity.DesiredShift desiredShift, Shift shift
    ) {
        if (desiredShift == null || shift == null) return null;
        return DesiredShift.builder()
                .staffId(desiredShift.getStaffId())
                .shiftId(desiredShift.getShiftId())
                .shift(shift)
                .workDate(desiredShift.getWorkDate())
                //.priority(desiredShift.getPriority())
                .build();
    }

    public static ScheduleRequirement convertToScheduleRequirement(
            com.thworld.scheduling_service.entity.ScheduleRequirement requirement) {
        if (requirement == null) return null;

        List<SkillRequirement> skillRequirements = requirement.getSkillRequirements().stream()
                .map(ScheduleDomainMapper::convertToSkillRequirement)
                .toList();

        return ScheduleRequirement.builder()
                .id(requirement.getId())
                .zoneId(requirement.getZoneId())
                .shiftId(requirement.getShiftId())
                .positionId(requirement.getPositionId())
                .dayType(requirement.getDayType())
                .specificDate(requirement.getSpecificDate())
                .priority(requirement.getPriority())
                .minStaffCount(requirement.getMinStaffCount())
                .type(requirement.getType())
                .skillRequirements(skillRequirements)
                .dbRequirement(requirement)
                .build();
    }

    public static SkillRequirement convertToSkillRequirement(
            com.thworld.scheduling_service.entity.ScheduleSkillRequirement skillRequirement) {
        if (skillRequirement == null) return null;
        return SkillRequirement.builder()
                .skillId(skillRequirement.getSkillId())
                .mandatory(skillRequirement.getMandatory())
                .build();
    }

    public static String toString(OptionalString optionalString) {
        return optionalString == null ? null : optionalString.getValue();
    }

    public static LocalDate toLocalDate(OptionalLocalDate optionalLocalDate) {
        return optionalLocalDate == null ? null
                : LocalDate.parse(optionalLocalDate.getValue(), DateTimeFormatter.ofPattern(optionalLocalDate.getPattern()));
    }

    public static LocalTime toLocalTime(OptionalLocalTime optionalLocalTime) {
        return optionalLocalTime == null ? null : LocalTime.parse(optionalLocalTime.getValue());
    }

    public static java.util.UUID toJavaUUID(Uuid.UUID uuid) {
        return uuid == null ? null : java.util.UUID.fromString(uuid.getValue());
    }

    public static java.util.UUID toJavaUUID(Uuid.OptionalUUID uuidOpt) {
        return (uuidOpt == null || !uuidOpt.hasValue()) ? null
                : java.util.UUID.fromString(uuidOpt.getValue().getValue());
    }

    public static Double toDouble(OptionalBigDecimal optionalBigDecimal) {
        if (optionalBigDecimal == null) {
            return null;
        }

        return Double.parseDouble(optionalBigDecimal.getValue());
    }

    public static Integer toInteger(OptionalInteger optionalInteger) {
        if (optionalInteger == null) {
            return null;
        }

        return optionalInteger.getValue();
    }
}
