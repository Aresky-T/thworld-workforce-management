package com.thworld.auth_service.entity;

import com.thworld.auth_service.enumerate.ActiveStatus;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;
import org.springframework.data.annotation.Id;
import org.springframework.data.relational.core.mapping.Column;
import org.springframework.data.relational.core.mapping.Table;

import java.time.LocalDateTime;
import java.util.UUID;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
@Table(name = "user_session")
public class UserSession {

    @Id
    @Column("id")
    private UUID id;

    @Column("user_id")
    private UUID userId;

    @Column("role")
    private String role;

    @Column("login_at")
    private LocalDateTime loginAt;

    @Column("session_token")
    private String sessionToken;

    @Column("expires_at")
    private LocalDateTime expireAt;

    @Column("active_status")
    private ActiveStatus activeStatus;

    @Column("last_used_at")
    private LocalDateTime lastUsedAt;

    @Column("ip_address")
    private String ipAddress;

    @Column("user_agent")
    private String userAgent;

    @Column("created_at")
    private LocalDateTime createdAt;

    @Column("last_modified_at")
    private LocalDateTime lastModifiedAt;
}
