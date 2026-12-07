package com.thworld.common_service.dto.shift;

import com.thworld.common_service.entity.Shift;
import com.thworld.common_service.enumerate.ActiveStatus;
import com.thworld.common_service.enumerate.ShiftType;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.math.BigDecimal;
import java.time.LocalTime;

@Data
@NoArgsConstructor
public class ShiftCreateForm {
    @NotNull(message = "Required code")
    @NotBlank(message = "Code cannot be blank!")
    @Size(max = 50, message = "Code must not exceed 50 characters")
    @Pattern(
            regexp = "^[a-zA-Z0-9_]+$",
            message = "Invalid format: only alphanumeric characters and underscores are allowed, without spaces."
    )
    private String code;

    @NotNull(message = "Required name")
    @NotBlank(message = "Name cannot be blank!")
    private String name;

    @NotNull(message = "Required start time")
    private LocalTime startTime;

    @NotNull(message = "Required end time")
    private LocalTime endTime;

    @NotNull(message = "Required duration hours")
    private BigDecimal durationHours;

    @NotNull(message = "Required shift type")
    private String shiftType;

    private Integer breakMinutes;

    @NotNull(message = "Required branch")
    private String branchId;

    private String colorCode;

    public static Shift toEntity(ShiftCreateForm form) {
        return Shift.builder()
                .code(form.getCode())
                .name(form.getName())
                .startTime(form.getStartTime())
                .endTime(form.getEndTime())
                .durationHours(form.getDurationHours())
                .shiftType(ShiftType.fromId(form.getShiftType()))
                .breakMinutes(form.getBreakMinutes() != null ? form.getBreakMinutes() : 0)
                .colorCode(form.getColorCode())
                .status(ActiveStatus.ACTIVE)
                .build();
    }
}
