package com.thworld.scheduling_service.dto.schedulerequirement;

import com.thworld.scheduling_service.entity.ScheduleRequirement;
import com.thworld.scheduling_service.enumerate.ActiveStatus;
import com.thworld.scheduling_service.enumerate.DayType;
import com.thworld.scheduling_service.enumerate.RequirementType;
import jakarta.validation.constraints.*;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDate;
import java.util.List;

@Data
@NoArgsConstructor
public class ScheduleRequirementCreateForm {
    @NotNull(message = "Required code")
    @NotBlank(message = "Code cannot be blank!")
    @Size(max = 100, message = "Code must not exceed 100 characters")
    @Pattern(regexp = "^[a-zA-Z0-9_]+$", message = "Invalid format: only alphanumeric characters and underscores are allowed, without spaces.")
    private String code;

    @NotNull(message = "Required name")
    @NotBlank(message = "Name cannot be blank")
    @Size(max = 150, message = "Name must not exceed 150 characters")
    private String name;

    @NotNull(message = "Required type")
    @NotBlank(message = "Requirement type cannot be blank")
    private String type;

    @NotNull(message = "Required branchCode")
    @NotBlank(message = "Branch Code cannot be blank!")
    private String branchCode;


    private String shiftCode;

    private String zoneCode;

    private String positionCode;

    private DayType dayType;

    private LocalDate specificDate;

    private Integer priority;

    @NotNull(message = "Min staff count is required")
    @Min(value = 0, message = "Min staff count must be >= 0")
    @Max(value = 500, message = "Min staff count must be <= 500")
    private Integer minStaffCount;

    @NotNull(message = "Effect date is required")
    private LocalDate effectDate;

    private LocalDate expiryDate;

    private String description;

    @NotNull(message = "Required skillRequirements")
    @Size(max = 50, message = "Skill requirements must not exceed 50 items")
    private List<SkillRequirementForm> skillRequirements;

    @Data
    @NoArgsConstructor
    public static class SkillRequirementForm {
        @NotNull(message = "Required skillCode")
        private String skillCode;
        private Boolean mandatory;
    }

    public ScheduleRequirement toEntity() {
        return ScheduleRequirement.builder()
                .code(this.code)
                .name(this.name)
                .type(RequirementType.fromId(this.type))
                .dayType(this.dayType)
                .specificDate(this.specificDate)
                .priority(this.priority)
                .minStaffCount(this.minStaffCount)
                .effectDate(this.effectDate)
                .expiryDate(this.expiryDate)
                .description(this.description)
                .activeStatus(ActiveStatus.ACTIVE)
                .build();
    }
}
