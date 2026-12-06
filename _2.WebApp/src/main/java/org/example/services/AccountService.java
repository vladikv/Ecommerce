package org.example.services;

import lombok.RequiredArgsConstructor;
import org.example.configuration.security.JwtService;
import org.example.constants.Roles;
import org.example.auth.RefreshTokenService;
import org.example.dto.account.AuthSession;
import org.example.dto.account.LoginDto;
import org.example.dto.account.ProfileDTO;
import org.example.dto.account.RegisterDTO;
import org.example.entities.UserEntity;
import org.example.entities.UserRoleEntity;
import org.example.exception.EmailAlreadyExistsException;
import org.example.exception.ResourceNotFoundException;
import org.example.mappers.AccountMapper;
import org.example.repositories.RoleRepository;
import org.example.repositories.UserRepository;
import org.example.repositories.UserRoleRepository;
import org.springframework.security.authentication.BadCredentialsException;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@RequiredArgsConstructor
public class AccountService {

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;
    private final JwtService jwtService;
    private final AccountMapper accountMapper;
    private final RoleRepository roleRepository;
    private final UserRoleRepository userRoleRepository;
    private final RefreshTokenService refreshTokenService;

    public ProfileDTO profile(String email) {
        var user = userRepository.findByEmail(email).orElseThrow(() -> new ResourceNotFoundException("User", email));
        return new ProfileDTO(user.getEmail(), user.getFirstName(), user.getLastName(), user.getPhone());
    }

    @Transactional
    public AuthSession login(LoginDto request) {
        // Same exception for unknown email and wrong password: do not reveal which accounts exist
        var user = userRepository.findByEmail(request.getEmail())
                .orElseThrow(() -> new BadCredentialsException("Invalid email or password"));
        if (!passwordEncoder.matches(request.getPassword(), user.getPassword())) {
            throw new BadCredentialsException("Invalid email or password");
        }
        return startSession(user);
    }

    /** Creates the account with the "user" role and logs it in right away. */
    @Transactional
    public AuthSession register(RegisterDTO request) {
        if (userRepository.findByEmail(request.getEmail()).isPresent()) {
            throw new EmailAlreadyExistsException(request.getEmail());
        }
        var userRole = roleRepository.findByName(Roles.User);
        if (userRole == null) {
            throw new IllegalStateException("Role '" + Roles.User + "' is missing: roles are seeded on startup");
        }
        UserEntity newUser = accountMapper.itemDtoToUser(request);
        newUser.setPassword(passwordEncoder.encode(request.getPassword()));
        userRepository.save(newUser);
        userRoleRepository.save(UserRoleEntity.builder().user(newUser).role(userRole).build());
        return startSession(newUser);
    }

    /**
     * A new access token (and a new refresh token) for a valid refresh token.
     * Not @Transactional on purpose: when rotate() detects a stolen token it revokes every session and then
     * throws; an outer transaction here would roll that revocation back.
     */
    public AuthSession refresh(String refreshToken) {
        var rotation = refreshTokenService.rotate(refreshToken);
        return new AuthSession(jwtService.generateAccessToken(rotation.user()), rotation.refreshToken(),
                refreshTokenService.lifetime());
    }

    @Transactional
    public void logout(String refreshToken) {
        refreshTokenService.revoke(refreshToken);
    }

    private AuthSession startSession(UserEntity user) {
        return new AuthSession(jwtService.generateAccessToken(user), refreshTokenService.issue(user),
                refreshTokenService.lifetime());
    }
}
