package com.thworld.auth_service.service.group;

import com.thworld.auth_service.dto.group.GroupCreateForm;
import com.thworld.auth_service.dto.group.GroupFilter;
import com.thworld.auth_service.dto.group.GroupUpdateForm;
import com.thworld.auth_service.dto.group.GroupDetails;
import com.thworld.auth_service.dto.group.GroupResponse;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;

import java.util.UUID;

public interface GroupService {

    Page<GroupResponse> getAll(Pageable pageable, GroupFilter filter);

    GroupDetails getById(UUID id);

    GroupDetails getByCode(String code);

    GroupResponse create(GroupCreateForm form);

    GroupResponse update(UUID id, GroupUpdateForm form);

    GroupResponse addUser(UUID groupId, UUID userId);

    GroupResponse deleteUser(UUID groupId, UUID userId);

    GroupResponse addApiConnection(UUID groupId, UUID apiConnectionId);

    GroupResponse deleteApiConnection(UUID groupId, UUID apiConnectionId);

    GroupResponse addViewFunction(UUID groupId, UUID viewFunctionId);

    GroupResponse deleteViewFunction(UUID groupId, UUID viewFunctionId);

    boolean existsGroupByUserId(UUID userId);

    void delete(UUID id);
}
