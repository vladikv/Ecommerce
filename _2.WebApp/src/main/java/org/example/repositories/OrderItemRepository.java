package org.example.repositories;

import org.example.entities.OrderItemEntity;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.stereotype.Repository;

@Repository
public interface OrderItemRepository extends JpaRepository<OrderItemEntity, Integer> {
    /** Before a product is deleted: past orders keep their copied name and price, only the link goes. */
    @Modifying
    @Query("update OrderItemEntity i set i.product = null where i.product.id = :productId")
    void detachProduct(int productId);
}
