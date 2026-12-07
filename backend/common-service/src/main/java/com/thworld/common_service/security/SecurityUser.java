package com.thworld.common_service.security;

import lombok.Builder;
import lombok.Data;
//import org.springframework.security.core.GrantedAuthority;
import org.springframework.security.core.userdetails.UserDetails;

import java.util.Collection;
import java.util.Collections;
import java.util.UUID;

/**
 * Lớp đại diện cho thông tin người dùng được sử dụng bởi Spring Security.
 * Chuyển đổi từ User entity sang UserDetails để thực hiện xác thực và phân quyền.
 */
@Data
@Builder
public class SecurityUser implements UserDetails {

    private final UUID id;
    private final String username;
    private final Collection<String> roles;
    private final Collection<CustomGrantedAuthority> authorities;
    private final boolean active;

    @Override
    public Collection<CustomGrantedAuthority> getAuthorities() {
        return authorities == null ? Collections.emptyList() : authorities;
    }

    public Collection<String> getRoles() {
        return roles == null ? Collections.emptyList() : roles;
    }

    @Override
    public String getPassword() {
        return null;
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
