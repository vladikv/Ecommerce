package org.example.auth;

import org.example.entities.RefreshTokenEntity;
import org.example.entities.UserEntity;
import org.example.exception.InvalidRefreshTokenException;
import org.example.repositories.RefreshTokenRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.security.SecureRandom;
import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.util.Base64;
import java.util.HexFormat;

/**
 * Long-lived refresh tokens with rotation: every use returns a new token and revokes the old one.
 * Using an exchanged token again means it was copied, so all the user's sessions end; except within
 * a short grace period, when it is two tabs refreshing at the same moment with the same cookie.
 */
@Service
public class RefreshTokenService {
    private static final Logger log = LoggerFactory.getLogger(RefreshTokenService.class);
    static final Duration REUSE_GRACE = Duration.ofSeconds(30);

    private final RefreshTokenRepository repository;
    private final Clock clock;
    private final Duration lifetime;
    private final SecureRandom random = new SecureRandom();

    public RefreshTokenService(RefreshTokenRepository repository, Clock clock,
                               @Value("${app.auth.refresh-token-days:30}") long lifetimeDays) {
        this.repository = repository;
        this.clock = clock;
        this.lifetime = Duration.ofDays(lifetimeDays);
    }

    public Duration lifetime() {
        return lifetime;
    }

    /** A new session for the user; returns the raw token for the cookie (never stored). */
    @Transactional
    public String issue(UserEntity user) {
        var now = Instant.now(clock);
        repository.deleteExpired(user, now);
        var raw = newRawToken();
        repository.save(RefreshTokenEntity.builder()
                .user(user).tokenHash(hash(raw)).createdAt(now).expiresAt(now.plus(lifetime)).build());
        return raw;
    }

    /** Exchanges a token for a new one. noRollbackFor: revoking all sessions on reuse must stay saved. */
    @Transactional(noRollbackFor = InvalidRefreshTokenException.class)
    public Rotation rotate(String raw) {
        if (raw == null || raw.isBlank()) throw new InvalidRefreshTokenException("No session");
        var now = Instant.now(clock);
        var token = repository.findByTokenHash(hash(raw))
                .orElseThrow(() -> new InvalidRefreshTokenException("Unknown session"));
        var user = token.getUser();

        if (token.getRevokedAt() != null) {
            // Logged out or already caught as stolen: someone still holds a copy.
            throw reuse(user, now);
        }
        if (token.getRotatedAt() != null) {
            if (!now.isAfter(token.getRotatedAt().plus(REUSE_GRACE))) {
                // Another tab exchanged this same cookie a moment ago: let this one in too.
                return new Rotation(user, issue(user));
            }
            throw reuse(user, now);
        }
        if (!token.getExpiresAt().isAfter(now)) {
            throw new InvalidRefreshTokenException("Session expired");
        }
        token.setRotatedAt(now);
        return new Rotation(user, issue(user));
    }

    /** An old token came back: it was copied. End every session of the user so the copy is useless. */
    private InvalidRefreshTokenException reuse(UserEntity user, Instant now) {
        int revoked = repository.revokeAll(user, now);
        log.warn("Refresh token reuse for user {}: revoked {} session(s)", user.getId(), revoked);
        return new InvalidRefreshTokenException("Session was already used");
    }

    /** Logout: this session only. Unknown or already revoked tokens are fine. */
    @Transactional
    public void revoke(String raw) {
        if (raw == null || raw.isBlank()) return;
        repository.findByTokenHash(hash(raw)).filter(t -> t.getRevokedAt() == null)
                .ifPresent(t -> t.setRevokedAt(Instant.now(clock)));
    }

    public record Rotation(UserEntity user, String refreshToken) {
    }

    private String newRawToken() {
        byte[] bytes = new byte[32];
        random.nextBytes(bytes);
        return Base64.getUrlEncoder().withoutPadding().encodeToString(bytes);
    }

    static String hash(String raw) {
        try {
            var digest = MessageDigest.getInstance("SHA-256").digest(raw.getBytes(StandardCharsets.UTF_8));
            return HexFormat.of().formatHex(digest);
        } catch (NoSuchAlgorithmException e) {
            throw new IllegalStateException(e);
        }
    }
}
