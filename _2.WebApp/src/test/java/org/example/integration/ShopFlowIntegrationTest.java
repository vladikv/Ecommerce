package org.example.integration;

import com.fasterxml.jackson.databind.JsonNode;
import org.example.support.ApiIntegrationTest;
import org.junit.jupiter.api.Test;
import org.springframework.http.HttpMethod;
import org.springframework.http.HttpStatus;

import java.util.List;
import java.util.Map;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;

/** The shop end to end on MariaDB: admin fills the catalog, a customer finds a product, buys it, the admin ships it. */
class ShopFlowIntegrationTest extends ApiIntegrationTest {

    private int createCategory(String adminToken) {
        var response = form(HttpMethod.POST, "/api/categories", adminToken, Map.of(
                "name", "Category " + UUID.randomUUID(), "description", "For the integration test", "image", png()));
        assertThat(response.getStatusCode()).isEqualTo(HttpStatus.CREATED);
        return response.getBody().get("id").asInt();
    }

    private JsonNode createProduct(String adminToken, int categoryId, String name, String price) {
        var response = form(HttpMethod.POST, "/api/products", adminToken, Map.of(
                "name", name, "description", "Made for tests", "price", price,
                "categoryId", categoryId, "images", List.of(png(), png())));
        assertThat(response.getStatusCode()).isEqualTo(HttpStatus.CREATED);
        return response.getBody();
    }

    private static Map<String, String> delivery() {
        return Map.of("fullName", "Anna K", "phone", "+380671234567", "address", "Kyiv, Khreshchatyk 1");
    }

    @Test
    void fromCatalogToShippedOrder() {
        var admin = admin().token();
        var categoryId = createCategory(admin);
        var name = "Phone " + UUID.randomUUID();
        var product = createProduct(admin, categoryId, name, "499.99");
        var productId = product.get("id").asInt();
        assertThat(product.get("images")).hasSize(2);

        // A guest finds it in the catalog.
        var found = get("/api/products?q=" + name.substring(6), null);
        assertThat(found.getStatusCode()).isEqualTo(HttpStatus.OK);
        assertThat(found.getBody().get("totalItems").asInt()).isEqualTo(1);
        assertThat(found.getBody().get("items").get(0).get("price").decimalValue()).isEqualByComparingTo("499.99");

        // A customer signs up, fills the cart and checks out.
        var customer = register(uniqueEmail("buyer")).token();
        var cart = post("/api/cart/items", customer, Map.of("productId", productId, "quantity", 2));
        assertThat(cart.getStatusCode()).isEqualTo(HttpStatus.OK);
        assertThat(cart.getBody().get("totalQuantity").asInt()).isEqualTo(2);
        assertThat(cart.getBody().get("totalPrice").decimalValue()).isEqualByComparingTo("999.98");

        var checkout = post("/api/orders", customer, delivery());
        assertThat(checkout.getStatusCode()).isEqualTo(HttpStatus.CREATED);
        var orderId = checkout.getBody().get("id").asInt();
        assertThat(checkout.getBody().get("status").asText()).isEqualTo("NEW");
        assertThat(get("/api/cart", customer).getBody().get("items")).isEmpty();

        // A later price change does not touch the order: it keeps the price it was bought at.
        var update = form(HttpMethod.PUT, "/api/products/" + productId, admin, Map.of(
                "name", name, "price", "599.99", "categoryId", categoryId));
        assertThat(update.getStatusCode()).isEqualTo(HttpStatus.OK);
        assertThat(get("/api/orders/" + orderId, customer).getBody().get("total").decimalValue())
                .isEqualByComparingTo("999.98");

        // The admin sees the new order and ships it; the customer sees the new status.
        var newOrders = get("/api/admin/orders?status=NEW&size=100", admin);
        assertThat(newOrders.getBody().get("items").findValuesAsText("id")).contains(String.valueOf(orderId));

        var shipped = put("/api/admin/orders/" + orderId + "/status", admin, Map.of("status", "SHIPPED"));
        assertThat(shipped.getStatusCode()).isEqualTo(HttpStatus.OK);
        assertThat(get("/api/orders", customer).getBody().get(0).get("status").asText()).isEqualTo("SHIPPED");

        // Orders only move forward, and a shipped one cannot be cancelled by the customer.
        assertThat(put("/api/admin/orders/" + orderId + "/status", admin, Map.of("status", "NEW")).getStatusCode())
                .isEqualTo(HttpStatus.CONFLICT);
        assertThat(post("/api/orders/" + orderId + "/cancel", customer, null).getStatusCode())
                .isEqualTo(HttpStatus.CONFLICT);
    }

    @Test
    void aCustomerCanCancelANewOrder() {
        var admin = admin().token();
        var productId = createProduct(admin, createCategory(admin), "Case " + UUID.randomUUID(), "10.50")
                .get("id").asInt();
        var customer = register(uniqueEmail("canceller")).token();
        post("/api/cart/items", customer, Map.of("productId", productId, "quantity", 1));
        var orderId = post("/api/orders", customer, delivery()).getBody().get("id").asInt();

        var cancelled = post("/api/orders/" + orderId + "/cancel", customer, null);

        assertThat(cancelled.getStatusCode()).isEqualTo(HttpStatus.OK);
        assertThat(cancelled.getBody().get("status").asText()).isEqualTo("CANCELLED");
    }

    @Test
    void uploadedImagesAreServedInEverySizeToAnyone() {
        // The uploads go to a temporary store.location here, not ./uploading: /images must follow it.
        var admin = admin().token();
        var image = createProduct(admin, createCategory(admin), "Lamp " + UUID.randomUUID(), "20")
                .get("images").get(0).get("image").asText();

        for (int size : new int[]{32, 150, 300, 600, 1200}) {
            var response = http.getForEntity("/images/" + size + "_" + image, byte[].class);
            assertThat(response.getStatusCode()).as("size %d", size).isEqualTo(HttpStatus.OK);
            assertThat(response.getHeaders().getContentType()).hasToString("image/webp");
            assertThat(response.getBody()).isNotEmpty();
        }
        assertThat(http.getForEntity("/images/150_missing.webp", byte[].class).getStatusCode())
                .isEqualTo(HttpStatus.NOT_FOUND);
    }

    @Test
    void checkoutWithAnEmptyCartIsRefused() {
        var customer = register(uniqueEmail("empty")).token();
        assertThat(post("/api/orders", customer, delivery()).getStatusCode()).isEqualTo(HttpStatus.CONFLICT);
    }

    @Test
    void whoMayDoWhat() {
        var admin = admin().token();
        var productId = createProduct(admin, createCategory(admin), "Cable " + UUID.randomUUID(), "5")
                .get("id").asInt();
        var alice = register(uniqueEmail("alice")).token();
        var bob = register(uniqueEmail("bob")).token();

        // Guests: the catalog yes, the cart no.
        assertThat(get("/api/products/" + productId, null).getStatusCode()).isEqualTo(HttpStatus.OK);
        assertThat(post("/api/cart/items", null, Map.of("productId", productId)).getStatusCode())
                .isEqualTo(HttpStatus.UNAUTHORIZED);
        assertThat(form(HttpMethod.POST, "/api/categories", null, Map.of("name", "x", "description", "x", "image", png()))
                .getStatusCode()).isEqualTo(HttpStatus.UNAUTHORIZED);

        // Customers: no admin pages.
        assertThat(form(HttpMethod.POST, "/api/categories", alice, Map.of("name", "x", "description", "x", "image", png()))
                .getStatusCode()).isEqualTo(HttpStatus.FORBIDDEN);
        assertThat(call(HttpMethod.DELETE, "/api/products/" + productId, alice, null).getStatusCode())
                .isEqualTo(HttpStatus.FORBIDDEN);
        assertThat(get("/api/admin/orders", alice).getStatusCode()).isEqualTo(HttpStatus.FORBIDDEN);

        // Someone else's order is not found, not forbidden: its existence is not revealed.
        post("/api/cart/items", alice, Map.of("productId", productId, "quantity", 1));
        var aliceOrder = post("/api/orders", alice, delivery()).getBody().get("id").asInt();
        assertThat(get("/api/orders/" + aliceOrder, bob).getStatusCode()).isEqualTo(HttpStatus.NOT_FOUND);
        assertThat(get("/api/orders", bob).getBody()).isEmpty();
    }

    @Test
    void validationErrorsComeBackPerField() {
        var admin = admin().token();
        var response = form(HttpMethod.POST, "/api/products", admin, Map.of("name", "", "price", "0", "categoryId", 0));

        assertThat(response.getStatusCode()).isEqualTo(HttpStatus.BAD_REQUEST);
        assertThat(response.getBody().get("errors").fieldNames()).toIterable()
                .contains("name", "price", "images", "categoryId");
    }
}
