package org.example.repositories;

import org.example.entities.CartItemEntity;
import org.example.entities.UserEntity;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface CartItemRepository extends JpaRepository<CartItemEntity, Integer> {
    /** In the order they were added. */
    List<CartItemEntity> findByUserOrderByIdAsc(UserEntity user);

    Optional<CartItemEntity> findByUserAndProductId(UserEntity user, int productId);

    @Modifying
    @Query("delete from CartItemEntity c where c.user = :user")
    void deleteByUser(UserEntity user);

    /** Before a product is deleted: it disappears from every cart. */
    @Modifying
    @Query("delete from CartItemEntity c where c.product.id = :productId")
    void deleteByProductId(int productId);
}
