package org.example.services;

import lombok.RequiredArgsConstructor;
import org.example.dto.cart.CartDTO;
import org.example.dto.cart.CartItemDTO;
import org.example.entities.CartItemEntity;
import org.example.entities.UserEntity;
import org.example.exception.ConflictException;
import org.example.exception.FieldValidationException;
import org.example.exception.ResourceNotFoundException;
import org.example.repositories.CartItemRepository;
import org.example.repositories.ProductRepository;
import org.example.repositories.UserRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;

/**
 * The signed-in user's cart, kept on the server so it follows them between devices.
 * Every change returns the whole cart: the client never has to work out totals itself.
 */
@Service
@RequiredArgsConstructor
public class CartService {
    public static final int MAX_QUANTITY = 99;

    private final CartItemRepository cartItemRepository;
    private final ProductRepository productRepository;
    private final UserRepository userRepository;

    @Transactional(readOnly = true)
    public CartDTO get(String email) {
        return toDto(findUser(email));
    }

    /** Adds quantity pieces; a product already in the cart gets its quantity raised. */
    @Transactional
    public CartDTO add(String email, int productId, int quantity) {
        var user = findUser(email);
        var product = productRepository.findById(productId)
                .orElseThrow(() -> new ResourceNotFoundException("Product", productId));
        if (product.getPrice() == null || product.getPrice().signum() <= 0) {
            throw new ConflictException("\"" + product.getName() + "\" has no price yet and cannot be bought");
        }
        var item = cartItemRepository.findByUserAndProductId(user, productId)
                .orElseGet(() -> CartItemEntity.builder().user(user).product(product).quantity(0).build());
        int total = item.getQuantity() + quantity;
        if (total > MAX_QUANTITY) {
            throw new FieldValidationException("quantity",
                    "At most " + MAX_QUANTITY + " of one product; the cart already has " + item.getQuantity());
        }
        item.setQuantity(total);
        cartItemRepository.save(item);
        return toDto(user);
    }

    @Transactional
    public CartDTO setQuantity(String email, int productId, int quantity) {
        var user = findUser(email);
        var item = cartItemRepository.findByUserAndProductId(user, productId)
                .orElseThrow(() -> new ResourceNotFoundException("Cart item for product", productId));
        item.setQuantity(quantity);
        cartItemRepository.save(item);
        return toDto(user);
    }

    /** Removing a product that is not in the cart is not an error: the result is the same. */
    @Transactional
    public CartDTO remove(String email, int productId) {
        var user = findUser(email);
        cartItemRepository.findByUserAndProductId(user, productId).ifPresent(cartItemRepository::delete);
        return toDto(user);
    }

    @Transactional
    public CartDTO clear(String email) {
        var user = findUser(email);
        cartItemRepository.deleteByUser(user);
        return toDto(user);
    }

    private UserEntity findUser(String email) {
        return userRepository.findByEmail(email).orElseThrow(() -> new ResourceNotFoundException("User", email));
    }

    private CartDTO toDto(UserEntity user) {
        var items = cartItemRepository.findByUserOrderByIdAsc(user).stream().map(item -> {
            var product = item.getProduct();
            var cover = product.getImages() == null || product.getImages().isEmpty()
                    ? null : product.getImages().get(0).getImage();
            var lineTotal = product.getPrice().multiply(BigDecimal.valueOf(item.getQuantity()));
            return new CartItemDTO(product.getId(), product.getName(), product.getCategory().getName(), cover,
                    product.getPrice(), item.getQuantity(), lineTotal);
        }).toList();
        int totalQuantity = items.stream().mapToInt(CartItemDTO::quantity).sum();
        var totalPrice = items.stream().map(CartItemDTO::lineTotal).reduce(BigDecimal.ZERO, BigDecimal::add);
        return new CartDTO(items, totalQuantity, totalPrice);
    }
}
