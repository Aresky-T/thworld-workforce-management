package com.thworld.auth_service.dto.group;

import jakarta.validation.constraints.NotNull;
import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

public class GroupForm {
    @Data
    @NoArgsConstructor
    @AllArgsConstructor
    public static class GroupUser {
        @NotNull(message = "Required groupId!")
        private String groupId;
        @NotNull(message = "Required userId")
        private String userId;
    }

    @Data
    @NoArgsConstructor
    @AllArgsConstructor
    public static class GroupApiConnection {
        @NotNull(message = "Required groupId!")
        private String groupId;
        @NotNull(message = "Required apiConnectionId")
        private String apiConnectionId;
    }

    @Data
    @NoArgsConstructor
    @AllArgsConstructor
    public static class GroupViewFunction {
        @NotNull(message = "Required groupId!")
        private String groupId;
        @NotNull(message = "Required viewFunctionId!")
        private String viewFunctionId;
    }
}
