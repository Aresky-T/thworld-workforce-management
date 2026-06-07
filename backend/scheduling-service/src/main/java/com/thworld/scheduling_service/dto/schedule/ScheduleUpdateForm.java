package com.thworld.scheduling_service.dto.schedule;

import jakarta.validation.constraints.NotNull;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.util.List;

@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class ScheduleUpdateForm {
    @NotNull
    private List<ScheduleAssignmentUpdateForm> assignments;
}
