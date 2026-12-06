package org.example.dto.account;

import java.time.Duration;

/** What a login, sign-up or refresh produces: the access token for the body, the refresh token for the cookie. */
public record AuthSession(String accessToken, String refreshToken, Duration refreshMaxAge) {
}
