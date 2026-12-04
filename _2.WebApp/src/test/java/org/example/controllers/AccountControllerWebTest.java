package org.example.controllers;

import org.example.dto.account.AuthResponseDto;
import org.example.exception.EmailAlreadyExistsException;
import org.example.exception.GlobalExceptionHandler;
import org.example.services.AccountService;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.http.MediaType;
import org.springframework.security.authentication.BadCredentialsException;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

/** HTTP-level tests: request validation and error mapping, without Spring context or database. */
class AccountControllerWebTest {

    private final AccountService accountService = mock(AccountService.class);
    private MockMvc mvc;

    private static final String VALID_REGISTER = """
            {"email":"new@gmail.com","firstName":"Ivan","lastName":"Petrenko","phone":"0501234567","password":"secret1"}""";

    @BeforeEach
    void setUp() {
        mvc = MockMvcBuilders.standaloneSetup(new AccountController(accountService))
                .setControllerAdvice(new GlobalExceptionHandler())
                .build();
    }

    @Test
    void register_withInvalidFields_returns400WithFieldErrors() throws Exception {
        mvc.perform(post("/api/account/register").contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"email":"not-an-email","firstName":"","lastName":"P","phone":"1","password":"123"}"""))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.message").value("Validation failed"))
                .andExpect(jsonPath("$.errors.email").value("Email is not valid"))
                .andExpect(jsonPath("$.errors.firstName").value("First name is required"))
                .andExpect(jsonPath("$.errors.password").value("Password must be 6-100 characters"));
        verifyNoInteractions(accountService);
    }

    @Test
    void register_valid_returns201WithToken() throws Exception {
        when(accountService.register(any())).thenReturn(AuthResponseDto.builder().token("jwt-token").build());

        mvc.perform(post("/api/account/register").contentType(MediaType.APPLICATION_JSON).content(VALID_REGISTER))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.token").value("jwt-token"));
        verify(accountService).register(any());
    }

    @Test
    void register_withTakenEmail_returns409() throws Exception {
        doThrow(new EmailAlreadyExistsException("new@gmail.com")).when(accountService).register(any());

        mvc.perform(post("/api/account/register").contentType(MediaType.APPLICATION_JSON).content(VALID_REGISTER))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.message").value("Email new@gmail.com is already registered"));
    }

    @Test
    void login_withBadCredentials_returns401() throws Exception {
        when(accountService.login(any())).thenThrow(new BadCredentialsException("x"));

        mvc.perform(post("/api/account/login").contentType(MediaType.APPLICATION_JSON)
                        .content("{\"email\":\"admin@gmail.com\",\"password\":\"wrong\"}"))
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.message").value("Invalid email or password"));
    }

    @Test
    void login_valid_returnsToken() throws Exception {
        when(accountService.login(any())).thenReturn(new AuthResponseDto("jwt"));

        mvc.perform(post("/api/account/login").contentType(MediaType.APPLICATION_JSON)
                        .content("{\"email\":\"admin@gmail.com\",\"password\":\"secret\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.token").value("jwt"));
    }

    @Test
    void malformedJson_returns400() throws Exception {
        mvc.perform(post("/api/account/login").contentType(MediaType.APPLICATION_JSON).content("{oops"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.message").value("Malformed request body"));
    }
}
