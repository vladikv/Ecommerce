package org.example.services;

import lombok.RequiredArgsConstructor;
import org.example.dto.product.ProductCreateDTO;
import org.example.dto.product.ProductItemDTO;
import org.example.dto.product.ProductUpdateDTO;
import org.example.entities.CategoryEntity;
import org.example.entities.ProductEntity;
import org.example.entities.ProductImageEntity;
import org.example.exception.FieldValidationException;
import org.example.exception.ResourceNotFoundException;
import org.example.mappers.ProductMapper;
import org.example.repositories.CategoryRepository;
import org.example.repositories.ProductImageRepository;
import org.example.repositories.ProductRepository;
import org.example.storage.FileSaveFormat;
import org.example.storage.StorageService;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;

import java.util.ArrayList;
import java.util.HashSet;
import java.util.List;

@Service
@RequiredArgsConstructor
public class ProductService {
    private final ProductRepository productRepository;
    private final ProductImageRepository productImageRepository;
    private final CategoryRepository categoryRepository;
    private final ProductMapper productMapper;
    private final StorageService storageService;

    @Transactional(readOnly = true)
    public List<ProductItemDTO> getAll() {
        return productMapper.listProductsToItemDTO(productRepository.findAll());
    }

    /** Products of one category, for the catalog filter. 404 if the category does not exist. */
    @Transactional(readOnly = true)
    public List<ProductItemDTO> getByCategory(int categoryId) {
        findCategory(categoryId);
        return productMapper.listProductsToItemDTO(productRepository.findByCategoryId(categoryId));
    }

    @Transactional(readOnly = true)
    public ProductItemDTO getById(int id) {
        return productMapper.productToItemDTO(findProduct(id));
    }

    @Transactional
    public ProductItemDTO create(ProductCreateDTO dto) {
        var category = findCategory(dto.getCategoryId());
        var files = nonEmpty(dto.getImages());
        if (files.isEmpty()) {
            throw new FieldValidationException("images", "At least one image is required");
        }
        var product = ProductEntity.builder()
                .name(dto.getName().trim())
                .description(dto.getDescription())
                .price(dto.getPrice())
                .category(category)
                .images(new ArrayList<>())
                .build();
        productRepository.save(product);
        addImages(product, files);
        return productMapper.productToItemDTO(product);
    }

    /**
     * Changes the fields, deletes only the images listed in removeImageIds and adds the new ones.
     * A product must keep at least one image.
     */
    @Transactional
    public ProductItemDTO update(int id, ProductUpdateDTO dto) {
        var product = findProduct(id);
        var category = findCategory(dto.getCategoryId());
        var files = nonEmpty(dto.getImages());

        var removeIds = new HashSet<>(dto.getRemoveImageIds() == null ? List.of() : dto.getRemoveImageIds());
        var toRemove = product.getImages().stream().filter(img -> removeIds.contains(img.getId())).toList();
        if (product.getImages().size() - toRemove.size() + files.size() == 0) {
            throw new FieldValidationException("images", "At least one image is required");
        }

        product.setName(dto.getName().trim());
        product.setDescription(dto.getDescription());
        product.setPrice(dto.getPrice());
        product.setCategory(category);

        product.getImages().removeIf(img -> removeIds.contains(img.getId()));
        productImageRepository.deleteAll(toRemove);
        addImages(product, files);
        productRepository.save(product);

        toRemove.forEach(img -> storageService.removeFile(img.getImage()));
        return productMapper.productToItemDTO(product);
    }

    @Transactional
    public void delete(int id) {
        var product = findProduct(id);
        var files = product.getImages().stream().map(ProductImageEntity::getImage).toList();
        productRepository.delete(product); // images are removed by cascade
        files.forEach(storageService::removeFile);
    }

    private void addImages(ProductEntity product, List<MultipartFile> files) {
        for (MultipartFile file : files) {
            var image = ProductImageEntity.builder()
                    .image(storageService.saveByFormat(file, FileSaveFormat.WEBP))
                    .product(product)
                    .build();
            productImageRepository.save(image);
            product.getImages().add(image);
        }
    }

    /** Browsers may send an empty part when no file was picked. */
    private static List<MultipartFile> nonEmpty(List<MultipartFile> files) {
        return files == null ? List.of() : files.stream().filter(f -> f != null && !f.isEmpty()).toList();
    }

    private ProductEntity findProduct(int id) {
        return productRepository.findById(id).orElseThrow(() -> new ResourceNotFoundException("Product", id));
    }

    private CategoryEntity findCategory(int id) {
        return categoryRepository.findById(id).orElseThrow(() -> new ResourceNotFoundException("Category", id));
    }
}
