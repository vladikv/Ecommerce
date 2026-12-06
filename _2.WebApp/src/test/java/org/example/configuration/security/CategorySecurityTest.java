package org.example.configuration.security;

import org.example.configuration.CorsConfig;
import org.example.constants.Roles;
import org.example.controllers.CategoryController;
import org.example.entities.CategoryEntity;
import org.example.mappers.CategoryMapper;
import org.example.repositories.CategoryRepository;
import org.example.repositories.ProductRepository;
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
import java.util.Optional;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

/**
 * Checks the security rules for /api/categories through the real filter chain:
 * anyone can read categories, only ADMIN can change them.
 */
@WebMvcTest(CategoryController.class)
@Import({SecurityConfiguration.class, CorsConfig.class})
class CategorySecurityTest {

    @Autowired
    private MockMvc mvc;

    @MockBean private CategoryRepository categoryRepository;
    @MockBean private CategoryMapper categoryMapper;
    @MockBean private StorageService storageService;
    @MockBean private ProductRepository productRepository;
    @MockBean private SeedService seedService;
    @MockBean private JwtService jwtService;
    @MockBean private UserDetailsService userDetailsService;
    @MockBean private AuthenticationProvider authenticationProvider;

    @Test
    void anonymous_canReadCategories() throws Exception {
        when(categoryRepository.findAll()).thenReturn(List.of());
        when(categoryMapper.listCategoriesToListCategoryItemDTO(any())).thenReturn(List.of());

        mvc.perform(get("/api/categories")).andExpect(status().isOk());
    }

    @Test
    void anonymous_cannotCreateUpdateOrDelete() throws Exception {
        mvc.perform(multipart("/api/categories").param("name", "Phones"))
                .andExpect(status().isUnauthorized());
        mvc.perform(multipart("/api/categories/1").param("name", "Phones").with(r -> { r.setMethod("PUT"); return r; }))
                .andExpect(status().isUnauthorized());
        mvc.perform(delete("/api/categories/1"))
                .andExpect(status().isUnauthorized());
        verifyNoInteractions(storageService);
        verify(categoryRepository, never()).deleteById(any());
        verify(categoryRepository, never()).delete(any());
    }

    @Test
    @WithMockUser(authorities = Roles.User)
    void regularUser_cannotDelete() throws Exception {
        mvc.perform(delete("/api/categories/1")).andExpect(status().isForbidden());
        verify(categoryRepository, never()).delete(any());
    }

    @Test
    @WithMockUser(authorities = Roles.Admin)
    void admin_canDelete() throws Exception {
        var category = new CategoryEntity();
        category.setId(1);
        when(categoryRepository.findById(1)).thenReturn(Optional.of(category));

        mvc.perform(delete("/api/categories/1")).andExpect(status().isNoContent());
        verify(categoryRepository).delete(category);
    }
}
