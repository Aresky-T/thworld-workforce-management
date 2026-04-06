package com.thworld.auth_service.config;

import com.thworld.auth_service.converter.ActiveStatusReadingConverter;
import com.thworld.auth_service.converter.ActiveStatusWritingConverter;
import io.netty.util.internal.StringUtil;
import io.r2dbc.spi.ConnectionFactories;
import io.r2dbc.spi.ConnectionFactory;
import io.r2dbc.spi.ConnectionFactoryOptions;
import lombok.RequiredArgsConstructor;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.core.convert.converter.Converter;
import org.springframework.data.r2dbc.config.AbstractR2dbcConfiguration;
import org.springframework.data.r2dbc.convert.R2dbcCustomConversions;

import java.util.ArrayList;
import java.util.List;

@Configuration
@RequiredArgsConstructor
public class R2dbcConfig extends AbstractR2dbcConfiguration {

    private final DatabaseConfig databaseConfig;
    private final ActiveStatusReadingConverter activeStatusReadingConverter;
    private final ActiveStatusWritingConverter activeStatusWritingConverter;

    @Bean
    @Override
    public ConnectionFactory connectionFactory() {
        DatabaseConfig.Server server = databaseConfig.getServer();
        ConnectionFactoryOptions builder = ConnectionFactoryOptions.builder()
                .from(ConnectionFactoryOptions.parse(server.getUrl()))
                .option(ConnectionFactoryOptions.USER,
                        StringUtil.isNullOrEmpty(server.getUsername()) ? "" : server.getUsername())
                .option(ConnectionFactoryOptions.PASSWORD,
                        StringUtil.isNullOrEmpty(server.getPassword()) ? "" : server.getPassword())
                .build();

        return ConnectionFactories.get(builder);
    }

    @Bean
    @Override
    public R2dbcCustomConversions r2dbcCustomConversions() {
        List<Converter<?, ?>> converters = new ArrayList<>();
        converters.add(activeStatusReadingConverter);
        converters.add(activeStatusWritingConverter);
        return new R2dbcCustomConversions(getStoreConversions(), converters);
    }
}
