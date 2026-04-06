package com.thworld.common_service.security;

import com.thworld.common_service.entity.User;
import com.thworld.common_service.enumerate.ActiveStatus;
import lombok.Builder;
import lombok.Data;
import org.springframework.security.core.GrantedAuthority;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.userdetails.UserDetails;

import java.util.Collection;
import java.util.List;
import java.util.UUID;
import java.util.stream.Collectors;

/**
 * Lớp đại diện cho thông tin người dùng được sử dụng bởi Spring Security.
 * Chuyển đổi từ User entity sang UserDetails để thực hiện xác thực và phân quyền.
 */
@Data
@Builder
public class SecurityUser implements UserDetails {

    private final UUID id;
    private final String username;
    private final String password;
    private final Collection<? extends GrantedAuthority> authorities;
    private final boolean active;

    public static SecurityUser fromUser(User user) {
        List<SimpleGrantedAuthority> authorities = user.getGroups().stream()
                .map(group -> new SimpleGrantedAuthority("ROLE_" + group.getName().toUpperCase()))
                .collect(Collectors.toList());

        return SecurityUser.builder()
                .id(user.getId())
                .username(user.getUsername())
                .password(user.getPassword())
                .authorities(authorities)
                .active(ActiveStatus.ACTIVE.equals(user.getStatus()))
                .build();
    }

    @Override
    public Collection<? extends GrantedAuthority> getAuthorities() {
        return authorities;
    }

    @Override
    public String getPassword() {
        return password;
    }

    @Override
    public String getUsername() {
        return username;
    }

    @Override
    public boolean isAccountNonExpired() {
        return true;
    }

    @Override
    public boolean isAccountNonLocked() {
        return active;
    }

    @Override
    public boolean isCredentialsNonExpired() {
        return true;
    }

    @Override
    public boolean isEnabled() {
        return active;
    }
}
