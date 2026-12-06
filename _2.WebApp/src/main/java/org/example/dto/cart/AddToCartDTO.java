package org.example.dto.cart;

import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.Positive;
import lombok.Data;
import org.example.services.CartService;

@Data
public class AddToCartDTO {
    @Positive(message = "Product is required")
    private int productId;

    /** How many to add to what is already in the cart. */
    @Min(value = 1, message = "Quantity must be at least 1")
    @Max(value = CartService.MAX_QUANTITY, message = "Quantity must be at most " + CartService.MAX_QUANTITY)
    private int quantity = 1;
}
