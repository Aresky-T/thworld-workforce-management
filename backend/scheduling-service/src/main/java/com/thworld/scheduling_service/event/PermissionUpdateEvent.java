package com.thworld.scheduling_service.event;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.io.Serializable;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class PermissionUpdateEvent implements Serializable {
    private String serviceCode;
    private String action;
    private String timestamp;
}
