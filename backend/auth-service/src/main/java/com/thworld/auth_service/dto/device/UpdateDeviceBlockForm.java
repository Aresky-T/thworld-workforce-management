package com.thworld.auth_service.dto.device;

import jakarta.validation.constraints.NotNull;
import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class UpdateDeviceBlockForm {
    @NotNull(message = "Trạng thái khóa thiết bị không được để trống")
    private Boolean isBlocked;
}
