package org.example.services;

import org.example.constants.Roles;
import org.example.entities.RoleEntity;
import org.example.entities.UserEntity;
import org.example.entities.UserRoleEntity;
import org.example.repositories.RoleRepository;
import org.example.repositories.UserRepository;
import org.example.repositories.UserRoleRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;

import java.security.SecureRandom;
import java.util.Base64;

/** Creates the roles and the first admin account on an empty database. */
@Service
public class SeedService {

    private static final Logger log = LoggerFactory.getLogger(SeedService.class);

    private final RoleRepository roleRepository;
    private final UserRepository userRepository;
    private final UserRoleRepository userRoleRepository;
    private final PasswordEncoder passwordEncoder;
    private final String adminEmail;
    private final String adminPassword;

    public SeedService(RoleRepository roleRepository,
                       UserRepository userRepository,
                       UserRoleRepository userRoleRepository,
                       PasswordEncoder passwordEncoder,
                       @Value("${app.admin.email}") String adminEmail,
                       @Value("${app.admin.password}") String adminPassword) {
        this.roleRepository = roleRepository;
        this.userRepository = userRepository;
        this.userRoleRepository = userRoleRepository;
        this.passwordEncoder = passwordEncoder;
        this.adminEmail = adminEmail;
        this.adminPassword = adminPassword;
    }

    public void seedRoleData() {
        if (roleRepository.count() == 0) {
            roleRepository.save(RoleEntity.builder().name(Roles.Admin).build());
            roleRepository.save(RoleEntity.builder().name(Roles.User).build());
        }
    }

    public void seedUserData() {
        if (userRepository.count() != 0) {
            return;
        }
        String password = adminPassword;
        if (password == null || password.isBlank()) {
            // No password configured: generate one instead of shipping a hardcoded default
            password = generatePassword();
            log.warn("ADMIN_PASSWORD is not set. Created admin {} with generated password: {}", adminEmail, password);
        }
        var user = UserEntity.builder()
                .email(adminEmail)
                .firstName("Admin")
                .lastName("Admin")
                .phone("-")
                .password(passwordEncoder.encode(password))
                .build();
        userRepository.save(user);
        userRoleRepository.save(UserRoleEntity.builder()
                .role(roleRepository.findByName(Roles.Admin))
                .user(user)
                .build());
    }

    private static String generatePassword() {
        byte[] bytes = new byte[12];
        new SecureRandom().nextBytes(bytes);
        return Base64.getUrlEncoder().withoutPadding().encodeToString(bytes);
    }
}
