package org.example.services;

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
import org.example.storage.FileSaveFormat;
import org.example.storage.StorageService;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.data.domain.PageImpl;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.mock.web.MockMultipartFile;
import org.springframework.web.multipart.MultipartFile;

import java.math.BigDecimal;
import java.util.ArrayList;
import java.util.List;
import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class ProductServiceTest {

    @Mock private ProductRepository productRepository;
    @Mock private ProductImageRepository productImageRepository;
    @Mock private CartItemRepository cartItemRepository;
    @Mock private OrderItemRepository orderItemRepository;
    @Mock private CategoryRepository categoryRepository;
    @Mock private ProductMapper productMapper;
    @Mock private StorageService storageService;

    @InjectMocks private ProductService service;

    private static CategoryEntity category(int id) {
        var c = new CategoryEntity();
        c.setId(id);
        c.setName("Category " + id);
        return c;
    }

    private static MultipartFile file(String name) {
        return new MockMultipartFile("images", name, "image/png", new byte[]{1, 2, 3});
    }

    /** Product 7 in category 1 with images 11 (a.webp) and 12 (b.webp). */
    private static ProductEntity productWithTwoImages() {
        var product = ProductEntity.builder().id(7).name("Old").category(category(1)).images(new ArrayList<>()).build();
        product.getImages().add(ProductImageEntity.builder().id(11).image("a.webp").product(product).build());
        product.getImages().add(ProductImageEntity.builder().id(12).image("b.webp").product(product).build());
        return product;
    }

    private static ProductUpdateDTO update(int categoryId, List<Integer> removeIds, List<MultipartFile> files) {
        var dto = new ProductUpdateDTO();
        dto.setName("  New name ");
        dto.setDescription("New description");
        dto.setPrice(new BigDecimal("1299.50"));
        dto.setCategoryId(categoryId);
        dto.setRemoveImageIds(new ArrayList<>(removeIds));
        dto.setImages(new ArrayList<>(files));
        return dto;
    }

    @Test
    void create_savesProductAndEveryImage() {
        var dto = new ProductCreateDTO();
        dto.setName("Phone");
        dto.setPrice(new BigDecimal("499.99"));
        dto.setCategoryId(1);
        dto.setImages(List.of(file("1.png"), file("2.png")));
        when(categoryRepository.findById(1)).thenReturn(Optional.of(category(1)));
        when(storageService.saveByFormat(any(), eq(FileSaveFormat.WEBP))).thenReturn("x1.webp", "x2.webp");
        when(productMapper.productToItemDTO(any())).thenReturn(new ProductItemDTO());

        service.create(dto);

        verify(productRepository).save(argThat(p -> p.getName().equals("Phone")
                && p.getPrice().equals(new BigDecimal("499.99")) && p.getCategory().getId() == 1));
        verify(productImageRepository, times(2)).save(any());
        verify(storageService, times(2)).saveByFormat(any(), eq(FileSaveFormat.WEBP));
    }

    @Test
    void create_withUnknownCategory_throwsNotFoundAndSavesNothing() {
        var dto = new ProductCreateDTO();
        dto.setName("Phone");
        dto.setCategoryId(99);
        dto.setImages(List.of(file("1.png")));
        when(categoryRepository.findById(99)).thenReturn(Optional.empty());

        assertThatThrownBy(() -> service.create(dto)).isInstanceOf(ResourceNotFoundException.class);
        verify(productRepository, never()).save(any());
        verify(storageService, never()).saveByFormat(any(), any());
    }

    @Test
    void update_removesOnlySelectedImages_keepsOthers_andAddsNewOnes() {
        var product = productWithTwoImages();
        when(productRepository.findById(7)).thenReturn(Optional.of(product));
        when(categoryRepository.findById(2)).thenReturn(Optional.of(category(2)));
        when(storageService.saveByFormat(any(), eq(FileSaveFormat.WEBP))).thenReturn("new.webp");

        service.update(7, update(2, List.of(11), List.of(file("n.png"))));

        assertThat(product.getImages()).extracting(ProductImageEntity::getImage).containsExactly("b.webp", "new.webp");
        assertThat(product.getName()).isEqualTo("New name");
        assertThat(product.getDescription()).isEqualTo("New description");
        assertThat(product.getPrice()).isEqualByComparingTo("1299.50");
        assertThat(product.getCategory().getId()).isEqualTo(2);
        verify(storageService).removeFile("a.webp");
        verify(storageService, never()).removeFile("b.webp");
        verify(productRepository).save(product);
    }

    @Test
    void update_withoutChangesToImages_keepsThemAll() {
        var product = productWithTwoImages();
        when(productRepository.findById(7)).thenReturn(Optional.of(product));
        when(categoryRepository.findById(1)).thenReturn(Optional.of(category(1)));

        service.update(7, update(1, List.of(), List.of()));

        assertThat(product.getImages()).hasSize(2);
        verify(storageService, never()).removeFile(any());
        verify(storageService, never()).saveByFormat(any(), any());
    }

    @Test
    void update_ignoresIdsOfImagesFromOtherProducts() {
        var product = productWithTwoImages();
        when(productRepository.findById(7)).thenReturn(Optional.of(product));
        when(categoryRepository.findById(1)).thenReturn(Optional.of(category(1)));

        service.update(7, update(1, List.of(999), List.of()));

        assertThat(product.getImages()).hasSize(2);
        verify(storageService, never()).removeFile(any());
    }

    @Test
    void update_thatWouldLeaveNoImages_isRejectedBeforeAnyChange() {
        var product = productWithTwoImages();
        when(productRepository.findById(7)).thenReturn(Optional.of(product));
        when(categoryRepository.findById(1)).thenReturn(Optional.of(category(1)));

        assertThatThrownBy(() -> service.update(7, update(1, List.of(11, 12), List.of())))
                .isInstanceOf(FieldValidationException.class)
                .hasMessage("At least one image is required");
        assertThat(product.getImages()).hasSize(2);
        assertThat(product.getName()).isEqualTo("Old");
        verify(storageService, never()).removeFile(any());
        verify(productRepository, never()).save(any());
    }

    @Test
    void update_missingProduct_throwsNotFound() {
        when(productRepository.findById(5)).thenReturn(Optional.empty());

        assertThatThrownBy(() -> service.update(5, update(1, List.of(), List.of())))
                .isInstanceOf(ResourceNotFoundException.class);
    }

    @Test
    void delete_removesProductAndAllImageFiles() {
        var product = productWithTwoImages();
        when(productRepository.findById(7)).thenReturn(Optional.of(product));

        service.delete(7);

        // Cart rows first, or the foreign key blocks the product delete.
        var order = inOrder(cartItemRepository, orderItemRepository, productRepository);
        order.verify(cartItemRepository).deleteByProductId(7);
        order.verify(orderItemRepository).detachProduct(7);
        order.verify(productRepository).delete(product);
        verify(storageService).removeFile("a.webp");
        verify(storageService).removeFile("b.webp");
    }

    @Test
    void search_returnsAPageWithTotals() {
        var product = productWithTwoImages();
        var dto = new ProductItemDTO();
        when(categoryRepository.findById(1)).thenReturn(Optional.of(category(1)));
        when(productRepository.findAll(any(Specification.class), any(Pageable.class)))
                .thenReturn(new PageImpl<>(List.of(product), PageRequest.of(1, 1), 3));
        when(productMapper.productToItemDTO(product)).thenReturn(dto);

        var page = service.search(1, "pix", "price_asc", 1, 1);

        assertThat(page.items()).containsExactly(dto);
        assertThat(page.page()).isEqualTo(1);
        assertThat(page.totalItems()).isEqualTo(3);
        assertThat(page.totalPages()).isEqualTo(3);
        var pageable = ArgumentCaptor.forClass(Pageable.class);
        verify(productRepository).findAll(any(Specification.class), pageable.capture());
        assertThat(pageable.getValue().getSort()).isEqualTo(ProductSort.PRICE_ASC.sort());
    }

    @Test
    void search_unknownCategory_throwsNotFound() {
        when(categoryRepository.findById(99)).thenReturn(Optional.empty());

        assertThatThrownBy(() -> service.search(99, null, null, 0, 12)).isInstanceOf(ResourceNotFoundException.class);
        verify(productRepository, never()).findAll(any(Specification.class), any(Pageable.class));
    }

    @Test
    void search_rejectsBadSortPageAndSize() {
        assertThatThrownBy(() -> service.search(null, null, "cheapest", 0, 12))
                .isInstanceOf(FieldValidationException.class)
                .hasMessage("Sort must be one of: newest, price_asc, price_desc, name");
        assertThatThrownBy(() -> service.search(null, null, null, -1, 12))
                .isInstanceOf(FieldValidationException.class);
        assertThatThrownBy(() -> service.search(null, null, null, 0, 0))
                .isInstanceOf(FieldValidationException.class);
        assertThatThrownBy(() -> service.search(null, null, null, 0, 49))
                .isInstanceOf(FieldValidationException.class)
                .hasMessage("Size must be between 1 and 48");
        verifyNoInteractions(productRepository);
    }
}
