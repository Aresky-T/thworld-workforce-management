package com.thworld.common_service.service.group;

import com.thworld.common_service.dto.request.group.GroupCreateForm;
import com.thworld.common_service.dto.request.group.GroupFilter;
import com.thworld.common_service.dto.request.group.GroupUpdateForm;
import com.thworld.common_service.dto.response.group.GroupDetails;
import com.thworld.common_service.dto.response.group.GroupResponse;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;

import java.util.UUID;

public interface GroupService {

    Page<GroupResponse> getAll(Pageable pageable, GroupFilter filter);

    GroupDetails getById(UUID id);

    GroupResponse create(GroupCreateForm form);

    GroupResponse update(UUID id, GroupUpdateForm form);

    void delete(UUID id);
}
