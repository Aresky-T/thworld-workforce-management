package com.thworld.common_service.grpc;

import com.google.protobuf.Timestamp;
import com.thworld.common_service.utils.DateUtils;
import com.thworld.grpc.entity.v1.*;
import com.thworld.grpc.enumerate.*;
import com.thworld.grpc.optional.*;
import com.thworld.grpc.uuid.Uuid;

import java.math.BigDecimal;
import java.time.Instant;
import java.time.LocalDateTime;
import java.time.LocalTime;
import java.time.ZoneOffset;
import java.time.format.DateTimeFormatter;
import java.util.ArrayList;
import java.util.List;
import java.util.Objects;
import java.util.UUID;

public class GeneralGrpcResources {

    public static Uuid.UUID buildUUID(java.util.UUID id) {
        return buildUUID(id == null ? null : id.toString());
    }

    public static Uuid.UUID buildUUID(String id) {
        return id == null ? Uuid.UUID.newBuilder().build()
                : Uuid.UUID.newBuilder().setValue(id).build();
    }

    public static Uuid.OptionalUUID buildOptionalUUID(java.util.UUID uuid) {
        if (uuid == null) {
            return Uuid.OptionalUUID.newBuilder().build();
        }
        return Uuid.OptionalUUID.newBuilder()
                .setValue(Uuid.UUID.newBuilder().setValue(uuid.toString()).build())
                .build();
    }

    public static Uuid.OptionalUUID buildOptionalUUID(String uuidStr) {
        return buildOptionalUUID(uuidStr == null ? null : UUID.fromString(uuidStr));
    }

    public static OptionalString buildOptionalString(String string) {
        if (string == null) {
            return OptionalString.newBuilder().build();
        }
        return OptionalString.newBuilder().setValue(string).build();
    }

    public static OptionalInteger buildOptionalInteger(Integer integer) {
        return integer == null
                ? OptionalInteger.newBuilder().build()
                : OptionalInteger.newBuilder().setValue(integer).build();
    }

    public static OptionalActiveStatus buildOptionalActiveStatus(com.thworld.common_service.enumerate.ActiveStatus activeStatus) {
        ActiveStatus activeStatusProto = switch (activeStatus) {
            case ACTIVE -> ActiveStatus.ACTIVE;
            case DEACTIVE -> ActiveStatus.DEACTIVE;
            case null -> null;
        };

        return buildOptionalActiveStatus(activeStatusProto);
    }

    public static OptionalActiveStatus buildOptionalActiveStatus(ActiveStatus activeStatus) {
        if (activeStatus == null) {
            return OptionalActiveStatus.newBuilder().build();
        }
        return OptionalActiveStatus.newBuilder().setValue(activeStatus).build();
    }

    public static ActiveStatus buildActiveStatus(com.thworld.common_service.enumerate.ActiveStatus status) {
        return switch (status) {
            case ACTIVE -> ActiveStatus.ACTIVE;
            case DEACTIVE -> ActiveStatus.DEACTIVE;
            case null -> null;
        };
    }

    public static Gender buildGender(com.thworld.common_service.enumerate.Gender gender) {
        return switch (gender) {
            case MALE -> Gender.MALE;
            case FEMALE -> Gender.FEMALE;
            case OTHER -> Gender.OTHER;
            case null -> null;
        };
    }

    public static OptionalTimestamp buildOptionalTimestamp(LocalDateTime timestamp) {
        if (timestamp == null) {
            return OptionalTimestamp.newBuilder().build();
        }
        return OptionalTimestamp.newBuilder()
                .setValue(convertLocalDateTimeToProtobufTimestamp(timestamp)).build();
    }

    public static Timestamp convertLocalDateTimeToProtobufTimestamp(LocalDateTime localDateTime) {
        Instant instant = localDateTime.toInstant(ZoneOffset.UTC);
        return Timestamp.newBuilder()
                .setSeconds(instant.getEpochSecond())
                .setNanos(instant.getNano())
                .build();
    }

    public static Proficiency buildProficiency(com.thworld.common_service.enumerate.Proficiency proficiency) {
        return switch (proficiency) {
            case BASIC -> Proficiency.BEGINNER;
            case ADVANCED -> Proficiency.ADVANCED;
            case null, default -> null;
        };
    }

    public static OptionalProficiency buildOptionalProficiency(com.thworld.common_service.enumerate.Proficiency proficiency) {
        if (proficiency == null) {
            return OptionalProficiency.newBuilder().build();
        }
        return OptionalProficiency.newBuilder()
                .setValue(buildProficiency(proficiency))
                .build();
    }

    public static OptionalSkill buildOptionalSkill(com.thworld.common_service.entity.Skill skill) {
        if (skill == null) {
            return OptionalSkill.newBuilder().build();
        }
        return OptionalSkill.newBuilder()
                .setValue(convertSkillToProto(skill))
                .build();
    }

    public static OptionalLocalDate buildOptionalLocalDate(java.time.LocalDate dateOfBirth) {
        String pattern = "yyyy-MM-dd";
        return dateOfBirth == null
                ? OptionalLocalDate.newBuilder().build()
                : OptionalLocalDate.newBuilder()
                .setPattern(pattern)
                .setValue(DateUtils.formatDate(dateOfBirth, DateTimeFormatter.ofPattern(pattern)))
                .build();
    }

    public static ShiftType buildShiftType(com.thworld.common_service.enumerate.ShiftType shiftType) {
        return switch (shiftType) {
            case MORNING -> ShiftType.MORNING;
            case AFTERNOON -> ShiftType.AFTERNOON;
            case EVENING -> ShiftType.EVENING;
            case NIGHT -> ShiftType.NIGHT;
            case FLEXIBLE -> ShiftType.FLEXIBLE;
            case null, default -> null;
        };
    }

    public static OptionalLocalTime buildOptionalLocalTime(LocalTime time) {
        return time == null
                ? OptionalLocalTime.newBuilder().build()
                : OptionalLocalTime.newBuilder().setValue(time.toString()).build();
    }

    public static LocationLevel buildLocationLevel(com.thworld.common_service.enumerate.LocationLevel level) {
        return switch (level) {
            case COUNTRY -> LocationLevel.COUNTRY;
            case PROVINCE -> LocationLevel.PROVINCE;
            case CITY -> LocationLevel.CITY;
            case DISTRICT -> LocationLevel.DISTRICT;
            case WARD -> LocationLevel.WARD;
            case STREET -> LocationLevel.STREET;
            case BUILDING -> LocationLevel.BUILDING;
            case null -> null;
        };
    }

    public static ContractStatus buildContractStatus(com.thworld.common_service.enumerate.ContractStatus status) {
        return switch (status) {
            case DRAFT -> ContractStatus.CONTRACT_DRAFT;
            case PENDING_SIGNATURE -> ContractStatus.CONTRACT_PENDING_SIGNATURE;
            case ACTIVE -> ContractStatus.CONTRACT_ACTIVE;
            case COMPLETED -> ContractStatus.CONTRACT_COMPLETED;
            case SUSPENDED -> ContractStatus.CONTRACT_SUSPENDED;
            case TERMINATED_EARLY -> ContractStatus.CONTRACT_TERMINATED_EARLY;
            case null -> null;
        };
    }

    public static ContractType buildContractType(com.thworld.common_service.enumerate.ContractType contractType) {
        return switch (contractType) {
            case FULL_TIME -> ContractType.FULL_TIME;
            case PART_TIME -> ContractType.PART_TIME;
            case INTERN -> ContractType.INTERN;
            case null, default -> null;
        };
    }

    public static OptionalBigDecimal buildOptionalDecimal(BigDecimal decimal) {
        if (decimal == null) {
            return OptionalBigDecimal.newBuilder().build();
        }
        return OptionalBigDecimal.newBuilder()
                .setValue(decimal.toPlainString())
                .build();
    }

    public static Staff convertStaffToProto(
            com.thworld.common_service.entity.Staff staff,
            boolean withPosition, boolean withContract, boolean withSkills
    ) {
        if (staff == null) return null;

        Staff.Builder staffBuilder = Staff.newBuilder()
                .setId(buildUUID(staff.getId()))
                .setCode(staff.getCode())
                .setFullName(staff.getFullName())
                .setAvatarUrl(buildOptionalString(staff.getAvatarUrl()))
                .setGender(buildGender(staff.getGender()))
                .setDateOfBirth(buildOptionalLocalDate(staff.getDateOfBirth()))
                .setEmail(staff.getEmail())
                .setPhone(staff.getPhone())
                .setAddress(staff.getAddress())
                .setStatus(buildActiveStatus(staff.getStatus()))
                .setAccountId(buildOptionalUUID(staff.getAccountId()))
                .setCreatedAt(buildOptionalTimestamp(staff.getCreatedAt()))
                .setCreatedBy(buildOptionalString(staff.getCreatedBy()))
                .setModifiedAt(buildOptionalTimestamp(staff.getModifiedAt()))
                .setModifiedBy(buildOptionalString(staff.getModifiedBy()));

        com.thworld.common_service.entity.Branch branch = staff.getBranch();
        if (branch != null) {
            staffBuilder.setBranchId(buildOptionalUUID(branch.getId()));
        }

        com.thworld.common_service.entity.Position position = staff.getPosition();
        if (position != null) {
            staffBuilder.setPositionId(buildOptionalUUID(position.getId()));
            if (withPosition) {
                staffBuilder.setPosition(convertPositionToProto(position));
            }
        }

        if (withContract) {
            var dbContract = staff.getContracts().stream()
                    .filter(com.thworld.common_service.entity.StaffContract::isActive)
                    .findFirst().orElse(null);
            StaffContract staffContract = convertStaffContractToProto(dbContract);
            if (staffContract != null) {
                staffBuilder.setContract(staffContract);
            }
        }

        if (withSkills && position != null) {
            var dbSkills = position.getPositionSkills()
                    .stream()
                    .filter(Objects::nonNull)
                    .map(GeneralGrpcResources::convertPositionSkillToProto)
                    .toList();
            staffBuilder.addAllSkills(dbSkills);
        }

        return staffBuilder.build();
    }

    public static StaffSkill convertStaffSkillToProto(com.thworld.common_service.entity.StaffSkill staffSkill) {
        com.thworld.common_service.entity.Skill skill = staffSkill.getSkill();
        if (skill == null || !skill.isActive()) {
            return null;
        }

        com.thworld.common_service.entity.Staff staff = staffSkill.getStaff();
        if (staff == null) {
            return null;
        }

        return StaffSkill.newBuilder()
                .setId(buildUUID(skill.getId()))
                .setStaffId(buildOptionalUUID(staff.getId()))
                .setSkillId(buildOptionalUUID(skill.getId()))
                .setProficiency(buildOptionalProficiency(staffSkill.getProficiency()))
                .setSkill(buildOptionalSkill(skill))
                .build();
    }

    public static PositionSkill convertPositionSkillToProto(com.thworld.common_service.entity.PositionSkill positionSkill) {
        com.thworld.common_service.entity.Skill skill = positionSkill.getSkill();
        if (skill == null || !skill.isActive()) {
            return null;
        }

        com.thworld.common_service.entity.Position position = positionSkill.getPosition();
        if (position == null) {
            return null;
        }

        return PositionSkill.newBuilder()
                .setPositionId(buildOptionalUUID(position.getId()))
                .setSkillId(buildOptionalUUID(skill.getId()))
                .setMandatory(positionSkill.getMandatory())
                .setSkill(buildOptionalSkill(skill))
                .build();
    }

    public static Skill convertSkillToProto(com.thworld.common_service.entity.Skill skill) {
        return Skill.newBuilder()
                .setId(buildUUID(skill.getId()))
                .setCode(skill.getCode())
                .setName(skill.getName())
                .setStatus(buildActiveStatus(skill.getStatus()))
                .setDescription(buildOptionalString(skill.getDescription()))
                .setCreatedAt(buildOptionalTimestamp(skill.getCreatedAt()))
                .setCreatedBy(buildOptionalString(skill.getCreatedBy()))
                .setModifiedAt(buildOptionalTimestamp(skill.getModifiedAt()))
                .setModifiedBy(buildOptionalString(skill.getModifiedBy()))
                .build();
    }

    public static Shift convertShiftToProto(com.thworld.common_service.entity.Shift shift) {
        return Shift.newBuilder()
                .setId(buildUUID(shift.getId()))
                .setBranchId(buildOptionalUUID(shift.getBranch().getId()))
                .setCode(shift.getCode())
                .setName(shift.getName())
                .setStartTime(buildOptionalLocalTime(shift.getStartTime()))
                .setEndTime(buildOptionalLocalTime(shift.getEndTime()))
                .setDurationHours(buildOptionalDecimal(shift.getDurationHours()))
                .setShiftType(buildShiftType(shift.getShiftType()))
                .setBreakMinutes(buildOptionalInteger(shift.getBreakMinutes()))
                .setColorCode(shift.getColorCode())
                .setStatus(buildActiveStatus(shift.getStatus()))
                .setCreatedAt(buildOptionalTimestamp(shift.getCreatedAt()))
                .setCreatedBy(buildOptionalString(shift.getCreatedBy()))
                .setModifiedAt(buildOptionalTimestamp(shift.getModifiedAt()))
                .setModifiedBy(buildOptionalString(shift.getModifiedBy()))
                .build();
    }

    public static Zone convertZoneToProto(com.thworld.common_service.entity.Zone zone) {
        return convertZoneToProto(zone, false);
    }

    public static Zone convertZoneToProto(com.thworld.common_service.entity.Zone zone, boolean withParent) {
        com.thworld.common_service.entity.Branch branch = zone.getBranch();

        if (branch == null) {
            return null;
        }

        Zone.Builder zoneBuilder = Zone.newBuilder()
                .setId(buildUUID(zone.getId()))
                .setCode(zone.getCode())
                .setName(zone.getName())
                .setBranchId(buildOptionalUUID(branch.getId()))
                .setCapacity(buildOptionalInteger(zone.getCapacity()))
                .setDescription(buildOptionalString(zone.getDescription()))
                .setStatus(buildActiveStatus(zone.getStatus()))
                .setCreatedAt(buildOptionalTimestamp(zone.getCreatedAt()))
                .setCreatedBy(buildOptionalString(zone.getCreatedBy()))
                .setModifiedAt(buildOptionalTimestamp(zone.getModifiedAt()))
                .setModifiedBy(buildOptionalString(zone.getModifiedBy()));

        if (withParent) {
            com.thworld.common_service.entity.Zone parentZone = zone.getParent();
            if (parentZone != null) {
                zoneBuilder.setParent(convertZoneToProto(parentZone, true));
            }
        }

        return zoneBuilder.build();
    }

    public static Location convertLocationToProto(com.thworld.common_service.entity.Location location) {
        if (location == null) {
            return Location.newBuilder().build();
        }

        var builder = Location.newBuilder()
                .setId(Uuid.UUID.newBuilder().setValue(location.getId().toString()).build())
                .setNameVn(location.getNameVn())
                .setNameEn(location.getNameEn())
                .setNameNormalized(location.getNameNormalized())
                .setLevel(buildLocationLevel(location.getLevel()));
        return builder.build();
    }

    public static Position convertPositionToProto(com.thworld.common_service.entity.Position position) {
        return convertPositionToProto(position, false);
    }

    public static Position convertPositionToProto(com.thworld.common_service.entity.Position position, boolean withSkills) {
        List<PositionSkill> positionSkills = new ArrayList<>();

        if (withSkills) {
            positionSkills = position.getPositionSkills().stream()
                    .map(GeneralGrpcResources::convertPositionSkillToProto).toList();
        }

        return Position.newBuilder()
                .setId(Uuid.UUID.newBuilder().setValue(position.getId().toString()).build())
                .setCode(position.getCode())
                .setName(position.getName())
                .setDescription(buildOptionalString(position.getDescription()))
                .setCreatedAt(buildOptionalTimestamp(position.getCreatedAt()))
                .setCreatedBy(buildOptionalString(position.getCreatedBy()))
                .setModifiedAt(buildOptionalTimestamp(position.getModifiedAt()))
                .setModifiedBy(buildOptionalString(position.getModifiedBy()))
                .addAllSkills(positionSkills)
                .build();
    }

    public static StaffContract convertStaffContractToProto(com.thworld.common_service.entity.StaffContract staffContract) {
        if (staffContract == null) {
            return null;
        }
        com.thworld.common_service.entity.Staff staff = staffContract.getStaff();
        if (staff == null) {
            return null;
        }

        return StaffContract.newBuilder()
                .setId(buildUUID(staffContract.getId()))
                .setStaffId(buildOptionalUUID(staff.getId()))
                .setContractNumber(staffContract.getContractNumber())
                .setContractType(buildContractType(staffContract.getContractType()))
                .setEffectiveFrom(buildOptionalLocalDate(staffContract.getEffectiveFrom()))
                .setEffectiveTo(buildOptionalLocalDate(staffContract.getEffectiveTo()))
                .setMaxHoursPerWeek(buildOptionalDecimal(staffContract.getMaxHoursPerWeek()))
                .setMinHoursPerWeek(buildOptionalDecimal(staffContract.getMinHoursPerWeek()))
                .setStatus(buildContractStatus(staffContract.getStatus()))
                .setCreatedAt(buildOptionalTimestamp(staffContract.getCreatedAt()))
                .setCreatedBy(buildOptionalString(staffContract.getCreatedBy()))
                .setModifiedAt(buildOptionalTimestamp(staffContract.getModifiedAt()))
                .setModifiedBy(buildOptionalString(staffContract.getModifiedBy()))
                .build();
    }

    public static Branch convertBranchToProto(
            com.thworld.common_service.entity.Branch branch,
            boolean withStaffs, boolean withShifts,
            boolean withZones, boolean withLocation
    ) {
        var builder = Branch.newBuilder()
                .setId(Uuid.UUID.newBuilder().setValue(branch.getId().toString()))
                .setCode(branch.getCode())
                .setName(branch.getName())
                .setLevel(com.thworld.grpc.enumerate.BranchLevel.valueOf(branch.getLevel().name()));

        // Set optional fields
        if (branch.getCreatedAt() != null) {
            builder.setCreatedAt(buildOptionalTimestamp(branch.getCreatedAt()));
        }
        if (branch.getCreatedBy() != null) {
            builder.setCreatedBy(buildOptionalString(branch.getCreatedBy()));
        }
        if (branch.getModifiedAt() != null) {
            builder.setModifiedAt(buildOptionalTimestamp(branch.getModifiedAt()));
        }
        if (branch.getModifiedBy() != null) {
            builder.setModifiedBy(buildOptionalString(branch.getModifiedBy()));
        }

        // Set status
        if (branch.getStatus() != null) {
            builder.setStatus(buildOptionalActiveStatus(branch.getStatus()));
        }

        // Set optional location
        OptionalLocation locationOpt = OptionalLocation.newBuilder().build();
        if (withLocation) {
            locationOpt = OptionalLocation.newBuilder()
                    .setValue(convertLocationToProto(branch.getLocation()))
                    .build();
        }
        builder.setLocation(locationOpt);

        // Include related entities if requested
        if (withStaffs && branch.getStaffs() != null) {
            List<Staff> staffListProto = branch.getStaffs()
                    .stream()
                    .map(staff -> convertStaffToProto(staff, true, true, true))
                    .toList();
            builder.addAllStaffs(staffListProto);
        }
        if (withShifts && branch.getShifts() != null) {
            List<Shift> shiftListProto = branch.getShifts()
                    .stream()
                    .map(GeneralGrpcResources::convertShiftToProto)
                    .toList();
            builder.addAllShifts(shiftListProto);
        }
        if (withZones && branch.getZones() != null) {
            List<Zone> zoneListProto = branch.getZones()
                    .stream()
                    .map(GeneralGrpcResources::convertZoneToProto)
                    .toList();
            builder.addAllZones(zoneListProto);
        }

        return builder.build();
    }
}
