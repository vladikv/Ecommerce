package org.example.controllers;

import org.example.auth.RefreshCookies;
import org.example.configuration.CorsConfig;
import org.example.configuration.security.JwtService;
import org.example.configuration.security.SecurityConfiguration;
import org.example.constants.Roles;
import org.example.dto.PageDTO;
import org.example.dto.account.ProfileDTO;
import org.example.dto.order.OrderDTO;
import org.example.entities.OrderStatus;
import org.example.exception.GlobalExceptionHandler;
import org.example.services.AccountService;
import org.example.services.OrderService;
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
import java.time.Instant;
import java.util.List;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

/** Who may call the order endpoints, through the real security chain. */
@WebMvcTest({OrderController.class, AdminOrderController.class, AccountController.class})
@Import({SecurityConfiguration.class, CorsConfig.class, GlobalExceptionHandler.class, RefreshCookies.class})
class OrderControllerSecurityTest {

    @Autowired private MockMvc mvc;

    @MockBean private OrderService orderService;
    @MockBean private AccountService accountService;
    @MockBean private StorageService storageService;
    @MockBean private SeedService seedService;
    @MockBean private JwtService jwtService;
    @MockBean private UserDetailsService userDetailsService;
    @MockBean private AuthenticationProvider authenticationProvider;

    private static OrderDTO order(int id, OrderStatus status) {
        return new OrderDTO(id, Instant.parse("2026-12-06T12:00:00Z"), status, List.copyOf(status.next()),
                BigDecimal.TEN, 1, "anna@shop.com", "Anna", "+380671234567", "Kyiv", null, List.of());
    }

    private static final String CHECKOUT = """
            {"fullName":"Anna","phone":"+380 67 123 45 67","address":"Kyiv"}""";

    @Test
    void anonymous_cannotOrder_seeOrders_orTheirProfile() throws Exception {
        mvc.perform(post("/api/orders").contentType(MediaType.APPLICATION_JSON).content(CHECKOUT))
                .andExpect(status().isUnauthorized());
        mvc.perform(get("/api/orders")).andExpect(status().isUnauthorized());
        mvc.perform(get("/api/account/me")).andExpect(status().isUnauthorized());
        verifyNoInteractions(orderService, accountService);
    }

    @Test
    @WithMockUser(username = "anna@shop.com", authorities = Roles.User)
    void user_placesAnOrder_andSeesTheirProfile() throws Exception {
        when(orderService.checkout(eq("anna@shop.com"), any())).thenReturn(order(5, OrderStatus.NEW));
        when(accountService.profile("anna@shop.com")).thenReturn(new ProfileDTO("anna@shop.com", "Anna", "K", "067"));

        mvc.perform(post("/api/orders").contentType(MediaType.APPLICATION_JSON).content(CHECKOUT))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.id").value(5))
                .andExpect(jsonPath("$.status").value("NEW"))
                .andExpect(jsonPath("$.createdAt").value("2026-12-06T12:00:00Z"));
        mvc.perform(get("/api/account/me"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.firstName").value("Anna"));
    }

    @Test
    @WithMockUser(username = "anna@shop.com", authorities = Roles.User)
    void checkout_validatesDeliveryDetails() throws Exception {
        mvc.perform(post("/api/orders").contentType(MediaType.APPLICATION_JSON)
                        .content("{\"fullName\":\"\",\"phone\":\"call me\",\"address\":\"\"}"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.errors.fullName").value("Name is required"))
                .andExpect(jsonPath("$.errors.phone").value("Phone is not valid"))
                .andExpect(jsonPath("$.errors.address").value("Address is required"));
        verifyNoInteractions(orderService);
    }

    @Test
    @WithMockUser(username = "anna@shop.com", authorities = Roles.User)
    void user_cannotUseTheAdminEndpoints() throws Exception {
        mvc.perform(get("/api/admin/orders")).andExpect(status().isForbidden());
        mvc.perform(put("/api/admin/orders/5/status").contentType(MediaType.APPLICATION_JSON)
                        .content("{\"status\":\"SHIPPED\"}"))
                .andExpect(status().isForbidden());
        verifyNoInteractions(orderService);
    }

    @Test
    @WithMockUser(username = "boss@shop.com", authorities = Roles.Admin)
    void admin_listsAndUpdatesOrders() throws Exception {
        when(orderService.all(OrderStatus.NEW, 0, 20)).thenReturn(new PageDTO<>(List.of(order(5, OrderStatus.NEW)), 0, 20, 1, 1));
        when(orderService.changeStatus(5, OrderStatus.SHIPPED)).thenReturn(order(5, OrderStatus.SHIPPED));

        mvc.perform(get("/api/admin/orders").param("status", "NEW"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.items[0].customerEmail").value("anna@shop.com"));
        mvc.perform(put("/api/admin/orders/5/status").contentType(MediaType.APPLICATION_JSON)
                        .content("{\"status\":\"SHIPPED\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("SHIPPED"));
    }
}
