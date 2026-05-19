package com.thworld.scheduling_service.security;

import lombok.Getter;
import org.springframework.security.core.GrantedAuthority;
import org.springframework.util.Assert;

import java.io.Serial;

public class CustomGrantedAuthority implements GrantedAuthority {
    @Serial
    private static final long serialVersionUID = 620L;

    private final String role;

    @Getter
    private Boolean fullAccessApi = Boolean.FALSE;
    @Getter
    private Boolean fullAccessView = Boolean.FALSE;

    public CustomGrantedAuthority(String authority) {
        Assert.hasText(authority, "A custom granted authority textual representation is required");
        this.role = authority;
    }

    public CustomGrantedAuthority(String authority, Boolean fullAccessApi, Boolean fullAccessView) {
        Assert.hasText(authority, "A custom granted authority textual representation is required");
        this.role = authority;
        this.fullAccessApi = fullAccessApi;
        this.fullAccessView = fullAccessView;
    }

    @Override
    public String getAuthority() {
        return this.role;
    }

    @Override
    public boolean equals(Object obj) {
        if (this == obj) {
            return true;
        }
        if (obj instanceof CustomGrantedAuthority sga) {
            return this.role.equals(sga.getAuthority());
        }
        return false;
    }

    @Override
    public int hashCode() {
        return this.role.hashCode();
    }

    @Override
    public String toString() {
        return this.role;
    }
}
