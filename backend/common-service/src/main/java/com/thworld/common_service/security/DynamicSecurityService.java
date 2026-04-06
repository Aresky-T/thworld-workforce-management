package com.thworld.common_service.security;

import com.thworld.common_service.entity.ApiConnection;
import com.thworld.common_service.entity.Group;
import com.thworld.common_service.entity.RoleApiPermission;
import com.thworld.common_service.repository.ApiConnectionRepository;
import com.thworld.common_service.repository.GroupRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.boot.context.event.ApplicationReadyEvent;
import org.springframework.context.event.EventListener;
import org.springframework.http.HttpMethod;
import org.springframework.security.web.servlet.util.matcher.PathPatternRequestMatcher;
import org.springframework.security.web.util.matcher.RequestMatcher;
import org.springframework.stereotype.Service;

import java.util.*;
import java.util.concurrent.ConcurrentHashMap;
import java.util.stream.Collectors;

/**
 * Dịch vụ quản lý các tài nguyên (API endpoints) và quyền truy cập động.
 * Tải cấu hình từ DB và lưu vào cache để kiểm tra quyền truy cập cho mỗi request.
 */
@Slf4j
@Service
@RequiredArgsConstructor
public class DynamicSecurityService {

    private final ApiConnectionRepository apiConnectionRepository;
    private final GroupRepository groupRepository;

    // Cache: Mapping RequestMatcher to a list of allowed roles (e.g., "ROLE_ADMIN", "ROLE_USER")
    private final Map<RequestMatcher, List<String>> permissionCache = new ConcurrentHashMap<>();

    @EventListener(ApplicationReadyEvent.class)
    public void init() {
        refreshPermissionCache();
    }

    public synchronized void refreshPermissionCache() {
        log.info("Refreshing dynamic security permission cache...");
        permissionCache.clear();

        // Lấy danh sách tất cả api
        List<ApiConnection> apiConnections = apiConnectionRepository.findAll();
        for (ApiConnection api : apiConnections) {
            String pattern = api.getEndpoint();
            String method = api.getMethod() != null ? api.getMethod().name() : null;

            // Khởi tạo RequestMatcher cho từng api
            RequestMatcher matcher;
            if (method != null) {
                matcher = PathPatternRequestMatcher.pathPattern(HttpMethod.valueOf(method), pattern);
            } else {
                matcher = PathPatternRequestMatcher.pathPattern(pattern);
            }

            // Lấy danh sách nhóm NSD được phép truy cập ứng với từng api
            List<String> allowedRoles = api.getRoleApiPermissions().stream()
                    .map(RoleApiPermission::getGroup)
                    .map(group -> "ROLE_" + group.getName().toUpperCase())
                    .distinct()
                    .collect(Collectors.toList());

            permissionCache.put(matcher, allowedRoles);
        }
        log.info("Loaded {} dynamic security rules", permissionCache.size());
    }

    public synchronized Map<RequestMatcher, List<String>> getPermissionCache() {
        return permissionCache;
    }

    public List<String> getAllowedRoles(jakarta.servlet.http.HttpServletRequest request) {
        for (Map.Entry<RequestMatcher, List<String>> entry : permissionCache.entrySet()) {
            if (entry.getKey().matches(request)) {
                return entry.getValue();
            }
        }
        return Collections.emptyList();
    }

    public boolean isFullAccessApiGroup(String role) {
        var group = groupRepository.findByCode(role).orElse(null);
        return group != null && group.getFullAccessApi();
    }
}
