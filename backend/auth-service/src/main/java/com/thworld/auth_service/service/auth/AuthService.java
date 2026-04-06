package com.thworld.auth_service.service.auth;

import com.thworld.auth_service.dto.LoginForm;
import com.thworld.auth_service.dto.LoginResponse;
import com.thworld.auth_service.dto.SignupForm;
import reactor.core.publisher.Mono;

public interface AuthService {
    // Mono<String> handleSignup(SignupForm form);

    Mono<LoginResponse> handleSignin(LoginForm form);

    Mono<Void> handleSignout(String sessionToken);

    Mono<String> refreshAccessToken(String sessionToken);

    Mono<Boolean> validateAccessToken(String token);

    // Mono<String> handleForgotPassword(String email);

    Mono<Void> resetAllUserSessions();
}
