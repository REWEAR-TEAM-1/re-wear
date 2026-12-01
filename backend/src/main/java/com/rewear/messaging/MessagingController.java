package com.rewear.messaging;

import com.rewear.auth.RewearUserDetails;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
@RequestMapping("/api/conversations")
public class MessagingController {
    private final MessagingService messagingService;

    public MessagingController(MessagingService messagingService) {
        this.messagingService = messagingService;
    }

    @GetMapping
    public List<MessagingResponses.Conversation> conversations(
            @AuthenticationPrincipal RewearUserDetails userDetails
    ) {
        return messagingService.findConversations(userDetails.getAccount());
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public MessagingResponses.Conversation startConversation(
            @Valid @RequestBody MessagingRequests.StartConversation request,
            @AuthenticationPrincipal RewearUserDetails userDetails
    ) {
        return messagingService.startConversation(request.listingId(), userDetails.getAccount());
    }

    @GetMapping("/{conversationId}/messages")
    public List<MessagingResponses.Message> messages(
            @PathVariable Long conversationId,
            @AuthenticationPrincipal RewearUserDetails userDetails
    ) {
        return messagingService.findMessages(conversationId, userDetails.getAccount());
    }

    @PostMapping("/{conversationId}/read")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void markMessagesRead(
            @PathVariable Long conversationId,
            @AuthenticationPrincipal RewearUserDetails userDetails
    ) {
        messagingService.markMessagesRead(conversationId, userDetails.getAccount());
    }

    @PostMapping("/{conversationId}/messages")
    @ResponseStatus(HttpStatus.CREATED)
    public MessagingResponses.Message sendMessage(
            @PathVariable Long conversationId,
            @Valid @RequestBody MessagingRequests.SendMessage request,
            @AuthenticationPrincipal RewearUserDetails userDetails
    ) {
        return messagingService.sendMessage(conversationId, request.content(), userDetails.getAccount());
    }
}
