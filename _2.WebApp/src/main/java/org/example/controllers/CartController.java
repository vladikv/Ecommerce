package org.example.controllers;

import io.swagger.v3.oas.annotations.security.SecurityRequirement;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.example.dto.cart.AddToCartDTO;
import org.example.dto.cart.CartDTO;
import org.example.dto.cart.SetQuantityDTO;
import org.example.services.CartService;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.web.bind.annotation.*;

/** The signed-in user's cart. Every endpoint answers with the whole cart after the change. */
@RestController
@RequiredArgsConstructor
@RequestMapping("api/cart")
@SecurityRequirement(name = "my-api")
public class CartController {
    private final CartService cartService;

    @GetMapping
    public ResponseEntity<CartDTO> get(@AuthenticationPrincipal UserDetails user) {
        return ResponseEntity.ok(cartService.get(user.getUsername()));
    }

    @PostMapping("items")
    public ResponseEntity<CartDTO> add(@AuthenticationPrincipal UserDetails user, @Valid @RequestBody AddToCartDTO dto) {
        return ResponseEntity.ok(cartService.add(user.getUsername(), dto.getProductId(), dto.getQuantity()));
    }

    @PutMapping("items/{productId}")
    public ResponseEntity<CartDTO> setQuantity(@AuthenticationPrincipal UserDetails user, @PathVariable int productId,
                                               @Valid @RequestBody SetQuantityDTO dto) {
        return ResponseEntity.ok(cartService.setQuantity(user.getUsername(), productId, dto.getQuantity()));
    }

    @DeleteMapping("items/{productId}")
    public ResponseEntity<CartDTO> remove(@AuthenticationPrincipal UserDetails user, @PathVariable int productId) {
        return ResponseEntity.ok(cartService.remove(user.getUsername(), productId));
    }

    @DeleteMapping
    public ResponseEntity<CartDTO> clear(@AuthenticationPrincipal UserDetails user) {
        return ResponseEntity.ok(cartService.clear(user.getUsername()));
    }
}
