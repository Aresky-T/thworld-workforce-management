package com.thworld.auth_service.config;

import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import ua_parser.CachingParser;
import ua_parser.Parser;

@Configuration
public class UAParserConfig {

    @Bean
    public Parser uaParser() {
        try {
            return new CachingParser();
        } catch (Exception e) {
            throw new RuntimeException("Error creating ua-parser instance", e);
        }
    }
}
