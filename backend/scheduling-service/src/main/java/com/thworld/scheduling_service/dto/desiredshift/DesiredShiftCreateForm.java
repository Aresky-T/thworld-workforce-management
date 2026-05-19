package com.thworld.scheduling_service.dto.desiredshift;

import jakarta.validation.constraints.NotNull;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDate;

@Data
@NoArgsConstructor
public class DesiredShiftCreateForm {

    /*@NotNull(message = "Required shiftId")
    private UUID shiftId;*/
    @NotNull(message = "Required shiftCode")
    private String shiftCode;

    @NotNull(message = "Required workDate")
    private LocalDate workDate;

    private String reason;
}
