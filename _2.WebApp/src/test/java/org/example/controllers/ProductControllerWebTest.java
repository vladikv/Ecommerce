package org.example.controllers;

import org.example.dto.product.ProductCreateDTO;
import org.example.dto.product.ProductItemDTO;
import org.example.exception.GlobalExceptionHandler;
import org.example.services.ProductService;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.mockito.ArgumentCaptor;
import org.springframework.mock.web.MockMultipartFile;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.request.MockMultipartHttpServletRequestBuilder;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;

import java.math.BigDecimal;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.multipart;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

/** Price binding and validation for the product form. */
class ProductControllerWebTest {

    private final ProductService productService = mock(ProductService.class);
    private MockMvc mvc;

    @BeforeEach
    void setUp() {
        mvc = MockMvcBuilders.standaloneSetup(new ProductController(productService))
                .setControllerAdvice(new GlobalExceptionHandler())
                .build();
    }

    private static MockMultipartHttpServletRequestBuilder createRequest() {
        return (MockMultipartHttpServletRequestBuilder) multipart("/api/products")
                .file(new MockMultipartFile("images", "1.png", "image/png", new byte[]{1}))
                .param("name", "Phone")
                .param("categoryId", "1");
    }

    @Test
    void create_bindsDecimalPrice() throws Exception {
        when(productService.create(any())).thenReturn(new ProductItemDTO());

        mvc.perform(createRequest().param("price", "499.99")).andExpect(status().isCreated());

        var captor = ArgumentCaptor.forClass(ProductCreateDTO.class);
        verify(productService).create(captor.capture());
        assertThat(captor.getValue().getPrice()).isEqualByComparingTo(new BigDecimal("499.99"));
    }

    @Test
    void create_withoutPrice_returns400() throws Exception {
        mvc.perform(createRequest())
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.errors.price").value("Price is required"));
        verifyNoInteractions(productService);
    }

    @Test
    void create_withZeroPrice_returns400() throws Exception {
        mvc.perform(createRequest().param("price", "0"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.errors.price").value("Price must be greater than 0"));
    }

    @Test
    void create_withTooManyDecimals_returns400() throws Exception {
        mvc.perform(createRequest().param("price", "9.999"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.errors.price").value("Price must have at most 8 digits and 2 decimals"));
    }

    @Test
    void create_withNonNumericPrice_returnsReadableMessage() throws Exception {
        mvc.perform(createRequest().param("price", "abc"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.errors.price").value("Invalid value"));
        verifyNoInteractions(productService);
    }
}
