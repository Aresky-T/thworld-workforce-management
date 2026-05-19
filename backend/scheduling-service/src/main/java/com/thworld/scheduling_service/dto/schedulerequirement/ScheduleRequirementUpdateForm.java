package com.thworld.scheduling_service.dto.schedulerequirement;

import java.time.LocalDate;
import java.util.List;

import com.thworld.scheduling_service.entity.ScheduleRequirement;
import com.thworld.scheduling_service.enumerate.ActiveStatus;
import com.thworld.scheduling_service.enumerate.DayType;

import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@NoArgsConstructor
public class ScheduleRequirementUpdateForm {
    @NotNull(message = "Required name")
    @NotBlank(message = "Name cannot be blank")
    private String name;

    @NotNull(message = "Required type")
    @NotBlank(message = "Requirement type cannot be blank")
    private String type;

    private String shiftCode;

    private String zoneCode;

    private String positionCode;

    private DayType dayType;

    private LocalDate specificDate;

    private Integer priority;

    @NotNull(message = "Min staff count is required")
    @Min(value = 0, message = "Min staff count must be >= 0")
    private Integer minStaffCount;

    @NotNull(message = "Effect date is required")
    private LocalDate effectDate;

    private LocalDate expiryDate;

    private String activeStatus;

    private String description;

    @NotNull(message = "Required skillRequirements")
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
                .name(this.name)
                .dayType(this.dayType)
                .specificDate(this.specificDate)
                .priority(this.priority)
                .minStaffCount(this.minStaffCount)
                .effectDate(this.effectDate)
                .expiryDate(this.expiryDate)
                .activeStatus(ActiveStatus.fromId(this.activeStatus))
                .description(this.description)
                .build();
    }
}
