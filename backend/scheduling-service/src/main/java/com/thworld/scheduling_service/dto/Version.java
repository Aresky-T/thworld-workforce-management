package com.thworld.scheduling_service.dto;

import lombok.Data;

@Data
public class Version<T> {
    private T version;
}
