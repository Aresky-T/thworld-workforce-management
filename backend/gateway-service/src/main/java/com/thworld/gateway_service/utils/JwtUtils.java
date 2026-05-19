package com.thworld.gateway_service.utils;

import com.thworld.gateway_service.config.JwtConfig;
import io.jsonwebtoken.*;
import io.jsonwebtoken.security.Keys;
import io.jsonwebtoken.security.SignatureException;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;

import javax.crypto.SecretKey;
import java.nio.charset.StandardCharsets;
import java.util.Date;
import java.util.Map;
import java.util.UUID;

public class JwtUtils {
    private static final Logger log = LoggerFactory.getLogger(JwtUtils.class);
    private Long expiration;
    private SecretKey key;

    /**
     * Private no-args constructor
     */
    private JwtUtils() {}

    /**
     * Private constructor to force use of the builder pattern.
     *
     * @param secret     Secret key used to sign JWT tokens
     * @param expiration Expiration time for JWT tokens in milliseconds
     */
    private JwtUtils(String secret, Long expiration) {
        this.expiration = expiration;
        this.key = getSigningKey(secret);
    }

    /**
     * Creates a new JwtUtils.Builder instance for building a JwtUtils object.
     *
     * @return a new JwtUtils builder instance
     */
    public static Builder builder() {
        return new Builder();
    }

    public String generateToken(String subject) {
        return getJwtBuilder().subject(subject).compact();
    }

    public String generateToken(Claims claims) {
        return getJwtBuilder().claims(claims).compact();
    }

    public String generateToken(Map<String, Object> props) {
        return getJwtBuilder().claims(props).compact();
    }

    public Claims getClaimsFromToken(String token) {
        return Jwts.parser().decryptWith(this.key)
                .build().parseSignedClaims(token).getPayload();
    }

    public String getSubjectFromToken(String token) {
        Claims claims = getClaimsFromToken(token);
        if (claims == null || claims.isEmpty()) {
            return null;
        }

        return claims.getSubject();
    }

    public Date getTokenExpiration(String token) {
        Claims claims = getClaimsFromToken(token);
        if (claims == null || claims.isEmpty()) {
            return null;
        }

        return claims.getExpiration();
    }

    public Boolean isValidToken(String token) {
        try {
            return getSubjectFromToken(token) != null && !isExpiredToken(token);
        } catch (SignatureException | MalformedJwtException e) {
            log.error("Invalid token: {}", e.getMessage());
        } catch (ExpiredJwtException e) {
            log.error("Expired JWT token: {}", e.getMessage());
        } catch (IllegalArgumentException e) {
            log.error("JWT Claims is empty: {}", e.getMessage());
        } catch (UnsupportedJwtException e) {
            log.error("JWT token is unsupported: {}", e.getMessage());
        } finally {
            log.info("validate success");
        }
        return false;
    }

    public Boolean isExpiredToken(String token) {
        Claims claims = getClaimsFromToken(token);
        return claims.getExpiration().before(new Date(System.currentTimeMillis()));
    }

    private SecretKey getSigningKey(String secret) {
        return Keys.hmacShaKeyFor(secret.getBytes(StandardCharsets.UTF_8));
    }

    private JwtBuilder getJwtBuilder() {
        String jti = UUID.randomUUID().toString();
        Date issuedAt = new Date(System.currentTimeMillis());
        Date expiration = new Date(issuedAt.getTime() + this.expiration);
        return Jwts.builder()
                .id(jti)
                .issuedAt(issuedAt)
                .expiration(expiration)
                .signWith(key, Jwts.SIG.HS512);
    }

    /**
     * Builder class for creating JwtUtils objects with a fluent interface.
     */
    public static class Builder {
        private String secret = JwtConfig.DEFAULT_SECRET;
        private Long expiration = JwtConfig.DEFAULT_EXPIRATION;

        /**
         * Sets the secret key used to sign JWT tokens.
         *
         * @param secret the secret key (default: development key)
         * @return this builder instance
         */
        public Builder withSecret(String secret) {
            this.secret = secret;
            return this;
        }

        /**
         * Sets the expiration time for JWT tokens in milliseconds.
         *
         * @param expiration the expiration time in milliseconds (default: 86400000L -
         *                   24 hours)
         * @return this builder instance
         */
        public Builder withExpiration(Long expiration) {
            this.expiration = expiration;
            return this;
        }

        /**
         * Builds and returns a new JwtUtils instance with the configured settings.
         *
         * @return a new JwtUtils instance with the configured settings
         */
        public JwtUtils build() {
            return new JwtUtils(secret, expiration);
        }
    }
}
