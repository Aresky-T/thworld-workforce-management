package com.thworld.common_service.event;

import java.io.Serializable;

public interface RedisPublishableEvent extends Serializable {
    String getChannel();
}
