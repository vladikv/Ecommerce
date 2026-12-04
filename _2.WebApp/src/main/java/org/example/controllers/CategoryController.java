package org.example.controllers;

import io.swagger.v3.oas.annotations.security.SecurityRequirement;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.example.dto.category.CategoryCreateDTO;
import org.example.dto.category.CategoryItemDTO;
import org.example.dto.category.CategoryUpdateDTO;
import org.example.entities.CategoryEntity;
import org.example.exception.ConflictException;
import org.example.exception.ResourceNotFoundException;
import org.example.mappers.CategoryMapper;
import org.example.repositories.CategoryRepository;
import org.example.repositories.ProductRepository;
import org.example.storage.FileSaveFormat;
import org.example.storage.StorageService;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequiredArgsConstructor
@RequestMapping("api/categories")
@SecurityRequirement(name="my-api")
public class CategoryController {
    private final CategoryRepository categoryRepository;
    private final CategoryMapper categoryMapper;
    private final StorageService storageService;
    private final ProductRepository productRepository;

    @GetMapping()
    public ResponseEntity<List<CategoryItemDTO>> index() {
        var result = categoryMapper.listCategoriesToListCategoryItemDTO(categoryRepository.findAll());
        return new ResponseEntity<>(result, HttpStatus.OK);
    }

    @PostMapping(consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public ResponseEntity<CategoryItemDTO> create(@Valid @ModelAttribute CategoryCreateDTO dto) {
        var fileName = storageService.saveByFormat(dto.getImage(), FileSaveFormat.WEBP);
        CategoryEntity entity = categoryMapper.createCategoryToCategory(dto);
        entity.setImage(fileName);
        categoryRepository.save(entity);
        return ResponseEntity.status(HttpStatus.CREATED).body(categoryMapper.categoryToCategoryItemDTO(entity));
    }

    @GetMapping("{id}")
    public ResponseEntity<CategoryItemDTO> getById(@PathVariable int id) {
        return ResponseEntity.ok(categoryMapper.categoryToCategoryItemDTO(findCategory(id)));
    }

    @PutMapping(value = "{id}", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public ResponseEntity<CategoryItemDTO> UpdateCategory(@PathVariable int id, @Valid @ModelAttribute CategoryUpdateDTO dto) {
        var existing = findCategory(id);
        var fileName = existing.getImage();
        // Replace the image only when a new one is uploaded; otherwise keep the current one.
        if (dto.getImage() != null && !dto.getImage().isEmpty()) {
            if (fileName != null && !fileName.isEmpty()) {
                storageService.removeFile(fileName);
            }
            fileName = storageService.saveByFormat(dto.getImage(), FileSaveFormat.WEBP);
        }
        var category = categoryMapper.updateCategoryToCategory(dto);
        category.setId(existing.getId());
        category.setImage(fileName);
        categoryRepository.save(category);
        return ResponseEntity.ok(categoryMapper.categoryToCategoryItemDTO(category));
    }

    @DeleteMapping(value = "{id}")
    public ResponseEntity<Void> deleteCategory(@PathVariable int id) {
        var category = findCategory(id);
        // Without this check the database rejects the delete (foreign key) and the client gets a 500.
        if (productRepository.existsByCategoryId(id)) {
            throw new ConflictException("Category \"" + category.getName() + "\" has products: delete or move them first");
        }
        if (category.getImage() != null && !category.getImage().isEmpty()) {
            storageService.removeFile(category.getImage());
        }
        categoryRepository.delete(category);
        return ResponseEntity.noContent().build();
    }

    private CategoryEntity findCategory(int id) {
        return categoryRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Category", id));
    }
}
