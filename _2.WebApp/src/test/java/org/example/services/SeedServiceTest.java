package org.example.services;

import org.example.entities.UserEntity;
import org.example.repositories.RoleRepository;
import org.example.repositories.UserRepository;
import org.example.repositories.UserRoleRepository;
import org.junit.jupiter.api.Test;
import org.mockito.ArgumentCaptor;
import org.springframework.security.crypto.password.PasswordEncoder;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.Mockito.*;

class SeedServiceTest {

    private final RoleRepository roles = mock(RoleRepository.class);
    private final UserRepository users = mock(UserRepository.class);
    private final UserRoleRepository userRoles = mock(UserRoleRepository.class);
    private final PasswordEncoder encoder = mock(PasswordEncoder.class);

    private SeedService service(String password) {
        return new SeedService(roles, users, userRoles, encoder, "boss@shop.com", password);
    }

    @Test
    void emptyDatabase_createsAdminWithConfiguredCredentials() {
        when(users.count()).thenReturn(0L);
        when(encoder.encode("configured-pass")).thenReturn("hash");

        service("configured-pass").seedUserData();

        var captor = ArgumentCaptor.forClass(UserEntity.class);
        verify(users).save(captor.capture());
        assertThat(captor.getValue().getEmail()).isEqualTo("boss@shop.com");
        assertThat(captor.getValue().getPassword()).isEqualTo("hash");
        verify(userRoles).save(any());
    }

    @Test
    void noPasswordConfigured_generatesRandomPassword() {
        when(users.count()).thenReturn(0L);
        when(encoder.encode(anyString())).thenReturn("hash");

        service("").seedUserData();

        var captor = ArgumentCaptor.forClass(String.class);
        verify(encoder).encode(captor.capture());
        assertThat(captor.getValue()).hasSizeGreaterThanOrEqualTo(12).isNotEqualTo("123456");
    }

    @Test
    void existingUsers_nothingIsCreated() {
        when(users.count()).thenReturn(3L);

        service("x").seedUserData();

        verify(users, never()).save(any());
    }

    private static <T> T any() {
        return org.mockito.ArgumentMatchers.any();
    }
}
