package org.example.integration;

import org.example.support.ApiIntegrationTest;
import org.junit.jupiter.api.Test;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpMethod;
import org.springframework.http.HttpStatus;

import java.time.Duration;
import java.util.Map;

import static org.assertj.core.api.Assertions.assertThat;

/** Sign-up, login, refresh-token rotation, theft detection, logout and CORS, end to end on MariaDB. */
class AuthFlowIntegrationTest extends ApiIntegrationTest {

    @Test
    void signUpReturnsAnAccessTokenAndAnHttpOnlyRefreshCookie() {
        var email = uniqueEmail("anna");
        var response = post("/api/account/register", null, Map.of(
                "email", email, "firstName", "Anna", "lastName", "K", "phone", "+380671234567", "password", PASSWORD));

        assertThat(response.getStatusCode()).isEqualTo(HttpStatus.CREATED);
        assertThat(setCookie(response))
                .contains("HttpOnly", "Path=/api/account", "SameSite=Lax", "Max-Age=" + Duration.ofDays(30).toSeconds());
        var token = response.getBody().get("token").asText();

        var me = get("/api/account/me", token);
        assertThat(me.getStatusCode()).isEqualTo(HttpStatus.OK);
        assertThat(me.getBody().get("email").asText()).isEqualTo(email);
        assertThat(me.getBody().get("firstName").asText()).isEqualTo("Anna");
    }

    @Test
    void protectedEndpointsAnswer401WithoutAValidToken() {
        assertThat(get("/api/account/me", null).getStatusCode()).isEqualTo(HttpStatus.UNAUTHORIZED);
        // An expired or forged token is treated as no token: 401, which tells the client to refresh.
        assertThat(get("/api/account/me", "not-a-jwt").getStatusCode()).isEqualTo(HttpStatus.UNAUTHORIZED);
        // Public pages still work with a bad token.
        assertThat(get("/api/products", "not-a-jwt").getStatusCode()).isEqualTo(HttpStatus.OK);
    }

    @Test
    void loginAndSignUpErrors() {
        var email = uniqueEmail("boris");
        register(email);

        var wrongPassword = post("/api/account/login", null, Map.of("email", email, "password", "wrong-one"));
        assertThat(wrongPassword.getStatusCode()).isEqualTo(HttpStatus.UNAUTHORIZED);
        assertThat(wrongPassword.getBody().get("message").asText()).isEqualTo("Invalid email or password");

        var taken = post("/api/account/register", null, Map.of(
                "email", email, "firstName", "B", "lastName", "B", "phone", "123", "password", PASSWORD));
        assertThat(taken.getStatusCode()).isEqualTo(HttpStatus.CONFLICT);

        assertThat(login(email, PASSWORD).token()).isNotBlank();
    }

    @Test
    void refreshRotatesTheCookieAndGivesAWorkingAccessToken() {
        var email = uniqueEmail("clara");
        var first = register(email);

        var second = session(refresh(first.refreshCookie()));
        assertThat(second.refreshCookie()).isNotEqualTo(first.refreshCookie());
        assertThat(get("/api/account/me", second.token()).getBody().get("email").asText()).isEqualTo(email);

        var third = session(refresh(second.refreshCookie()));
        assertThat(third.refreshCookie()).isNotEqualTo(second.refreshCookie());
    }

    @Test
    void twoTabsRefreshingWithTheSameCookieAtOnceBothStaySignedIn() {
        var start = register(uniqueEmail("dmytro"));

        assertThat(refresh(start.refreshCookie()).getStatusCode()).isEqualTo(HttpStatus.OK);
        assertThat(refresh(start.refreshCookie()).getStatusCode()).isEqualTo(HttpStatus.OK);
    }

    @Test
    void anOldCookieComingBackEndsEverySessionOfTheUser() {
        var email = uniqueEmail("eva");
        var laptop = register(email);
        var phone = login(email, PASSWORD);
        var laptopNow = session(refresh(laptop.refreshCookie()));

        // Past the grace period, the exchanged cookie is used again: someone copied it.
        clock.advance(Duration.ofSeconds(31));
        var stolen = refresh(laptop.refreshCookie());

        assertThat(stolen.getStatusCode()).isEqualTo(HttpStatus.UNAUTHORIZED);
        assertThat(setCookie(stolen)).startsWith("refresh_token=;").contains("Max-Age=0");
        assertThat(refresh(laptopNow.refreshCookie()).getStatusCode()).isEqualTo(HttpStatus.UNAUTHORIZED);
        assertThat(refresh(phone.refreshCookie()).getStatusCode()).isEqualTo(HttpStatus.UNAUTHORIZED);
        // A new login still works.
        assertThat(login(email, PASSWORD).token()).isNotBlank();
    }

    @Test
    void logoutEndsThisSessionOnly() {
        var email = uniqueEmail("fedir");
        var laptop = register(email);
        var phone = login(email, PASSWORD);

        var logout = call(HttpMethod.POST, "/api/account/logout", cookie(laptop.refreshCookie()), null);
        assertThat(logout.getStatusCode()).isEqualTo(HttpStatus.NO_CONTENT);
        assertThat(setCookie(logout)).contains("Max-Age=0");

        var phoneNow = session(refresh(phone.refreshCookie()));
        assertThat(phoneNow.token()).isNotBlank();

        // The logged-out cookie must not work again; coming back at all counts as theft, so the phone is out too.
        assertThat(refresh(laptop.refreshCookie()).getStatusCode()).isEqualTo(HttpStatus.UNAUTHORIZED);
        assertThat(refresh(phoneNow.refreshCookie()).getStatusCode()).isEqualTo(HttpStatus.UNAUTHORIZED);
    }

    @Test
    void refreshWithoutOrWithAnUnknownCookieIs401() {
        assertThat(refresh(null).getStatusCode()).isEqualTo(HttpStatus.UNAUTHORIZED);
        assertThat(refresh("made-up").getStatusCode()).isEqualTo(HttpStatus.UNAUTHORIZED);
        assertThat(call(HttpMethod.POST, "/api/account/logout", cookie(null), null).getStatusCode())
                .isEqualTo(HttpStatus.NO_CONTENT);
    }

    @Test
    void corsLetsOnlyTheFrontendSendCookies() {
        var allowed = preflight(FRONTEND_ORIGIN);
        assertThat(allowed.getStatusCode()).isEqualTo(HttpStatus.OK);
        assertThat(allowed.getHeaders().getAccessControlAllowOrigin()).isEqualTo(FRONTEND_ORIGIN);
        assertThat(allowed.getHeaders().getAccessControlAllowCredentials()).isTrue();

        var other = preflight("https://evil.example");
        assertThat(other.getStatusCode()).isEqualTo(HttpStatus.FORBIDDEN);
        assertThat(other.getHeaders().getAccessControlAllowOrigin()).isNull();
    }

    private org.springframework.http.ResponseEntity<String> preflight(String origin) {
        var headers = new HttpHeaders();
        headers.setOrigin(origin);
        headers.setAccessControlRequestMethod(HttpMethod.POST);
        return http.exchange("/api/account/refresh", HttpMethod.OPTIONS,
                new org.springframework.http.HttpEntity<>(headers), String.class);
    }
}
