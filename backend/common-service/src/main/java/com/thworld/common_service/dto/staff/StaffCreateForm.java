package com.thworld.common_service.dto.staff;

import com.thworld.common_service.entity.Staff;
import com.thworld.common_service.enumerate.ActiveStatus;
import com.thworld.common_service.enumerate.Gender;
import jakarta.validation.constraints.*;
//import jakarta.validation.constraints.Pattern;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDate;

@Data
@NoArgsConstructor
public class StaffCreateForm {
    /*@NotNull(message = "Required code")
    @NotBlank(message = "Code cannot be blank!")
    @Pattern(
            regexp = "^[a-zA-Z0-9]+$",
            message = "Invalid format: only alphanumeric characters are allowed, without spaces."
    )
    private String code;*/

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

    @NotNull(message = "Required branch")
    private String branchId;

    private String positionId;

    public static Staff toEntity(StaffCreateForm form) {
        return Staff.builder()
                //.code(form.getCode())
                .fullName(form.getFullName())
                .fullNameNormalized(form.getFullNameNormalized())
                .avatarUrl(form.getAvatarUrl())
                .gender(Gender.fromId(form.getGender()))
                .dateOfBirth(form.getDateOfBirth())
                .email(form.getEmail())
                .phone(form.getPhone())
                .address(form.getAddress())
                .status(ActiveStatus.ACTIVE)
                .build();
    }
}
