package org.example.entities;

import jakarta.persistence.*;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.time.Instant;

/**
 * A refresh token. Only its SHA-256 hash is stored: a leaked database does not hand out sessions.
 * A used token keeps its row (rotatedAt set), so a second use of it can be recognised as theft.
 */
@Getter
@Setter
@Builder
@NoArgsConstructor
@AllArgsConstructor
@Entity
@Table(name = "tbl_refresh_tokens",
        uniqueConstraints = @UniqueConstraint(name = "uk_refresh_token_hash", columnNames = "token_hash"),
        indexes = @Index(name = "ix_refresh_tokens_user", columnList = "user_id"))
public class RefreshTokenEntity {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private int id;

    @ManyToOne(optional = false)
    @JoinColumn(name = "user_id", nullable = false)
    private UserEntity user;

    /** Hex SHA-256 of the token the browser holds. */
    @Column(name = "token_hash", length = 64, nullable = false)
    private String tokenHash;

    @Column(nullable = false)
    private Instant createdAt;

    @Column(nullable = false)
    private Instant expiresAt;

    /** Set when the token was exchanged for a new one; a few seconds later a second use means a copy. */
    private Instant rotatedAt;

    /** Set on logout or when theft was detected: the token is dead, with no grace period. */
    private Instant revokedAt;
}
