package com.thworld.common_service.dto.staff;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDate;
import java.util.UUID;

@Data
@NoArgsConstructor
public class StaffUpdateForm {
    @NotNull(message = "Required full name")
    @NotBlank(message = "Full name cannot be blank!")
    private String fullName;

    private String avatarUrl;

    @NotNull(message = "Required gender")
    private String gender;

    @NotNull(message = "Required date of birth")
    private LocalDate dateOfBirth;

    @NotNull(message = "Required email")
    @NotBlank(message = "Email cannot be blank!")
    @Email(message = "Invalid email format")
    private String email;

    @NotNull(message = "Required phone")
    @NotBlank(message = "Phone cannot be blank!")
    private String phone;

    @NotNull(message = "Required address")
    @NotBlank(message = "Address cannot be blank!")
    private String address;
    private String status;

    @NotNull(message = "Required branch")
    private String branchId;

    private String positionId;
    private UUID accountId;
}
