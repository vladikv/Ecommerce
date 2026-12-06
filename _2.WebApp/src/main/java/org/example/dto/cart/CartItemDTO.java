package org.example.dto.cart;

import java.math.BigDecimal;

/** image: stored file name of the product's cover, or null; lineTotal = price × quantity. */
public record CartItemDTO(int productId, String name, String categoryName, String image,
                          BigDecimal price, int quantity, BigDecimal lineTotal) {
}
