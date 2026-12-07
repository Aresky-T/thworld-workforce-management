package com.thworld.common_service.config;

import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;
import org.springframework.boot.context.properties.ConfigurationProperties;
import org.springframework.stereotype.Component;

@Getter
@Component
@ConfigurationProperties("thworld.config.grpc")
public class GrpcConfig {
    private final Server authService = new Server();

    @Getter
    @Setter
    @NoArgsConstructor
    public static class Server {
        private String host;
        private Integer port;
        private Long deadlineMs;
    }
}
