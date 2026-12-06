package org.example.dto.order;

import java.math.BigDecimal;

/** productId is null when the product has since been deleted. */
public record OrderItemDTO(Integer productId, String name, String image, BigDecimal price, int quantity,
                           BigDecimal lineTotal) {
}
