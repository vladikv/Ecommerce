package org.example.controllers;

import org.example.exception.GlobalExceptionHandler;
import org.example.mappers.CategoryMapper;
import org.example.repositories.CategoryRepository;
import org.example.repositories.ProductRepository;
import org.example.storage.StorageService;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;

import java.util.Optional;

import static org.mockito.Mockito.*;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

class CategoryControllerWebTest {

    private final CategoryRepository repository = mock(CategoryRepository.class);
    private final StorageService storageService = mock(StorageService.class);
    private MockMvc mvc;

    @BeforeEach
    void setUp() {
        mvc = MockMvcBuilders.standaloneSetup(new CategoryController(repository, mock(CategoryMapper.class), storageService, mock(ProductRepository.class)))
                .setControllerAdvice(new GlobalExceptionHandler())
                .build();
    }

    @Test
    void create_withoutImageAndName_returns400() throws Exception {
        mvc.perform(multipart("/api/categories").param("description", "Phones"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.errors.name").value("Name is required"))
                .andExpect(jsonPath("$.errors.image").value("Image is required"));
        verifyNoInteractions(storageService);
    }

    @Test
    void getMissingCategory_returns404Json() throws Exception {
        when(repository.findById(42)).thenReturn(Optional.empty());

        mvc.perform(get("/api/categories/42"))
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.status").value(404))
                .andExpect(jsonPath("$.message").value("Category with id 42 not found"));
    }

    @Test
    void wrongHttpMethod_keeps405_insteadOf500() throws Exception {
        mvc.perform(patch("/api/categories/1"))
                .andExpect(status().isMethodNotAllowed())
                .andExpect(jsonPath("$.status").value(405));
    }

    @Test
    void unexpectedError_returns500WithoutDetails() throws Exception {
        when(repository.findAll()).thenThrow(new IllegalStateException("db password is wrong"));

        mvc.perform(get("/api/categories"))
                .andExpect(status().isInternalServerError())
                .andExpect(jsonPath("$.message").value("Internal server error"));
    }
}
