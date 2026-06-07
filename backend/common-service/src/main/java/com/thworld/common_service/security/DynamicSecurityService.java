package com.thworld.common_service.security;

import com.thworld.common_service.service.apiconnection.ApiConnectionGrpcService;
import com.thworld.common_service.service.group.GroupGrpcService;
import com.thworld.grpc.entity.v1.ApiConnection;
import com.thworld.grpc.enumerate.ApiMethod;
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
    private static final String SERVICE = "COMMON_SERVICE";
    private final ApiConnectionGrpcService apiConnectionGrpcService;
    private final GroupGrpcService groupGrpcService;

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
        List<ApiConnection> apiConnections = apiConnectionGrpcService.getAllByService(SERVICE);
        for (ApiConnection api : apiConnections) {
            String pattern = api.getEndpoint();
            String method = api.hasMethod() ? api.getMethod().getValue().name() : "NULL";
            try {
                // Khởi tạo RequestMatcher cho từng api
                RequestMatcher matcher;
                if (api.hasMethod()) {
                    ApiMethod apiMethod = api.getMethod().getValue();
                    matcher = PathPatternRequestMatcher.withDefaults().matcher(HttpMethod.valueOf(apiMethod.name()), pattern);
                } else {
                    matcher = PathPatternRequestMatcher.withDefaults().matcher(pattern);
                }

                // Lấy danh sách nhóm NSD được phép truy cập ứng với từng api
                List<String> allowedRoles = new ArrayList<>();
                switch (api.getAccessLevel()) {
                    case PUBLIC -> allowedRoles.add("ROLE_ANONYMOUS");
                    case AUTHENTICATED -> allowedRoles.add("ROLE_ALL_GROUP");
                    case BASED_ROLE -> allowedRoles = api.getGroupsList()
                            .stream()
                            .map(group -> "ROLE_" + group.getCode().toUpperCase())
                            .distinct()
                            .collect(Collectors.toList());
                    default -> {}
                }

                permissionCache.put(matcher, allowedRoles);
                log.debug("Put endpoint [{} - {}] to permission cache success!", method, pattern);
            } catch (Exception ex) {
                log.warn("Add endpoint [{} - {}] to permission cache failed: {}", method, pattern, ex.getMessage());
            }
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
        var group = groupGrpcService.getGroupByCode(role).orElse(null);
        return group != null && group.getFullAccessApi();
    }
}
