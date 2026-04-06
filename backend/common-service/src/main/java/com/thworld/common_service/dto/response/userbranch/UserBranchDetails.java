package com.thworld.common_service.dto.response.userbranch;

import com.thworld.common_service.entity.User;
import com.thworld.common_service.entity.UserBranch;
import com.thworld.common_service.utils.DateUtils;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.util.List;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class UserBranchDetails {
    private String id;
    private String code;
    private String name;
    private String level;
    private String status;
    private LocationInfo location;
    private String createdAt;
    private String createdBy;
    private String modifiedAt;
    private String modifiedBy;
    private List<UserInfo> users;

    public static UserBranchDetails toDTO(UserBranch userBranch) {
        return UserBranchDetails.builder()
                .id(userBranch.getId().toString())
                .code(userBranch.getCode())
                .name(userBranch.getName())
                .level(userBranch.getLevel().getId())
                .status(userBranch.getStatus().getId())
                .location(userBranch.getLocation() != null ? LocationInfo.fromEntity(userBranch.getLocation()) : null)
                .createdAt(DateUtils.formatDateTime(userBranch.getCreatedAt()))
                .createdBy(userBranch.getCreatedBy())
                .modifiedAt(DateUtils.formatDateTime(userBranch.getModifiedAt()))
                .modifiedBy(userBranch.getModifiedBy())
                .users(userBranch.getUsers() != null
                    ? userBranch.getUsers().stream().map(UserInfo::fromEntity).toList()
                    : List.of())
                .build();
    }

    @Data
    @Builder
    @NoArgsConstructor
    @AllArgsConstructor
    public static class LocationInfo {
        private String id;
        private String name;
        private String level;

        public static LocationInfo fromEntity(com.thworld.common_service.entity.Location location) {
            if (location == null) {
                return null;
            }

            return LocationInfo.builder()
                    .id(location.getId().toString())
                    .name(location.getName())
                    .level(location.getLevel().getId())
                    .build();
        }
    }

    @Data
    @Builder
    @NoArgsConstructor
    @AllArgsConstructor
    public static class UserInfo {
        private String id;
        private String username;
        private String fullName;
        private String email;
        private String phone;
        private String avatarUrl;
        private String status;

        public static UserInfo fromEntity(User user) {
            if (user == null) {
                return null;
            }

            return UserInfo.builder()
                    .id(user.getId().toString())
                    .username(user.getUsername())
                    .fullName(user.getFullName())
                    .email(user.getEmail())
                    .phone(user.getPhone())
                    .avatarUrl(user.getAvatarUrl())
                    .status(user.getStatus().getId())
                    .build();
        }
    }
}
