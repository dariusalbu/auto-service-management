package com.autoservice.backend.controller;

import com.autoservice.backend.dto.AdminUserRequestDTO;
import com.autoservice.backend.dto.UserDTO;
import com.autoservice.backend.service.UserService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.security.Principal;
import java.util.List;

@RestController
@RequestMapping("/api/admin/users")
@RequiredArgsConstructor
public class AdminUserController {

    private final UserService userService;

    @GetMapping
    public ResponseEntity<List<UserDTO>> getAllUsers() {
        return ResponseEntity.ok(userService.getAllUsers());
    }

    @PostMapping
    public ResponseEntity<UserDTO> createUser(@RequestBody AdminUserRequestDTO dto) {
        return ResponseEntity.status(HttpStatus.CREATED).body(userService.createUserByAdmin(dto));
    }

    @PutMapping("/{id}")
    public ResponseEntity<UserDTO> updateUser(@PathVariable Long id, @RequestBody AdminUserRequestDTO dto) {
        return ResponseEntity.ok(userService.updateUserByAdmin(id, dto));
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> deleteUser(@PathVariable Long id, Principal principal) {
        userService.deleteUserByAdmin(id, principal != null ? principal.getName() : "");
        return ResponseEntity.noContent().build();
    }
}
