package org.example.controllers;

import org.example.dto.category.CategoryItemDTO;
import org.example.dto.category.CategoryUpdateDTO;
import org.example.entities.CategoryEntity;
import org.example.exception.ConflictException;
import org.example.exception.ResourceNotFoundException;
import org.example.mappers.CategoryMapper;
import org.example.repositories.CategoryRepository;
import org.example.repositories.ProductRepository;
import org.example.storage.StorageService;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.http.HttpStatus;

import java.util.List;
import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class CategoryControllerTest {

    @Mock private CategoryRepository categoryRepository;
    @Mock private CategoryMapper categoryMapper;
    @Mock private StorageService storageService;
    @Mock private ProductRepository productRepository;

    @InjectMocks private CategoryController controller;

    private CategoryEntity category(int id, String image) {
        var c = new CategoryEntity();
        c.setId(id);
        c.setName("Phones");
        c.setImage(image);
        return c;
    }

    @Test
    void index_returnsAllCategories() {
        var entities = List.of(category(1, "a.webp"));
        var dto = new CategoryItemDTO();
        dto.setId(1);
        when(categoryRepository.findAll()).thenReturn(entities);
        when(categoryMapper.listCategoriesToListCategoryItemDTO(entities)).thenReturn(List.of(dto));

        var response = controller.index();

        assertThat(response.getStatusCode()).isEqualTo(HttpStatus.OK);
        assertThat(response.getBody()).containsExactly(dto);
    }

    @Test
    void getById_whenMissing_throwsNotFound() {
        when(categoryRepository.findById(42)).thenReturn(Optional.empty());

        assertThatThrownBy(() -> controller.getById(42)).isInstanceOf(ResourceNotFoundException.class);
    }

    @Test
    void delete_removesImageFilesAndEntity() {
        var entity = category(1, "a.webp");
        when(categoryRepository.findById(1)).thenReturn(Optional.of(entity));

        var response = controller.deleteCategory(1);

        assertThat(response.getStatusCode()).isEqualTo(HttpStatus.NO_CONTENT);
        verify(storageService).removeFile("a.webp");
        verify(categoryRepository).delete(entity);
    }

    @Test
    void update_withoutNewImage_keepsExistingImage() {
        var dto = new CategoryUpdateDTO();
        dto.setName("Laptops");
        when(categoryRepository.findById(1)).thenReturn(Optional.of(category(1, "a.webp")));
        var mapped = new CategoryEntity();
        mapped.setName("Laptops");
        when(categoryMapper.updateCategoryToCategory(dto)).thenReturn(mapped);

        var response = controller.UpdateCategory(1, dto);

        assertThat(response.getStatusCode()).isEqualTo(HttpStatus.OK);
        verify(storageService, never()).removeFile(any());
        verify(storageService, never()).saveByFormat(any(), any());
        var captor = ArgumentCaptor.forClass(CategoryEntity.class);
        verify(categoryRepository).save(captor.capture());
        assertThat(captor.getValue().getId()).isEqualTo(1);
        assertThat(captor.getValue().getImage()).isEqualTo("a.webp");
    }

    @Test
    void delete_categoryWithProducts_throwsConflictAndKeepsIt() {
        when(categoryRepository.findById(3)).thenReturn(Optional.of(category(3, "c.webp")));
        when(productRepository.existsByCategoryId(3)).thenReturn(true);

        assertThatThrownBy(() -> controller.deleteCategory(3))
                .isInstanceOf(ConflictException.class)
                .hasMessageContaining("has products");
        verify(categoryRepository, never()).delete(any());
        verify(storageService, never()).removeFile(any());
    }
}
