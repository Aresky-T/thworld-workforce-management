package com.thworld.common_service.security;

public class SecurityResources {
    public static final String UPPERCASE = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";
    public static final String LOWERCASE = "abcdefghijklmnopqrstuvwxyz";
    public static final String DIGITS = "0123456789";
    public static final String SPECIAL = "!@#$%^&*()";
    public static final String ALL_CHARS = UPPERCASE + LOWERCASE + DIGITS + SPECIAL;
    public static final java.security.SecureRandom RANDOM = new java.security.SecureRandom();

    public static String generateRandomPassword() {
        java.util.List<Character> chars = new java.util.ArrayList<>();
        chars.add(UPPERCASE.charAt(RANDOM.nextInt(UPPERCASE.length())));
        chars.add(LOWERCASE.charAt(RANDOM.nextInt(LOWERCASE.length())));
        chars.add(DIGITS.charAt(RANDOM.nextInt(DIGITS.length())));
        chars.add(SPECIAL.charAt(RANDOM.nextInt(SPECIAL.length())));

        for (int i = 0; i < 8; i++) {
            chars.add(ALL_CHARS.charAt(RANDOM.nextInt(ALL_CHARS.length())));
        }

        java.util.Collections.shuffle(chars, RANDOM);

        StringBuilder sb = new StringBuilder();
        for (char c : chars) {
            sb.append(c);
        }
        return sb.toString();
    }
}
