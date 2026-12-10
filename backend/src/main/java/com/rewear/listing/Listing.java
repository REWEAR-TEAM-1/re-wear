package com.rewear.listing;

import com.fasterxml.jackson.annotation.JsonIgnore;
import com.rewear.auth.UserAccount;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.PrePersist;
import jakarta.persistence.Table;

import java.math.BigDecimal;
import java.time.Instant;

@Entity
@Table(name = "listings")
public class Listing {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, length = 120)
    private String title;

    @Column(nullable = false, length = 1000)
    private String description;

    @Column(nullable = false, length = 80)
    private String sellerName;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 24)
    private ListingCategory category;

    @Enumerated(EnumType.STRING)
    @Column(length = 24)
    private ListingSubcategory subcategory;

    @Enumerated(EnumType.STRING)
    @Column(length = 16)
    private ListingAudience audience;

    @Column(length = 80)
    private String brand;

    @Column(length = 50)
    private String color;

    @Column(nullable = false, length = 16)
    private String size;

    @Enumerated(EnumType.STRING)
    @Column(name = "item_condition", nullable = false, length = 24)
    private ListingCondition condition;

    @Column(nullable = false, precision = 10, scale = 2)
    private BigDecimal price;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 24)
    private ListingType type;

    @Column(length = 2048)
    private String imageUrl;

    @Column(nullable = false, length = 100)
    private String location;

    @Column(nullable = false, updatable = false)
    private Instant createdAt;

    @JsonIgnore
    @ManyToOne(fetch = jakarta.persistence.FetchType.LAZY)
    @JoinColumn(name = "seller_user_id")
    private UserAccount sellerAccount;

    protected Listing() {
    }

    public Listing(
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
        this(title, description, sellerName, category, null, null, null, null, size, condition, price, type, imageUrl, location, null);
    }

    public Listing(
            String title,
            String description,
            String sellerName,
            ListingCategory category,
            ListingSubcategory subcategory,
            String size,
            ListingCondition condition,
            BigDecimal price,
            ListingType type,
            String imageUrl,
            String location,
            UserAccount sellerAccount
    ) {
        this(title, description, sellerName, category, subcategory, null, null, null, size, condition, price, type, imageUrl, location, sellerAccount);
    }

    public Listing(
            String title,
            String description,
            String sellerName,
            ListingCategory category,
            ListingSubcategory subcategory,
            ListingAudience audience,
            String brand,
            String color,
            String size,
            ListingCondition condition,
            BigDecimal price,
            ListingType type,
            String imageUrl,
            String location,
            UserAccount sellerAccount
    ) {
        this.title = title;
        this.description = description;
        this.sellerName = sellerName;
        this.category = category;
        this.subcategory = subcategory;
        this.audience = audience;
        this.brand = brand;
        this.color = color;
        this.size = size;
        this.condition = condition;
        this.price = price;
        this.type = type;
        this.imageUrl = imageUrl;
        this.location = location;
        this.sellerAccount = sellerAccount;
    }

    @PrePersist
    void setCreatedAt() {
        if (createdAt == null) {
            createdAt = Instant.now();
        }
    }

    public Long getId() {
        return id;
    }

    public String getTitle() {
        return title;
    }

    public String getDescription() {
        return description;
    }

    public String getSellerName() {
        return sellerName;
    }

    public ListingCategory getCategory() {
        return category;
    }

    public ListingSubcategory getSubcategory() {
        return subcategory;
    }

    public ListingAudience getAudience() {
        return audience;
    }

    public String getBrand() {
        return brand;
    }

    public String getColor() {
        return color;
    }

    public Long getSellerUserId() {
        return sellerAccount == null ? null : sellerAccount.getId();
    }

    public UserAccount getSellerAccount() {
        return sellerAccount;
    }

    public String getSize() {
        return size;
    }

    public ListingCondition getCondition() {
        return condition;
    }

    public BigDecimal getPrice() {
        return price;
    }

    public ListingType getType() {
        return type;
    }

    public String getImageUrl() {
        return imageUrl;
    }

    public String getLocation() {
        return location;
    }

    public Instant getCreatedAt() {
        return createdAt;
    }
}
