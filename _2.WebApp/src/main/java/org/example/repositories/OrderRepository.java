package org.example.repositories;

import org.example.entities.OrderEntity;
import org.example.entities.OrderStatus;
import org.example.entities.UserEntity;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface OrderRepository extends JpaRepository<OrderEntity, Integer> {
    List<OrderEntity> findByUserOrderByIdDesc(UserEntity user);

    Optional<OrderEntity> findByIdAndUser(int id, UserEntity user);

    Page<OrderEntity> findByStatus(OrderStatus status, Pageable pageable);
}
