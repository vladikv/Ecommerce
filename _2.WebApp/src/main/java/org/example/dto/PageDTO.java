package org.example.dto;

import org.springframework.data.domain.Page;

import java.util.List;

/**
 * One page of a list. {@code page} is 0-based, as in Spring Data.
 * Spring's own Page is not used in responses: its JSON shape is not a stable contract.
 */
public record PageDTO<T>(List<T> items, int page, int size, long totalItems, int totalPages) {
    public static <T> PageDTO<T> of(Page<T> page) {
        return new PageDTO<>(page.getContent(), page.getNumber(), page.getSize(),
                page.getTotalElements(), page.getTotalPages());
    }
}
