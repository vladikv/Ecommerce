package org.example.controllers;

import org.example.configuration.CorsConfig;
import org.example.configuration.security.JwtService;
import org.example.configuration.security.SecurityConfiguration;
import org.example.dto.cart.CartDTO;
import org.example.services.CartService;
import org.example.services.SeedService;
import org.example.storage.StorageService;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.WebMvcTest;
import org.springframework.boot.test.mock.mockito.MockBean;
import org.springframework.context.annotation.Import;
import org.springframework.http.MediaType;
import org.springframework.security.authentication.AuthenticationProvider;
import org.springframework.security.core.userdetails.UserDetailsService;
import org.springframework.security.test.context.support.WithMockUser;
import org.springframework.test.web.servlet.MockMvc;

import java.math.BigDecimal;
import java.util.List;

import static org.mockito.ArgumentMatchers.anyInt;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.Mockito.*;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

/** /api/cart through the real security chain: only signed-in users, each acting on their own cart. */
@WebMvcTest(CartController.class)
@Import({SecurityConfiguration.class, CorsConfig.class, org.example.exception.GlobalExceptionHandler.class})
class CartControllerSecurityTest {

    @Autowired private MockMvc mvc;

    @MockBean private CartService cartService;
    @MockBean private StorageService storageService;
    @MockBean private SeedService seedService;
    @MockBean private JwtService jwtService;
    @MockBean private UserDetailsService userDetailsService;
    @MockBean private AuthenticationProvider authenticationProvider;

    private static final CartDTO EMPTY = new CartDTO(List.of(), 0, BigDecimal.ZERO);

    @Test
    void anonymous_isRejected() throws Exception {
        mvc.perform(get("/api/cart")).andExpect(status().isUnauthorized());
        mvc.perform(post("/api/cart/items").contentType(MediaType.APPLICATION_JSON).content("{\"productId\":7}"))
                .andExpect(status().isUnauthorized());
        verifyNoInteractions(cartService);
    }

    @Test
    @WithMockUser(username = "anna@shop.com")
    void signedInUser_getsTheirOwnCart() throws Exception {
        when(cartService.get("anna@shop.com")).thenReturn(EMPTY);

        mvc.perform(get("/api/cart"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.totalQuantity").value(0));
    }

    @Test
    @WithMockUser(username = "anna@shop.com")
    void add_defaultsToOnePiece() throws Exception {
        when(cartService.add("anna@shop.com", 7, 1)).thenReturn(EMPTY);

        mvc.perform(post("/api/cart/items").contentType(MediaType.APPLICATION_JSON).content("{\"productId\":7}"))
                .andExpect(status().isOk());
        verify(cartService).add("anna@shop.com", 7, 1);
    }

    @Test
    @WithMockUser(username = "anna@shop.com")
    void quantityOutOfRange_returns400() throws Exception {
        mvc.perform(put("/api/cart/items/7").contentType(MediaType.APPLICATION_JSON).content("{\"quantity\":0}"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.errors.quantity").value("Quantity must be at least 1"));
        mvc.perform(post("/api/cart/items").contentType(MediaType.APPLICATION_JSON)
                        .content("{\"productId\":7,\"quantity\":100}"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.errors.quantity").value("Quantity must be at most 99"));
        verify(cartService, never()).add(anyString(), anyInt(), anyInt());
        verify(cartService, never()).setQuantity(anyString(), anyInt(), anyInt());
    }
}
