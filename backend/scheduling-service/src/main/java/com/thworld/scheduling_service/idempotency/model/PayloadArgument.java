package com.thworld.scheduling_service.idempotency.model;

public record PayloadArgument(int index, String type, Object value) {
}
