package org.example.repositories;

import org.example.entities.ProductEntity;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface ProductRepository extends JpaRepository<ProductEntity, Integer> {
    boolean existsByCategoryId(int categoryId);

    List<ProductEntity> findByCategoryId(int categoryId);
}
