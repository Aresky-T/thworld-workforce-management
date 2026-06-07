package com.thworld.common_service.config;

import com.thworld.common_service.event.subscriber.RoleApiPermissionEventSubscriber;
import com.thworld.common_service.event.subscriber.SseRedisSubscriber;
import com.thworld.common_service.event.subscriber.NotificationEventHandler;
import com.thworld.common_service.event.subscriber.SchedulingEventSubscriber;
import org.springframework.data.redis.listener.PatternTopic;
import lombok.RequiredArgsConstructor;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.data.redis.connection.RedisConnectionFactory;
import org.springframework.data.redis.connection.RedisStandaloneConfiguration;
import org.springframework.data.redis.connection.lettuce.LettuceConnectionFactory;
import org.springframework.data.redis.core.RedisTemplate;
import org.springframework.data.redis.listener.ChannelTopic;
import org.springframework.data.redis.listener.RedisMessageListenerContainer;

@Configuration
@RequiredArgsConstructor
public class RedisConfig {
    @Value("${spring.data.redis.host}")
    private String redisHost;

    @Value("${spring.data.redis.port}")
    private int redisPort;

    @Value("${spring.data.redis.username}")
    private String redisUsername;

    @Value("${spring.data.redis.password}")
    private String redisPassword;

    private final RoleApiPermissionEventSubscriber roleApiPermissionEventSubscriber;
    private final SseRedisSubscriber sseRedisSubscriber;
    private final NotificationEventHandler notificationEventHandler;
    private final SchedulingEventSubscriber schedulingEventSubscriber;

    @Bean
    public RedisTemplate<String, Object> reactiveRedisTemplate(RedisConnectionFactory redisConnectionFactory) {
        RedisTemplate<String, Object> redisTemplate = new RedisTemplate<>();
        redisTemplate.setConnectionFactory(redisConnectionFactory);
        return redisTemplate;
    }

    @Bean
    public LettuceConnectionFactory lettuceConnectionFactory() {
        RedisStandaloneConfiguration redisStandaloneConfiguration = new RedisStandaloneConfiguration(redisHost, redisPort);
        redisStandaloneConfiguration.setDatabase(0);
        redisStandaloneConfiguration.setUsername(redisUsername);
        redisStandaloneConfiguration.setPassword(redisPassword);
        return new  LettuceConnectionFactory(redisStandaloneConfiguration);
    }

    @Bean
    public RedisMessageListenerContainer redisMessageListenerContainer(RedisConnectionFactory redisConnectionFactory) {
        RedisMessageListenerContainer container = new RedisMessageListenerContainer();
        container.setConnectionFactory(redisConnectionFactory);
        container.addMessageListener(roleApiPermissionEventSubscriber, new ChannelTopic("security:permissions:refresh"));
        container.addMessageListener(sseRedisSubscriber, new ChannelTopic("sse:event"));
        container.addMessageListener(notificationEventHandler, new ChannelTopic("notification:create"));
        container.addMessageListener(notificationEventHandler, new ChannelTopic("notification:withdraw"));
        container.addMessageListener(schedulingEventSubscriber, new PatternTopic("scheduling:events:*"));
        return container;
    }
}
