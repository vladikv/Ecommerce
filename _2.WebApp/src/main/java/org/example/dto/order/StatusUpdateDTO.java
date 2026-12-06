package org.example.dto.order;

import jakarta.validation.constraints.NotNull;
import lombok.Data;
import org.example.entities.OrderStatus;

@Data
public class StatusUpdateDTO {
    @NotNull(message = "Status is required")
    private OrderStatus status;
}
