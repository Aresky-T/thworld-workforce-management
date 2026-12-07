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
    public static final AuthException ACCOUNT_NOT_FOUND = AuthException.of(ExceptionNotification.ACCOUNT_NOT_EXISTS);
    public static final AuthException INVALID_EMAIL = AuthException.of(ExceptionNotification.INVALID_EMAIL);
    public static final AuthException INVALID_PASSWORD = AuthException.of(ExceptionNotification.INVALID_PASSWORD);
    public static final AuthException FAILED_TO_CONNECT_ACCOUNT_SERVICE = AuthException.of("Lỗi kết nối tới dịch vụ tài khoản");
    public static final AuthException ACCOUNT_IS_BLOCKED = AuthException.of(ExceptionNotification.ACCOUNT_HAS_LOCKED);

    public static final AuthException LOCKED_5_MINUTES = AuthException.of("Nhập sai mật khẩu quá nhiều lần. Tài khoản của bạn bị khóa trong 5 phút.");
    public static final AuthException LOCKED_30_MINUTES = AuthException.of("Nhập sai mật khẩu quá nhiều lần. Tài khoản của bạn bị khóa trong 30 phút.");
    public static final AuthException LOCKED_24_HOURS = AuthException.of("Nhập sai mật khẩu quá nhiều lần. Tài khoản của bạn bị khóa trong 24 giờ. Vui lòng liên hệ quản trị viên.");

    private String message;
    private HttpStatus status;
    private String code;

    private AuthException(String message) {
        super(message);
        this.message = message;
    }

    private AuthException(String message, HttpStatus status, String code) {
        super(message);
        this.code = code;
        this.message = message;
        this.status = status;
    }
    
    public static AuthException of(String message) {
        return new AuthException(message);
    }

    public static AuthException of(String message, HttpStatus status, String code) {
        return new AuthException(message, status, code);
    }
}
