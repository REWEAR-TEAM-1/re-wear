package com.rewear.listing;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.PositiveOrZero;
import jakarta.validation.constraints.Size;

import java.math.BigDecimal;

public record ListingRequest(
        @NotBlank @Size(max = 120) String title,
        @NotBlank @Size(max = 1000) String description,
        @NotBlank @Size(max = 80) String sellerName,
        @NotNull ListingCategory category,
        @NotBlank @Size(max = 16) String size,
        @NotNull ListingCondition condition,
        @NotNull @PositiveOrZero BigDecimal price,
        @NotNull ListingType type,
        @Size(max = 2048) String imageUrl,
        @NotBlank @Size(max = 100) String location,
        ListingSubcategory subcategory,
        ListingAudience audience,
        @Size(max = 80) String brand,
        @Size(max = 50) String color
) {
    public ListingRequest(
            String title,
            String description,
            String sellerName,
            ListingCategory category,
            String size,
            ListingCondition condition,
            BigDecimal price,
            ListingType type,
            String imageUrl,
            String location
    ) {
        this(title, description, sellerName, category, size, condition, price, type, imageUrl, location, null, null, null, null);
    }

    public ListingRequest(
            String title,
            String description,
            String sellerName,
            ListingCategory category,
            String size,
            ListingCondition condition,
            BigDecimal price,
            ListingType type,
            String imageUrl,
            String location,
            ListingSubcategory subcategory
    ) {
        this(title, description, sellerName, category, size, condition, price, type, imageUrl, location, subcategory, null, null, null);
    }
}
