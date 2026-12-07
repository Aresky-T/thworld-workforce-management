package com.thworld.scheduling_service.idempotency.model;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.util.Map;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class IdempotencyRecord {
    public enum Status {
        PROCESSING, COMPLETED, FAILED
    }

    private Status status;
    private String requestHash;
    private long createdAt;

    // Lưu khi thành công (COMPLETED)
    private int statusCode;
    private Map<String, String> headers;
    private String responseBodyJson;
}
