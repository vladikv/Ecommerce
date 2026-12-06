package org.example.support;

import com.fasterxml.jackson.databind.JsonNode;
import org.junit.jupiter.api.AfterEach;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.context.TestConfiguration;
import org.springframework.boot.test.web.client.TestRestTemplate;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Import;
import org.springframework.context.annotation.Primary;
import org.springframework.core.io.ByteArrayResource;
import org.springframework.http.HttpEntity;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpMethod;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.test.context.DynamicPropertyRegistry;
import org.springframework.test.context.DynamicPropertySource;
import org.springframework.util.LinkedMultiValueMap;
import org.springframework.util.MultiValueMap;
import org.testcontainers.containers.MariaDBContainer;
import org.testcontainers.junit.jupiter.Testcontainers;

import javax.imageio.ImageIO;
import java.awt.image.BufferedImage;
import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.io.UncheckedIOException;
import java.nio.file.Files;
import java.util.List;
import java.util.Map;
import java.util.UUID;

/**
 * The whole application on a random port, called over real HTTP, on the same MariaDB as docker-compose.yml:
 * security filters, JWT, cookies, CORS, multipart uploads, Flyway and the real SQL all take part.
 * One container and one Spring context serve every subclass, so the data stays between tests:
 * each test makes its own users (unique emails) and products (unique names).
 * Skipped where Docker is not available; CI has it.
 */
@Testcontainers(disabledWithoutDocker = true)
@SpringBootTest(webEnvironment = SpringBootTest.WebEnvironment.RANDOM_PORT, properties = {
        "jwt.secret=aW50ZWdyYXRpb24tdGVzdHMtb25seS1ub3QtYS1yZWFsLWtleSE=",
        "app.admin.email=" + ApiIntegrationTest.ADMIN_EMAIL,
        "app.admin.password=" + ApiIntegrationTest.ADMIN_PASSWORD,
        "app.cors.allowed-origins=" + ApiIntegrationTest.FRONTEND_ORIGIN,
})
@Import(ApiIntegrationTest.TestClock.class)
public abstract class ApiIntegrationTest {
    protected static final String ADMIN_EMAIL = "admin@shop.test";
    protected static final String ADMIN_PASSWORD = "Admin-pass-123";
    protected static final String FRONTEND_ORIGIN = "http://localhost:5173";
    protected static final String PASSWORD = "secret123";

    // Started on first use, stopped by Testcontainers when the JVM exits.
    private static final MariaDBContainer<?> MARIADB = new MariaDBContainer<>("mariadb:11.4");

    @DynamicPropertySource
    static void environment(DynamicPropertyRegistry registry) throws IOException {
        MARIADB.start();
        registry.add("spring.datasource.url", MARIADB::getJdbcUrl);
        registry.add("spring.datasource.username", MARIADB::getUsername);
        registry.add("spring.datasource.password", MARIADB::getPassword);
        // Uploaded images go to a temporary folder instead of ./uploading
        var uploads = Files.createTempDirectory("shop-uploads").toString();
        registry.add("store.location", () -> uploads);
    }

    @TestConfiguration
    static class TestClock {
        @Bean
        @Primary
        MutableClock testClock() {
            return new MutableClock();
        }
    }

    @Autowired protected TestRestTemplate http;
    @Autowired protected MutableClock clock;

    @AfterEach
    void resetClock() {
        clock.reset();
    }

    // ---- requests ----

    protected ResponseEntity<JsonNode> call(HttpMethod method, String url, String token, Object body) {
        return call(method, url, headers(token), body);
    }

    protected ResponseEntity<JsonNode> call(HttpMethod method, String url, HttpHeaders headers, Object body) {
        return http.exchange(url, method, new HttpEntity<>(body, headers), JsonNode.class);
    }

    protected ResponseEntity<JsonNode> get(String url, String token) {
        return call(HttpMethod.GET, url, token, null);
    }

    protected ResponseEntity<JsonNode> post(String url, String token, Object body) {
        return call(HttpMethod.POST, url, token, body);
    }

    protected ResponseEntity<JsonNode> put(String url, String token, Object body) {
        return call(HttpMethod.PUT, url, token, body);
    }

    /** A multipart form, as the admin pages send it. Values that are byte[] become image files. */
    protected ResponseEntity<JsonNode> form(HttpMethod method, String url, String token, Map<String, ?> fields) {
        MultiValueMap<String, Object> parts = new LinkedMultiValueMap<>();
        fields.forEach((name, value) -> {
            if (value instanceof List<?> list) list.forEach(v -> parts.add(name, part(v)));
            else parts.add(name, part(value));
        });
        var headers = headers(token);
        headers.setContentType(MediaType.MULTIPART_FORM_DATA);
        return call(method, url, headers, parts);
    }

    private static Object part(Object value) {
        if (value instanceof byte[] bytes) {
            return new ByteArrayResource(bytes) {
                @Override
                public String getFilename() {
                    return "image.png";
                }
            };
        }
        return String.valueOf(value);
    }

    protected static HttpHeaders headers(String token) {
        var headers = new HttpHeaders();
        if (token != null) headers.setBearerAuth(token);
        return headers;
    }

    // ---- sessions ----

    /** The access token and the refresh cookie of one login. */
    protected record Session(String token, String refreshCookie) {
    }

    protected static String uniqueEmail(String name) {
        return name + "-" + UUID.randomUUID().toString().substring(0, 8) + "@shop.test";
    }

    protected Session register(String email) {
        var response = post("/api/account/register", null, Map.of(
                "email", email, "firstName", "Test", "lastName", "User", "phone", "+380671234567", "password", PASSWORD));
        return session(response);
    }

    protected Session login(String email, String password) {
        return session(post("/api/account/login", null, Map.of("email", email, "password", password)));
    }

    protected Session admin() {
        return login(ADMIN_EMAIL, ADMIN_PASSWORD);
    }

    /** POST /api/account/refresh with the given cookie (or none). */
    protected ResponseEntity<JsonNode> refresh(String refreshCookie) {
        return call(HttpMethod.POST, "/api/account/refresh", cookie(refreshCookie), null);
    }

    protected static HttpHeaders cookie(String refreshCookie) {
        var headers = new HttpHeaders();
        if (refreshCookie != null) headers.add(HttpHeaders.COOKIE, "refresh_token=" + refreshCookie);
        return headers;
    }

    protected static Session session(ResponseEntity<JsonNode> response) {
        if (!response.getStatusCode().is2xxSuccessful()) {
            throw new AssertionError("Expected a session, got " + response.getStatusCode() + " " + response.getBody());
        }
        var value = setCookie(response).split(";", 2)[0].substring("refresh_token=".length());
        return new Session(response.getBody().get("token").asText(), value);
    }

    /** The full Set-Cookie header for the refresh token, attributes included. */
    protected static String setCookie(ResponseEntity<?> response) {
        return response.getHeaders().getOrEmpty(HttpHeaders.SET_COOKIE).stream()
                .filter(c -> c.startsWith("refresh_token="))
                .findFirst()
                .orElseThrow(() -> new AssertionError("No refresh_token cookie in " + response.getHeaders()));
    }

    // ---- data ----

    /** A small real PNG: the server decodes and resizes every upload. */
    protected static byte[] png() {
        try {
            var out = new ByteArrayOutputStream();
            ImageIO.write(new BufferedImage(40, 30, BufferedImage.TYPE_INT_RGB), "png", out);
            return out.toByteArray();
        } catch (IOException e) {
            throw new UncheckedIOException(e);
        }
    }
}
