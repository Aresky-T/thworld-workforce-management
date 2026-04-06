package com.thworld.auth_service.exception;

import com.thworld.auth_service.constants.ExceptionNotification;
import lombok.Data;
import lombok.EqualsAndHashCode;
import lombok.NoArgsConstructor;
import org.springframework.http.HttpStatus;

@Data
@EqualsAndHashCode(callSuper = true)
@NoArgsConstructor
public class AuthException extends RuntimeException {
    public static final AuthException ACCOUNT_NOT_FOUND = new AuthException(ExceptionNotification.ACCOUNT_NOT_EXISTS);
    public static final AuthException INVALID_EMAIL = new AuthException(ExceptionNotification.INVALID_EMAIL);
    public static final AuthException INVALID_PASSWORD = new AuthException(ExceptionNotification.INVALID_PASSWORD);
    public static final AuthException FAILED_TO_CONNECT_ACCOUNT_SERVICE = new AuthException("Lỗi kết nối tới dịch vụ tài khoản");
    public static final AuthException ACCOUNT_IS_BLOCKED = new AuthException(ExceptionNotification.ACCOUNT_HAS_LOCKED);

    private String message;
    private HttpStatus status;
    private String code;

    public AuthException(String message) {
        super(message);
        this.message = message;
    }

    public AuthException(String message, HttpStatus status, String code) {
        super(message);
        this.code = code;
        this.message = message;
        this.status = status;
    }
}
