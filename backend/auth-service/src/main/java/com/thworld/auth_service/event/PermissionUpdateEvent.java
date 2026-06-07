package com.thworld.auth_service.event;

import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.io.Serializable;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class PermissionUpdateEvent implements Serializable {
    private String serviceCode; // Có thể dùng để chỉ định chỉ refresh cụ thể service nào, hoặc "ALL"
    private String action;      // "REFRESH_ALL", "REFRESH_SINGLE_API"
    private String timestamp;
}
