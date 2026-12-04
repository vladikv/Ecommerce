package org.example.dto.product;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Positive;
import jakarta.validation.constraints.Size;
import lombok.Data;
import org.springframework.web.multipart.MultipartFile;

import java.util.ArrayList;
import java.util.List;

@Data
public class ProductUpdateDTO {
    @NotBlank(message = "Name is required")
    @Size(max = 250, message = "Name must be at most 250 characters")
    private String name;

    @Size(max = 4000, message = "Description must be at most 4000 characters")
    private String description;

    /** New images to add; optional. */
    private List<MultipartFile> images = new ArrayList<>();

    /** Ids of the product's current images to delete; the others are kept. */
    private List<Integer> removeImageIds = new ArrayList<>();

    @Positive(message = "Category is required")
    private int categoryId;
}
