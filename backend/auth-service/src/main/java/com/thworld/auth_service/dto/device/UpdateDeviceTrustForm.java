package com.thworld.auth_service.dto.device;

import jakarta.validation.constraints.NotNull;
import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class UpdateDeviceTrustForm {
    @NotNull(message = "Trạng thái tin cậy không được để trống")
    private Boolean isTrusted;
}
