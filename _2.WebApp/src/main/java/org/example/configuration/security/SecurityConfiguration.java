package org.example.configuration.security;

import jakarta.servlet.DispatcherType;
import lombok.RequiredArgsConstructor;
import org.example.constants.Roles;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.HttpMethod;
import org.springframework.http.HttpStatus;
import org.springframework.security.web.authentication.HttpStatusEntryPoint;
import org.springframework.security.config.Customizer;
import org.springframework.security.authentication.AuthenticationProvider;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.annotation.web.configuration.EnableWebSecurity;
import org.springframework.security.config.annotation.web.configurers.AbstractHttpConfigurer;
import org.springframework.security.config.http.SessionCreationPolicy;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.security.web.authentication.UsernamePasswordAuthenticationFilter;

@Configuration
@EnableWebSecurity
@RequiredArgsConstructor
public class SecurityConfiguration {

    private final JwtAuthenticationFilter jwtAuthFilter;
    private final AuthenticationProvider authenticationProvider;
//    private final LogoutHandler logoutHandler;

    @Bean
    public SecurityFilterChain securityFilterChain(HttpSecurity http) throws Exception {
        http
                .cors(Customizer.withDefaults()) // uses the corsFilter bean from CorsConfig, so preflight OPTIONS passes before authorization
                .csrf(AbstractHttpConfigurer::disable)
                .authorizeHttpRequests(auth -> auth
                                // A 403 (or any error) is rendered by forwarding to /error. That second dispatch runs
                                // without the JWT filter, so securing it would turn every 403 into a 401, which the
                                // frontend reads as "session over" and logs the user out.
                                .dispatcherTypeMatchers(DispatcherType.ERROR).permitAll()
                                .requestMatchers("/").permitAll()
                                .requestMatchers("/api/account/me").authenticated()
                                .requestMatchers("/api/account/**").permitAll()
                                .requestMatchers("/uploading/**").permitAll()
                                .requestMatchers("/images/**").permitAll()
                                .requestMatchers("/files/**").permitAll()
                                .requestMatchers("/static/**").permitAll()
                                .requestMatchers("/swagger-resources/**").permitAll()
                                .requestMatchers("/v3/api-docs/**").permitAll()
                                .requestMatchers("/webjars/**").permitAll()
                                .requestMatchers("/rest-api-docs/**").permitAll()
                                .requestMatchers("/swagger-ui/**").permitAll()
                                .requestMatchers(HttpMethod.GET, "/api/categories/**").permitAll()
                                .requestMatchers("/api/categories/**").hasAuthority(Roles.Admin)
                                .requestMatchers(HttpMethod.GET, "/api/products/**").permitAll()
                                .requestMatchers("/api/products/**").hasAuthority(Roles.Admin)
                                .requestMatchers("/api/admin/**").hasAuthority(Roles.Admin)
                                .anyRequest().authenticated()
                )
                // No valid token: 401 (the client refreshes or logs in). A token without the role: 403.
                .exceptionHandling(it -> it.authenticationEntryPoint(new HttpStatusEntryPoint(HttpStatus.UNAUTHORIZED)))
                .sessionManagement(it->it.sessionCreationPolicy(SessionCreationPolicy.STATELESS))
                .authenticationProvider(authenticationProvider)
                .addFilterBefore(jwtAuthFilter, UsernamePasswordAuthenticationFilter.class);//                .logout()
//                .logoutUrl("/api/v1/auth/logout")
//                .addLogoutHandler(logoutHandler)
//                .logoutSuccessHandler((request, response, authentication) -> SecurityContextHolder.clearContext())

        return http.build();
    }
}
