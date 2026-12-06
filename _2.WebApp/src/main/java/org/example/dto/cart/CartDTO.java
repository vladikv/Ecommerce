package org.example.dto.cart;

import java.math.BigDecimal;
import java.util.List;

/** totalQuantity is the number of pieces (for the header badge), not of different products. */
public record CartDTO(List<CartItemDTO> items, int totalQuantity, BigDecimal totalPrice) {
}
