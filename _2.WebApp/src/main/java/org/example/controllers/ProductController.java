package org.example.controllers;

import io.swagger.v3.oas.annotations.security.SecurityRequirement;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.example.dto.product.ProductCreateDTO;
import org.example.dto.product.ProductItemDTO;
import org.example.dto.product.ProductUpdateDTO;
import org.example.services.ProductService;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequiredArgsConstructor
@RequestMapping("api/products")
@SecurityRequirement(name = "my-api")
public class ProductController {
    private final ProductService productService;

    /** Public. Optional categoryId narrows the list to one category. */
    @GetMapping
    public ResponseEntity<List<ProductItemDTO>> getAll(@RequestParam(required = false) Integer categoryId) {
        return ResponseEntity.ok(categoryId == null ? productService.getAll() : productService.getByCategory(categoryId));
    }

    @GetMapping("{id}")
    public ResponseEntity<ProductItemDTO> getProduct(@PathVariable int id) {
        return ResponseEntity.ok(productService.getById(id));
    }

    @PostMapping(consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public ResponseEntity<ProductItemDTO> create(@Valid @ModelAttribute ProductCreateDTO dto) {
        return ResponseEntity.status(HttpStatus.CREATED).body(productService.create(dto));
    }

    /** Multipart: name, description, categoryId, images (new, optional), removeImageIds (optional). */
    @PutMapping(value = "{id}", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public ResponseEntity<ProductItemDTO> updateProduct(@PathVariable int id, @Valid @ModelAttribute ProductUpdateDTO dto) {
        return ResponseEntity.ok(productService.update(id, dto));
    }

    @DeleteMapping("{id}")
    public ResponseEntity<Void> deleteProduct(@PathVariable int id) {
        productService.delete(id);
        return ResponseEntity.noContent().build();
    }
}
