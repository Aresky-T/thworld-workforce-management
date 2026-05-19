package com.thworld.auth_service.security;

import java.io.Serial;

import org.springframework.security.core.GrantedAuthority;
import org.springframework.util.Assert;

public class CustomGrantedAuthority implements GrantedAuthority {
    @Serial
    private static final long serialVersionUID = 620L;

    private final String role;

    private Boolean fullAccessApi = Boolean.FALSE;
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

    public Boolean getFullAccessApi() {
        return fullAccessApi;
    }

    public Boolean getFullAccessView() {
        return fullAccessView;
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
