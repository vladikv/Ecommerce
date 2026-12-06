package org.example.dto.order;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import lombok.Data;

/** Delivery details for a new order; the products come from the cart. */
@Data
public class CheckoutDTO {
    @NotBlank(message = "Name is required")
    @Size(max = 200, message = "Name must be at most 200 characters")
    private String fullName;

    @NotBlank(message = "Phone is required")
    @Pattern(regexp = "^\\+?[0-9 ()-]{7,20}$", message = "Phone is not valid")
    private String phone;

    @NotBlank(message = "Address is required")
    @Size(max = 500, message = "Address must be at most 500 characters")
    private String address;

    @Size(max = 1000, message = "Comment must be at most 1000 characters")
    private String comment;
}
