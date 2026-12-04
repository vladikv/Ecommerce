package org.example.mappers;

import org.example.dto.product.ProductItemDTO;
import org.example.entities.ProductEntity;
import org.mapstruct.Mapper;
import org.mapstruct.Mapping;

import java.util.List;

@Mapper(componentModel = "spring", uses = ProductImageMapper.class)
public interface ProductMapper {
    @Mapping(target = "categoryId", source = "category.id")
    @Mapping(target = "categoryName", source = "category.name")
    @Mapping(target = "images", source = "images")
    ProductItemDTO productToItemDTO(ProductEntity product);

    List<ProductItemDTO> listProductsToItemDTO(List<ProductEntity> list);
}
