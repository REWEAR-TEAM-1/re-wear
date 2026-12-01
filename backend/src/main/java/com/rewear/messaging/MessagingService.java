package com.rewear.messaging;

import com.rewear.auth.UserAccount;
import com.rewear.listing.Listing;
import com.rewear.listing.ListingRepository;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.time.Instant;
import java.util.List;

@Service
public class MessagingService {
    private final ConversationRepository conversationRepository;
    private final MessageRepository messageRepository;
    private final ListingRepository listingRepository;

    public MessagingService(
            ConversationRepository conversationRepository,
            MessageRepository messageRepository,
            ListingRepository listingRepository
    ) {
        this.conversationRepository = conversationRepository;
        this.messageRepository = messageRepository;
        this.listingRepository = listingRepository;
    }

    @Transactional(readOnly = true)
    public List<MessagingResponses.Conversation> findConversations(UserAccount currentUser) {
        return conversationRepository.findAllForParticipant(currentUser.getId()).stream()
                .map(conversation -> toConversationResponse(conversation, currentUser))
                .toList();
    }

    @Transactional
    public MessagingResponses.Conversation startConversation(
            Long listingId,
            UserAccount currentUser
    ) {
        Listing listing = listingRepository.findById(listingId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND));
        UserAccount seller = listing.getSellerAccount();
        if (seller == null) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "This listing has no linked seller account.");
        }
        if (seller.getId().equals(currentUser.getId())) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "You cannot message your own listing.");
        }

        Conversation conversation = conversationRepository.findByListingIdAndBuyerId(listingId, currentUser.getId())
                .orElseGet(() -> conversationRepository.save(new Conversation(listing, currentUser, seller)));
        return toConversationResponse(conversation, currentUser);
    }

    @Transactional(readOnly = true)
    public List<MessagingResponses.Message> findMessages(Long conversationId, UserAccount currentUser) {
        Conversation conversation = findParticipantConversation(conversationId, currentUser);
        return messageRepository.findAllByConversationIdOrderByCreatedAtAsc(conversation.getId()).stream()
                .map(MessagingService::toMessageResponse)
                .toList();
    }

    @Transactional
    public void markMessagesRead(Long conversationId, UserAccount currentUser) {
        Conversation conversation = findParticipantConversation(conversationId, currentUser);
        messageRepository.markUnreadAsRead(conversation.getId(), currentUser.getId(), Instant.now());
    }

    @Transactional
    public MessagingResponses.Message sendMessage(
            Long conversationId,
            String content,
            UserAccount currentUser
    ) {
        Conversation conversation = findParticipantConversation(conversationId, currentUser);
        Message message = messageRepository.save(new Message(conversation, currentUser, content.trim()));
        conversation.touch();
        return toMessageResponse(message);
    }

    private Conversation findParticipantConversation(Long conversationId, UserAccount currentUser) {
        Conversation conversation = conversationRepository.findById(conversationId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND));
        Long userId = currentUser.getId();
        if (!conversation.getBuyer().getId().equals(userId) && !conversation.getSeller().getId().equals(userId)) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND);
        }
        return conversation;
    }

    private MessagingResponses.Conversation toConversationResponse(
            Conversation conversation,
            UserAccount currentUser
    ) {
        UserAccount other = conversation.getBuyer().getId().equals(currentUser.getId())
                ? conversation.getSeller()
                : conversation.getBuyer();
        Listing listing = conversation.getListing();
        MessagingResponses.Message latest = messageRepository
                .findFirstByConversationIdOrderByCreatedAtDesc(conversation.getId())
                .map(MessagingService::toMessageResponse)
                .orElse(null);
        return new MessagingResponses.Conversation(
                conversation.getId(),
                new MessagingResponses.Participant(other.getId(), other.getName()),
                new MessagingResponses.Product(
                        listing.getId(),
                        listing.getTitle(),
                        listing.getImageUrl(),
                        listing.getPrice(),
                        listing.getCategory(),
                        listing.getSubcategory()
                ),
                latest,
                messageRepository.countUnreadForParticipant(conversation.getId(), currentUser.getId()),
                conversation.getUpdatedAt()
        );
    }

    private static MessagingResponses.Message toMessageResponse(Message message) {
        return new MessagingResponses.Message(
                message.getId(),
                message.getSender().getId(),
                message.getSender().getName(),
                message.getContent(),
                message.isRead(),
                message.getCreatedAt()
        );
    }
}
