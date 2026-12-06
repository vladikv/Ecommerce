package org.example.auth;

import org.example.entities.UserEntity;
import org.example.exception.InvalidRefreshTokenException;
import org.example.repositories.RefreshTokenRepository;
import org.example.repositories.UserRepository;
import org.example.services.SeedService;
import org.example.storage.StorageService;
import org.example.support.H2JpaTest;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.TestConfiguration;
import org.springframework.boot.test.mock.mockito.MockBean;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Import;

import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.time.ZoneId;
import java.time.ZoneOffset;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

/** Rotation, expiry, logout and theft detection against a real (in-memory) database, with a clock we move. */
@H2JpaTest
@Import({RefreshTokenService.class, RefreshTokenServiceTest.Clocks.class})
class RefreshTokenServiceTest {

    /** A clock the test can move forward. */
    static class TestClock extends Clock {
        Instant now = Instant.parse("2026-12-06T12:00:00Z");

        void advance(Duration d) {
            now = now.plus(d);
        }

        @Override public ZoneId getZone() { return ZoneOffset.UTC; }
        @Override public Clock withZone(ZoneId zone) { return this; }
        @Override public Instant instant() { return now; }
    }

    @TestConfiguration
    static class Clocks {
        @Bean
        TestClock clock() {
            return new TestClock();
        }
    }

    @MockBean private StorageService storageService;
    @MockBean private SeedService seedService;

    @Autowired private RefreshTokenService service;
    @Autowired private RefreshTokenRepository tokens;
    @Autowired private UserRepository users;
    @Autowired private TestClock clock;

    private UserEntity anna;

    @BeforeEach
    void setUp() {
        anna = users.save(UserEntity.builder().email("anna@shop.com").firstName("A").lastName("K").phone("1").password("x").build());
    }

    @Test
    void storesOnlyAHash_ofALongRandomToken() {
        var raw = service.issue(anna);

        assertThat(raw).hasSizeGreaterThanOrEqualTo(43);
        var stored = tokens.findAll().get(0);
        assertThat(stored.getTokenHash()).hasSize(64).isNotEqualTo(raw).isEqualTo(RefreshTokenService.hash(raw));
        assertThat(stored.getExpiresAt()).isEqualTo(clock.now.plus(Duration.ofDays(30)));
    }

    @Test
    void rotation_returnsANewToken_andTheOldOneStopsWorking() {
        var first = service.issue(anna);

        var rotation = service.rotate(first);

        assertThat(rotation.user().getEmail()).isEqualTo("anna@shop.com");
        assertThat(rotation.refreshToken()).isNotEqualTo(first);
        assertThat(service.rotate(rotation.refreshToken()).refreshToken()).isNotBlank();
    }

    @Test
    void reusingAnOldToken_endsEverySessionOfTheUser() {
        var stolen = service.issue(anna);
        var otherDevice = service.issue(anna);
        var current = service.rotate(stolen).refreshToken();
        clock.advance(Duration.ofMinutes(5));
        tokens.flush();

        assertThatThrownBy(() -> service.rotate(stolen))
                .isInstanceOf(InvalidRefreshTokenException.class).hasMessage("Session was already used");
        // The thief's copy and every real session of the user are dead now, with no grace period.
        assertThatThrownBy(() -> service.rotate(current)).isInstanceOf(InvalidRefreshTokenException.class);
        assertThatThrownBy(() -> service.rotate(otherDevice)).isInstanceOf(InvalidRefreshTokenException.class);
    }

    @Test
    void twoTabsRefreshingAtOnce_bothStaySignedIn() {
        var shared = service.issue(anna);
        var tabA = service.rotate(shared).refreshToken();
        clock.advance(Duration.ofSeconds(5));

        var tabB = service.rotate(shared).refreshToken();

        assertThat(tabB).isNotEqualTo(tabA);
        assertThat(service.rotate(tabA).refreshToken()).isNotBlank();
        assertThat(service.rotate(tabB).refreshToken()).isNotBlank();
    }

    @Test
    void expiredTokens_areRejected_andCleanedUpLater() {
        var old = service.issue(anna);
        clock.advance(Duration.ofDays(30));

        assertThatThrownBy(() -> service.rotate(old))
                .isInstanceOf(InvalidRefreshTokenException.class).hasMessage("Session expired");

        clock.advance(Duration.ofSeconds(1));
        service.issue(anna);
        assertThat(tokens.count()).isEqualTo(1);
    }

    @Test
    void logout_revokesOnlyThisSession() {
        var laptop = service.issue(anna);
        var phone = service.issue(anna);

        service.revoke(laptop);
        service.revoke(laptop);
        service.revoke("never-issued");
        service.revoke(null);

        assertThat(service.rotate(phone).refreshToken()).isNotBlank();
        assertThatThrownBy(() -> service.rotate(laptop)).isInstanceOf(InvalidRefreshTokenException.class);
    }

    @Test
    void missingAndUnknownTokens_areRejected() {
        assertThatThrownBy(() -> service.rotate(null)).isInstanceOf(InvalidRefreshTokenException.class);
        assertThatThrownBy(() -> service.rotate("")).isInstanceOf(InvalidRefreshTokenException.class);
        assertThatThrownBy(() -> service.rotate("made-up")).isInstanceOf(InvalidRefreshTokenException.class)
                .hasMessage("Unknown session");
    }
}
