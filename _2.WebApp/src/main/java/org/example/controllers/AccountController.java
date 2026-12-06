package org.example.controllers;

import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.example.auth.RefreshCookies;
import org.example.dto.account.AuthResponseDto;
import org.example.dto.account.AuthSession;
import org.example.dto.account.LoginDto;
import org.example.dto.account.ProfileDTO;
import org.example.dto.account.RegisterDTO;
import org.example.exception.ErrorResponse;
import org.example.exception.InvalidRefreshTokenException;
import org.example.services.AccountService;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.web.bind.annotation.*;

/**
 * Login, sign-up and the session. The short-lived access token goes in the response body;
 * the refresh token only ever travels in an HttpOnly cookie.
 * Errors (400 validation, 401 bad credentials or session, 409 email taken) are handled by GlobalExceptionHandler.
 */
@RestController
@RequestMapping("api/account")
@RequiredArgsConstructor
public class AccountController {
    private final AccountService service;
    private final RefreshCookies cookies;

    /** Signed-in users only (see SecurityConfiguration), unlike the rest of /api/account. */
    @GetMapping("me")
    public ResponseEntity<ProfileDTO> me(@AuthenticationPrincipal UserDetails user) {
        return ResponseEntity.ok(service.profile(user.getUsername()));
    }

    @PostMapping("login")
    public ResponseEntity<AuthResponseDto> login(@Valid @RequestBody LoginDto dto) {
        return withSession(HttpStatus.OK, service.login(dto));
    }

    @PostMapping("register")
    public ResponseEntity<AuthResponseDto> register(@Valid @RequestBody RegisterDTO registrationRequest) {
        return withSession(HttpStatus.CREATED, service.register(registrationRequest));
    }

    /**
     * A new access token for the refresh cookie; the cookie is replaced too (rotation).
     * 401 and a cleared cookie when the session is over: the client must log in again.
     */
    @PostMapping("refresh")
    public ResponseEntity<?> refresh(@CookieValue(name = RefreshCookies.NAME, required = false) String token) {
        try {
            return withSession(HttpStatus.OK, service.refresh(token));
        } catch (InvalidRefreshTokenException ex) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED)
                    .header(HttpHeaders.SET_COOKIE, cookies.clear())
                    .body(ErrorResponse.of(401, "Unauthorized", "Your session has ended. Please log in again."));
        }
    }

    /** Ends this session: the refresh token is revoked and the cookie removed. Always 204. */
    @PostMapping("logout")
    public ResponseEntity<Void> logout(@CookieValue(name = RefreshCookies.NAME, required = false) String token) {
        service.logout(token);
        return ResponseEntity.noContent().header(HttpHeaders.SET_COOKIE, cookies.clear()).build();
    }

    private ResponseEntity<AuthResponseDto> withSession(HttpStatus status, AuthSession session) {
        return ResponseEntity.status(status)
                .header(HttpHeaders.SET_COOKIE, cookies.create(session.refreshToken(), session.refreshMaxAge()))
                .body(new AuthResponseDto(session.accessToken()));
    }
}
