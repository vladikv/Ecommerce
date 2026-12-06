package org.example.dto.order;

import org.example.entities.OrderStatus;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.List;

/** nextStatuses: what an admin may change the status to (empty for a final status). */
public record OrderDTO(int id, Instant createdAt, OrderStatus status, List<OrderStatus> nextStatuses,
                       BigDecimal total, int totalQuantity, String customerEmail,
                       String fullName, String phone, String address, String comment,
                       List<OrderItemDTO> items) {
}
