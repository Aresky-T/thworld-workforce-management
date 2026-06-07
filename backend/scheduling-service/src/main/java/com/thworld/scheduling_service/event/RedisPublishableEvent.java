package com.thworld.scheduling_service.event;

import java.io.Serializable;

/**
 * Marker interface cho các event được publish qua Redis Pub/Sub.
 * Mỗi event cần khai báo channel target của mình.
 */
public interface RedisPublishableEvent extends Serializable {
    String getChannel();
}
