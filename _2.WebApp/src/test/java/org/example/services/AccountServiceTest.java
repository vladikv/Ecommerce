package org.example.services;

import org.example.configuration.security.JwtService;
import org.example.constants.Roles;
import org.example.dto.account.LoginDto;
import org.example.dto.account.RegisterDTO;
import org.example.entities.RoleEntity;
import org.example.entities.UserEntity;
import org.example.entities.UserRoleEntity;
import org.example.exception.EmailAlreadyExistsException;
import org.example.mappers.AccountMapper;
import org.example.repositories.RoleRepository;
import org.example.repositories.UserRepository;
import org.example.repositories.UserRoleRepository;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.example.auth.RefreshTokenService;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.security.authentication.BadCredentialsException;
import org.springframework.security.crypto.password.PasswordEncoder;

import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class AccountServiceTest {

    @Mock private UserRepository userRepository;
    @Mock private PasswordEncoder passwordEncoder;
    @Mock private JwtService jwtService;
    @Mock private AccountMapper accountMapper;
    @Mock private RoleRepository roleRepository;
    @Mock private UserRoleRepository userRoleRepository;
    @Mock private RefreshTokenService refreshTokenService;

    @InjectMocks private AccountService accountService;

    private UserEntity user() {
        return UserEntity.builder().id(1).email("admin@gmail.com").password("hashed").build();
    }

    @Test
    void login_withValidCredentials_returnsToken() {
        var user = user();
        when(userRepository.findByEmail("admin@gmail.com")).thenReturn(Optional.of(user));
        when(passwordEncoder.matches("secret", "hashed")).thenReturn(true);
        when(jwtService.generateAccessToken(user)).thenReturn("jwt-token");
        when(refreshTokenService.issue(user)).thenReturn("refresh-token");

        var result = accountService.login(new LoginDto("admin@gmail.com", "secret"));

        assertThat(result.accessToken()).isEqualTo("jwt-token");
        assertThat(result.refreshToken()).isEqualTo("refresh-token");
    }

    @Test
    void login_withWrongPassword_throwsAndDoesNotIssueToken() {
        when(userRepository.findByEmail("admin@gmail.com")).thenReturn(Optional.of(user()));
        when(passwordEncoder.matches("wrong", "hashed")).thenReturn(false);

        assertThatThrownBy(() -> accountService.login(new LoginDto("admin@gmail.com", "wrong")))
                .isInstanceOf(BadCredentialsException.class);
        verify(jwtService, never()).generateAccessToken(any());
        verifyNoInteractions(refreshTokenService);
    }

    @Test
    void login_withUnknownEmail_throwsSameErrorAsWrongPassword() {
        when(userRepository.findByEmail("nobody@gmail.com")).thenReturn(Optional.empty());

        assertThatThrownBy(() -> accountService.login(new LoginDto("nobody@gmail.com", "secret")))
                .isInstanceOf(BadCredentialsException.class);
    }

    @Test
    void register_withExistingEmail_throwsAndDoesNotSave() {
        when(userRepository.findByEmail("admin@gmail.com")).thenReturn(Optional.of(user()));
        var dto = RegisterDTO.builder().email("admin@gmail.com").password("secret").build();

        assertThatThrownBy(() -> accountService.register(dto))
                .isInstanceOf(EmailAlreadyExistsException.class);
        verify(userRepository, never()).save(any());
    }

    @Test
    void register_newUser_savesEncodedPasswordAssignsUserRoleAndReturnsToken() {
        var dto = RegisterDTO.builder().email("new@gmail.com").password("secret").build();
        var newUser = UserEntity.builder().email("new@gmail.com").build();
        var userRole = RoleEntity.builder().id(2).name(Roles.User).build();
        when(userRepository.findByEmail("new@gmail.com")).thenReturn(Optional.empty());
        when(roleRepository.findByName(Roles.User)).thenReturn(userRole);
        when(accountMapper.itemDtoToUser(dto)).thenReturn(newUser);
        when(passwordEncoder.encode("secret")).thenReturn("encoded");
        when(jwtService.generateAccessToken(newUser)).thenReturn("jwt-token");

        var result = accountService.register(dto);

        var userCaptor = ArgumentCaptor.forClass(UserEntity.class);
        verify(userRepository).save(userCaptor.capture());
        assertThat(userCaptor.getValue().getPassword()).isEqualTo("encoded");

        var roleCaptor = ArgumentCaptor.forClass(UserRoleEntity.class);
        verify(userRoleRepository).save(roleCaptor.capture());
        assertThat(roleCaptor.getValue().getUser()).isSameAs(newUser);
        assertThat(roleCaptor.getValue().getRole().getName()).isEqualTo(Roles.User);

        assertThat(result.accessToken()).isEqualTo("jwt-token");
        verify(refreshTokenService).issue(newUser);
    }

    @Test
    void register_whenUserRoleIsMissing_failsBeforeSaving() {
        var dto = RegisterDTO.builder().email("new@gmail.com").password("secret").build();
        when(userRepository.findByEmail("new@gmail.com")).thenReturn(Optional.empty());
        when(roleRepository.findByName(Roles.User)).thenReturn(null);

        assertThatThrownBy(() -> accountService.register(dto)).isInstanceOf(IllegalStateException.class);
        verify(userRepository, never()).save(any());
    }
}
