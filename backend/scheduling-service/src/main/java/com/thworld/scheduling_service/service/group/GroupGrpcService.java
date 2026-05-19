package com.thworld.scheduling_service.service.group;


import com.thworld.grpc.entity.v1.Group;

import java.util.Optional;

public interface GroupGrpcService {
    Optional<Group> getGroupById(String id);
    Optional<Group> getGroupByCode(String code);
}
