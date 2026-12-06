package org.example.migrations;

import org.example.dto.product.ProductSort;
import org.example.dto.order.CheckoutDTO;
import org.example.entities.CategoryEntity;
import org.example.entities.OrderStatus;
import org.example.entities.ProductEntity;
import org.example.entities.UserEntity;
import org.example.mappers.ProductMapper;
import org.example.repositories.CategoryRepository;
import org.example.repositories.ProductRepository;
import org.example.repositories.UserRepository;
import org.example.services.CartService;
import org.example.services.OrderService;
import org.example.services.ProductService;
import org.example.services.SeedService;
import org.example.storage.StorageService;
import org.flywaydb.core.Flyway;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.jdbc.AutoConfigureTestDatabase;
import org.springframework.boot.test.autoconfigure.orm.jpa.DataJpaTest;
import org.springframework.boot.test.mock.mockito.MockBean;
import org.springframework.context.annotation.Import;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.test.context.DynamicPropertyRegistry;
import org.springframework.test.context.DynamicPropertySource;
import org.testcontainers.containers.MariaDBContainer;
import org.testcontainers.junit.jupiter.Container;
import org.testcontainers.junit.jupiter.Testcontainers;

import java.math.BigDecimal;
import java.time.Clock;
import java.util.ArrayList;

import static org.assertj.core.api.Assertions.assertThat;
import static org.example.repositories.ProductSpecifications.matches;

/**
 * The real migrations on the same MariaDB as docker-compose.yml. If Spring starts, Flyway ran V1 and
 * Hibernate's ddl-auto=validate accepted the schema. Then the queries that differ between databases
 * (LIKE escaping, case-insensitive sort) and the full checkout run here too.
 * Skipped where Docker is not available; CI has it.
 */
@Testcontainers(disabledWithoutDocker = true)
@DataJpaTest(properties = "spring.jpa.hibernate.ddl-auto=validate")
@AutoConfigureTestDatabase(replace = AutoConfigureTestDatabase.Replace.NONE)
@Import({CartService.class, OrderService.class, ProductService.class, MariaDbMigrationTest.SystemClock.class})
class MariaDbMigrationTest {

    @Container
    static final MariaDBContainer<?> MARIADB = new MariaDBContainer<>("mariadb:11.4");

    @DynamicPropertySource
    static void datasource(DynamicPropertyRegistry registry) {
        registry.add("spring.datasource.url", MARIADB::getJdbcUrl);
        registry.add("spring.datasource.username", MARIADB::getUsername);
        registry.add("spring.datasource.password", MARIADB::getPassword);
    }

    static class SystemClock {
        @org.springframework.context.annotation.Bean
        Clock clock() {
            return Clock.systemUTC();
        }
    }

    @MockBean private StorageService storageService;
    @MockBean private SeedService seedService;
    @MockBean private ProductMapper productMapper;

    @Autowired private Flyway flyway;
    @Autowired private ProductRepository products;
    @Autowired private CategoryRepository categories;
    @Autowired private UserRepository users;
    @Autowired private CartService cart;
    @Autowired private OrderService orders;

    private CategoryEntity category() {
        var c = new CategoryEntity();
        c.setName("Phones");
        return categories.save(c);
    }

    private ProductEntity product(CategoryEntity category, String name, String description, String price) {
        return products.save(ProductEntity.builder().name(name).description(description).price(new BigDecimal(price))
                .category(category).images(new ArrayList<>()).build());
    }

    @Test
    void migrationsRan_andTheSchemaMatchesTheEntities() {
        var applied = flyway.info().applied();
        assertThat(applied).extracting(m -> m.getVersion().getVersion()).contains("1");
        assertThat(flyway.info().pending()).isEmpty();
    }

    @Test
    void searchEscapingAndSortingWorkOnMariaDb() {
        var phones = category();
        product(phones, "iPhone 15", "100% recycled!", "999");
        product(phones, "Galaxy", "Business_phone", "899");
        product(phones, "Pixel 8", "Great camera", "699");

        var byName = products.findAll((Specification<ProductEntity>) null, PageRequest.of(0, 10, ProductSort.NAME.sort()))
                .map(ProductEntity::getName).getContent();
        assertThat(byName).containsExactly("Galaxy", "iPhone 15", "Pixel 8");

        assertThat(products.findAll(matches("100%"))).extracting(ProductEntity::getName).containsExactly("iPhone 15");
        assertThat(products.findAll(matches("!"))).extracting(ProductEntity::getName).containsExactly("iPhone 15");
        assertThat(products.findAll(matches("s_p"))).extracting(ProductEntity::getName).containsExactly("Galaxy");
        assertThat(products.findAll(matches("l_8"))).isEmpty();
        assertThat(products.findAll(matches("GREAT"))).extracting(ProductEntity::getName).containsExactly("Pixel 8");
    }

    @Test
    void checkoutWorksOnMariaDb() {
        users.save(UserEntity.builder().email("anna@shop.com").firstName("Anna").lastName("K").phone("1").password("x").build());
        var pixel = product(category(), "Pixel", null, "499.99");
        cart.add("anna@shop.com", pixel.getId(), 2);

        var dto = new CheckoutDTO();
        dto.setFullName("Anna K");
        dto.setPhone("+380671234567");
        dto.setAddress("Kyiv");
        var order = orders.checkout("anna@shop.com", dto);

        assertThat(order.total()).isEqualByComparingTo("999.98");
        assertThat(orders.changeStatus(order.id(), OrderStatus.SHIPPED).status()).isEqualTo(OrderStatus.SHIPPED);
        assertThat(cart.get("anna@shop.com").items()).isEmpty();
    }
}
