package com.thworld.auth_service.security;

import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.core.Ordered;
import org.springframework.core.annotation.Order;
import org.springframework.stereotype.Component;
import org.springframework.web.filter.OncePerRequestFilter;

import java.io.IOException;

@Slf4j
@Component
@RequiredArgsConstructor
@Order(Ordered.HIGHEST_PRECEDENCE)
public class DeviceContextFilter extends OncePerRequestFilter {
    private final DeviceContextParser deviceContextParser;

    @Override
    protected void doFilterInternal(
            HttpServletRequest request,
            HttpServletResponse response,
            FilterChain filterChain
    ) throws ServletException, IOException {
        DeviceContext deviceContext = deviceContextParser.parse(request);
        log.debug("Device: {}", deviceContext);
        request.setAttribute(DeviceContextParser.DEVICE_CONTEXT_ATTR, deviceContext);
        filterChain.doFilter(request, response);
    }
}
