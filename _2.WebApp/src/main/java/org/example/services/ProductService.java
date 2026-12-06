package org.example.services;

import lombok.RequiredArgsConstructor;
import org.example.dto.PageDTO;
import org.example.dto.product.ProductCreateDTO;
import org.example.dto.product.ProductItemDTO;
import org.example.dto.product.ProductSort;
import org.example.dto.product.ProductUpdateDTO;
import org.example.entities.CategoryEntity;
import org.example.entities.ProductEntity;
import org.example.entities.ProductImageEntity;
import org.example.exception.FieldValidationException;
import org.example.exception.ResourceNotFoundException;
import org.example.mappers.ProductMapper;
import org.example.repositories.CartItemRepository;
import org.example.repositories.CategoryRepository;
import org.example.repositories.OrderItemRepository;
import org.example.repositories.ProductImageRepository;
import org.example.repositories.ProductRepository;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.jpa.domain.Specification;
import org.example.storage.FileSaveFormat;
import org.example.storage.StorageService;

import static org.example.repositories.ProductSpecifications.inCategory;
import static org.example.repositories.ProductSpecifications.matches;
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
    private final CartItemRepository cartItemRepository;
    private final OrderItemRepository orderItemRepository;
    private final CategoryRepository categoryRepository;
    private final ProductMapper productMapper;
    private final StorageService storageService;

    public static final int DEFAULT_PAGE_SIZE = 12;
    public static final int MAX_PAGE_SIZE = 48;

    /**
     * One page of products. Every filter is optional: categoryId (404 if the category does not exist),
     * q (text in the name or description) and sort (see {@link ProductSort}).
     * A page past the end comes back empty with the real totals, so the client can step back.
     */
    @Transactional(readOnly = true)
    public PageDTO<ProductItemDTO> search(Integer categoryId, String q, String sort, int page, int size) {
        var order = ProductSort.fromParam(sort);
        if (page < 0) throw new FieldValidationException("page", "Page must be 0 or greater");
        if (size < 1 || size > MAX_PAGE_SIZE) {
            throw new FieldValidationException("size", "Size must be between 1 and " + MAX_PAGE_SIZE);
        }
        if (categoryId != null) findCategory(categoryId);

        Specification<ProductEntity> filter = Specification.where(inCategory(categoryId)).and(matches(q));
        var result = productRepository.findAll(filter, PageRequest.of(page, size, order.sort()));
        return PageDTO.of(result.map(productMapper::productToItemDTO));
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
        cartItemRepository.deleteByProductId(id); // otherwise the cart rows block the delete (foreign key)
        orderItemRepository.detachProduct(id);    // past orders keep their copy of name and price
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
