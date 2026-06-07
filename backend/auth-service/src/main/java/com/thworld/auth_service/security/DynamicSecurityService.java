package com.thworld.auth_service.security;

import com.thworld.auth_service.entity.ApiConnection;
import com.thworld.auth_service.entity.RoleApiPermission;
import com.thworld.auth_service.enumerate.ActiveStatus;
import com.thworld.auth_service.repository.ApiConnectionRepository;
import com.thworld.auth_service.repository.GroupRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.hibernate.LazyInitializationException;
import org.springframework.boot.context.event.ApplicationReadyEvent;
import org.springframework.context.event.EventListener;
import org.springframework.http.HttpMethod;
import org.springframework.security.web.servlet.util.matcher.PathPatternRequestMatcher;
import org.springframework.security.web.util.matcher.RequestMatcher;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.*;
import java.util.concurrent.ConcurrentHashMap;
import java.util.stream.Collectors;

@Slf4j
@Service
@RequiredArgsConstructor
public class DynamicSecurityService {
    private final ApiConnectionRepository apiConnectionRepository;
    private final GroupRepository groupRepository;

    // Cache: Mapping RequestMatcher to a list of allowed roles (e.g., "ROLE_ADMIN", "ROLE_USER")
    private final Map<RequestMatcher, List<String>> permissionCache = new ConcurrentHashMap<>();

    @Transactional
    @EventListener(ApplicationReadyEvent.class)
    public void init() {
        refreshPermissionCache();
    }

    public synchronized void refreshPermissionCache() {
        log.info("Refreshing dynamic security permission cache...");
        permissionCache.clear();

        // Lấy danh sách tất cả api
        List<ApiConnection> apiConnections = apiConnectionRepository
                .findAllByServiceAndActiveStatus("AUTH_SERVICE", ActiveStatus.ACTIVE);

        for (ApiConnection api : apiConnections) {
            String pattern = api.getEndpoint();
            String method = api.getMethod() != null ? api.getMethod().name() : null;
            try {
                // Khởi tạo RequestMatcher cho từng api
                RequestMatcher matcher;
                if (method != null) {
                    matcher = PathPatternRequestMatcher.pathPattern(HttpMethod.valueOf(method), pattern);
                } else {
                    matcher = PathPatternRequestMatcher.pathPattern(pattern);
                }

                // Lấy danh sách nhóm NSD được phép truy cập ứng với từng api
                // Lấy danh sách nhóm NSD được phép truy cập ứng với từng api
                List<String> allowedRoles = new ArrayList<>();
                switch (api.getAccessLevel()) {
                    case PUBLIC -> allowedRoles.add("ROLE_ANONYMOUS");
                    case AUTHENTICATED -> allowedRoles.add("ROLE_ALL_GROUP");
                    case BASED_ROLE -> allowedRoles = api.getRoleApiPermissions().stream()
                            .map(RoleApiPermission::getGroup)
                            .map(group -> "ROLE_" + group.getCode().toUpperCase())
                            .distinct()
                            .collect(Collectors.toList());
                }

                permissionCache.put(matcher, allowedRoles);
                log.debug("Put endpoint [{} - {}] to permission cache success!", method, pattern);
            } catch (LazyInitializationException ex) {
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
        var group = groupRepository.findByCode(role).orElse(null);
        return group != null && group.getFullAccessApi();
    }
}
