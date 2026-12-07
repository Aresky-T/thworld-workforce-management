package com.thworld.auth_service.security;

import com.thworld.auth_service.entity.Group;
import com.thworld.auth_service.entity.User;
import com.thworld.auth_service.enumerate.ActiveStatus;
import lombok.Builder;
import lombok.Data;
import org.springframework.security.core.userdetails.UserDetails;

import java.util.Collection;
import java.util.Collections;
import java.util.List;
import java.util.UUID;
import java.util.stream.Collectors;

@Data
@Builder
public class SecurityUser implements UserDetails {
    private final UUID id;
    private final String username;
    private final String password;
    private final Collection<String> roles;
    private final Collection<CustomGrantedAuthority> authorities;
    private final boolean active;

    public static SecurityUser fromUser(User user) {
        List<Group> groups = user.getGroups();
        List<String> roles = groups.stream().map(Group::getCode).toList();

        List<CustomGrantedAuthority> authorities = groups.stream()
                .map(group -> new CustomGrantedAuthority(
                        "ROLE_" + group.getCode().toUpperCase(),
                        group.getFullAccessApi(),
                        group.getFullAccessView()
                ))
                .collect(Collectors.toList());

        return SecurityUser.builder()
                .id(user.getId())
                .username(user.getUsername())
                .password(user.getPassword())
                .roles(roles)
                .authorities(authorities)
                .active(ActiveStatus.ACTIVE.equals(user.getStatus()))
                .build();
    }

    @Override
    public Collection<CustomGrantedAuthority> getAuthorities() {
        return authorities == null ? Collections.emptyList() : authorities;
    }

    public Collection<String> getRoles() {
        return roles == null ? Collections.emptyList() : roles;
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
