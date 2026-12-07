package com.thworld.auth_service.dto.auth;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@NoArgsConstructor
public class LoginForm {
	@NotBlank(message = "Username is required")
	@Size(max = 100, message = "Username must not exceed 100 characters")
	private String username;

	@NotBlank(message = "Password is required")
	@Size(min = 8, max = 72, message = "Password length must be between 8 and 72 characters")
	private String password;

	public LoginForm(String username, String password) {
		super();
		this.username = username;
		this.password = password;
	}
}
