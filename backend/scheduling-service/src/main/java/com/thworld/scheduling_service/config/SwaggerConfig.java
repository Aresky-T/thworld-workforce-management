package com.thworld.scheduling_service.config;

import io.swagger.v3.oas.models.OpenAPI;
import io.swagger.v3.oas.models.annotations.OpenAPI30;
import io.swagger.v3.oas.models.info.Contact;
import io.swagger.v3.oas.models.info.Info;
import io.swagger.v3.oas.models.info.License;
import io.swagger.v3.oas.models.security.SecurityRequirement;
import io.swagger.v3.oas.models.security.SecurityScheme;
import io.swagger.v3.oas.models.servers.Server;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

import java.util.List;

@Configuration
public class SwaggerConfig {
    @Value("${server.port}")
    private Integer port;

    private static final String SECURITY_SCHEME_NAME = "Bearer Authentication";
    private static final String SECURITY_SCHEME_KEY = "bearerAuth";

    @Bean
    @OpenAPI30
    public OpenAPI openAPI() {
        Contact contact = new Contact();
        contact.setName("Anh Tuan");
        contact.setEmail("tn6354103@gmail.com");
        contact.setUrl("https://github.com/Aresky-T");

        String title = "Scheduling Service API";
        String description = "This API exposes endpoints to manage scheduling.";
        String termsOfService = "https://www.belekoder.com/terms";
        String version = "1.0.0";

        License license = new License();
        license.setName("MIT License");
        license.setUrl("https://choosealicense.com/licenses/mit/");

        Server devServer = new Server();
        devServer.setDescription("Server URL in Development environment");
        devServer.setUrl(String.format("http://localhost:%s", port));

        Server productServer = new Server();
        productServer.setDescription("Server URL for Api-Gateway");
        productServer.setUrl("http://localhost:8080");

        Info info = new Info();
        info.contact(contact);
        info.description(description);
        info.title(title);
        info.version(version);
        info.license(license);
        info.termsOfService(termsOfService);

        return new OpenAPI()
                .info(info)
                .servers(List.of(devServer, productServer))
                .addSecurityItem(new SecurityRequirement().addList(SECURITY_SCHEME_KEY))
                .schemaRequirement(SECURITY_SCHEME_KEY, createSecurityScheme());
    }

    private SecurityScheme createSecurityScheme() {
        return new SecurityScheme()
                .name(SECURITY_SCHEME_NAME)
                .type(SecurityScheme.Type.HTTP)
                .scheme("bearer")
                .bearerFormat("JWT")
                .in(SecurityScheme.In.HEADER)
                .description("Enter JWT Bearer token");
    }
}
