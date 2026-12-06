package org.example.controllers;

import io.swagger.v3.oas.annotations.security.SecurityRequirement;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.example.dto.order.CheckoutDTO;
import org.example.dto.order.OrderDTO;
import org.example.services.OrderService;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.web.bind.annotation.*;

import java.util.List;

/** The signed-in user's own orders. */
@RestController
@RequiredArgsConstructor
@RequestMapping("api/orders")
@SecurityRequirement(name = "my-api")
public class OrderController {
    private final OrderService orderService;

    /** Places an order from the cart and empties it. 409 if the cart is empty. */
    @PostMapping
    public ResponseEntity<OrderDTO> checkout(@AuthenticationPrincipal UserDetails user, @Valid @RequestBody CheckoutDTO dto) {
        return ResponseEntity.status(HttpStatus.CREATED).body(orderService.checkout(user.getUsername(), dto));
    }

    @GetMapping
    public ResponseEntity<List<OrderDTO>> myOrders(@AuthenticationPrincipal UserDetails user) {
        return ResponseEntity.ok(orderService.myOrders(user.getUsername()));
    }

    @GetMapping("{id}")
    public ResponseEntity<OrderDTO> myOrder(@AuthenticationPrincipal UserDetails user, @PathVariable int id) {
        return ResponseEntity.ok(orderService.myOrder(user.getUsername(), id));
    }

    @PostMapping("{id}/cancel")
    public ResponseEntity<OrderDTO> cancel(@AuthenticationPrincipal UserDetails user, @PathVariable int id) {
        return ResponseEntity.ok(orderService.cancel(user.getUsername(), id));
    }
}
