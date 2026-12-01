package com.rewear.messaging;

import com.rewear.listing.ListingCategory;
import com.rewear.listing.ListingSubcategory;

import java.math.BigDecimal;
import java.time.Instant;

public final class MessagingResponses {
    private MessagingResponses() {
    }

    public record Participant(Long id, String name) {
    }

    public record Product(Long id, String title, String imageUrl, BigDecimal price,
                          ListingCategory category, ListingSubcategory subcategory) {
    }

    public record Message(Long id, Long senderId, String senderName, String content, boolean read, Instant createdAt) {
    }

    public record Conversation(Long id, Participant otherParticipant, Product product,
                               Message lastMessage, long unreadCount, Instant updatedAt) {
    }
}
