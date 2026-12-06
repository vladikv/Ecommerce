package org.example.dto.cart;

import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import lombok.Data;
import org.example.services.CartService;

@Data
public class SetQuantityDTO {
    @Min(value = 1, message = "Quantity must be at least 1")
    @Max(value = CartService.MAX_QUANTITY, message = "Quantity must be at most " + CartService.MAX_QUANTITY)
    private int quantity;
}
