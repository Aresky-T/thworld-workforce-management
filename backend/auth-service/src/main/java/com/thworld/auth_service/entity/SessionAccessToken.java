package com.thworld.auth_service.entity;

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
@Table("session_access_token")
public class SessionAccessToken {

    @Id
    @Column("id")
    private UUID id;

    @Column("session_id")
    private UUID sessionId;

    @Column("token_id")
    private String tokenId;

    @Column("is_revoked")
    private Boolean isRevoked;

    @Column("expires_at")
    private LocalDateTime expiresAt;

    @Column("revoked_at")
    private LocalDateTime revokedAt;

    @Column("created_at")
    private LocalDateTime createdAt;
}
