package com.thworld.gateway_service.security;

// import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
//import org.springframework.security.config.annotation.web.reactive.EnableWebFluxSecurity;
//import org.springframework.security.config.web.server.ServerHttpSecurity;
//import org.springframework.security.config.web.server.ServerHttpSecurity.CsrfSpec;
//import org.springframework.security.config.web.server.ServerHttpSecurity.FormLoginSpec;
//import org.springframework.security.config.web.server.ServerHttpSecurity.HttpBasicSpec;
//import org.springframework.security.config.web.server.ServerHttpSecurity.LogoutSpec;
//import org.springframework.security.web.server.SecurityWebFilterChain;
// import org.springframework.web.cors.CorsConfiguration;
// import org.springframework.web.cors.reactive.CorsWebFilter;
// import org.springframework.web.cors.reactive.UrlBasedCorsConfigurationSource;

// import java.util.Arrays;
// import java.util.List;

@Configuration
//@EnableWebFluxSecurity
public class ReactiveWebSecurityConfig {

    /*@Bean
    public SecurityWebFilterChain webFilterChain(ServerHttpSecurity http) throws Exception {
        return http
                //.cors(cors -> cors.configurationSource(corsConfigurationSource()))
                .csrf(CsrfSpec::disable)
                .formLogin(FormLoginSpec::disable)
                .httpBasic(HttpBasicSpec::disable)
                .logout(LogoutSpec::disable)
                // Since JWT filter is applied in routes, we can keep permitAll here for the gateway's own endpoints
                .authorizeExchange(exchange -> exchange.anyExchange().permitAll())
                .build();
    }*/

    /*@Bean
    public CorsWebFilter corsWebFilter() {
        CorsConfiguration config = new CorsConfiguration();
        config.setAllowCredentials(true);
        config.setAllowedOriginPatterns(List.of(
                "http://*:3000",
                "http://*:3001",
                "http://*:5173"
        ));
        config.setAllowedMethods(List.of("GET","POST","PUT","PATCH","DELETE","OPTIONS"));
        config.setAllowedHeaders(List.of("*"));
        config.setExposedHeaders(List.of("Authorization"));
        config.setMaxAge(8000L);

        UrlBasedCorsConfigurationSource source = new UrlBasedCorsConfigurationSource();
        source.registerCorsConfiguration("/**", config);

        return new CorsWebFilter(source);
    }*/
}
