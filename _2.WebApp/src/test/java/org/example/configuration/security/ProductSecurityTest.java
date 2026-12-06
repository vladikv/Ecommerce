package org.example.configuration.security;

import org.example.configuration.CorsConfig;
import org.example.constants.Roles;
import org.example.controllers.ProductController;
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
        when(productService.getAll()).thenReturn(List.of(product(7, "Pixel")));
        when(productService.getById(7)).thenReturn(product(7, "Pixel"));

        mvc.perform(get("/api/products"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[0].name").value("Pixel"));
        mvc.perform(get("/api/products/7"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.id").value(7));
    }

    @Test
    void categoryIdParam_filtersByCategory() throws Exception {
        when(productService.getByCategory(3)).thenReturn(List.of(product(8, "Galaxy")));

        mvc.perform(get("/api/products").param("categoryId", "3"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[0].name").value("Galaxy"));
        verify(productService, never()).getAll();
    }

    @Test
    void anonymous_cannotCreateUpdateOrDelete() throws Exception {
        mvc.perform(multipart("/api/products").param("name", "Pixel"))
                .andExpect(status().isForbidden());
        mvc.perform(multipart("/api/products/7").param("name", "Pixel").with(r -> { r.setMethod("PUT"); return r; }))
                .andExpect(status().isForbidden());
        mvc.perform(delete("/api/products/7"))
                .andExpect(status().isForbidden());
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
}
