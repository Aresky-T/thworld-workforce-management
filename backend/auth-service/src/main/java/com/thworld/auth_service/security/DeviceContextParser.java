package com.thworld.auth_service.security;

import com.thworld.auth_service.enumerate.DeviceType;
import jakarta.servlet.http.HttpServletRequest;
import lombok.RequiredArgsConstructor;
import org.apache.commons.codec.digest.DigestUtils;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.util.StringUtils;
import org.springframework.web.context.request.RequestAttributes;
import org.springframework.web.context.request.RequestContextHolder;
import org.springframework.web.context.request.ServletRequestAttributes;
import ua_parser.Client;
import ua_parser.Parser;

import java.time.Instant;
import java.util.Locale;
import java.util.Objects;

@Service
@RequiredArgsConstructor
public class DeviceContextParser {
    public static final String DEVICE_CONTEXT_ATTR = "deviceContext";
    private static final int MAX_UA_PARSE_LENGTH = 512;

    private final Parser uaParser;

    @Value("${auth.security.trust-forwarded-headers:false}")
    private boolean trustForwardedHeaders;

    public DeviceContext parse(HttpServletRequest request) {
        if (request == null) {
            return defaultContext();
        }

        String rawUa = request.getHeader("User-Agent");
        String ua = (rawUa != null && rawUa.length() > MAX_UA_PARSE_LENGTH)
                ? rawUa.substring(0, MAX_UA_PARSE_LENGTH)
                : rawUa;

        String rawIp = trustForwardedHeaders ? request.getHeader("X-Forwarded-For") : null;
        String ip = resolveClientIp(rawIp, request.getRemoteAddr());
        String rawDeviceId = request.getHeader("X-Device-ID");
        String acceptLanguage = request.getHeader("Accept-Language");
        String platform = request.getHeader("X-Platform");
        String appVersion = request.getHeader("X-App-Version");

        String secChUa = request.getHeader("Sec-CH-UA");
        String secChUaPlatform = request.getHeader("Sec-CH-UA-Platform");
        String secChUaMobile = request.getHeader("Sec-CH-UA-Mobile");

        Client client = StringUtils.hasText(ua) ? uaParser.parse(ua) : null;

        String os = resolveOs(secChUaPlatform, client);
        String osVersion = client != null && client.os != null ? client.os.major : null;
        String browser = resolveBrowser(secChUa, client);
        DeviceType deviceType = resolveDeviceType(secChUaMobile, ua, os, platform);
        String deviceName = buildDefaultDeviceName(browser, os);

        String fingerprint = buildFingerprint(ua, os, browser, acceptLanguage);
        String effectiveDeviceId = (StringUtils.hasText(rawDeviceId) && rawDeviceId.trim().length() <= 100)
                ? rawDeviceId.trim()
                : fingerprint;

        return DeviceContext.builder()
                .deviceId(effectiveDeviceId)
                .deviceName(deviceName)
                .deviceType(deviceType)
                .ipAddress(ip)
                .userAgent(ua)
                .os(os)
                .osVersion(osVersion)
                .browser(browser)
                .appVersion(appVersion)
                .platform(platform)
                .language(acceptLanguage)
                .fingerprint(fingerprint)
                .timestamp(Instant.now())
                .build();
    }

    public DeviceContext resolveCurrentContext() {
        RequestAttributes attributes = RequestContextHolder.getRequestAttributes();
        if (attributes instanceof ServletRequestAttributes servletAttributes) {
            HttpServletRequest request = servletAttributes.getRequest();
            Object existing = request.getAttribute(DEVICE_CONTEXT_ATTR);
            if (existing instanceof DeviceContext context) {
                return context;
            }
            DeviceContext parsed = parse(request);
            request.setAttribute(DEVICE_CONTEXT_ATTR, parsed);
            return parsed;
        }
        return defaultContext();
    }

    private String resolveClientIp(String rawForwardedFor, String remoteAddr) {
        if (StringUtils.hasText(rawForwardedFor)) {
            String[] parts = rawForwardedFor.split(",");
            for (int i = parts.length - 1; i >= 0; i--) {
                String candidate = parts[i].trim();
                if (StringUtils.hasText(candidate)) {
                    return candidate;
                }
            }
        }
        return remoteAddr;
    }

    private String resolveOs(String secChUaPlatform, Client client) {
        if (StringUtils.hasText(secChUaPlatform)) {
            String cleaned = secChUaPlatform.replace("\"", "").trim();
            if (StringUtils.hasText(cleaned) && !"Unknown".equalsIgnoreCase(cleaned)) {
                return cleaned;
            }
        }
        if (client != null && client.os != null && StringUtils.hasText(client.os.family)) {
            return client.os.family;
        }
        return "Unknown OS";
    }

    private String resolveBrowser(String secChUa, Client client) {
        if (StringUtils.hasText(secChUa)) {
            String lower = secChUa.toLowerCase(Locale.ROOT);
            if (lower.contains("microsoft edge") || lower.contains("edg")) {
                return "Microsoft Edge";
            }
            if (lower.contains("opera") || lower.contains("opr")) {
                return "Opera";
            }
            if (lower.contains("brave")) {
                return "Brave";
            }
            if (lower.contains("google chrome")) {
                return "Google Chrome";
            }
        }
        if (client != null && client.userAgent != null && StringUtils.hasText(client.userAgent.family)) {
            String family = client.userAgent.family;
            if ("Edge".equalsIgnoreCase(family) || "Edge Mobile".equalsIgnoreCase(family)) {
                return "Microsoft Edge";
            }
            if ("Chrome".equalsIgnoreCase(family)) {
                return "Google Chrome";
            }
            return family;
        }
        return "Unknown Browser";
    }

    private DeviceType resolveDeviceType(String secChUaMobile, String ua, String os, String platform) {
        String uaLower = ua != null ? ua.toLowerCase(Locale.ROOT) : "";
        if (uaLower.contains("ipad") || uaLower.contains("tablet") || (uaLower.contains("android") && !uaLower.contains("mobile"))) {
            return DeviceType.TABLET;
        }
        if ("?1".equals(secChUaMobile)) {
            return DeviceType.MOBILE;
        }
        if ("?0".equals(secChUaMobile)) {
            return DeviceType.DESKTOP;
        }
        if (StringUtils.hasText(platform)) {
            String p = platform.toLowerCase(Locale.ROOT);
            if (p.contains("ios") || p.contains("android") || p.contains("mobile")) {
                return DeviceType.MOBILE;
            }
        }
        if (uaLower.contains("iphone") || uaLower.contains("ipod") || uaLower.contains("mobile") || uaLower.contains("android")) {
            return DeviceType.MOBILE;
        }
        String osLower = os != null ? os.toLowerCase(Locale.ROOT) : "";
        if (osLower.contains("windows") || osLower.contains("mac") || osLower.contains("linux") || osLower.contains("ubuntu")) {
            return DeviceType.DESKTOP;
        }
        return DeviceType.UNKNOWN;
    }

    private String buildDefaultDeviceName(String browser, String os) {
        String b = StringUtils.hasText(browser) ? browser : "Unknown Browser";
        String o = StringUtils.hasText(os) ? os : "Unknown OS";
        return b + " on " + o;
    }

    // Fingerprint = hash của UA, OS, Browser, Language (không gồm IP để tránh đổi mạng tạo device rác)
    private String buildFingerprint(String ua, String os, String browser, String lang) {
        String raw = String.join("|",
                Objects.toString(ua, ""),
                Objects.toString(os, ""),
                Objects.toString(browser, ""),
                Objects.toString(lang, "")
        );
        return DigestUtils.sha256Hex(raw);
    }

    private DeviceContext defaultContext() {
        String fallbackFp = DigestUtils.sha256Hex("unknown-device");
        return DeviceContext.builder()
                .deviceId(fallbackFp)
                .deviceName("Unknown Browser on Unknown OS")
                .deviceType(DeviceType.UNKNOWN)
                .os("Unknown OS")
                .browser("Unknown Browser")
                .fingerprint(fallbackFp)
                .timestamp(Instant.now())
                .build();
    }
}
