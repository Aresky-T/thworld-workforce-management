package com.thworld.auth_service.security;

import com.thworld.auth_service.enumerate.DeviceType;
import lombok.Builder;
import lombok.Data;

import java.time.Instant;

@Data
@Builder
public class DeviceContext {
    private final String deviceId;       // X-Device-ID header (hoặc fallback fingerprint)
    private final String deviceName;     // Tên hiển thị mặc định (VD: "Google Chrome on Linux")
    private final DeviceType deviceType; // DESKTOP, MOBILE, TABLET, UNKNOWN
    private final String ipAddress;      // X-Forwarded-For / RemoteAddr
    private final String userAgent;      // User-Agent
    private final String os;             // Parse từ Client Hints / UA
    private final String osVersion;
    private final String browser;
    private final String appVersion;     // X-App-Version
    private final String platform;       // ios/android/web
    private final String language;       // Accept-Language
    private final String fingerprint;    // SHA-256(ua | os | browser | language)
    private final Instant timestamp;

    @Override
    public String toString() {
        return "DeviceContext{" +
                "deviceId='" + deviceId + '\'' +
                ", deviceName='" + deviceName + '\'' +
                ", deviceType=" + deviceType +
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
