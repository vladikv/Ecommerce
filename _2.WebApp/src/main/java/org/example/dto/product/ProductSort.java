package org.example.dto.product;

import org.example.exception.FieldValidationException;
import org.springframework.data.domain.Sort;

import java.util.Arrays;
import java.util.stream.Collectors;

/**
 * Catalog sort orders, as the ?sort= values the frontend sends. Ties are broken by id, so pages never overlap.
 * Name ignores case, so "iPhone" sorts the same on MariaDB and H2.
 */
public enum ProductSort {
    NEWEST("newest", Sort.by(Sort.Order.desc("id"))),
    PRICE_ASC("price_asc", Sort.by(Sort.Order.asc("price"), Sort.Order.desc("id"))),
    PRICE_DESC("price_desc", Sort.by(Sort.Order.desc("price"), Sort.Order.desc("id"))),
    NAME("name", Sort.by(Sort.Order.asc("name").ignoreCase(), Sort.Order.desc("id")));

    private final String param;
    private final Sort sort;

    ProductSort(String param, Sort sort) {
        this.param = param;
        this.sort = sort;
    }

    public Sort sort() {
        return sort;
    }

    /** null or blank means NEWEST; an unknown value is a 400 that lists the allowed ones. */
    public static ProductSort fromParam(String value) {
        if (value == null || value.isBlank()) return NEWEST;
        return Arrays.stream(values())
                .filter(s -> s.param.equalsIgnoreCase(value.trim()))
                .findFirst()
                .orElseThrow(() -> new FieldValidationException("sort", "Sort must be one of: " +
                        Arrays.stream(values()).map(s -> s.param).collect(Collectors.joining(", "))));
    }
}
