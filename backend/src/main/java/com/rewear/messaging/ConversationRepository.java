package com.rewear.messaging;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;
import java.util.Optional;

public interface ConversationRepository extends JpaRepository<Conversation, Long> {
    @Query("""
            select conversation from Conversation conversation
            where conversation.buyer.id = :userId or conversation.seller.id = :userId
            order by conversation.updatedAt desc
            """)
    List<Conversation> findAllForParticipant(@Param("userId") Long userId);

    Optional<Conversation> findByListingIdAndBuyerId(Long listingId, Long buyerId);
}
