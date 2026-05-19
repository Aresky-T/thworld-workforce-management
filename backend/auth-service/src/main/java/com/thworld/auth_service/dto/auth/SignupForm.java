package com.thworld.auth_service.dto.auth;

import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@NoArgsConstructor
public class SignupForm {
	private String username;
	private String email;
	private String password;
}
