package com.rewear.listing;

import com.rewear.auth.UserAccount;
import org.springframework.stereotype.Service;

import java.math.BigDecimal;
import java.util.List;
import java.util.Locale;

@Service
public class ListingService {
    private final ListingRepository repository;

    public ListingService(ListingRepository repository) {
        this.repository = repository;
    }

    public List<Listing> findListings(
            String query,
            ListingCategory category,
            ListingSubcategory subcategory,
            ListingAudience audience,
            ListingType type,
            BigDecimal maxPrice
    ) {
        String normalizedQuery = query == null ? "" : query.trim().toLowerCase(Locale.ROOT);
        return repository.findAllByOrderByCreatedAtDesc().stream()
                .filter(listing -> normalizedQuery.isEmpty()
                        || containsIgnoreCase(listing.getTitle(), normalizedQuery)
                        || containsIgnoreCase(listing.getDescription(), normalizedQuery)
                        || containsIgnoreCase(listing.getSellerName(), normalizedQuery)
                        || listing.getCategory().name().toLowerCase(Locale.ROOT).contains(normalizedQuery))
                .filter(listing -> category == null || listing.getCategory() == category)
                .filter(listing -> subcategory == null || listing.getSubcategory() == subcategory)
                .filter(listing -> audience == null
                        || listing.getAudience() == audience
                        || (audience != ListingAudience.UNISEX && listing.getAudience() == ListingAudience.UNISEX))
                .filter(listing -> type == null || listing.getType() == type)
                .filter(listing -> maxPrice == null || listing.getPrice().compareTo(maxPrice) <= 0)
                .toList();
    }

    public List<Listing> findListings(
            String query,
            ListingCategory category,
            ListingSubcategory subcategory,
            ListingType type,
            BigDecimal maxPrice
    ) {
        return findListings(query, category, subcategory, null, type, maxPrice);
    }

    public List<Listing> findListings(
            String query,
            ListingCategory category,
            ListingType type,
            BigDecimal maxPrice
    ) {
        return findListings(query, category, null, null, type, maxPrice);
    }

    public Listing createListing(ListingRequest request, UserAccount seller) {
        return createListing(request, seller.getName(), seller);
    }

    public Listing createListing(ListingRequest request, String sellerName) {
        return createListing(request, sellerName, null);
    }

    private Listing createListing(ListingRequest request, String sellerName, UserAccount seller) {
        Listing listing = new Listing(
                request.title().trim(),
                request.description().trim(),
                sellerName.trim(),
                request.category(),
                request.subcategory(),
                request.audience() == null ? ListingAudience.UNISEX : request.audience(),
                normalizeOptional(request.brand()),
                normalizeOptional(request.color()),
                request.size().trim(),
                request.condition(),
                request.price(),
                request.type(),
                normalizeOptional(request.imageUrl()),
                request.location().trim(),
                seller
        );
        return repository.save(listing);
    }

    private boolean containsIgnoreCase(String value, String query) {
        return value != null && value.toLowerCase(Locale.ROOT).contains(query);
    }

    private String normalizeOptional(String value) {
        return value == null || value.isBlank() ? null : value.trim();
    }
}
