package org.example.services;

import lombok.RequiredArgsConstructor;
import org.example.dto.PageDTO;
import org.example.dto.order.CheckoutDTO;
import org.example.dto.order.OrderDTO;
import org.example.dto.order.OrderItemDTO;
import org.example.entities.OrderEntity;
import org.example.entities.OrderItemEntity;
import org.example.entities.OrderStatus;
import org.example.entities.UserEntity;
import org.example.exception.ConflictException;
import org.example.exception.FieldValidationException;
import org.example.exception.ResourceNotFoundException;
import org.example.repositories.CartItemRepository;
import org.example.repositories.OrderRepository;
import org.example.repositories.UserRepository;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.Clock;
import java.time.Instant;
import java.util.Comparator;
import java.util.List;

@Service
@RequiredArgsConstructor
public class OrderService {
    public static final int MAX_PAGE_SIZE = 100;

    private final OrderRepository orderRepository;
    private final CartItemRepository cartItemRepository;
    private final UserRepository userRepository;
    private final Clock clock;

    /**
     * Turns the user's cart into an order: copies names, prices and covers as they are now,
     * then empties the cart. Nothing is saved if any check fails.
     */
    @Transactional
    public OrderDTO checkout(String email, CheckoutDTO dto) {
        var user = findUser(email);
        var cart = cartItemRepository.findByUserOrderByIdAsc(user);
        if (cart.isEmpty()) {
            throw new ConflictException("The cart is empty");
        }
        var order = OrderEntity.builder()
                .user(user)
                .createdAt(Instant.now(clock))
                .status(OrderStatus.NEW)
                .fullName(dto.getFullName().trim())
                .phone(dto.getPhone().trim())
                .address(dto.getAddress().trim())
                .comment(dto.getComment() == null || dto.getComment().isBlank() ? null : dto.getComment().trim())
                .build();
        var total = BigDecimal.ZERO;
        for (var cartItem : cart) {
            var product = cartItem.getProduct();
            if (product.getPrice() == null || product.getPrice().signum() <= 0) {
                throw new ConflictException("\"" + product.getName() + "\" has no price yet: remove it from the cart");
            }
            var cover = product.getImages() == null || product.getImages().isEmpty()
                    ? null : product.getImages().get(0).getImage();
            order.getItems().add(OrderItemEntity.builder()
                    .order(order).product(product).productName(product.getName()).image(cover)
                    .price(product.getPrice()).quantity(cartItem.getQuantity()).build());
            total = total.add(product.getPrice().multiply(BigDecimal.valueOf(cartItem.getQuantity())));
        }
        order.setTotal(total);
        orderRepository.save(order);
        cartItemRepository.deleteByUser(user);
        return toDto(order);
    }

    /** Newest first. */
    @Transactional(readOnly = true)
    public List<OrderDTO> myOrders(String email) {
        return orderRepository.findByUserOrderByIdDesc(findUser(email)).stream().map(this::toDto).toList();
    }

    /** A user sees only their own orders (someone else's is a 404, not a 403: its existence is not revealed). */
    @Transactional(readOnly = true)
    public OrderDTO myOrder(String email, int id) {
        return toDto(findOwnOrder(email, id));
    }

    /** The customer can cancel while the order has not been shipped. */
    @Transactional
    public OrderDTO cancel(String email, int id) {
        var order = findOwnOrder(email, id);
        if (order.getStatus() != OrderStatus.NEW) {
            throw new ConflictException("Only a new order can be cancelled; this one is " + label(order.getStatus()));
        }
        order.setStatus(OrderStatus.CANCELLED);
        return toDto(order);
    }

    // ---- admin ----

    /** Every order, newest first; status narrows the list. */
    @Transactional(readOnly = true)
    public PageDTO<OrderDTO> all(OrderStatus status, int page, int size) {
        if (page < 0) throw new FieldValidationException("page", "Page must be 0 or greater");
        if (size < 1 || size > MAX_PAGE_SIZE) {
            throw new FieldValidationException("size", "Size must be between 1 and " + MAX_PAGE_SIZE);
        }
        var pageable = PageRequest.of(page, size, Sort.by(Sort.Order.desc("id")));
        var result = status == null ? orderRepository.findAll(pageable) : orderRepository.findByStatus(status, pageable);
        return PageDTO.of(result.map(this::toDto));
    }

    @Transactional(readOnly = true)
    public OrderDTO get(int id) {
        return toDto(findOrder(id));
    }

    @Transactional
    public OrderDTO changeStatus(int id, OrderStatus target) {
        var order = findOrder(id);
        if (!order.getStatus().canMoveTo(target)) {
            throw new ConflictException("Cannot change a " + label(order.getStatus()) + " order to " + label(target));
        }
        order.setStatus(target);
        return toDto(order);
    }

    private static String label(OrderStatus status) {
        return status.name().toLowerCase();
    }

    private UserEntity findUser(String email) {
        return userRepository.findByEmail(email).orElseThrow(() -> new ResourceNotFoundException("User", email));
    }

    private OrderEntity findOrder(int id) {
        return orderRepository.findById(id).orElseThrow(() -> new ResourceNotFoundException("Order", id));
    }

    private OrderEntity findOwnOrder(String email, int id) {
        return orderRepository.findByIdAndUser(id, findUser(email))
                .orElseThrow(() -> new ResourceNotFoundException("Order", id));
    }

    private OrderDTO toDto(OrderEntity order) {
        var items = order.getItems().stream().map(i -> new OrderItemDTO(
                i.getProduct() == null ? null : i.getProduct().getId(),
                i.getProductName(), i.getImage(), i.getPrice(), i.getQuantity(),
                i.getPrice().multiply(BigDecimal.valueOf(i.getQuantity())))).toList();
        var next = order.getStatus().next().stream().sorted(Comparator.comparing(Enum::ordinal)).toList();
        return new OrderDTO(order.getId(), order.getCreatedAt(), order.getStatus(), next, order.getTotal(),
                items.stream().mapToInt(OrderItemDTO::quantity).sum(), order.getUser().getEmail(),
                order.getFullName(), order.getPhone(), order.getAddress(), order.getComment(), items);
    }
}
