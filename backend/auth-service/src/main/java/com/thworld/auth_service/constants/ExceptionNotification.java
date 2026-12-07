package com.thworld.auth_service.constants;

public class ExceptionNotification {
    public static final String ACCOUNT_ALREADY_EXISTS = "Tài khoản đã tồn tại!";
    public static final String ACCOUNT_NOT_EXISTS = "Tài khoản không tồn tại!";
    public static final String ACCOUNT_HAS_LOCKED = "Tài khoản của bạn đã bị khóa!";
    public static final String ACCOUNT_HAS_ACTIVATED = "Tài khoản của bạn đã được kích hoạt!";

    public static final String BAD_CREDENTIALS = "Thông tin xác thực không hợp lệ!";

    public static final String INVALID_AUTH_ID = "ID không hợp lệ!";
    public static final String INVALID_EMAIL = "Địa chỉ email không hợp lệ!";
    public static final String INVALID_USERNAME = "Tên người dùng không hợp lệ!";
    public static final String INVALID_PASSWORD = "Mật khẩu không chính xác, vui lòng thử lại!";
    public static final String INVALID_CURRENT_PASSWORD = "Bạn đã nhập sai mật khẩu hiện tại, vui lòng thử lại!";

    public static final String NOT_MATCH_NEW_PASSWORD_AND_CONFIRM_PASSWORD = "Mật khẩu xác nhận không trùng khớp với mật khẩu mới!";

    public static final String USERNAME_ALREADY_EXISTS = "Tên người dùng này đã tồn tại!";
    public static final String EMAIL_ALREADY_EXISTS = "Địa chỉ  email này đã tồn tại!";

    public static final String SESSION_HAS_EXPIRED = "Phiên làm việc đã hết hạn, mời đăng nhập lại!";

    public static final String REQUIRED_AUTH_INFO = "Yêu cầu thông tin tài khoản!";
    public static final String USERNAME_REQUIRED = "Tên người dùng không được để trống!";
    public static final String PASSWORD_TOO_SHORT = "Mật khẩu phải dài tối thiểu 8 ký tự!";
    public static final String INVALID_CREDENTIALS = "Tài khoản hoặc mật khẩu không hợp lệ!";
    public static final String SIGNIN_TIMEOUT = "Hết thời gian đăng nhập!";
    public static final String SIGNIN_FAILED = "Đăng nhập thất bại, vui lòng thử lại!";
    public static final String INVALID_TOKEN = "Token không hợp lệ!";
    public static final String NON_ID_ACCESS_TOKEN = "Access token không có ID!";
    public static final String REVOKED_ACCESS_TOKEN = "Access token này đã bị thu hồi!";
    public static final String USER_SESSION_ALREADY_EXISTS = "Đã tồn tại phiên đăng nhập khác, vui lòng đăng xuất hoặc thử lại lần sau!";
    public static final String INVALID_SESSION_ID = "Invalid Session ID!";
}
