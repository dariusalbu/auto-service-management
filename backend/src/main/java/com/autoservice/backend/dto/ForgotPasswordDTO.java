package com.autoservice.backend.dto;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class ForgotPasswordDTO {
    @NotBlank(message = "Your email is mandatory")
    @Email(message = "The email format is invalid")
    private String email;

    @NotBlank(message = "New password is mandatory")
    @Size(min = 6, message = "The password needs at least 6 characters")
    private String newPassword;
}
