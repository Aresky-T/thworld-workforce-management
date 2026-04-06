package com.thworld.common_service.dto.response.user;

import com.thworld.common_service.entity.Group;
import com.thworld.common_service.entity.User;
import com.thworld.common_service.entity.UserBranch;
import com.thworld.common_service.enumerate.ActiveStatus;
import com.thworld.common_service.utils.DateUtils;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDateTime;
import java.util.List;
import java.util.UUID;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class UserDetails {
    private String username;
    private String fullName;
    private String email;
    private String phone;
    private String avatarUrl;
    private String status;
    private String branchId;
    private LocalDateTime createdAt;
    private String createdBy;
    private LocalDateTime modifiedAt;
    private String modifiedBy;
    private BranchInfo branch;
    private List<GroupInfo> groups;

    public static UserDetails toDTO(User user) {
        return UserDetails.builder()
                .username(user.getUsername())
                .fullName(user.getFullName())
                .email(user.getEmail())
                .phone(user.getPhone())
                .avatarUrl(user.getAvatarUrl())
                .status(user.getStatus().getId())
                .branchId(user.getBranchId() != null ? user.getBranchId().toString() : null)
                .createdAt(user.getCreatedAt())
                .createdBy(user.getCreatedBy())
                .modifiedAt(user.getModifiedAt())
                .modifiedBy(user.getModifiedBy())
                .branch(BranchInfo.fromEntity(user.getBranch()))
                .groups(user.getGroups().stream().map(GroupInfo::fromEntity).toList())
                .build();
    }

    @Data
    @Builder
    @NoArgsConstructor
    @AllArgsConstructor
    public static class BranchInfo {
        private String id;
        private String code;
        private String name;
        private String level;

        public static BranchInfo fromEntity(UserBranch userBranch) {
            if (userBranch == null) {
                return null;
            }

            return BranchInfo.builder()
                    .id(userBranch.getId().toString())
                    .code(userBranch.getCode())
                    .name(userBranch.getName())
                    .level(userBranch.getLevel().getId())
                    .build();
        }
    }

    @Data
    @Builder
    @NoArgsConstructor
    @AllArgsConstructor
    public static class GroupInfo {
        private UUID id;
        private String code;
        private String name;
        private ActiveStatus status;

        public static GroupInfo fromEntity(Group group) {
            if (group == null) {
                return null;
            }

            return GroupInfo.builder()
                    .id(group.getId())
                    .code(group.getCode())
                    .name(group.getName())
                    .status(group.getStatus())
                    .build();
        }
    }
}
