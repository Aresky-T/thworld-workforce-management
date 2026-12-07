package com.thworld.common_service.dto.staff;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@NoArgsConstructor
public class StaffAccountCreateForm {
    @NotNull(message = "Required username")
    @NotBlank(message = "Username cannot be blank!")
    private String username;

    @NotNull(message = "Required email")
    @NotBlank(message = "Email cannot be blank!")
    @Email(message = "Invalid email format")
    private String email;
}
