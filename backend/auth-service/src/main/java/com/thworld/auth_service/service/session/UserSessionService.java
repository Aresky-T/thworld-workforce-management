package com.thworld.auth_service.service.session;

import com.thworld.auth_service.entity.User;
import com.thworld.auth_service.entity.UserSession;

import java.util.List;
import java.util.UUID;

public interface UserSessionService {
    /** Tạo phiên đăng nhập mới cho user */
    UserSession createSession(User user);

    /** Tìm phiên đăng nhập theo token */
    UserSession findSessionBySessionToken(String sessionToken);

    /** Tìm tất cả phiên đăng nhập theo user */
    List<UserSession> findAllSessionsByUserId(UUID userId);

    /** Kiểm tra tồn tại phiên đăng nhập theo token */
    boolean existsSessionBySessionToken(String sessionToken);

    /** Kiểm tra tồn tại phiên đăng nhập theo user & token */
    boolean existsSessionByUserIdAndSessionToken(UUID userId, String sessionToken);

    /** Tạo access token mới */
    String generateAccessToken(UserSession session);

    String generateAccessToken(UserSession session, User user);

    /** Revoke access token */
    String revokeAccessToken(UUID sessionId, String tokenId);

    /** Revoke theo sesion */
    void revokeSession(UserSession userSession);

    /** Revoke theo sessionId (logout một thiết bị) */
    void revokeSessionById(UUID sessionId);

    /** Revoke theo userId (logout tất cả thiết bị) */
    void revokeAllSessionsByUser(UUID userId);

    /** Tìm phiên đăng nhập cho access token chỉ định */
    UserSession findSessionByAccessTokenId(String accessTokenId);

    /** Tạo mới Access token cho phiên đăng nhập hiện tại */
    String refreshAccessToken(UserSession userSession);

    /** Thu hồi tất cả các phiên đang hoạt động */
    Integer revokeAllActiveSessions();
}
