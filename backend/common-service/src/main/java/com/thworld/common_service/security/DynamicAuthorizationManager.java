package com.thworld.common_service.security;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.security.authorization.AuthorizationDecision;
import org.springframework.security.authorization.AuthorizationManager;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.GrantedAuthority;
import org.springframework.security.web.access.intercept.RequestAuthorizationContext;
import org.springframework.stereotype.Component;

import java.util.Collection;
import java.util.List;
import java.util.Objects;
import java.util.function.Supplier;
import java.util.stream.Stream;

/**
 * Trình quản lý phân quyền động cho các request HTTP.
 * Kiểm tra quyền của người dùng hiện tại đối với endpoint yêu cầu dựa trên quy tắc trong DB.
 */
@Slf4j
@Component
@RequiredArgsConstructor
public class DynamicAuthorizationManager implements AuthorizationManager<RequestAuthorizationContext> {

    private final DynamicSecurityService dynamicSecurityService;

    @Override
    public AuthorizationDecision authorize(Supplier<? extends Authentication> authentication, RequestAuthorizationContext context) {
        // 1. Lấy thông tin xác thực hiện tại (từ JWT/Session)
        Authentication currentAuth = authentication.get();
        if (currentAuth == null || !currentAuth.isAuthenticated()) {
            return new AuthorizationDecision(false);
        }

        // 2. Nếu user group đã xác thực có toàn quyền truy cập tất cả các api trong hệ thống
        // thì không cần kiểm tra group có thuộc danh sách quyền được phép truy cập api hiện tại nữa
        Collection<? extends GrantedAuthority> userAuthorities = currentAuth.getAuthorities();

        if (userAuthorities.isEmpty()) {
            return new AuthorizationDecision(false);
        }

        List<String> roles = userAuthorities.stream()
                .map(GrantedAuthority::getAuthority)
                .filter(Objects::nonNull)
                .map(auth -> auth.replace("ROLE_", ""))
                .toList();

        boolean hasFullAccessApi = roles.stream().allMatch(dynamicSecurityService::isFullAccessApiGroup);
        if (hasFullAccessApi) {
            // Mặc định  là người dùng đã xác thực (bất kỳ người dùng nào đã xác thực đều có thể truy cập nếu không yêu cầu vai trò cụ thể)
            return new AuthorizationDecision(true);
        }

        // 3. Lấy danh sách quyền được phép truy cập ứng với từng api
        List<String> requiredRoles = dynamicSecurityService.getAllowedRoles(context.getRequest());

        // 4. Kiểm tra quyền của người dùng có khớp với bất kỳ quyền nào được yêu cầu không
        // Quyền của người dùng được lấy từ JWT token
        boolean hasAccess = roles.stream().anyMatch(requiredRoles::contains);

        return new AuthorizationDecision(hasAccess);
    }
}
