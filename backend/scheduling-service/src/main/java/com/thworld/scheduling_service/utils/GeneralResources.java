package com.thworld.scheduling_service.utils;

import jakarta.servlet.http.HttpServletRequest;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.http.HttpHeaders;

import java.math.BigInteger;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.util.*;

public class GeneralResources {
    public static final String BEARER_PREFIX = "Bearer ";
    private static final Logger log = LoggerFactory.getLogger(GeneralResources.class);

    public static String generateRefreshToken() {
        String rawToken = RandomUtils.randomSecure32BytesString();
        return getSHA256Hash(rawToken);
    }

    public static List<java.util.UUID> convertToUuidList(List<String> ids) {
        if (ids == null || ids.isEmpty()) return Collections.emptyList();
        return ids.stream()
                .map(GeneralResources::convertStringToUUID)
                .filter(Objects::nonNull)
                .toList();
    }

    public static java.util.UUID convertStringToUUID(String id) {
        try {
            return java.util.UUID.fromString(id);
        } catch (IllegalArgumentException e) {
            log.error("Invalid UUID value: {}", id);
            return null;
        }
    }

    public static String getSHA256Hash(String input) {
        try {
            // Get a MessageDigest instance for SHA-256
            MessageDigest md = MessageDigest.getInstance("SHA-256");

            // Compute the message digest (hash) of the input bytes
            byte[] hashBytes = md.digest(input.getBytes(StandardCharsets.UTF_8));

            // Convert the byte array into a hexadecimal string
            BigInteger number = new BigInteger(1, hashBytes);
            StringBuilder hexString = new StringBuilder(number.toString(16));

            // Pad with leading zeros to ensure a 64-character (256-bit) hex string
            while (hexString.length() < 64) {
                hexString.insert(0, '0');
            }

            return hexString.toString();
        } catch (NoSuchAlgorithmException e) {
            // Handle the exception appropriately in your application
            throw new RuntimeException("SHA-256 algorithm not available", e);
        }
    }

    public static String getTokenFromRequest(HttpServletRequest request) {
        String authHeader = request.getHeader(HttpHeaders.AUTHORIZATION);
        if (authHeader != null && authHeader.startsWith(BEARER_PREFIX)) {
            return authHeader.replace(BEARER_PREFIX, "");
        }
        return null;
    }

    public static String getTokenFromAuthorizationHeader(String authHeader) {
        return authHeader == null ? null : authHeader.replace(BEARER_PREFIX, "");
    }

    public static void setValueToMap(Map<String, Object> map, String key, Object value) {
        if (key == null) {
            throw new IllegalArgumentException("[setValueToMap] key cannot be null");
        }
        if (value == null) return;
        map.put(key, value);
    }

    public static boolean isNullOrEmpty(String string) {
        return string == null || string.isEmpty();
    }

    public static boolean isNullOrEmpty(Collection<?> collection) {
        return collection == null || collection.isEmpty();
    }
}
