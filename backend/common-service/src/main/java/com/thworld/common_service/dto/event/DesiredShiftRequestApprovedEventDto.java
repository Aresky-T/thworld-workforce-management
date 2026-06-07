package com.thworld.common_service.dto.event;

import lombok.Data;
import java.util.UUID;
import java.time.LocalDate;

@Data
public class DesiredShiftRequestApprovedEventDto {
    private UUID desiredShiftId;
    private UUID staffId;
    private UUID managerId;
    private LocalDate preferenceDate;
    private UUID shiftId;
    private String shiftName;
}
