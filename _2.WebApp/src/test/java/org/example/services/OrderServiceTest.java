package org.example.services;

import org.example.dto.order.CheckoutDTO;
import org.example.entities.CategoryEntity;
import org.example.entities.OrderStatus;
import org.example.entities.ProductEntity;
import org.example.entities.ProductImageEntity;
import org.example.entities.UserEntity;
import org.example.exception.ConflictException;
import org.example.exception.ResourceNotFoundException;
import org.example.mappers.ProductMapper;
import org.example.repositories.CartItemRepository;
import org.example.repositories.CategoryRepository;
import org.example.repositories.OrderRepository;
import org.example.repositories.ProductRepository;
import org.example.repositories.UserRepository;
import org.example.storage.StorageService;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.orm.jpa.DataJpaTest;
import org.springframework.boot.test.context.TestConfiguration;
import org.springframework.boot.test.mock.mockito.MockBean;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Import;

import jakarta.persistence.EntityManager;
import java.math.BigDecimal;
import java.time.Clock;
import java.time.Instant;
import java.time.ZoneOffset;
import java.util.ArrayList;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

/** Checkout and the order lifecycle against a real (in-memory H2) database. */
@DataJpaTest(properties = "spring.jpa.properties.hibernate.dialect=org.hibernate.dialect.H2Dialect")
@Import({OrderService.class, CartService.class, ProductService.class, OrderServiceTest.FixedClock.class})
class OrderServiceTest {

    static final Instant NOW = Instant.parse("2026-12-06T12:00:00Z");

    @TestConfiguration
    static class FixedClock {
        @Bean
        Clock clock() {
            return Clock.fixed(NOW, ZoneOffset.UTC);
        }
    }

    @MockBean private StorageService storageService;
    @MockBean private SeedService seedService;
    @MockBean private ProductMapper productMapper;

    @Autowired private OrderService orders;
    @Autowired private CartService cart;
    @Autowired private ProductService productService;
    @Autowired private OrderRepository orderRepository;
    @Autowired private CartItemRepository cartItems;
    @Autowired private ProductRepository products;
    @Autowired private CategoryRepository categories;
    @Autowired private UserRepository users;
    @Autowired private EntityManager em;

    private static final String ANNA = "anna@shop.com";
    private static final String BOB = "bob@shop.com";
    private ProductEntity pixel;
    private ProductEntity macbook;

    private void user(String email) {
        users.save(UserEntity.builder().email(email).firstName("F").lastName("L").phone("1").password("x").build());
    }

    private ProductEntity product(String name, String price, CategoryEntity category, String image) {
        var p = ProductEntity.builder().name(name).price(new BigDecimal(price)).category(category)
                .images(new ArrayList<>()).build();
        if (image != null) p.getImages().add(ProductImageEntity.builder().image(image).product(p).build());
        return products.save(p);
    }

    private static CheckoutDTO delivery() {
        var dto = new CheckoutDTO();
        dto.setFullName("  Anna Koval ");
        dto.setPhone("+380 67 123 45 67");
        dto.setAddress("Kyiv, Khreshchatyk 1");
        dto.setComment("  ");
        return dto;
    }

    private void flush() {
        em.flush();
        em.clear();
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
    }

    @Test
    void checkout_copiesTheCart_andEmptiesIt() {
        cart.add(ANNA, pixel.getId(), 2);
        cart.add(ANNA, macbook.getId(), 1);

        var order = orders.checkout(ANNA, delivery());

        assertThat(order.status()).isEqualTo(OrderStatus.NEW);
        assertThat(order.createdAt()).isEqualTo(NOW);
        assertThat(order.total()).isEqualByComparingTo("2199.98");
        assertThat(order.totalQuantity()).isEqualTo(3);
        assertThat(order.fullName()).isEqualTo("Anna Koval");
        assertThat(order.comment()).isNull();
        assertThat(order.customerEmail()).isEqualTo(ANNA);
        assertThat(order.nextStatuses()).containsExactly(OrderStatus.SHIPPED, OrderStatus.CANCELLED);
        assertThat(order.items()).extracting(i -> i.name()).containsExactly("Pixel", "MacBook");
        assertThat(order.items().get(0).image()).isEqualTo("pixel.webp");
        assertThat(order.items().get(0).lineTotal()).isEqualByComparingTo("999.98");
        assertThat(cart.get(ANNA).items()).isEmpty();
    }

    @Test
    void checkout_withAnEmptyCart_isRejected() {
        assertThatThrownBy(() -> orders.checkout(ANNA, delivery()))
                .isInstanceOf(ConflictException.class).hasMessage("The cart is empty");
        assertThat(orderRepository.count()).isZero();
    }

    @Test
    void checkout_withAProductThatLostItsPrice_savesNothing() {
        cart.add(ANNA, pixel.getId(), 1);
        pixel.setPrice(BigDecimal.ZERO);
        products.save(pixel);

        assertThatThrownBy(() -> orders.checkout(ANNA, delivery()))
                .isInstanceOf(ConflictException.class).hasMessageContaining("Pixel");
        assertThat(orderRepository.count()).isZero();
        assertThat(cartItems.count()).isEqualTo(1);
    }

    @Test
    void laterPriceChangesAndDeletes_doNotChangeAPlacedOrder() {
        cart.add(ANNA, pixel.getId(), 1);
        cart.add(ANNA, macbook.getId(), 1);
        int id = orders.checkout(ANNA, delivery()).id();
        flush();

        var reloaded = products.findById(macbook.getId()).orElseThrow();
        reloaded.setPrice(new BigDecimal("1.00"));
        products.save(reloaded);
        productService.delete(pixel.getId());
        flush();

        var order = orders.myOrder(ANNA, id);
        assertThat(order.total()).isEqualByComparingTo("1699.99");
        assertThat(order.items()).extracting(i -> i.price().toPlainString()).containsExactly("499.99", "1200.00");
        assertThat(order.items().get(0).productId()).isNull();
        assertThat(order.items().get(0).name()).isEqualTo("Pixel");
        assertThat(order.items().get(1).productId()).isEqualTo(macbook.getId());
    }

    @Test
    void usersSeeOnlyTheirOwnOrders_newestFirst() {
        cart.add(ANNA, pixel.getId(), 1);
        int first = orders.checkout(ANNA, delivery()).id();
        cart.add(ANNA, macbook.getId(), 1);
        int second = orders.checkout(ANNA, delivery()).id();
        cart.add(BOB, pixel.getId(), 1);
        int bobs = orders.checkout(BOB, delivery()).id();
        flush();

        assertThat(orders.myOrders(ANNA)).extracting(o -> o.id()).containsExactly(second, first);
        assertThat(orders.myOrders(BOB)).extracting(o -> o.id()).containsExactly(bobs);
        assertThatThrownBy(() -> orders.myOrder(ANNA, bobs)).isInstanceOf(ResourceNotFoundException.class);
        assertThatThrownBy(() -> orders.cancel(ANNA, bobs)).isInstanceOf(ResourceNotFoundException.class);
    }

    @Test
    void customerCanCancelOnlyANewOrder() {
        cart.add(ANNA, pixel.getId(), 1);
        int a = orders.checkout(ANNA, delivery()).id();
        cart.add(ANNA, pixel.getId(), 1);
        int b = orders.checkout(ANNA, delivery()).id();
        orders.changeStatus(b, OrderStatus.SHIPPED);

        assertThat(orders.cancel(ANNA, a).status()).isEqualTo(OrderStatus.CANCELLED);
        assertThatThrownBy(() -> orders.cancel(ANNA, b))
                .isInstanceOf(ConflictException.class).hasMessageContaining("shipped");
    }

    @Test
    void adminMovesTheOrderAlongItsLifecycle_only() {
        cart.add(ANNA, pixel.getId(), 1);
        int id = orders.checkout(ANNA, delivery()).id();

        assertThatThrownBy(() -> orders.changeStatus(id, OrderStatus.DELIVERED)).isInstanceOf(ConflictException.class);
        assertThat(orders.changeStatus(id, OrderStatus.SHIPPED).nextStatuses())
                .containsExactly(OrderStatus.DELIVERED, OrderStatus.CANCELLED);
        var delivered = orders.changeStatus(id, OrderStatus.DELIVERED);
        assertThat(delivered.nextStatuses()).isEmpty();
        assertThatThrownBy(() -> orders.changeStatus(id, OrderStatus.CANCELLED))
                .isInstanceOf(ConflictException.class)
                .hasMessage("Cannot change a delivered order to cancelled");
        assertThatThrownBy(() -> orders.changeStatus(9999, OrderStatus.SHIPPED))
                .isInstanceOf(ResourceNotFoundException.class);
    }

    @Test
    void adminListFiltersByStatus_andPages() {
        for (int i = 0; i < 3; i++) {
            cart.add(i == 2 ? BOB : ANNA, pixel.getId(), 1);
            orders.checkout(i == 2 ? BOB : ANNA, delivery());
        }
        int shipped = orders.all(null, 0, 10).items().get(0).id();
        orders.changeStatus(shipped, OrderStatus.SHIPPED);
        flush();

        var all = orders.all(null, 0, 2);
        assertThat(all.totalItems()).isEqualTo(3);
        assertThat(all.totalPages()).isEqualTo(2);
        assertThat(all.items().get(0).customerEmail()).isEqualTo(BOB);
        assertThat(orders.all(OrderStatus.NEW, 0, 10).totalItems()).isEqualTo(2);
        assertThat(orders.all(OrderStatus.SHIPPED, 0, 10).items()).extracting(o -> o.id()).containsExactly(shipped);
    }
}
