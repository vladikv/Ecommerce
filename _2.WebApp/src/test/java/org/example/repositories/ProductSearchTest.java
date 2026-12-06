package org.example.repositories;

import org.example.dto.product.ProductSort;
import org.example.entities.CategoryEntity;
import org.example.entities.ProductEntity;
import org.example.services.SeedService;
import org.example.storage.StorageService;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.orm.jpa.DataJpaTest;
import org.springframework.boot.test.mock.mockito.MockBean;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.jpa.domain.Specification;

import java.math.BigDecimal;
import java.util.ArrayList;

import static org.assertj.core.api.Assertions.assertThat;
import static org.example.repositories.ProductSpecifications.inCategory;
import static org.example.repositories.ProductSpecifications.matches;

/** Search, filters, sorting and paging against a real (in-memory H2) database. */
@DataJpaTest(properties = "spring.jpa.properties.hibernate.dialect=org.hibernate.dialect.H2Dialect")
class ProductSearchTest {

    // Main's startup runner needs these; they are not part of the JPA slice.
    @MockBean private StorageService storageService;
    @MockBean private SeedService seedService;

    @Autowired private ProductRepository products;
    @Autowired private CategoryRepository categories;

    private CategoryEntity phones;
    private CategoryEntity laptops;

    private CategoryEntity category(String name) {
        var c = new CategoryEntity();
        c.setName(name);
        return categories.save(c);
    }

    private void product(String name, String description, String price, CategoryEntity category) {
        products.save(ProductEntity.builder().name(name).description(description)
                .price(new BigDecimal(price)).category(category).images(new ArrayList<>()).build());
    }

    @BeforeEach
    void setUp() {
        phones = category("Phones");
        laptops = category("Laptops");
        product("Pixel 8", "Google phone, great camera", "699.00", phones);
        product("iPhone 15", "Apple phone", "999.00", phones);
        product("Galaxy S24", "Samsung, 100% recycled frame", "899.00", phones);
        product("MacBook Air", "Light laptop with a great screen", "1199.00", laptops);
        product("ThinkPad", "Business_laptop", "1099.00", laptops);
    }

    private java.util.List<String> names(Specification<ProductEntity> spec, ProductSort sort, int page, int size) {
        return products.findAll(spec, PageRequest.of(page, size, sort.sort())).map(ProductEntity::getName).getContent();
    }

    @Test
    void newestFirstByDefault() {
        assertThat(names(null, ProductSort.NEWEST, 0, 10))
                .containsExactly("ThinkPad", "MacBook Air", "Galaxy S24", "iPhone 15", "Pixel 8");
    }

    @Test
    void sortsByPriceAndName() {
        assertThat(names(null, ProductSort.PRICE_ASC, 0, 10))
                .containsExactly("Pixel 8", "Galaxy S24", "iPhone 15", "ThinkPad", "MacBook Air");
        assertThat(names(null, ProductSort.PRICE_DESC, 0, 2)).containsExactly("MacBook Air", "ThinkPad");
        assertThat(names(null, ProductSort.NAME, 0, 10))
                .containsExactly("Galaxy S24", "iPhone 15", "MacBook Air", "Pixel 8", "ThinkPad");
    }

    @Test
    void searchesNameAndDescription_ignoringCase() {
        assertThat(names(matches("GREAT"), ProductSort.NAME, 0, 10)).containsExactly("MacBook Air", "Pixel 8");
        assertThat(names(matches("  iphone "), ProductSort.NAME, 0, 10)).containsExactly("iPhone 15");
        assertThat(names(matches("nothing like this"), ProductSort.NAME, 0, 10)).isEmpty();
    }

    @Test
    void percentAndUnderscoreMatchLiterally() {
        assertThat(names(matches("100%"), ProductSort.NAME, 0, 10)).containsExactly("Galaxy S24");
        assertThat(names(matches("%"), ProductSort.NAME, 0, 10)).containsExactly("Galaxy S24");
        // Unescaped, "_" is any one character and "l_8" would match "Pixel 8".
        assertThat(names(matches("l_8"), ProductSort.NAME, 0, 10)).isEmpty();
        assertThat(names(matches("business_"), ProductSort.NAME, 0, 10)).containsExactly("ThinkPad");
        assertThat(names(matches("!"), ProductSort.NAME, 0, 10)).isEmpty();
    }

    @Test
    void combinesCategoryAndText() {
        var spec = Specification.where(inCategory(laptops.getId())).and(matches("great"));
        assertThat(names(spec, ProductSort.NAME, 0, 10)).containsExactly("MacBook Air");
        assertThat(names(inCategory(phones.getId()), ProductSort.PRICE_ASC, 0, 10))
                .containsExactly("Pixel 8", "Galaxy S24", "iPhone 15");
    }

    @Test
    void pagesDoNotOverlap_andReportTotals() {
        var first = products.findAll((Specification<ProductEntity>) null, PageRequest.of(0, 2, ProductSort.NEWEST.sort()));
        var last = products.findAll((Specification<ProductEntity>) null, PageRequest.of(2, 2, ProductSort.NEWEST.sort()));

        assertThat(first.getTotalElements()).isEqualTo(5);
        assertThat(first.getTotalPages()).isEqualTo(3);
        assertThat(first.map(ProductEntity::getName).getContent()).containsExactly("ThinkPad", "MacBook Air");
        assertThat(last.map(ProductEntity::getName).getContent()).containsExactly("Pixel 8");
    }
}
