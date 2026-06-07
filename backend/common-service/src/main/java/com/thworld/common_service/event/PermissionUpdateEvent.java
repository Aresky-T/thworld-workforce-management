package com.thworld.common_service.event;

import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.io.Serializable;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class PermissionUpdateEvent implements Serializable {
    private String serviceCode;
    private String action;
    private String timestamp;
}
