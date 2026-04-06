package com.thworld.auth_service.service.session;

import com.thworld.auth_service.entity.UserSession;
import com.thworld.common_service.proto.user.v1.User;
import reactor.core.publisher.Flux;
import reactor.core.publisher.Mono;

import java.util.UUID;

public interface UserSessionService {
    /** Tạo phiên đăng nhập mới cho user */
    Mono<UserSession> createSession(UUID userId, String username, String email, String role);

    /** Tìm phiên đăng nhập theo token */
    Mono<UserSession> findSessionBySessionToken(String sessionToken);

    /** Tìm tất cả phiên đăng nhập theo user */
    Flux<UserSession> findAllSessionsByUserId(UUID userId);

    /** Kiểm tra tồn tại phiên đăng nhập theo token */
    Mono<Boolean> existsSessionBySessionToken(String sessionToken);

    /** Kiểm tra tồn tại phiên đăng nhập theo user & token */
    Mono<Boolean> existsSessionByUserIdAndSessionToken(UUID userId, String sessionToken);

    /** Tạo access token mới */
    Mono<String> generateAccessToken(UserSession session);

    Mono<String> generateAccessToken(UserSession session, User user);

    /** Revoke access token */
    Mono<String> revokeAccessToken(UUID sessionId, String tokenId);

    /** Revoke theo sesion */
    Mono<Void> revokeSession(UserSession userSession);

    /** Revoke theo sessionId (logout một thiết bị) */
    Mono<Void> revokeSessionById(UUID sessionId);

    /** Revoke theo userId (logout tất cả thiết bị) */
    Mono<Void> revokeAllSessionsByUser(UUID userId);

    /** Tìm phiên đăng nhập cho access token chỉ định */
    Mono<UserSession> findSessionByAccessTokenId(String accessTokenId);

    /** Tạo mới Access token cho phiên đăng nhập hiện tại */
    Mono<String> refreshAccessToken(UserSession userSession);
}
