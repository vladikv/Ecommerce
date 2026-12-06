package org.example.repositories;

import org.example.entities.RefreshTokenEntity;
import org.example.entities.UserEntity;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.stereotype.Repository;

import java.time.Instant;
import java.util.Optional;

@Repository
public interface RefreshTokenRepository extends JpaRepository<RefreshTokenEntity, Integer> {
    Optional<RefreshTokenEntity> findByTokenHash(String tokenHash);

    /**
     * Ends every session of the user, e.g. when a stolen token is detected.
     * A bulk update skips tokens already loaded in memory: flush before, clear after, so nobody reads a stale one.
     */
    @Modifying(flushAutomatically = true, clearAutomatically = true)
    @Query("update RefreshTokenEntity t set t.revokedAt = :now where t.user = :user and t.revokedAt is null")
    int revokeAll(UserEntity user, Instant now);

    @Modifying
    @Query("delete from RefreshTokenEntity t where t.user = :user and t.expiresAt < :now")
    void deleteExpired(UserEntity user, Instant now);
}
