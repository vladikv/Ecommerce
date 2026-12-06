package org.example.auth;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.ResponseCookie;
import org.springframework.stereotype.Component;

import java.time.Duration;

/**
 * The refresh token cookie: HttpOnly (scripts cannot read it) and sent only to /api/account,
 * where refresh and logout live. Secure and SameSite come from the environment: local http needs
 * Secure=false; a frontend on another domain needs SameSite=None with Secure=true (HTTPS).
 */
@Component
public class RefreshCookies {
    public static final String NAME = "refresh_token";
    static final String PATH = "/api/account";

    private final boolean secure;
    private final String sameSite;

    public RefreshCookies(@Value("${app.auth.cookie-secure:false}") boolean secure,
                          @Value("${app.auth.cookie-same-site:Lax}") String sameSite) {
        this.secure = secure;
        this.sameSite = sameSite;
    }

    public String create(String token, Duration maxAge) {
        return build(token, maxAge);
    }

    /** Tells the browser to drop the cookie. */
    public String clear() {
        return build("", Duration.ZERO);
    }

    private String build(String value, Duration maxAge) {
        return ResponseCookie.from(NAME, value)
                .httpOnly(true).secure(secure).sameSite(sameSite).path(PATH).maxAge(maxAge)
                .build().toString();
    }
}
