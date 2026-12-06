package org.example.entities;

import java.util.Set;

/** Order lifecycle: NEW → SHIPPED → DELIVERED; NEW or SHIPPED → CANCELLED. DELIVERED and CANCELLED are final. */
public enum OrderStatus {
    NEW, SHIPPED, DELIVERED, CANCELLED;

    public Set<OrderStatus> next() {
        return switch (this) {
            case NEW -> Set.of(SHIPPED, CANCELLED);
            case SHIPPED -> Set.of(DELIVERED, CANCELLED);
            case DELIVERED, CANCELLED -> Set.of();
        };
    }

    public boolean canMoveTo(OrderStatus target) {
        return next().contains(target);
    }
}
