package com.thworld.auth_service.config;

import lombok.NoArgsConstructor;
import org.springframework.boot.context.properties.ConfigurationProperties;
import org.springframework.stereotype.Component;

@Component
@ConfigurationProperties("thworld.config.grpc")
public class GrpcConfig {
    private final Server accountService = new Server();

    public Server getAccountService() {
        return accountService;
    }

    @NoArgsConstructor
    public static class Server {
        private String host;
        private Integer port;

        public String getHost() {
            return host;
        }

        public void setHost(String host) {
            this.host = host;
        }

        public Integer getPort() {
            return port;
        }

        public void setPort(Integer port) {
            this.port = port;
        }
    }
}
