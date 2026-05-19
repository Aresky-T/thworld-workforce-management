package com.thworld.auth_service.security;

import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import lombok.RequiredArgsConstructor;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.core.Ordered;
import org.springframework.core.annotation.Order;
import org.springframework.stereotype.Component;
import org.springframework.web.filter.OncePerRequestFilter;

import java.io.IOException;

@Component
@RequiredArgsConstructor
@Order(Ordered.HIGHEST_PRECEDENCE)
public class DeviceContextFilter extends OncePerRequestFilter {
    private static final Logger log = LoggerFactory.getLogger(DeviceContextFilter.class);
    private final DeviceContextParser deviceContextParser;

    @Override
    protected void doFilterInternal(
            HttpServletRequest request,
            HttpServletResponse response,
            FilterChain filterChain
    ) throws ServletException, IOException {
        DeviceContext deviceContext = deviceContextParser.parse(request);
        log.info("Device: {}", deviceContext);
        request.setAttribute("deviceContext", deviceContext);
        filterChain.doFilter(request, response);
    }
}
