package com.thworld.auth_service.config;

// import com.thworld.auth_service.event.subscriber.RoleApiPermissionEventSubscriber;
import lombok.RequiredArgsConstructor;
// import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
// import org.springframework.data.redis.connection.RedisConnectionFactory;
// import org.springframework.data.redis.listener.ChannelTopic;
// import org.springframework.data.redis.listener.RedisMessageListenerContainer;

@Configuration
@RequiredArgsConstructor
public class RedisPubSubConfig {
    // private final RedisConnectionFactory redisConnectionFactory;
    // private final RoleApiPermissionEventSubscriber roleApiPermissionEventSubscriber;

    /*@Bean
    public RedisMessageListenerContainer redisMessageListenerContainer() {
        RedisMessageListenerContainer container = new RedisMessageListenerContainer();
        container.setConnectionFactory(redisConnectionFactory);
        container.addMessageListener(roleApiPermissionEventSubscriber, new ChannelTopic("security:permissions:refresh"));
        return container;
    }*/
}
