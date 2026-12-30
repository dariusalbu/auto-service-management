package com.autoservice.backend.service;

import com.autoservice.backend.dto.AdminUserRequestDTO;
import com.autoservice.backend.dto.ForgotPasswordDTO;
import com.autoservice.backend.dto.RegisterRequestDTO;
import com.autoservice.backend.dto.UserDTO;
import com.autoservice.backend.enums.Role;
import com.autoservice.backend.model.User;
import com.autoservice.backend.repository.UserRepository;
import jakarta.transaction.Transactional;
import lombok.RequiredArgsConstructor;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;

import java.util.List;

@Service
@RequiredArgsConstructor
public class UserService {
    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;

    @Transactional
    public UserDTO registerRequest(RegisterRequestDTO dto) {
        String email = dto.getEmail().trim().toLowerCase();
        if (userRepository.existsByEmail(email)) {
            throw new IllegalArgumentException("Email address is already in use!");
        }

        User user = new User();
        user.setEmail(email);
        user.setPassword(passwordEncoder.encode(dto.getPassword()));
        user.setRole(Role.CLIENT);
        user.setLastName(dto.getLastName().trim());
        user.setFirstName(dto.getFirstName().trim());
        user.setPhoneNumber(dto.getPhoneNumber().trim());

        User saved = userRepository.save(user);
        return UserDTO.mapToDTO(saved);
    }

    @Transactional
    public void resetPassword(ForgotPasswordDTO dto) {
        String email = dto.getEmail().trim().toLowerCase();
        User user = userRepository.findUserByEmail(email)
                .orElseThrow(() -> new RuntimeException("No account found with that email address."));
        user.setPassword(passwordEncoder.encode(dto.getNewPassword()));
        userRepository.save(user);
    }

    public UserDTO getUserByEmail(String email) {
        User user = userRepository.findUserByEmail(email)
                .orElseThrow(() -> new RuntimeException("User not found."));
        return UserDTO.mapToDTO(user);
    }

    public List<UserDTO> getAllUsers() {
        return userRepository.findAll().stream()
                .map(UserDTO::mapToDTO)
                .toList();
    }

    @Transactional
    public UserDTO createUserByAdmin(AdminUserRequestDTO dto) {
        String email = dto.getEmail().trim().toLowerCase();
        if (userRepository.existsByEmail(email)) {
            throw new IllegalArgumentException("Email address is already in use!");
        }
        if (dto.getPassword() == null || dto.getPassword().length() < 6) {
            throw new IllegalArgumentException("Password must be at least 6 characters.");
        }

        User user = new User();
        user.setEmail(email);
        user.setPassword(passwordEncoder.encode(dto.getPassword()));
        user.setFirstName(dto.getFirstName().trim());
        user.setLastName(dto.getLastName().trim());
        user.setPhoneNumber(dto.getPhoneNumber() != null ? dto.getPhoneNumber().trim() : "");
        user.setRole(dto.getRole() != null ? dto.getRole() : Role.CLIENT);

        return UserDTO.mapToDTO(userRepository.save(user));
    }

    @Transactional
    public UserDTO updateUserByAdmin(Long id, AdminUserRequestDTO dto) {
        User user = userRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("User not found."));

        if (dto.getEmail() != null && !dto.getEmail().isBlank()) {
            String newEmail = dto.getEmail().trim().toLowerCase();
            if (!newEmail.equalsIgnoreCase(user.getEmail()) && userRepository.existsByEmail(newEmail)) {
                throw new IllegalArgumentException("Email address is already in use!");
            }
            user.setEmail(newEmail);
        }
        if (dto.getFirstName() != null) user.setFirstName(dto.getFirstName().trim());
        if (dto.getLastName() != null) user.setLastName(dto.getLastName().trim());
        if (dto.getPhoneNumber() != null) user.setPhoneNumber(dto.getPhoneNumber().trim());
        if (dto.getRole() != null) user.setRole(dto.getRole());
        if (dto.getPassword() != null && !dto.getPassword().isBlank()) {
            if (dto.getPassword().length() < 6) {
                throw new IllegalArgumentException("Password must be at least 6 characters.");
            }
            user.setPassword(passwordEncoder.encode(dto.getPassword()));
        }

        return UserDTO.mapToDTO(userRepository.save(user));
    }

    @Transactional
    public void deleteUserByAdmin(Long id, String currentAdminEmail) {
        User user = userRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("User not found."));
        if (user.getEmail().equalsIgnoreCase(currentAdminEmail)) {
            throw new IllegalArgumentException("You cannot delete your own admin account.");
        }
        userRepository.delete(user);
    }
}
