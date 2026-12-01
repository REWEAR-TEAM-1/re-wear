package com.rewear.messaging;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

public final class MessagingRequests {
    private MessagingRequests() {
    }

    public record StartConversation(@NotNull Long listingId) {
    }

    public record SendMessage(@NotBlank @Size(max = 2000) String content) {
    }
}
