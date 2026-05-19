package com.thworld.gateway_service.security;

import org.springframework.core.io.buffer.DataBuffer;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.server.reactive.ServerHttpResponse;
import org.springframework.web.server.ServerWebExchange;
import reactor.core.publisher.Mono;

public class SecurityResource {

    @SuppressWarnings("null")
    public static Mono<Void> onError(ServerWebExchange exchange, String errorMessage, HttpStatus httpStatus) {
        ServerHttpResponse response = exchange.getResponse();
        response.setStatusCode(httpStatus);

        String messageTemplate = """
                    {
                        "status": %d,
                        "message": "%s"
                    }
                """;

        String responseBody = String.format(messageTemplate, httpStatus.value(), errorMessage);
        DataBuffer buffer = response.bufferFactory().wrap(responseBody.getBytes());
        response.getHeaders().add(HttpHeaders.CONTENT_TYPE, "application/json");
        return response.writeWith(Mono.just(buffer));
    }
}
