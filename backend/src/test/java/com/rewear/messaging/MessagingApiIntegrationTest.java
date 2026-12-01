package com.rewear.messaging;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.rewear.auth.RewearUserDetails;
import com.rewear.auth.UserAccount;
import com.rewear.auth.UserAccountRepository;
import com.rewear.listing.Listing;
import com.rewear.listing.ListingCategory;
import com.rewear.listing.ListingCondition;
import com.rewear.listing.ListingRepository;
import com.rewear.listing.ListingSubcategory;
import com.rewear.listing.ListingType;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.test.web.servlet.MockMvc;

import java.math.BigDecimal;
import java.util.UUID;

import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.csrf;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.user;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest
@AutoConfigureMockMvc
class MessagingApiIntegrationTest {
    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    @Autowired
    private UserAccountRepository userAccountRepository;

    @Autowired
    private ListingRepository listingRepository;

    private UserAccount buyer;
    private UserAccount seller;
    private UserAccount stranger;
    private Listing listing;

    @BeforeEach
    void setUp() {
        String suffix = UUID.randomUUID().toString();
        buyer = userAccountRepository.save(new UserAccount("Buyer", "buyer-" + suffix + "@example.com", "hash"));
        seller = userAccountRepository.save(new UserAccount("Seller", "seller-" + suffix + "@example.com", "hash"));
        stranger = userAccountRepository.save(new UserAccount("Stranger", "stranger-" + suffix + "@example.com", "hash"));
        listing = listingRepository.save(new Listing(
                "Black Hoodie",
                "Warm cotton hoodie.",
                seller.getName(),
                ListingCategory.TOPS,
                ListingSubcategory.HOODIE,
                "M",
                ListingCondition.GOOD,
                new BigDecimal("30000"),
                ListingType.SALE,
                null,
                "Seoul",
                seller
        ));
    }

    @Test
    void buyerAndSellerCanExchangePrivateProductMessagesButStrangersCannotReadThem() throws Exception {
        mockMvc.perform(get("/api/conversations"))
                .andExpect(status().isUnauthorized());
        mockMvc.perform(post("/api/conversations/1/messages").with(csrf()))
                .andExpect(status().isUnauthorized());

        String createResponse = mockMvc.perform(post("/api/conversations")
                        .with(user(new RewearUserDetails(buyer)))
                        .with(csrf())
                        .contentType("application/json")
                        .content(objectMapper.writeValueAsBytes(new MessagingRequests.StartConversation(listing.getId()))))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.otherParticipant.id").value(seller.getId()))
                .andExpect(jsonPath("$.product.title").value("Black Hoodie"))
                .andReturn()
                .getResponse()
                .getContentAsString();
        long conversationId = objectMapper.readTree(createResponse).get("id").asLong();

        mockMvc.perform(post("/api/conversations/{id}/messages", conversationId)
                        .with(user(new RewearUserDetails(buyer)))
                        .with(csrf())
                        .contentType("application/json")
                        .content(objectMapper.writeValueAsBytes(new MessagingRequests.SendMessage("Is this still available?"))))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.senderId").value(buyer.getId()))
                .andExpect(jsonPath("$.read").value(false));

        mockMvc.perform(get("/api/conversations")
                        .with(user(new RewearUserDetails(seller))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[0].lastMessage.content").value("Is this still available?"))
                .andExpect(jsonPath("$[0].unreadCount").value(1));

        mockMvc.perform(get("/api/conversations/{id}/messages", conversationId)
                        .with(user(new RewearUserDetails(stranger))))
                .andExpect(status().isNotFound());

        mockMvc.perform(post("/api/conversations/{id}/read", conversationId)
                        .with(user(new RewearUserDetails(stranger)))
                        .with(csrf()))
                .andExpect(status().isNotFound());

        mockMvc.perform(post("/api/conversations/{id}/read", conversationId)
                        .with(user(new RewearUserDetails(seller)))
                        .with(csrf()))
                .andExpect(status().isNoContent());

        mockMvc.perform(get("/api/conversations/{id}/messages", conversationId)
                        .with(user(new RewearUserDetails(seller))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[0].content").value("Is this still available?"))
                .andExpect(jsonPath("$[0].senderName").value("Buyer"))
                .andExpect(jsonPath("$[0].read").value(true));

        mockMvc.perform(get("/api/conversations")
                        .with(user(new RewearUserDetails(seller))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[0].unreadCount").value(0));

        mockMvc.perform(post("/api/conversations/{id}/messages", conversationId)
                        .with(user(new RewearUserDetails(seller)))
                        .with(csrf())
                        .contentType("application/json")
                        .content(objectMapper.writeValueAsBytes(new MessagingRequests.SendMessage("Yes, it is available."))))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.senderId").value(seller.getId()))
                .andExpect(jsonPath("$.read").value(false));

        mockMvc.perform(get("/api/conversations")
                        .with(user(new RewearUserDetails(buyer))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[0].unreadCount").value(1));

        mockMvc.perform(post("/api/conversations/{id}/read", conversationId)
                        .with(user(new RewearUserDetails(buyer)))
                        .with(csrf()))
                .andExpect(status().isNoContent());

        mockMvc.perform(get("/api/conversations/{id}/messages", conversationId)
                        .with(user(new RewearUserDetails(buyer))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[0].read").value(true))
                .andExpect(jsonPath("$[1].read").value(true));

        mockMvc.perform(get("/api/conversations")
                        .with(user(new RewearUserDetails(stranger))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$").isEmpty());

        mockMvc.perform(get("/api/conversations")
                        .with(user(new RewearUserDetails(seller))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[0].lastMessage.content").value("Yes, it is available."));
    }

    @Test
    void conversationCannotBeStartedForOwnOrUnownedListing() throws Exception {
        mockMvc.perform(post("/api/conversations")
                        .with(user(new RewearUserDetails(seller)))
                        .with(csrf())
                        .contentType("application/json")
                        .content(objectMapper.writeValueAsBytes(new MessagingRequests.StartConversation(listing.getId()))))
                .andExpect(status().isBadRequest());

        Listing legacyListing = listingRepository.save(new Listing(
                "Legacy shirt", "A listing without an account owner.", "Old seller",
                ListingCategory.TOPS, "S", ListingCondition.GOOD, BigDecimal.TEN,
                ListingType.SALE, null, "Seoul"
        ));
        mockMvc.perform(post("/api/conversations")
                        .with(user(new RewearUserDetails(buyer)))
                        .with(csrf())
                        .contentType("application/json")
                        .content(objectMapper.writeValueAsBytes(new MessagingRequests.StartConversation(legacyListing.getId()))))
                .andExpect(status().isConflict());
    }
}
