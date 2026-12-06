package org.example.entities;

import jakarta.persistence.*;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;
import org.hibernate.annotations.ColumnDefault;

import java.math.BigDecimal;
import java.util.List;

@Data
@Entity
@Table(name="tbl_products")
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class ProductEntity {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private int id;

    @Column(name="name", length = 250, nullable = false)
    private String name;

    @Column(name = "description", length = 4000, nullable = true)
    private String description;

    /** Default 0 lets ddl-auto add the column to a table that already has products. */
    @Column(name = "price", precision = 10, scale = 2, nullable = false)
    @ColumnDefault("0")
    private BigDecimal price;

    @ManyToOne
    @JoinColumn(name="category_id", nullable = false)
    private CategoryEntity category;

    @OneToMany(mappedBy = "product", cascade = CascadeType.ALL)
    @OrderBy("id")
    private List<ProductImageEntity> images;
}
