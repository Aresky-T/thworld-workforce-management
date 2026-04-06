package com.thworld.auth_service.service.thymeleaf;

import java.util.Map;

public interface ThymeleafService {
    String createContent(String template, Map<String, Object> variables);
}
