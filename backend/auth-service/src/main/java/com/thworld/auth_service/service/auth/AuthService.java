package com.thworld.auth_service.service.auth;

import com.thworld.auth_service.dto.auth.LoginForm;
import com.thworld.auth_service.dto.auth.LoginResponse;

public interface AuthService {
    // Mono<String> handleSignup(SignupForm form);

    LoginResponse handleSignin(LoginForm form);

    LoginResponse handleFirstLoginChangePassword(String firstLoginToken, String username, String newPassword, String confirmPassword);

    void handleChangePassword(String username, String currentPassword, String newPassword, String confirmPassword);

    void handleSignout(String sessionToken);

    LoginResponse refreshAccessToken(String sessionToken);

    Boolean validateAccessToken(String token);

    LoginResponse handleSelectRole(String sessionToken, String role);

    LoginResponse checkSession(String sessionToken);

    void handleForgotPassword(String email);

    void handleResetPassword(String token, String newPassword, String confirmPassword);

    void resetAllUserSessions();
}
