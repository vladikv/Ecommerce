package org.example.controllers;

import io.swagger.v3.oas.annotations.security.SecurityRequirement;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.example.dto.PageDTO;
import org.example.dto.order.OrderDTO;
import org.example.dto.order.StatusUpdateDTO;
import org.example.entities.OrderStatus;
import org.example.services.OrderService;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

/** Every customer's orders, for admins (guarded by /api/admin/** in SecurityConfiguration). */
@RestController
@RequiredArgsConstructor
@RequestMapping("api/admin/orders")
@SecurityRequirement(name = "my-api")
public class AdminOrderController {
    private final OrderService orderService;

    @GetMapping
    public ResponseEntity<PageDTO<OrderDTO>> all(@RequestParam(required = false) OrderStatus status,
                                                 @RequestParam(defaultValue = "0") int page,
                                                 @RequestParam(defaultValue = "20") int size) {
        return ResponseEntity.ok(orderService.all(status, page, size));
    }

    @GetMapping("{id}")
    public ResponseEntity<OrderDTO> get(@PathVariable int id) {
        return ResponseEntity.ok(orderService.get(id));
    }

    /** 409 for a change the lifecycle does not allow, e.g. delivered → new. */
    @PutMapping("{id}/status")
    public ResponseEntity<OrderDTO> changeStatus(@PathVariable int id, @Valid @RequestBody StatusUpdateDTO dto) {
        return ResponseEntity.ok(orderService.changeStatus(id, dto.getStatus()));
    }
}
