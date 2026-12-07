package com.thworld.auth_service.dto.device;

import com.thworld.auth_service.enumerate.DeviceType;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDateTime;
import java.util.UUID;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class UserDeviceResponse {
    private UUID id;
    private UUID userId;
    private String deviceId;
    private String deviceName;
    private Boolean isCustomName;
    private DeviceType deviceType;
    private String browser;
    private String os;
    private String lastIp;
    private Boolean isTrusted;
    private Boolean isBlocked;
    private LocalDateTime firstLoginAt;
    private LocalDateTime lastActiveAt;
    private Boolean isCurrentDevice;
    private Boolean hasActiveSession;
}
