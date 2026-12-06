package org.example.repositories;

import org.example.entities.ProductEntity;
import org.springframework.data.jpa.domain.Specification;

import java.util.Locale;

/** Filters for the product search; each returns null (no filter) when its argument is empty. */
public final class ProductSpecifications {
    /** Not a backslash: MariaDB treats it specially inside string literals. */
    private static final char ESCAPE = '!';

    private ProductSpecifications() {
    }

    public static Specification<ProductEntity> inCategory(Integer categoryId) {
        return categoryId == null ? null
                : (root, query, cb) -> cb.equal(root.get("category").get("id"), categoryId);
    }

    /** Case-insensitive match in the name or the description; % and _ typed by the user match literally. */
    public static Specification<ProductEntity> matches(String text) {
        if (text == null || text.isBlank()) return null;
        String pattern = "%" + escapeLike(text.trim().toLowerCase(Locale.ROOT)) + "%";
        return (root, query, cb) -> cb.or(
                cb.like(cb.lower(root.get("name")), pattern, ESCAPE),
                cb.like(cb.lower(root.get("description")), pattern, ESCAPE));
    }

    static String escapeLike(String text) {
        return text.replace("!", "!!").replace("%", "!%").replace("_", "!_");
    }
}
