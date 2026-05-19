package com.thworld.auth_service.service.auth;

import com.thworld.auth_service.dto.auth.LoginForm;
import com.thworld.auth_service.dto.auth.LoginResponse;

public interface AuthService {
    // Mono<String> handleSignup(SignupForm form);

    LoginResponse handleSignin(LoginForm form);

    void handleSignout(String sessionToken);

    String refreshAccessToken(String sessionToken);

    Boolean validateAccessToken(String token);

    // Mono<String> handleForgotPassword(String email);

    void resetAllUserSessions();
}
