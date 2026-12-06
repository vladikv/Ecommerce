package org.example.controllers;

import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.example.dto.account.AuthResponseDto;
import org.example.dto.account.LoginDto;
import org.example.dto.account.RegisterDTO;
import org.example.services.AccountService;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.example.dto.account.ProfileDTO;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

/** Errors (400 validation, 401 bad credentials, 409 email taken) are handled by GlobalExceptionHandler. */
@RestController
@RequestMapping("api/account")
@RequiredArgsConstructor
public class AccountController {
    private final AccountService service;

    /** Signed-in users only (see SecurityConfiguration), unlike the rest of /api/account. */
    @GetMapping("me")
    public ResponseEntity<ProfileDTO> me(@AuthenticationPrincipal UserDetails user) {
        return ResponseEntity.ok(service.profile(user.getUsername()));
    }

    @PostMapping("login")
    public ResponseEntity<AuthResponseDto> login(@Valid @RequestBody LoginDto dto) {
        return ResponseEntity.ok(service.login(dto));
    }

    @PostMapping("register")
    public ResponseEntity<AuthResponseDto> register(@Valid @RequestBody RegisterDTO registrationRequest) {
        return ResponseEntity.status(HttpStatus.CREATED).body(service.register(registrationRequest));
    }
}
