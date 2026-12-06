package org.example.services;

import org.example.entities.CartItemEntity;
import org.example.entities.CategoryEntity;
import org.example.entities.ProductEntity;
import org.example.entities.ProductImageEntity;
import org.example.entities.UserEntity;
import org.example.exception.ConflictException;
import org.example.exception.FieldValidationException;
import org.example.exception.ResourceNotFoundException;
import org.example.repositories.CartItemRepository;
import org.example.repositories.CategoryRepository;
import org.example.repositories.ProductRepository;
import org.example.repositories.UserRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.orm.jpa.DataJpaTest;
import org.springframework.boot.test.mock.mockito.MockBean;
import org.springframework.context.annotation.Import;
import org.springframework.dao.DataIntegrityViolationException;
import org.example.storage.StorageService;

import jakarta.persistence.EntityManager;
import java.math.BigDecimal;
import java.util.ArrayList;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

/** The cart against a real (in-memory H2) database: queries, totals and constraints. */
@DataJpaTest(properties = "spring.jpa.properties.hibernate.dialect=org.hibernate.dialect.H2Dialect")
@Import({CartService.class, ProductService.class})
class CartServiceTest {

    // Main's startup runner needs these; ProductService needs storage and its mapper.
    @MockBean private StorageService storageService;
    @MockBean private SeedService seedService;
    @MockBean private org.example.mappers.ProductMapper productMapper;

    @Autowired private CartService cart;
    @Autowired private ProductService productService;
    @Autowired private CartItemRepository cartItems;
    @Autowired private ProductRepository products;
    @Autowired private CategoryRepository categories;
    @Autowired private UserRepository users;
    @Autowired private EntityManager em;

    private static final String ANNA = "anna@shop.com";
    private static final String BOB = "bob@shop.com";
    private ProductEntity pixel;
    private ProductEntity macbook;
    private ProductEntity noPrice;

    private void user(String email) {
        users.save(UserEntity.builder().email(email).firstName("F").lastName("L").phone("1").password("x").build());
    }

    private ProductEntity product(String name, String price, CategoryEntity category, String image) {
        var p = ProductEntity.builder().name(name).price(new BigDecimal(price)).category(category)
                .images(new ArrayList<>()).build();
        if (image != null) p.getImages().add(ProductImageEntity.builder().image(image).product(p).build());
        return products.save(p);
    }

    @BeforeEach
    void setUp() {
        user(ANNA);
        user(BOB);
        var phones = new CategoryEntity();
        phones.setName("Phones");
        categories.save(phones);
        pixel = product("Pixel", "499.99", phones, "pixel.webp");
        macbook = product("MacBook", "1200.00", phones, null);
        noPrice = product("Old phone", "0", phones, null);
    }

    /** Next read goes to the database, not to objects cached in this transaction. */
    private void flush() {
        em.flush();
        em.clear();
    }

    @Test
    void newCartIsEmpty() {
        var result = cart.get(ANNA);
        assertThat(result.items()).isEmpty();
        assertThat(result.totalQuantity()).isZero();
        assertThat(result.totalPrice()).isEqualByComparingTo("0");
    }

    @Test
    void addsProducts_inOrder_withLineAndCartTotals() {
        cart.add(ANNA, pixel.getId(), 2);
        var result = cart.add(ANNA, macbook.getId(), 1);

        assertThat(result.items()).extracting(i -> i.name()).containsExactly("Pixel", "MacBook");
        var first = result.items().get(0);
        assertThat(first.image()).isEqualTo("pixel.webp");
        assertThat(first.categoryName()).isEqualTo("Phones");
        assertThat(first.lineTotal()).isEqualByComparingTo("999.98");
        assertThat(result.items().get(1).image()).isNull();
        assertThat(result.totalQuantity()).isEqualTo(3);
        assertThat(result.totalPrice()).isEqualByComparingTo("2199.98");
    }

    @Test
    void addingAgainRaisesQuantity_insteadOfASecondRow() {
        cart.add(ANNA, pixel.getId(), 1);
        flush();
        var result = cart.add(ANNA, pixel.getId(), 3);

        assertThat(result.items()).hasSize(1);
        assertThat(result.items().get(0).quantity()).isEqualTo(4);
        assertThat(cartItems.count()).isEqualTo(1);
    }

    @Test
    void cannotGoOver99OfOneProduct() {
        cart.add(ANNA, pixel.getId(), 98);

        assertThatThrownBy(() -> cart.add(ANNA, pixel.getId(), 2))
                .isInstanceOf(FieldValidationException.class)
                .hasMessageContaining("already has 98");
        assertThat(cart.add(ANNA, pixel.getId(), 1).items().get(0).quantity()).isEqualTo(99);
    }

    @Test
    void rejectsMissingAndUnpricedProducts() {
        assertThatThrownBy(() -> cart.add(ANNA, 9999, 1)).isInstanceOf(ResourceNotFoundException.class);
        assertThatThrownBy(() -> cart.add(ANNA, noPrice.getId(), 1))
                .isInstanceOf(ConflictException.class)
                .hasMessageContaining("no price yet");
        assertThat(cartItems.count()).isZero();
    }

    @Test
    void eachUserHasTheirOwnCart() {
        cart.add(ANNA, pixel.getId(), 1);
        cart.add(BOB, macbook.getId(), 5);

        assertThat(cart.get(ANNA).items()).extracting(i -> i.name()).containsExactly("Pixel");
        assertThat(cart.get(BOB).totalQuantity()).isEqualTo(5);
    }

    @Test
    void setsQuantity_onlyForProductsInTheCart() {
        cart.add(ANNA, pixel.getId(), 1);

        assertThat(cart.setQuantity(ANNA, pixel.getId(), 7).totalQuantity()).isEqualTo(7);
        assertThatThrownBy(() -> cart.setQuantity(ANNA, macbook.getId(), 2))
                .isInstanceOf(ResourceNotFoundException.class);
        // Bob cannot change Anna's cart: for him the product is simply not in the cart.
        assertThatThrownBy(() -> cart.setQuantity(BOB, pixel.getId(), 2))
                .isInstanceOf(ResourceNotFoundException.class);
    }

    @Test
    void removesOneProduct_andRemovingTwiceIsFine() {
        cart.add(ANNA, pixel.getId(), 1);
        cart.add(ANNA, macbook.getId(), 1);

        assertThat(cart.remove(ANNA, pixel.getId()).items()).extracting(i -> i.name()).containsExactly("MacBook");
        assertThat(cart.remove(ANNA, pixel.getId()).items()).hasSize(1);
    }

    @Test
    void clearEmptiesOnlyThisUsersCart() {
        cart.add(ANNA, pixel.getId(), 1);
        cart.add(BOB, pixel.getId(), 1);

        assertThat(cart.clear(ANNA).items()).isEmpty();
        flush();
        assertThat(cart.get(BOB).items()).hasSize(1);
    }

    @Test
    void deletingAProductTakesItOutOfEveryCart() {
        cart.add(ANNA, pixel.getId(), 1);
        cart.add(BOB, pixel.getId(), 2);
        cart.add(BOB, macbook.getId(), 1);
        flush();

        productService.delete(pixel.getId());
        flush();

        assertThat(cart.get(ANNA).items()).isEmpty();
        assertThat(cart.get(BOB).items()).extracting(i -> i.name()).containsExactly("MacBook");
    }

    @Test
    void databaseRejectsADuplicateRow() {
        var anna = users.findByEmail(ANNA).orElseThrow();
        cartItems.save(CartItemEntity.builder().user(anna).product(pixel).quantity(1).build());

        assertThatThrownBy(() ->
                cartItems.saveAndFlush(CartItemEntity.builder().user(anna).product(pixel).quantity(1).build()))
                .isInstanceOf(DataIntegrityViolationException.class);
    }
}
