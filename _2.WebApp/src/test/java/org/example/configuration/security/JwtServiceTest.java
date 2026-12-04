package org.example.configuration.security;

import org.example.entities.UserEntity;
import org.example.repositories.UserRoleRepository;
import org.junit.jupiter.api.Test;

import java.util.Base64;
import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;

class JwtServiceTest {

    private static String key(char c) {
        return Base64.getEncoder().encodeToString(String.valueOf(c).repeat(32).getBytes());
    }

    @Test
    void generatedToken_isValidAndCarriesUserData() {
        var roles = mock(UserRoleRepository.class);
        when(roles.findByUser(any())).thenReturn(List.of());
        var service = new JwtService(roles, key('a'), "test");
        var user = UserEntity.builder().id(7).email("user@gmail.com").build();

        var token = service.generateAccessToken(user);

        assertThat(service.validate(token)).isTrue();
        assertThat(service.getUserId(token)).isEqualTo("7");
        assertThat(service.getUsername(token)).isEqualTo("user@gmail.com");
    }

    @Test
    void tokenSignedWithAnotherSecret_isRejected() {
        var roles = mock(UserRoleRepository.class);
        when(roles.findByUser(any())).thenReturn(List.of());
        var token = new JwtService(roles, key('a'), "test")
                .generateAccessToken(UserEntity.builder().id(1).email("x@gmail.com").build());

        assertThat(new JwtService(roles, key('b'), "test").validate(token)).isFalse();
    }

    @Test
    void missingSecret_failsFast() {
        assertThatThrownBy(() -> new JwtService(mock(UserRoleRepository.class), "", "test"))
                .isInstanceOf(IllegalStateException.class);
    }
}
