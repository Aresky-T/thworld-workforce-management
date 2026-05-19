package com.thworld.auth_service.security;

import jakarta.servlet.http.HttpServletRequest;
import lombok.RequiredArgsConstructor;
import org.apache.commons.codec.digest.DigestUtils;
import org.springframework.stereotype.Service;
import ua_parser.Client;
import ua_parser.Parser;

import java.time.Instant;

@Service
@RequiredArgsConstructor
public class DeviceContextParser {
    private final Parser uaParser;

    public DeviceContext parse(HttpServletRequest request) {
        String ua = request.getHeader("User-Agent");
        String rawIp = request.getHeader("X-Forwarded-For");
        String ip = rawIp != null ? rawIp.split(",")[0].trim() : request.getRemoteAddr();
        String deviceId = request.getHeader("X-Device-ID");
        String acceptLanguage = request.getHeader("Accept-Language");
        String platform = request.getHeader("X-Platform");
        String appVersion = request.getHeader("X-App-Version");

        Client client = uaParser.parse(ua); // Parse OS, Browser tự động

        String fingerprint = buildFingerprint(ip, ua, acceptLanguage);

        return DeviceContext.builder()
                .deviceId(deviceId)
                .ipAddress(ip)
                .userAgent(ua)
                .os(client.os.family)              // "iOS", "Android", "Windows"
                .osVersion(client.os.major)        // "17", "14"
                .browser(client.userAgent.family)  // "Chrome", "Safari"
                .appVersion(appVersion)
                .platform(platform)
                .language(acceptLanguage)
                .fingerprint(fingerprint)
                .timestamp(Instant.now())
                .build();
    }

    // Fingerprint = hash nhiều signal → nhận dạng device không cần cookie
    private String buildFingerprint(String ip, String ua, String lang) {
        String raw = String.join("|", ip, ua, lang);
        return DigestUtils.sha256Hex(raw);
    }
}
