package com.thworld.scheduling_service.idempotency.annotation;

import java.lang.annotation.ElementType;
import java.lang.annotation.Retention;
import java.lang.annotation.RetentionPolicy;
import java.lang.annotation.Target;
import java.util.concurrent.TimeUnit;

@Target(ElementType.METHOD)
@Retention(RetentionPolicy.RUNTIME)
public @interface Idempotent {
    /**
     * Thời gian sống của Idempotency Key trên Redis (TTL)
     */
    long timeout() default 24;

    /**
     * Đơn vị thời gian (mặc định là giờ)
     */
    TimeUnit timeUnit() default TimeUnit.HOURS;

    /**
     * Thời gian giữ khóa xử lý (In-Progress / Lock TTL) tính bằng giây.
     * Mặc định là 120 giây (2 phút). Nếu server bị crash khi đang xử lý, khóa sẽ tự giải phóng.
     */
    long lockTimeoutSeconds() default 120;
    /**
     * Có kiểm tra tính toàn vẹn payload (SHA-256 Request Body Hash) hay không.
     * Mặc định là true: Chặn client gửi cùng Idempotency-Key nhưng đổi dữ liệu body.
     */
    boolean checkPayloadHash() default true;
    /**
     * <ul>
     *     Chiến lược xử lý khi Redis gặp sự cố kết nối.
     *     <li>true (Fail-Open): Bỏ qua kiểm tra Idempotency, cho request chạy bình thường để giữ tính sẵn sàng.</li>
     *     <li>false (Fail-Close): Chặn request và trả về lỗi 503 Service Unavailable.</li>
     * </ul>
     */
    boolean failOpen() default true;
}
