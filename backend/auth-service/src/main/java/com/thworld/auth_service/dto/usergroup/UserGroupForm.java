package com.thworld.auth_service.dto.usergroup;

import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class UserGroupForm {
    private String groupId;
    private String userId;
}
