package com.thworld.auth_service.util;

import java.security.SecureRandom;
import java.util.Base64;
import java.util.Random;

public class RandomUtils {
    public static long random(int a, int b) {
        if (a > b) {
            return Math.round(Math.random() * (a - b) + b);
        }

        return Math.round(Math.random() * (b - a) + a);
    }

    public static String randomString(int count) {
        String chars = "abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789";
        StringBuilder builder = new StringBuilder(count);
        Random random = new Random();
        for (int i = 0; i < count; i++) {
            char c = chars.charAt(random.nextInt(chars.length()));
            builder.append(c);
        }

        return builder.toString();
    }

    public static String randomSecure32BytesString() {
        SecureRandom random = new SecureRandom();
        byte[] bytes = new byte[32];
        random.nextBytes(bytes);
        return Base64.getUrlEncoder().withoutPadding().encodeToString(bytes);
    }

    private static final String UPPERCASE = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";
    private static final String LOWERCASE = "abcdefghijklmnopqrstuvwxyz";
    private static final String DIGITS = "0123456789";
    private static final String SPECIAL = "!@#$%^&*()";
    private static final String ALL_CHARS = UPPERCASE + LOWERCASE + DIGITS + SPECIAL;
    private static final SecureRandom SECURE_RANDOM = new SecureRandom();

    public static String generateSecurePassword() {
        java.util.List<Character> chars = new java.util.ArrayList<>();
        chars.add(UPPERCASE.charAt(SECURE_RANDOM.nextInt(UPPERCASE.length())));
        chars.add(LOWERCASE.charAt(SECURE_RANDOM.nextInt(LOWERCASE.length())));
        chars.add(DIGITS.charAt(SECURE_RANDOM.nextInt(DIGITS.length())));
        chars.add(SPECIAL.charAt(SECURE_RANDOM.nextInt(SPECIAL.length())));

        for (int i = 0; i < 8; i++) {
            chars.add(ALL_CHARS.charAt(SECURE_RANDOM.nextInt(ALL_CHARS.length())));
        }

        java.util.Collections.shuffle(chars, SECURE_RANDOM);

        StringBuilder sb = new StringBuilder();
        for (char c : chars) {
            sb.append(c);
        }
        return sb.toString();
    }
}
