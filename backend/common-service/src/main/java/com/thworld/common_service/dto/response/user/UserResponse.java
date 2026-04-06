package com.thworld.common_service.dto.response.user;

import com.thworld.common_service.entity.User;
import com.thworld.common_service.utils.DateUtils;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDateTime;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class UserResponse {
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

    public static UserResponse toDTO(User user) {
        return UserResponse.builder()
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
                .build();
    }
}
