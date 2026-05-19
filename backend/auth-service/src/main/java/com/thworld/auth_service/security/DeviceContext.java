package com.thworld.auth_service.security;

import lombok.Builder;
import lombok.Data;

import java.time.Instant;

@Data
@Builder
public class DeviceContext {
    private final String deviceId;       // X-Device-ID header
    private final String ipAddress;      // X-Forwarded-For
    private final String userAgent;      // User-Agent
    private final String os;             // Parse từ UA
    private final String osVersion;
    private final String browser;
    private final String appVersion;     // X-App-Version
    private final String platform;       // ios/android/web
    private final String language;       // Accept-Language
    private final String fingerprint;    // Hash của các fields trên
    private final Instant timestamp;

    @Override
    public String toString() {
        return "DeviceContext{" +
                "deviceId='" + deviceId + '\'' +
                ", ipAddress='" + ipAddress + '\'' +
                ", userAgent='" + userAgent + '\'' +
                ", os='" + os + '\'' +
                ", osVersion='" + osVersion + '\'' +
                ", browser='" + browser + '\'' +
                ", appVersion='" + appVersion + '\'' +
                ", platform='" + platform + '\'' +
                ", language='" + language + '\'' +
                ", fingerprint='" + fingerprint + '\'' +
                ", timestamp=" + timestamp +
                '}';
    }
}
