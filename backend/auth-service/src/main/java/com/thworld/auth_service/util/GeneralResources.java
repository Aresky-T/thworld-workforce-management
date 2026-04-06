package com.thworld.auth_service.util;

import reactor.core.publisher.Mono;

import java.math.BigInteger;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.util.Map;

public class GeneralResources {

    public static String generateRefreshToken() {
        String rawToken = RandomUtils.randomSecure32BytesString();
        return getSHA256Hash(rawToken);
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

    public static Mono<String> getTokenFromAuthorizationHeader(String authHeader) {
        return Mono.just(authHeader.replace("Bearer ", ""));
    }

    public static void setValueToMap(Map<String, Object> map, String key, Object value) {
        if (key == null) {
            throw new IllegalArgumentException("[setValueToMap] key cannot be null");
        }
        if (value == null) return;
        map.put(key, value);
    }
}
