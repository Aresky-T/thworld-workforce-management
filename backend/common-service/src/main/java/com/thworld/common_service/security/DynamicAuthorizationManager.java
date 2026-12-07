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
import java.util.Map;
import java.util.Objects;
import java.util.function.Function;
import java.util.function.Supplier;
import java.util.stream.Collectors;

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
        Collection<CustomGrantedAuthority> userAuthorities = currentAuth
                .getAuthorities()
                .stream()
                .filter(a -> a instanceof CustomGrantedAuthority)
                .map(CustomGrantedAuthority.class::cast).toList();

        if (userAuthorities.isEmpty()) {
            return new AuthorizationDecision(false);
        }

        List<String> roles = userAuthorities.stream()
                .map(GrantedAuthority::getAuthority)
                .filter(Objects::nonNull)
                //.map(auth -> auth.replace("ROLE_", ""))
                .toList();

        SecurityUser securityUser = (SecurityUser) currentAuth.getPrincipal();
        if (securityUser == null) {
            return new AuthorizationDecision(false);
        }

        Map<String, CustomGrantedAuthority> grantedAuthorityMap = securityUser.getAuthorities().stream()
                .collect(Collectors.toMap(CustomGrantedAuthority::getAuthority, Function.identity()));

        boolean hasFullAccessApi = roles.stream().allMatch(role -> {
            if (!grantedAuthorityMap.containsKey(role)) {
                return false;
            }
            CustomGrantedAuthority grantedAuthority = grantedAuthorityMap.get(role);
            return grantedAuthority.getFullAccessApi();
        });
        if (hasFullAccessApi) {
            // Mặc định  là người dùng đã xác thực (bất kỳ người dùng nào đã xác thực đều có thể truy cập nếu không yêu cầu vai trò cụ thể)
            return new AuthorizationDecision(true);
        }

        // 3. Lấy danh sách quyền được phép truy cập ứng với từng api
        List<String> apiAllowedRoles = dynamicSecurityService.getAllowedRoles(context.getRequest());
        if (apiAllowedRoles.isEmpty()) {
            log.debug("No specific roles required for URI: {}. Defaulting to DENY.", context.getRequest().getRequestURI());
            return new AuthorizationDecision(false);
        }

        // 4. Kiểm tra quyền của người dùng có khớp với bất kỳ quyền nào được yêu cầu không
        // Quyền của người dùng được lấy từ JWT token
        boolean hasAccess = roles.stream().anyMatch(role ->
                apiAllowedRoles.getFirst().equals("ROLE_ANONYMOUS")
                        || apiAllowedRoles.getFirst().equals("PERMIT_ALL")
                        || apiAllowedRoles.getFirst().equals("ROLE_ALL_GROUP")
                        || apiAllowedRoles.contains(role));
        if (hasAccess) {
            log.info("Access GRANTED to user {} for URI: {}", currentAuth.getName(), context.getRequest().getRequestURI());
        } else {
            log.warn("Access DENIED to user {} for URI: {}. Required roles: {}, User roles: {}",
                    currentAuth.getName(), context.getRequest().getRequestURI(), apiAllowedRoles, roles);
        }

        return new AuthorizationDecision(hasAccess);
    }
}
