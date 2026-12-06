package org.example.configuration.security;

import io.jsonwebtoken.ExpiredJwtException;
import org.example.configuration.CorsConfig;
import org.example.constants.Roles;
import org.example.controllers.ProductController;
import org.example.dto.PageDTO;
import org.example.dto.product.ProductItemDTO;
import org.example.services.ProductService;
import org.example.services.SeedService;
import org.example.storage.StorageService;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.WebMvcTest;
import org.springframework.boot.test.mock.mockito.MockBean;
import org.springframework.context.annotation.Import;
import org.springframework.security.authentication.AuthenticationProvider;
import org.springframework.security.core.userdetails.UserDetailsService;
import org.springframework.security.test.context.support.WithMockUser;
import org.springframework.test.web.servlet.MockMvc;

import java.util.List;

import static org.mockito.Mockito.*;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

/**
 * Security rules for /api/products through the real filter chain:
 * the catalog is public, only ADMIN can change products.
 */
@WebMvcTest(ProductController.class)
@Import({SecurityConfiguration.class, CorsConfig.class})
class ProductSecurityTest {

    @Autowired
    private MockMvc mvc;

    @MockBean private ProductService productService;
    @MockBean private StorageService storageService;
    @MockBean private SeedService seedService;
    @MockBean private JwtService jwtService;
    @MockBean private UserDetailsService userDetailsService;
    @MockBean private AuthenticationProvider authenticationProvider;

    private static ProductItemDTO product(int id, String name) {
        var dto = new ProductItemDTO();
        dto.setId(id);
        dto.setName(name);
        return dto;
    }

    @Test
    void anonymous_canBrowseTheCatalog() throws Exception {
        when(productService.search(null, null, null, 0, 12))
                .thenReturn(new PageDTO<>(List.of(product(7, "Pixel")), 0, 12, 1, 1));
        when(productService.getById(7)).thenReturn(product(7, "Pixel"));

        mvc.perform(get("/api/products"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.items[0].name").value("Pixel"))
                .andExpect(jsonPath("$.totalItems").value(1));
        mvc.perform(get("/api/products/7"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.id").value(7));
    }

    @Test
    void queryParams_reachTheService() throws Exception {
        when(productService.search(3, "gal", "price_desc", 2, 24))
                .thenReturn(new PageDTO<>(List.of(product(8, "Galaxy")), 2, 24, 49, 3));

        mvc.perform(get("/api/products").param("categoryId", "3").param("q", "gal")
                        .param("sort", "price_desc").param("page", "2").param("size", "24"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.items[0].name").value("Galaxy"))
                .andExpect(jsonPath("$.page").value(2))
                .andExpect(jsonPath("$.totalPages").value(3));
    }

    @Test
    void anonymous_cannotCreateUpdateOrDelete() throws Exception {
        mvc.perform(multipart("/api/products").param("name", "Pixel"))
                .andExpect(status().isUnauthorized());
        mvc.perform(multipart("/api/products/7").param("name", "Pixel").with(r -> { r.setMethod("PUT"); return r; }))
                .andExpect(status().isUnauthorized());
        mvc.perform(delete("/api/products/7"))
                .andExpect(status().isUnauthorized());
        verify(productService, never()).create(any());
        verify(productService, never()).update(anyInt(), any());
        verify(productService, never()).delete(anyInt());
    }

    @Test
    @WithMockUser(authorities = Roles.User)
    void regularUser_cannotDelete() throws Exception {
        mvc.perform(delete("/api/products/7")).andExpect(status().isForbidden());
        verify(productService, never()).delete(anyInt());
    }

    @Test
    @WithMockUser(authorities = Roles.Admin)
    void admin_canDelete() throws Exception {
        mvc.perform(delete("/api/products/7")).andExpect(status().isNoContent());
        verify(productService).delete(7);
    }

    @Test
    void expiredToken_onAPublicPage_isIgnored_butAProtectedOneAnswers401() throws Exception {
        when(jwtService.getUsername("old")).thenThrow(new ExpiredJwtException(null, null, "expired"));
        when(productService.search(null, null, null, 0, 12)).thenReturn(new PageDTO<>(List.of(), 0, 12, 0, 0));

        mvc.perform(get("/api/products").header("Authorization", "Bearer old")).andExpect(status().isOk());
        mvc.perform(delete("/api/products/7").header("Authorization", "Bearer old")).andExpect(status().isUnauthorized());
        verify(productService, never()).delete(anyInt());
    }
}
