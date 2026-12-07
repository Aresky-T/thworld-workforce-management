package com.thworld.scheduling_service.security;

import com.thworld.scheduling_service.service.user.UserGrpcService;
import com.thworld.grpc.entity.v1.Group;
import com.thworld.grpc.entity.v1.User;
import com.thworld.grpc.enumerate.ActiveStatus;
import lombok.RequiredArgsConstructor;
import org.jspecify.annotations.NonNull;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.security.core.userdetails.UserDetailsService;
import org.springframework.security.core.userdetails.UsernameNotFoundException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.Objects;
import java.util.UUID;
import java.util.stream.Collectors;

/**
 * Dịch vụ tải thông tin chi tiết người dùng từ cơ sở dữ liệu.
 * Dùng để tra cứu người dùng theo tên đăng nhập trong quá trình xác thực.
 */
@Service
@RequiredArgsConstructor
public class CustomUserDetailsService implements UserDetailsService {

    private final UserGrpcService userGrpcService;

    @Override
    @Transactional(readOnly = true)
    public UserDetails loadUserByUsername(@NonNull String username) throws UsernameNotFoundException {
        User user = userGrpcService.getUserByUsername(username, true)
                .orElseThrow(() -> new UsernameNotFoundException("User not found with username: " + username));

        return toSecurityUser(user);
    }

    private SecurityUser toSecurityUser(User user) {
        List<String> roles = user.getGroupsList().stream().map(Group::getCode).toList();

        List<CustomGrantedAuthority> authorities = user.getGroupsList()
                .stream()
                .map(this::fromGroup)
                .collect(Collectors.toList());

        return SecurityUser.builder()
                .id(UUID.fromString(user.getId()))
                .username(user.getUsername())
                .roles(roles)
                .authorities(authorities)
                .active(Objects.equals(user.getStatus().getValue(), ActiveStatus.ACTIVE))
                .build();
    }

    /**
     * Có tiền tố <b>ROLE_</b>
     */
    private CustomGrantedAuthority fromGroup(Group group) {
        return new CustomGrantedAuthority(
                "ROLE_" + group.getCode().toUpperCase(),
                group.getFullAccessApi(),
                group.getFullAccessView()
        );
    }
}
