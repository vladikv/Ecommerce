package org.example.services;

import lombok.RequiredArgsConstructor;
import org.example.configuration.security.JwtService;
import org.example.constants.Roles;
import org.example.dto.account.AuthResponseDto;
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

    public ProfileDTO profile(String email) {
        var user = userRepository.findByEmail(email).orElseThrow(() -> new ResourceNotFoundException("User", email));
        return new ProfileDTO(user.getEmail(), user.getFirstName(), user.getLastName(), user.getPhone());
    }

    public AuthResponseDto login(LoginDto request) {
        // Same exception for unknown email and wrong password: do not reveal which accounts exist
        var user = userRepository.findByEmail(request.getEmail())
                .orElseThrow(() -> new BadCredentialsException("Invalid email or password"));
        if (!passwordEncoder.matches(request.getPassword(), user.getPassword())) {
            throw new BadCredentialsException("Invalid email or password");
        }
        var jwtToken = jwtService.generateAccessToken(user);
        return AuthResponseDto.builder()
                .token(jwtToken)
                .build();
    }

    /** Creates the account with the "user" role and logs it in right away. */
    @Transactional
    public AuthResponseDto register(RegisterDTO request) {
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
        return AuthResponseDto.builder()
                .token(jwtService.generateAccessToken(newUser))
                .build();
    }
}
