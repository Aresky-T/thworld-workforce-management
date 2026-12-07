package com.thworld.common_service.dto.staff;

import jakarta.validation.constraints.*;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDate;

@Data
@NoArgsConstructor
public class StaffUpdateForm {
    @NotNull(message = "Required full name")
    @NotBlank(message = "Full name cannot be blank!")
    @Size(max = 150, message = "Full name must not exceed 150 characters")
    private String fullName;

    @NotNull(message = "Required full name normalized")
    @NotBlank(message = "Full name normalized cannot be blank!")
    @Size(max = 150, message = "Full name normalized must not exceed 150 characters")
    @Pattern(
            regexp = "^[A-Z]+( [A-Z]+)*$",
            message = "Full name must be uppercase, no accents, no special characters, single spaces only"
    )
    private String fullNameNormalized;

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
    // private UUID accountId;
}
